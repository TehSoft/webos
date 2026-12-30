/* TehOS WE 1.4 – portable backup and restore. */
const TEHOS_BACKUP_FORMAT = 'tehos-we-backup';
const TEHOS_BACKUP_FORMAT_VERSION = 1;
const TEHOS_BACKUP_STORAGE_KEYS = [
    'modern_xp_note',
    'modern_xp_focus_sessions',
    'tehos_desktop_icon_layout_v1',
    'tehos_window_preferences_v1',
    'tehos_system_settings_v1',
    'tehos_system_volume',
    'tehos_notifications_v1',
    'tehos_notes_pro_v1',
    'tehos_error_log_v1',
    'tehos_session_restore_enabled_v1',
    'tehos_workspace_session_v1'
];

function setBackupStatus(message) {
    const status = document.getElementById('backupStatus');
    if (status) status.textContent = message;
}

function openBackupCenter() {
    activatePanel('backup');
    const toggle = document.getElementById('sessionRestoreToggle');
    if (toggle) toggle.checked = isSessionRestoreEnabled();
    refreshBackupInfo();
}

async function refreshBackupInfo() {
    const fileCount = document.getElementById('backupFileCount');
    const details = document.getElementById('backupDetails');
    try {
        await fmEnsureInitialized();
        const entries = await fmGetAllEntries();
        const visibleCount = entries.filter(entry => !entry.deletedAt).length;
        if (fileCount) fileCount.textContent = `${visibleCount} elem (${entries.length} a Lomtárral együtt)`;
        if (details) details.textContent = `Tárolás: ${fmStorageMode}. A mentés készítése csak olvassa a helyi adatokat; semmi nem kerül feltöltésre.`;
    } catch (error) {
        if (fileCount) fileCount.textContent = 'Nem elérhető';
        if (details) details.textContent = 'A virtuális tárhely nem olvasható, ezért teljes mentés most nem készíthető.';
    }
}

function readTehOSManagedStorage() {
    const result = {};
    for (const key of TEHOS_BACKUP_STORAGE_KEYS) {
        const value = localStorage.getItem(key);
        if (value !== null) result[key] = value;
    }
    return result;
}

function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    const chunkSize = 0x8000;
    let binary = '';
    for (let offset = 0; offset < bytes.length; offset += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + chunkSize, bytes.length)));
    }
    return btoa(binary);
}

function base64ToBlob(base64, mime) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return new Blob([bytes], { type: mime || 'application/octet-stream' });
}

async function serializeBackupEntry(entry) {
    const copy = { ...entry };
    if (entry.content instanceof Blob) {
        copy.content = {
            type: 'tehos-blob',
            mime: entry.content.type || entry.mime || 'application/octet-stream',
            base64: arrayBufferToBase64(await entry.content.arrayBuffer())
        };
    }
    return copy;
}

async function exportTehOSBackup() {
    const button = document.getElementById('backupExportButton');
    if (button) button.disabled = true;
    setBackupStatus('Mentés készül…');
    try {
        await fmEnsureInitialized();
        const entries = await fmGetAllEntries();
        const serializedEntries = [];
        for (const entry of entries) serializedEntries.push(await serializeBackupEntry(entry));
        const backup = {
            format: TEHOS_BACKUP_FORMAT,
            formatVersion: TEHOS_BACKUP_FORMAT_VERSION,
            appVersion: '1.4.0',
            createdAt: new Date().toISOString(),
            storage: readTehOSManagedStorage(),
            virtualFiles: {
                database: 'tehos-virtual-files-v1',
                rootPath: '/',
                entries: serializedEntries
            }
        };
        const json = JSON.stringify(backup, null, 2);
        const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `tehos-we-backup-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);
        setBackupStatus(`Mentés elkészült · ${serializedEntries.length} fájlrendszerelem`);
        showToast('A TehOS teljes mentése elkészült.');
    } catch (error) {
        console.error('TehOS backup export error:', error);
        setBackupStatus('A mentés nem sikerült');
        showToast(error?.message || 'Nem sikerült elkészíteni a mentést.');
    } finally {
        if (button) button.disabled = false;
        await refreshBackupInfo();
    }
}

function validateBackupHeader(backup) {
    if (!backup || typeof backup !== 'object' || Array.isArray(backup)) throw new Error('A fájl nem érvényes TehOS-mentés.');
    if (backup.format !== TEHOS_BACKUP_FORMAT || backup.formatVersion !== TEHOS_BACKUP_FORMAT_VERSION) {
        throw new Error('A mentés formátuma nem támogatott.');
    }
    if (!backup.storage || typeof backup.storage !== 'object' || Array.isArray(backup.storage)) throw new Error('Hiányzik a mentett rendszerbeállítások blokk.');
    if (!backup.virtualFiles || !Array.isArray(backup.virtualFiles.entries)) throw new Error('Hiányzik a virtuális fájlrendszer mentése.');
    if (backup.virtualFiles.entries.length > 20000) throw new Error('A mentés túl sok fájlrendszerelemet tartalmaz.');
    for (const key of Object.keys(backup.storage)) {
        if (!TEHOS_BACKUP_STORAGE_KEYS.includes(key) || typeof backup.storage[key] !== 'string') {
            throw new Error('A mentés ismeretlen vagy hibás rendszeradatot tartalmaz.');
        }
    }
}

function deserializeBackupEntries(serializedEntries) {
    const ids = new Set();
    const entries = serializedEntries.map(item => {
        if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('A mentés hibás fájlbejegyzést tartalmaz.');
        if (typeof item.id !== 'string' || !item.id || item.id.length > 180 || ids.has(item.id)) throw new Error('A mentésben hibás vagy ismétlődő fájlazonosító található.');
        if (typeof item.name !== 'string' || !item.name.trim() || item.name.length > 255) throw new Error('A mentésben érvénytelen fájlnév található.');
        if (!['file', 'folder'].includes(item.type)) throw new Error('A mentés ismeretlen fájltípust tartalmaz.');
        ids.add(item.id);
        const entry = {
            id: item.id,
            name: item.name,
            type: item.type,
            parentId: item.parentId == null ? null : String(item.parentId),
            createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString()
        };
        if (typeof item.mime === 'string') entry.mime = item.mime.slice(0, 180);
        if (typeof item.updatedAt === 'string') entry.updatedAt = item.updatedAt;
        if (typeof item.deletedAt === 'string') entry.deletedAt = item.deletedAt;
        if (Number.isFinite(Number(item.size))) entry.size = Math.max(0, Number(item.size));
        if (item.type === 'file') {
            if (typeof item.content === 'string' || item.content == null) entry.content = item.content || '';
            else if (item.content?.type === 'tehos-blob' && typeof item.content.base64 === 'string') {
                entry.content = base64ToBlob(item.content.base64, item.content.mime);
            } else {
                throw new Error(`A(z) „${item.name}” fájl tartalma nem olvasható.`);
            }
        }
        return entry;
    });

    const byId = new Map(entries.map(entry => [entry.id, entry]));
    const siblingNames = new Map();
    for (const entry of entries) {
        if (entry.parentId !== null) {
            const parent = byId.get(entry.parentId);
            if (!parent || parent.type !== 'folder') throw new Error(`A(z) „${entry.name}” elem mappahivatkozása hibás.`);
        }
        if (!entry.deletedAt) {
            const parentKey = entry.parentId || '__root__';
            if (!siblingNames.has(parentKey)) siblingNames.set(parentKey, new Set());
            const nameKey = entry.name.toLocaleLowerCase('hu');
            if (siblingNames.get(parentKey).has(nameKey)) throw new Error(`A mentésben névütközés van: „${entry.name}”.`);
            siblingNames.get(parentKey).add(nameKey);
        }
    }
    const checked = new Set();
    for (const entry of entries) {
        let parentId = entry.parentId;
        const path = new Set([entry.id]);
        while (parentId !== null && !checked.has(parentId)) {
            if (path.has(parentId)) throw new Error('A mentés mappastruktúrája körkörös hivatkozást tartalmaz.');
            path.add(parentId);
            parentId = byId.get(parentId)?.parentId ?? null;
        }
        path.forEach(id => checked.add(id));
    }
    return entries;
}

function replaceTehOSManagedStorage(values) {
    const before = {};
    for (const key of TEHOS_BACKUP_STORAGE_KEYS) {
        const current = localStorage.getItem(key);
        if (current !== null) before[key] = current;
    }
    try {
        for (const key of TEHOS_BACKUP_STORAGE_KEYS) localStorage.removeItem(key);
        for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
    } catch (error) {
        for (const key of TEHOS_BACKUP_STORAGE_KEYS) localStorage.removeItem(key);
        for (const [key, value] of Object.entries(before)) localStorage.setItem(key, value);
        throw new Error('A böngésző helyi tárhelye nem engedte a visszaállítást.');
    }
}

async function replaceVirtualFileEntries(entries) {
    if (fmDatabase) {
        await new Promise((resolve, reject) => {
            const transaction = fmDatabase.transaction(FM_STORE_NAME, 'readwrite');
            const store = transaction.objectStore(FM_STORE_NAME);
            transaction.oncomplete = resolve;
            transaction.onerror = () => reject(transaction.error || new Error('A fájlok visszaállítása nem sikerült.'));
            transaction.onabort = () => reject(transaction.error || new Error('A fájlrendszer-visszaállítás megszakadt.'));
            store.clear();
            entries.forEach(entry => store.put(entry));
        });
        fmEntries = entries;
        try { localStorage.removeItem(FM_FALLBACK_KEY); } catch (error) { /* IndexedDB remains the active source of truth. */ }
        return;
    }
    if (entries.some(entry => entry.content instanceof Blob)) {
        throw new Error('Ebben a böngészőben nem érhető el az IndexedDB, ezért a bináris fájlok nem állíthatók vissza.');
    }
    fmWriteFallback(entries);
    if (fmFallbackStorageUnavailable) throw new Error('A böngésző helyi tárhelye nem írható, a fájlok nem állíthatók vissza tartósan.');
    fmEntries = entries;
}

async function importTehOSBackupFile(file) {
    if (!file) return;
    setBackupStatus('Mentés ellenőrzése…');
    try {
        const backup = JSON.parse(await file.text());
        validateBackupHeader(backup);
        const entries = deserializeBackupEntries(backup.virtualFiles.entries);
        await fmEnsureInitialized();
        if (!confirm(`Visszaállítod a ${new Date(backup.createdAt || Date.now()).toLocaleString('hu-HU')} dátumú mentést?\n\nA művelet lecseréli a jelenlegi beállításokat, jegyzeteket és a virtuális fájlrendszert.`)) {
            setBackupStatus('Visszaállítás megszakítva');
            return;
        }
        const previousStorage = readTehOSManagedStorage();
        try {
            replaceTehOSManagedStorage(backup.storage);
            await replaceVirtualFileEntries(entries);
        } catch (error) {
            try { replaceTehOSManagedStorage(previousStorage); } catch (rollbackError) { console.error('TehOS storage rollback error:', rollbackError); }
            throw error;
        }
        setBackupStatus('Visszaállítás kész · újraindítás…');
        showToast('A mentés visszaállt. A TehOS újratöltődik.');
        window.setTimeout(() => window.location.reload(), 900);
    } catch (error) {
        console.error('TehOS backup import error:', error);
        setBackupStatus('A visszaállítás nem sikerült');
        showToast(error?.message || 'Nem sikerült visszaállítani a mentést.');
    }
}

window.addEventListener('DOMContentLoaded', () => {
    const input = document.getElementById('backupImportInput');
    if (input) input.addEventListener('change', async event => {
        const file = event.target.files?.[0];
        event.target.value = '';
        await importTehOSBackupFile(file);
    });
    const toggle = document.getElementById('sessionRestoreToggle');
    if (toggle) toggle.checked = isSessionRestoreEnabled();
    refreshBackupInfo();
}, { once: true });
