const FM_DB_NAME = 'tehos-virtual-files-v1';
const FM_STORE_NAME = 'entries';
const FM_FALLBACK_KEY = 'tehos_virtual_files_fallback_v1';
const FM_DESKTOP_FOLDER_ID = 'folder-desktop';
const FM_SYSTEM_FOLDER_IDS = new Set(['folder-documents', 'folder-downloads', 'folder-pictures', FM_DESKTOP_FOLDER_ID]);
let fmDatabase = null;
let fmCurrentFolderId = null;
let fmSelectedEntryId = null;
let fmEntries = [];
let fmCurrentEntry = null;
let fmStorageMode = 'IndexedDB';
let fmTrashMode = false;
let fmVolatileEntries = [];
let fmFallbackStorageUnavailable = false;
let fmInitPromise = null;

function fmOpenDatabase() {
    return new Promise((resolve, reject) => {
        if (!('indexedDB' in window)) {
            reject(new Error('IndexedDB nem érhető el.'));
            return;
        }
        const request = indexedDB.open(FM_DB_NAME, 1);
        request.onupgradeneeded = () => {
            const database = request.result;
            if (!database.objectStoreNames.contains(FM_STORE_NAME)) {
                database.createObjectStore(FM_STORE_NAME, { keyPath: 'id' });
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error('Nem sikerült megnyitni a tárhelyet.'));
    });
}

function fmReadFallback() {
    if (fmFallbackStorageUnavailable) return fmVolatileEntries.slice();
    try {
        const parsed = JSON.parse(safeStorageGet(FM_FALLBACK_KEY, '[]'));
        return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        return fmVolatileEntries.slice();
    }
}

function fmWriteFallback(entries) {
    fmVolatileEntries = entries.slice();
    const textEntries = entries.map(entry => ({ ...entry, content: typeof entry.content === 'string' ? entry.content : '' }));
    if (!safeStorageSet(FM_FALLBACK_KEY, JSON.stringify(textEntries))) {
        // Private browsing or file:// restrictions may disable browser storage. Keep this session usable.
        fmFallbackStorageUnavailable = true;
    }
    return true;
}

async function fmGetAllEntries() {
    if (fmDatabase) {
        return new Promise((resolve, reject) => {
            const request = fmDatabase.transaction(FM_STORE_NAME, 'readonly').objectStore(FM_STORE_NAME).getAll();
            request.onsuccess = () => resolve(request.result || []);
            request.onerror = () => reject(request.error);
        });
    }
    return fmReadFallback();
}

async function fmSaveEntry(entry) {
    if (fmDatabase) {
        return new Promise((resolve, reject) => {
            const request = fmDatabase.transaction(FM_STORE_NAME, 'readwrite').objectStore(FM_STORE_NAME).put(entry);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }
    const entries = fmReadFallback();
    const index = entries.findIndex(item => item.id === entry.id);
    if (index >= 0) entries[index] = entry;
    else entries.push(entry);
    if (!fmWriteFallback(entries)) throw new Error('A böngésző helyi tárhelye megtelt vagy nem írható.');
}

async function fmDeleteEntry(id) {
    if (fmDatabase) {
        return new Promise((resolve, reject) => {
            const request = fmDatabase.transaction(FM_STORE_NAME, 'readwrite').objectStore(FM_STORE_NAME).delete(id);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }
    fmWriteFallback(fmReadFallback().filter(item => item.id !== id));
}

async function fmEnsureDefaultFolders() {
    const defaults = [
        { id: 'folder-documents', name: 'Dokumentumok' },
        { id: 'folder-downloads', name: 'Letöltések' },
        { id: 'folder-pictures', name: 'Képek' },
        { id: FM_DESKTOP_FOLDER_ID, name: 'Asztal' }
    ];
    const entries = await fmGetAllEntries();
    for (const folder of defaults) {
        const existingById = entries.find(entry => entry.id === folder.id && entry.type === 'folder');
        if (existingById) {
            if (existingById.deletedAt) {
                delete existingById.deletedAt;
                existingById.parentId = null;
                existingById.name = folder.name;
                await fmSaveEntry(existingById);
            }
            continue;
        }
        const existingByName = entries.find(entry => entry.type === 'folder' && !entry.deletedAt && entry.parentId == null && entry.name.toLocaleLowerCase('hu') === folder.name.toLocaleLowerCase('hu'));
        if (existingByName) {
            const oldId = existingByName.id;
            existingByName.id = folder.id;
            await fmSaveEntry(existingByName);
            await fmDeleteEntry(oldId);
            for (const child of entries.filter(entry => entry.parentId === oldId)) {
                child.parentId = folder.id;
                await fmSaveEntry(child);
            }
        } else {
            await fmSaveEntry({ id: folder.id, name: folder.name, type: 'folder', parentId: null, createdAt: new Date().toISOString() });
        }
        entries.push({ ...folder, type: 'folder', parentId: null });
    }
}

async function fmInitializeStorage() {
    try {
        fmDatabase = await fmOpenDatabase();
        fmStorageMode = 'IndexedDB · helyi';
    } catch (error) {
        fmDatabase = null;
        fmStorageMode = 'Korlátozott helyi tárhely';
        showToast('Az IndexedDB nem érhető el; a fájlkezelő korlátozott helyi módban fut.');
    }
    document.getElementById('fmStorageStatus').textContent = fmStorageMode;
    let entries = await fmGetAllEntries();
    if (!entries.length) {
        const now = new Date().toISOString();
        const defaults = [
            { id: 'folder-documents', name: 'Dokumentumok', type: 'folder', parentId: null, createdAt: now },
            { id: 'folder-downloads', name: 'Letöltések', type: 'folder', parentId: null, createdAt: now },
            { id: 'folder-pictures', name: 'Képek', type: 'folder', parentId: null, createdAt: now },
            { id: 'folder-desktop', name: 'Asztal', type: 'folder', parentId: null, createdAt: now },
            { id: 'readme-welcome', name: 'Üdvözlet.txt', type: 'file', mime: 'text/plain', content: 'Üdvözöl a TehOS virtuális fájlkezelője!\n\nHozz létre mappákat és szövegfájlokat, vagy importálj saját fájlokat.', parentId: null, createdAt: now }
        ];
        for (const entry of defaults) await fmSaveEntry(entry);
        entries = defaults;
    }
    await fmEnsureDefaultFolders();
    entries = await fmGetAllEntries();
    if (!fmDatabase && fmFallbackStorageUnavailable) {
        fmStorageMode = 'Csak ebben a munkamenetben';
        document.getElementById('fmStorageStatus').textContent = fmStorageMode;
        showToast('A böngésző tiltja a tartós tárhelyet; a fájlok csak a lap bezárásáig maradnak meg.');
    }
    await fmRender();
}

function fmEnsureInitialized() {
    if (fmInitPromise) return fmInitPromise;
    if (fmDatabase || fmEntries.length) return Promise.resolve();
    fmInitPromise = fmInitializeStorage().finally(() => { fmInitPromise = null; });
    return fmInitPromise;
}

function fmGetFolderChain(folderId) {
    const chain = [];
    const visited = new Set();
    let current = fmEntries.find(item => item.id === folderId && item.type === 'folder');
    while (current && !visited.has(current.id)) {
        visited.add(current.id);
        chain.unshift(current);
        current = current.parentId ? fmEntries.find(item => item.id === current.parentId && item.type === 'folder') : null;
    }
    return chain;
}

function fmGetFolderPath(folderId) {
    const chain = fmGetFolderChain(folderId);
    return chain.length ? '/' + chain.map(folder => folder.name).join('/') : '/';
}

async function fmRender() {
    fmEntries = await fmGetAllEntries();
    const breadcrumb = document.getElementById('fmBreadcrumb');
    breadcrumb.replaceChildren();
    breadcrumb.setAttribute('aria-label', `Aktuális útvonal: ${fmTrashMode ? '/Lomtár' : fmGetFolderPath(fmCurrentFolderId)}`);
    breadcrumb.title = fmTrashMode ? '/Lomtár' : fmGetFolderPath(fmCurrentFolderId);
    const rootButton = document.createElement('button');
    rootButton.type = 'button';
    rootButton.textContent = fmTrashMode ? 'Lomtár' : '/';
    rootButton.setAttribute('aria-label', fmTrashMode ? 'Lomtár' : 'Gyökérkönyvtár');
    rootButton.addEventListener('click', () => { fmCurrentFolderId = null; fmSelectedEntryId = null; fmRender(); });
    breadcrumb.appendChild(rootButton);
    if (fmCurrentFolderId && !fmTrashMode) {
        const chain = fmGetFolderChain(fmCurrentFolderId);
        chain.forEach((folder, index) => {
            if (index > 0) {
                const separator = document.createElement('span');
                separator.textContent = '/';
                breadcrumb.appendChild(separator);
            }
            const isCurrent = index === chain.length - 1;
            const segment = document.createElement(isCurrent ? 'strong' : 'button');
            segment.textContent = folder.name;
            if (!isCurrent) {
                segment.type = 'button';
                segment.addEventListener('click', () => {
                    fmCurrentFolderId = folder.id;
                    fmSelectedEntryId = null;
                    fmRender();
                });
            }
            breadcrumb.appendChild(segment);
        });
    }

    const list = document.getElementById('fmFileList');
    list.replaceChildren();
    const query = (document.getElementById('fmSearchInput')?.value || '').trim().toLocaleLowerCase('hu');
    const sortMode = document.getElementById('fmSortSelect')?.value || 'name';
    const visibleEntries = (fmTrashMode
        ? fmEntries.filter(entry => entry.deletedAt && !fmEntries.some(parent => parent.id === entry.parentId && parent.deletedAt))
        : fmEntries.filter(entry => !entry.deletedAt && entry.parentId === fmCurrentFolderId)
    ).filter(entry => !query || entry.name.toLocaleLowerCase('hu').includes(query))
        .sort((a, b) => {
            if (sortMode === 'type') return (a.type || '').localeCompare(b.type || '') || a.name.localeCompare(b.name, 'hu');
            if (sortMode === 'date') return new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
            if (sortMode === 'size') return (Number(b.size) || 0) - (Number(a.size) || 0);
            if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
            return a.name.localeCompare(b.name, 'hu');
        });
    if (!visibleEntries.length) {
        const empty = document.createElement('div');
        empty.className = 'fm-empty';
        empty.textContent = fmTrashMode ? 'A Lomtár üres.' : 'Ez a könyvtár üres. Hozz létre fájlt vagy importálj egyet.';
        list.appendChild(empty);
    }
    visibleEntries.forEach(entry => {
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'fm-entry' + (entry.id === fmSelectedEntryId ? ' selected' : '');
        row.innerHTML = `<span class="fm-entry-icon">${entry.type === 'folder' ? '📁' : '📄'}</span><span class="fm-entry-name"></span><small>${entry.type === 'folder' ? 'Mappa' : fmFormatSize(entry.size || (entry.content ? new Blob([entry.content]).size : 0))}</small>`;
        row.querySelector('.fm-entry-name').textContent = entry.name;
        row.addEventListener('click', () => fmSelectEntry(entry.id));
        row.addEventListener('dblclick', () => { if (!fmTrashMode) (entry.type === 'folder' ? fmOpenFolder(entry.id) : fmOpenFile(entry.id)); });
        list.appendChild(row);
    });
    const moveTarget = document.getElementById('fmMoveTarget');
    if (moveTarget) {
        moveTarget.replaceChildren();
        const placeholder = document.createElement('option');
        placeholder.value = '';
        placeholder.textContent = 'Célmappa…';
        moveTarget.appendChild(placeholder);
        const rootOption = document.createElement('option');
        rootOption.value = '__root__';
        rootOption.textContent = '/ (gyökérkönyvtár)';
        moveTarget.appendChild(rootOption);
        fmEntries.filter(entry => entry.type === 'folder' && !entry.deletedAt).sort((a, b) => a.name.localeCompare(b.name, 'hu')).forEach(folder => {
            const option = document.createElement('option');
            option.value = folder.id;
            option.textContent = folder.name;
            moveTarget.appendChild(option);
        });
    }
    const trashToggle = document.getElementById('fmTrashToggle');
    const restoreButton = document.getElementById('fmRestoreBtn');
    const deleteButton = document.getElementById('fmDeleteBtn');
    if (trashToggle) trashToggle.textContent = fmTrashMode ? '📁 Vissza a fájlokhoz' : '🗑 Lomtár';
    if (restoreButton) restoreButton.hidden = !fmTrashMode;
    if (deleteButton) deleteButton.textContent = fmTrashMode ? 'Végleges törlés' : 'Lomtárba helyezés';
    document.querySelectorAll('.fm-normal-action').forEach(button => { button.hidden = fmTrashMode; });

    if (fmSelectedEntryId && !fmEntries.some(entry => entry.id === fmSelectedEntryId)) fmSelectedEntryId = null;
    if (!fmSelectedEntryId) fmRenderPreview(null);
    fmRenderDesktopItems();
    if (document.getElementById('panel-myComputer')?.classList.contains('active')) refreshMyComputerView();
}

function fmDesktopIconForEntry(entry) {
    if (entry.type === 'folder') return '📁';
    const extension = (entry.name.split('.').pop() || '').toLowerCase();
    if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(extension)) return '🖼️';
    if (['mp3', 'wav', 'ogg', 'm4a'].includes(extension)) return '🎵';
    if (extension === 'pdf') return '📕';
    if (['txt', 'md', 'rtf'].includes(extension)) return '📝';
    if (['zip', '7z', 'rar'].includes(extension)) return '🗜️';
    if (['js', 'css', 'html', 'json', 'xml'].includes(extension)) return '💻';
    return '📄';
}

function fmRenderDesktopItems() {
    const grid = document.getElementById('desktopIconsGrid');
    if (!grid) return;
    grid.querySelectorAll('.desktop-file-icon').forEach(icon => icon.remove());
    const desktopEntries = fmEntries.filter(entry => entry.parentId === FM_DESKTOP_FOLDER_ID && !entry.deletedAt);
    desktopEntries.forEach(entry => {
        const icon = document.createElement('div');
        icon.className = 'desktop-icon desktop-file-icon';
        icon.dataset.iconId = 'file-' + entry.id;
        icon.dataset.action = 'desktop-file';
        icon.dataset.entryId = entry.id;
        icon.setAttribute('role', 'button');
        icon.setAttribute('tabindex', '0');
        icon.setAttribute('aria-label', entry.name);
        icon.title = entry.name;
        const glyph = document.createElement('div');
        glyph.className = 'desktop-icon-box';
        glyph.textContent = fmDesktopIconForEntry(entry);
        const label = document.createElement('div');
        label.className = 'desktop-icon-name';
        label.textContent = entry.name;
        icon.append(glyph, label);
        grid.appendChild(icon);
        if (typeof registerDesktopIcon === 'function') registerDesktopIcon(icon);
    });
    if (typeof placeDesktopIcons === 'function') placeDesktopIcons();
}

async function openDesktopEntry(id) {
    await fmEnsureInitialized();
    fmEntries = await fmGetAllEntries();
    const entry = fmEntries.find(item => item.id === id && !item.deletedAt);
    if (!entry) {
        showToast('Ez az asztali elem már nem érhető el.');
        fmRenderDesktopItems();
        return;
    }
    fmTrashMode = false;
    fmCurrentFolderId = entry.type === 'folder' ? entry.id : entry.parentId;
    activatePanel('files');
    await fmRender();
    if (entry.type === 'file') {
        fmSelectEntry(entry.id);
        showToast('Megnyitva: ' + entry.name);
    }
}

function fmByteLength(entry) {
    if (entry.content instanceof Blob) return entry.content.size;
    if (typeof entry.content === 'string') return new Blob([entry.content]).size;
    return Number(entry.size) || 0;
}

async function refreshMyComputerView() {
    const stats = document.getElementById('computerRootStats');
    if (!stats) return;
    try {
        const entries = await fmGetAllEntries();
        const active = entries.filter(entry => !entry.deletedAt);
        const files = active.filter(entry => entry.type === 'file');
        const folders = active.filter(entry => entry.type === 'folder');
        const bytes = files.reduce((total, entry) => total + fmByteLength(entry), 0);
        stats.textContent = `${files.length} fájl · ${folders.length} mappa · ${fmFormatSize(bytes)} saját adat`;
        const summary = document.getElementById('computerFolderSummary');
        if (summary) summary.textContent = `${folders.length} mappa és ${files.length} fájl a / gyökérkönyvtárban és annak almappáiban.`;
        const bar = document.getElementById('computerRootStorageBar');
        const fill = document.getElementById('computerRootStorageFill');
        const note = document.getElementById('computerRootStorageNote');
        if (navigator.storage?.estimate && bar && fill && note) {
            const estimate = await navigator.storage.estimate();
            if (Number(estimate.quota) > 0) {
                const percent = Math.max(0, Math.min(100, (Number(estimate.usage || 0) / estimate.quota) * 100));
                bar.hidden = false;
                fill.style.width = percent.toFixed(1) + '%';
                note.textContent = `A böngészőhely használata: ${fmFormatSize(estimate.usage || 0)} / ${fmFormatSize(estimate.quota)} (más webes adatokkal együtt).`;
            } else {
                bar.hidden = true;
                note.textContent = 'A böngésző nem közöl tárhelykvótát. A fenti méret a TehOS fájljainak becslése.';
            }
        } else if (note) {
            bar.hidden = true;
            note.textContent = 'A fenti méret a TehOS által kezelt fájlok becslése; a böngésző nem közöl tárhelykvótát.';
        }
    } catch (error) {
        stats.textContent = 'A virtuális tárhely adatai most nem olvashatók.';
        showToast('A Sajátgép tárhelyadatainak frissítése nem sikerült.');
    }
}

async function openMyComputer() {
    await fmEnsureInitialized();
    await refreshMyComputerView();
    activatePanel('myComputer');
}

async function openFileManagerAt(folderId) {
    await fmEnsureInitialized();
    const target = fmEntries.find(entry => entry.id === folderId && entry.type === 'folder' && !entry.deletedAt);
    if (!target) {
        showToast('A kiválasztott mappa nem található.');
        return;
    }
    fmTrashMode = false;
    fmCurrentFolderId = target.id;
    fmSelectedEntryId = null;
    activatePanel('files');
    await fmRender();
}

function fmFormatSize(bytes) {
    const size = Number(bytes) || 0;
    if (size < 1024) return size + ' B';
    if (size < 1024 * 1024) return (size / 1024).toFixed(1) + ' KB';
    return (size / (1024 * 1024)).toFixed(1) + ' MB';
}

function fmRenderPreview(entry) {
    const preview = document.getElementById('fmPreview');
    preview.replaceChildren();
    if (!entry) {
        const empty = document.createElement('div');
        empty.className = 'fm-preview-empty';
        empty.innerHTML = '<span>📂</span><strong>Válassz ki egy fájlt</strong><small>A fájl részletei itt jelennek meg.</small>';
        preview.appendChild(empty);
        return;
    }
    const title = document.createElement('h3');
    title.textContent = entry.name;
    const info = document.createElement('p');
    info.className = 'system-hint';
    info.textContent = entry.type === 'folder' ? 'Mappa · dupla kattintással megnyitható' : `Fájl · ${fmFormatSize(entry.size || 0)}`;
    preview.append(title, info);
    if (fmTrashMode) {
        const note = document.createElement('p');
        note.className = 'system-hint';
        note.textContent = 'Ez az elem a Lomtárban van. A Visszaállítás gomb visszahelyezi az eredeti mappájába.';
        preview.appendChild(note);
        return;
    }
    if (entry.type === 'file') {
        const actions = document.createElement('div');
        actions.className = 'fm-preview-actions';
        const rename = document.createElement('button');
        rename.className = 'system-button'; rename.type = 'button'; rename.textContent = 'Átnevezés';
        rename.addEventListener('click', () => fmRenameEntry(entry.id));
        const download = document.createElement('button');
        download.className = 'system-button'; download.type = 'button'; download.textContent = 'Letöltés';
        download.addEventListener('click', () => fmDownloadEntry(entry));
        actions.append(rename, download);
        preview.appendChild(actions);
        if ((entry.mime || '').startsWith('image/') && (entry.content instanceof Blob || typeof entry.content === 'string')) {
            const image = document.createElement('img');
            image.className = 'fm-image-preview';
            const blob = entry.content instanceof Blob ? entry.content : new Blob([entry.content], { type: entry.mime });
            const previewUrl = URL.createObjectURL(blob);
            image.src = previewUrl;
            image.alt = entry.name;
            preview.appendChild(image);
            image.addEventListener('load', () => URL.revokeObjectURL(previewUrl), { once: true });
            image.addEventListener('error', () => URL.revokeObjectURL(previewUrl), { once: true });
        }
        if (typeof entry.content === 'string' && ((entry.mime || '').startsWith('text/') || /\.(txt|md|json|js|css|html|xml|csv)$/i.test(entry.name))) {
            const editor = document.createElement('textarea');
            editor.className = 'fm-editor';
            editor.value = entry.content;
            editor.spellcheck = false;
            editor.setAttribute('aria-label', 'Fájl tartalma');
            const save = document.createElement('button');
            save.className = 'system-button primary'; save.type = 'button'; save.textContent = 'Mentés';
            save.addEventListener('click', async () => {
                entry.content = editor.value;
                entry.size = new Blob([editor.value]).size;
                entry.updatedAt = new Date().toISOString();
                await fmSaveEntry(entry);
                showToast('Fájl mentve: ' + entry.name);
                await fmRender();
                fmRenderPreview(entry);
            });
            preview.append(editor, save);
        } else {
            const note = document.createElement('p');
            note.className = 'system-hint';
            note.textContent = 'Ez a fájltípus nem szerkeszthető a beépített előnézetben. A Letöltés gombbal mentheted a számítógépedre.';
            preview.appendChild(note);
        }
    } else {
        const actions = document.createElement('div');
        actions.className = 'fm-preview-actions';
        const open = document.createElement('button');
        open.className = 'system-button primary'; open.type = 'button'; open.textContent = 'Mappa megnyitása';
        open.addEventListener('click', () => fmOpenFolder(entry.id));
        const rename = document.createElement('button');
        rename.className = 'system-button'; rename.type = 'button'; rename.textContent = 'Átnevezés';
        rename.addEventListener('click', () => fmRenameEntry(entry.id));
        actions.append(open, rename);
        preview.appendChild(actions);
    }
}

function fmSelectEntry(id) {
    fmSelectedEntryId = id;
    const entry = fmEntries.find(item => item.id === id);
    fmRender();
    if (entry) fmRenderPreview(entry);
}

function fmOpenFolder(id) {
    if (fmTrashMode) return;
    fmCurrentFolderId = id;
    fmSelectedEntryId = null;
    fmRender();
}

async function fmOpenFile(id) {
    const entry = fmEntries.find(item => item.id === id);
    if (!entry || entry.type !== 'file') return;
    fmSelectedEntryId = id;
    fmRenderPreview(entry);
}

function fmNewId() {
    return 'fm-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

function fmIsValidEntryName(name) {
    return typeof name === 'string' && name.trim().length > 0 && name.length <= 255 && !/[\\/\u0000-\u001f]/.test(name) && name !== '.' && name !== '..';
}

async function fmCreateFolder() {
    const name = prompt('Az új mappa neve:');
    if (!name || !name.trim()) return;
    if (!fmIsValidEntryName(name.trim())) { showToast('A név nem tartalmazhat / vagy \\ karaktert.'); return; }
    await fmCreateEntry({ name: name.trim(), type: 'folder', parentId: fmCurrentFolderId });
}

async function fmCreateTextFile() {
    const name = prompt('Az új szövegfájl neve:', 'Jegyzet.txt');
    if (!name || !name.trim()) return;
    if (!fmIsValidEntryName(name.trim())) { showToast('A név nem tartalmazhat / vagy \\ karaktert.'); return; }
    const cleanName = /\.[a-z0-9]{1,8}$/i.test(name.trim()) ? name.trim() : name.trim() + '.txt';
    await fmCreateEntry({ name: cleanName, type: 'file', mime: 'text/plain', content: '', size: 0, parentId: fmCurrentFolderId });
}

async function fmCreateEntry(entry) {
    if (!fmIsValidEntryName(entry.name)) { showToast('A név nem tartalmazhat / vagy \\ karaktert.'); return; }
    const duplicate = fmEntries.some(item => !item.deletedAt && item.parentId === fmCurrentFolderId && item.name.toLocaleLowerCase('hu') === entry.name.toLocaleLowerCase('hu'));
    if (duplicate) { showToast('Ilyen nevű elem már létezik ebben a mappában.'); return; }
    const fullEntry = { ...entry, id: fmNewId(), createdAt: new Date().toISOString() };
    try {
        await fmSaveEntry(fullEntry);
        fmSelectedEntryId = fullEntry.id;
        await fmRender();
        fmRenderPreview(fullEntry);
        showToast('Létrehozva: ' + fullEntry.name);
    } catch (error) { showToast(error.message || 'Nem sikerült létrehozni az elemet.'); }
}

async function fmImportFiles(event) {
    const files = Array.from(event.target.files || []);
    let importedCount = 0;
    let skippedCount = 0;
    for (const file of files) {
        try {
            const isText = file.type.startsWith('text/') || /\.(txt|md|json|js|css|html|xml|csv)$/i.test(file.name);
            if (!isText && !fmDatabase) {
                skippedCount++;
                continue;
            }
            const content = isText ? await file.text() : file;
            const entry = { id: fmNewId(), name: file.name, type: 'file', mime: file.type || (isText ? 'text/plain' : 'application/octet-stream'), content, size: file.size, parentId: fmCurrentFolderId, createdAt: new Date().toISOString() };
            await fmSaveEntry(entry);
            importedCount++;
        } catch (error) { showToast('Nem sikerült importálni: ' + file.name); }
    }
    event.target.value = '';
    await fmRender();
    if (importedCount) showToast(importedCount + ' fájl importálva.');
    if (skippedCount) showToast('A nem szöveges fájlok importjához IndexedDB szükséges.');
}

async function fmRenameEntry(id) {
    const entry = fmEntries.find(item => item.id === id);
    if (!entry) return;
    if (FM_SYSTEM_FOLDER_IDS.has(entry.id)) { showToast('A TehOS rendszer mappái nem nevezhetők át.'); return; }
    const name = prompt('Új név:', entry.name);
    if (!name || !name.trim()) return;
    const cleanName = name.trim();
    if (!fmIsValidEntryName(cleanName)) { showToast('A név nem tartalmazhat / vagy \\ karaktert.'); return; }
    if (fmEntries.some(item => item.id !== id && item.parentId === entry.parentId && !item.deletedAt && item.name.toLowerCase() === cleanName.toLowerCase())) {
        showToast('Ilyen nevű elem már van ebben a mappában.');
        return;
    }
    entry.name = cleanName;
    entry.updatedAt = new Date().toISOString();
    try {
        await fmSaveEntry(entry);
        await fmRender();
        fmSelectEntry(id);
        showToast('Átnevezve: ' + entry.name);
    } catch (error) { showToast('Az átnevezés nem sikerült.'); }
}

function fmGetSubtreeIds(rootId) {
    const result = [];
    const visit = id => {
        result.push(id);
        fmEntries.filter(item => item.parentId === id).forEach(child => visit(child.id));
    };
    visit(rootId);
    return result;
}

async function fmDeleteSelected() {
    const entry = fmEntries.find(item => item.id === fmSelectedEntryId);
    if (!entry) { showToast('Előbb válassz ki egy elemet.'); return; }
    if (FM_SYSTEM_FOLDER_IDS.has(entry.id)) { showToast('A TehOS rendszer mappái nem törölhetők.'); return; }
    const ids = fmGetSubtreeIds(entry.id);
    if (fmTrashMode) {
        if (!confirm(`Véglegesen törlöd ezt: ${entry.name}?`)) return;
        for (const id of ids) await fmDeleteEntry(id);
        showToast('Elem véglegesen törölve.');
    } else {
        if (!confirm(`A Lomtárba helyezed ezt: ${entry.name}?`)) return;
        for (const id of ids) {
            const item = fmEntries.find(candidate => candidate.id === id);
            if (item) { item.deletedAt = new Date().toISOString(); await fmSaveEntry(item); }
        }
        showToast('Elem a Lomtárba helyezve.');
    }
    fmSelectedEntryId = null;
    await fmRender();
}

async function fmRestoreSelected() {
    if (!fmTrashMode) return;
    const entry = fmEntries.find(item => item.id === fmSelectedEntryId && item.deletedAt);
    if (!entry) { showToast('Válassz ki egy elemet a visszaállításhoz.'); return; }
    for (const id of fmGetSubtreeIds(entry.id)) {
        const item = fmEntries.find(candidate => candidate.id === id);
        if (item) { delete item.deletedAt; await fmSaveEntry(item); }
    }
    fmSelectedEntryId = null;
    await fmRender();
    showToast('Elem visszaállítva.');
}

async function fmCopySelected() {
    if (fmTrashMode) return;
    const source = fmEntries.find(item => item.id === fmSelectedEntryId && !item.deletedAt);
    if (!source) { showToast('Előbb válassz ki egy fájlt vagy mappát.'); return; }
    const subtree = fmGetSubtreeIds(source.id).map(id => fmEntries.find(item => item.id === id)).filter(Boolean);
    const idMap = new Map(subtree.map(item => [item.id, fmNewId()]));
    const rootName = 'Másolat - ' + source.name;
    if (fmEntries.some(item => !item.deletedAt && item.parentId === fmCurrentFolderId && item.name.toLowerCase() === rootName.toLowerCase())) {
        showToast('Már létezik ilyen nevű másolat ebben a mappában.');
        return;
    }
    for (const item of subtree) {
        const clone = {
            ...item,
            id: idMap.get(item.id),
            parentId: item.id === source.id ? fmCurrentFolderId : idMap.get(item.parentId),
            name: item.id === source.id ? rootName : item.name,
            createdAt: new Date().toISOString()
        };
        delete clone.deletedAt;
        await fmSaveEntry(clone);
    }
    await fmRender();
    showToast('Másolat létrehozva: ' + rootName);
}

async function fmMoveSelected() {
    if (fmTrashMode) return;
    const entry = fmEntries.find(item => item.id === fmSelectedEntryId && !item.deletedAt);
    if (!entry) { showToast('Előbb válassz ki egy fájlt vagy mappát.'); return; }
    if (FM_SYSTEM_FOLDER_IDS.has(entry.id)) { showToast('A TehOS rendszer mappái nem helyezhetők át.'); return; }
    const targetValue = document.getElementById('fmMoveTarget').value;
    if (!targetValue) { showToast('Válaszd ki az áthelyezés célmappáját.'); return; }
    const targetId = targetValue === '__root__' ? null : targetValue;
    if (targetId === entry.parentId) { showToast('Az elem már ebben a mappában van.'); return; }
    if (entry.type === 'folder' && targetId) {
        let parentId = targetId;
        while (parentId) {
            if (parentId === entry.id) { showToast('Egy mappát nem helyezhetsz át saját almappájába.'); return; }
            parentId = fmEntries.find(item => item.id === parentId)?.parentId || null;
        }
    }
    if (fmEntries.some(item => item.id !== entry.id && !item.deletedAt && item.parentId === targetId && item.name.toLowerCase() === entry.name.toLowerCase())) {
        showToast('A célmappában már van ilyen nevű elem.');
        return;
    }
    entry.parentId = targetId;
    await fmSaveEntry(entry);
    document.getElementById('fmMoveTarget').value = '';
    fmSelectedEntryId = null;
    await fmRender();
    showToast('Elem áthelyezve.');
}

async function fmToggleTrash(force) {
    fmTrashMode = typeof force === 'boolean' ? force : !fmTrashMode;
    fmCurrentFolderId = null;
    fmSelectedEntryId = null;
    await fmRender();
}

function fmDownloadEntry(entry) {
    const blob = entry.content instanceof Blob ? entry.content : new Blob([entry.content || ''], { type: entry.mime || 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = entry.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function openFileManager() {
    await fmEnsureInitialized();
    activatePanel('files');
    await fmRender();
    if (fmTrashMode) await fmToggleTrash(false);
}

async function openFileManagerRoot() {
    await fmEnsureInitialized();
    fmTrashMode = false;
    fmCurrentFolderId = null;
    fmSelectedEntryId = null;
    activatePanel('files');
    await fmRender();
}

async function openTrash() {
    await openFileManager();
    await fmToggleTrash(true);
}

window.addEventListener('DOMContentLoaded', () => {
    fmEnsureInitialized().catch(error => {
        console.error('TehOS fájlrendszer inicializálási hiba:', error);
        if (typeof showToast === 'function') showToast('A virtuális fájlrendszer nem indult el.');
    });
}, { once: true });
