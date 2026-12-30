function updateClock() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    document.getElementById('ambientTime').textContent = hours + ':' + minutes;

    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('ambientDate').textContent = now.toLocaleDateString('hu-HU', options);
}
setInterval(updateClock, 1000);
updateClock();

function safeStorageGet(key, fallback = '') {
    try {
        const value = localStorage.getItem(key);
        return value === null ? fallback : value;
    } catch (error) {
        return fallback;
    }
}

function safeStorageSet(key, value) {
    try {
        localStorage.setItem(key, String(value));
        return true;
    } catch (error) {
        return false;
    }
}

let toastSequence = 0;
function showToast(msg, options = {}) {
    const message = String(msg);
    if (options.notification !== false && typeof addNotification === 'function') addNotification(message);
    if (typeof isDoNotDisturbEnabled === 'function' && isDoNotDisturbEnabled()) return;

    const stack = document.getElementById('toastStack');
    if (!stack) return;
    const toast = document.createElement('div');
    toast.className = 'toast-msg';
    toast.dataset.toastId = String(++toastSequence);
    toast.textContent = message;
    stack.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));

    // Keep a useful stack without allowing notifications to cover the whole screen.
    while (stack.children.length > 6) stack.firstElementChild.remove();
    window.setTimeout(() => {
        toast.classList.remove('show');
        window.setTimeout(() => toast.remove(), 280);
    }, 3200);
}

const notepadArea = document.getElementById('notepadArea');
const fsQuickNote = document.getElementById('fsQuickNote');
const savedNote = safeStorageGet('modern_xp_note', '');
notepadArea.value = savedNote;
fsQuickNote.value = savedNote;

notepadArea.addEventListener('input', () => {
    safeStorageSet('modern_xp_note', notepadArea.value);
    fsQuickNote.value = notepadArea.value;
});

fsQuickNote.addEventListener('input', () => {
    safeStorageSet('modern_xp_note', fsQuickNote.value);
    notepadArea.value = fsQuickNote.value;
});


const DESKTOP_LAYOUT_KEY = 'tehos_desktop_icon_layout_v1';
let desktopIconDrag = null;
function readDesktopIconLayout() {
    try {
        const value = JSON.parse(safeStorageGet(DESKTOP_LAYOUT_KEY, '{}'));
        return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    } catch (error) { return {}; }
}
function saveDesktopIconLayout() {
    const layout = {};
    document.querySelectorAll('.desktop-icon[data-icon-id]').forEach((icon, index) => {
        const rect = icon.getBoundingClientRect();
        const parent = icon.parentElement.getBoundingClientRect();
        layout[icon.dataset.iconId] = {
            left: Math.max(0, Math.round(rect.left - parent.left)),
            top: Math.max(0, Math.round(rect.top - parent.top))
        };
    });
    safeStorageSet(DESKTOP_LAYOUT_KEY, JSON.stringify(layout));
}
function placeDesktopIcons() {
    const grid = document.getElementById('desktopIconsGrid');
    if (!grid) return;
    const layout = readDesktopIconLayout();
    const icons = Array.from(grid.querySelectorAll('.desktop-icon'));
    const rowsPerColumn = Math.max(4, Math.floor(grid.clientHeight / 108));
    icons.forEach((icon, index) => {
        const saved = layout[icon.dataset.iconId];
        const defaultLeft = Math.floor(index / rowsPerColumn) * 108;
        const defaultTop = (index % rowsPerColumn) * 104;
        const left = Number.isFinite(saved?.left) ? saved.left : defaultLeft;
        const top = Number.isFinite(saved?.top) ? saved.top : defaultTop;
        icon.style.left = Math.max(0, Math.min(left, Math.max(0, grid.clientWidth - icon.offsetWidth))) + 'px';
        icon.style.top = Math.max(0, Math.min(top, Math.max(0, grid.clientHeight - icon.offsetHeight))) + 'px';
    });
}
function resetDesktopIconPositions() {
    safeStorageSet(DESKTOP_LAYOUT_KEY, '{}');
    placeDesktopIcons();
    showToast('Az asztali ikonok elrendezése visszaállítva.');
}
function activateDesktopIcon(icon) {
    if (icon.dataset.dragged === 'true') return;
    switch (icon.dataset.action) {
        case 'computer':
            if (typeof openMyComputer === 'function') openMyComputer();
            else activatePanel('myComputer');
            break;
        case 'terminal': openTerminal(); break;
        case 'trash': openTrash(); break;
    }
}
function bindDesktopIcon(icon, grid) {
    if (!icon || icon.dataset.dragBound === 'true') return;
    icon.dataset.dragBound = 'true';
    icon.addEventListener('click', () => {
        if (icon.dataset.action === 'desktop-file') {
            grid.querySelectorAll('.desktop-icon.selected').forEach(item => item.classList.remove('selected'));
            icon.classList.add('selected');
            return;
        }
        activateDesktopIcon(icon);
    });
    icon.addEventListener('dblclick', () => {
        if (icon.dataset.action === 'desktop-file' && typeof openDesktopEntry === 'function') {
            openDesktopEntry(icon.dataset.entryId);
        }
    });
    icon.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            if (icon.dataset.action === 'desktop-file' && typeof openDesktopEntry === 'function') openDesktopEntry(icon.dataset.entryId);
            else activateDesktopIcon(icon);
        }
    });
    icon.addEventListener('pointerdown', event => {
        if (event.button !== 0 || event.target.closest('button')) return;
        const rect = icon.getBoundingClientRect();
        const gridRect = grid.getBoundingClientRect();
        desktopIconDrag = {
            icon, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY,
            left: rect.left - gridRect.left, top: rect.top - gridRect.top, moved: false
        };
        if (icon.setPointerCapture) icon.setPointerCapture(event.pointerId);
    });
    icon.addEventListener('pointermove', event => {
        if (!desktopIconDrag || desktopIconDrag.icon !== icon || desktopIconDrag.pointerId !== event.pointerId) return;
        const dx = event.clientX - desktopIconDrag.startX;
        const dy = event.clientY - desktopIconDrag.startY;
        if (!desktopIconDrag.moved && Math.hypot(dx, dy) < 5) return;
        desktopIconDrag.moved = true;
        const maxLeft = Math.max(0, grid.clientWidth - icon.offsetWidth);
        const maxTop = Math.max(0, grid.clientHeight - icon.offsetHeight);
        icon.style.left = Math.max(0, Math.min(maxLeft, desktopIconDrag.left + dx)) + 'px';
        icon.style.top = Math.max(0, Math.min(maxTop, desktopIconDrag.top + dy)) + 'px';
        event.preventDefault();
    });
    const finishDrag = event => {
        if (!desktopIconDrag || desktopIconDrag.icon !== icon || desktopIconDrag.pointerId !== event.pointerId) return;
        const moved = desktopIconDrag.moved;
        desktopIconDrag = null;
        if (moved) {
            icon.dataset.dragged = 'true';
            saveDesktopIconLayout();
            window.setTimeout(() => { delete icon.dataset.dragged; }, 100);
        }
    };
    icon.addEventListener('pointerup', finishDrag);
    icon.addEventListener('pointercancel', finishDrag);
}
function registerDesktopIcon(icon) {
    const grid = document.getElementById('desktopIconsGrid');
    if (!grid || !icon) return;
    bindDesktopIcon(icon, grid);
    placeDesktopIcons();
}
function initDesktopIcons() {
    const grid = document.getElementById('desktopIconsGrid');
    if (!grid) return;
    grid.querySelectorAll('.desktop-icon').forEach(icon => bindDesktopIcon(icon, grid));
    placeDesktopIcons();
    window.addEventListener('resize', placeDesktopIcons);
}

function toggleStartMenu() {
    const fsStart = document.getElementById('fullscreenStart');
    const btn = document.getElementById('startBtn');
    const search = document.getElementById('fsSearch');
    const isOpen = fsStart.classList.contains('open');

    if (isOpen) {
        closeStartMenu();
    } else {
        fsStart.classList.add('open');
        btn.classList.add('open');
        search.value = '';
        filterFsApps();
        setTimeout(() => search.focus(), 50);
    }
}

function closeStartMenu() {
    document.getElementById('fullscreenStart').classList.remove('open');
    document.getElementById('startBtn').classList.remove('open');
}

function filterFsApps() {
    const query = document.getElementById('fsSearch').value.toLowerCase().trim();
    document.querySelectorAll('.fs-app-card').forEach(card => {
        const terms = card.dataset.search || '';
        card.style.display = terms.includes(query) ? 'flex' : 'none';
    });
}

function handleFsSearchEnter(e) {
    if (e.key === 'Enter') {
        const q = document.getElementById('fsSearch').value.trim();
        if (q) {
            openEmbed('Google - ' + q, 'https://www.google.com/search?igu=1&q=' + encodeURIComponent(q));
            closeStartMenu();
        }
    }
}

const TEHOS_COMMANDS = [
    { label: 'Beállítások', detail: 'Rendszer és megjelenés', icon: '⚙️', run: () => activatePanel('settings') },
    { label: 'Fájlkezelő', detail: 'Gyökérkönyvtár (/)', icon: '📁', run: () => openFileManager() },
    { label: 'Backup Center', detail: 'Teljes mentés és visszaállítás', icon: '🛟', run: () => openBackupCenter() },
    { label: 'Notes Pro', detail: 'Helyi jegyzetek', icon: '🗒️', run: () => openNotesPro() },
    { label: 'Feladatkezelő', detail: 'Megnyitott TehOS-ablakok', icon: '📊', run: () => openTaskManager() },
    { label: 'Error Logger', detail: 'JavaScript-hibanapló', icon: '🧾', run: () => openErrorLogger() },
    { label: 'Számológép', detail: 'Gyors számítások', icon: '🧮', run: () => activatePanel('calculator') },
    { label: 'Terminál', detail: 'TehOS parancssor', icon: '⌨️', run: () => openTerminal() },
    { label: 'TehScript IDE', detail: 'Beépített programnyelv', icon: '⚡', run: () => openTehScript() },
    { label: 'Neon Paint', detail: 'Rajzstúdió', icon: '🖌️', run: () => openPaintPanel() },
    { label: 'Fókusz időzítő', detail: 'Pomodoro munkamenetek', icon: '⏱️', run: () => activatePanel('focus') },
    { label: 'Zenelejátszó', detail: 'Helyi hangfájlok', icon: '🎵', run: () => activatePanel('music') },
    { label: 'Neon Snake', detail: 'Beépített játék', icon: '🐍', run: () => openSnakePanel() },
    { label: 'Sajátgép', detail: 'Fájlrendszer tárhelyadatai', icon: '💻', run: () => openMyComputer() },
    { label: 'Értesítések és gyorsbeállítások', detail: 'Gyorspanel megnyitása', icon: '☷', run: () => toggleQuickPanel(true) },
    { label: 'Teljes képernyő', detail: 'Teljes képernyős mód kapcsolása', icon: '⛶', run: () => toggleFullscreen() },
    { label: 'Képernyő zárolása', detail: 'TehOS zárolása', icon: '🔒', run: () => lockSystem() }
];
let filteredTehOSCommands = [];
let activeCommandIndex = 0;

function renderCommandPalette() {
    const input = document.getElementById('commandPaletteInput');
    const results = document.getElementById('commandPaletteResults');
    if (!input || !results) return;
    const query = input.value.trim().toLocaleLowerCase('hu');
    filteredTehOSCommands = TEHOS_COMMANDS.filter(command => `${command.label} ${command.detail}`.toLocaleLowerCase('hu').includes(query));
    activeCommandIndex = Math.min(activeCommandIndex, Math.max(0, filteredTehOSCommands.length - 1));
    results.replaceChildren();
    if (!filteredTehOSCommands.length) {
        const empty = document.createElement('div'); empty.className = 'command-empty'; empty.textContent = 'Nincs találat.'; results.appendChild(empty); return;
    }
    filteredTehOSCommands.forEach((command, index) => {
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'command-result'; button.setAttribute('role', 'option');
        button.setAttribute('aria-selected', String(index === activeCommandIndex));
        const icon = document.createElement('span'); icon.className = 'command-result-icon'; icon.textContent = command.icon;
        const copy = document.createElement('span'); copy.className = 'command-result-copy';
        const title = document.createElement('strong'); title.textContent = command.label;
        const detail = document.createElement('small'); detail.textContent = command.detail;
        copy.append(title, detail); button.append(icon, copy);
        button.addEventListener('mouseenter', () => { activeCommandIndex = index; updateCommandPaletteSelection(); });
        button.addEventListener('click', () => executeTehOSCommand(index));
        results.appendChild(button);
    });
}

function updateCommandPaletteSelection() {
    const results = document.getElementById('commandPaletteResults');
    if (!results) return;
    results.querySelectorAll('.command-result').forEach((button, index) => {
        button.setAttribute('aria-selected', String(index === activeCommandIndex));
    });
    results.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
}

function executeTehOSCommand(index = activeCommandIndex) {
    const command = filteredTehOSCommands[index];
    if (!command) return;
    closeCommandPalette();
    try {
        const result = command.run();
        if (result && typeof result.catch === 'function') {
            result.catch(error => { console.error('TehOS command error:', error); showToast('A parancs végrehajtása nem sikerült.'); });
        }
    } catch (error) {
        console.error('TehOS command error:', error);
        showToast('A parancs végrehajtása nem sikerült.');
    }
}

function handleCommandPaletteKeydown(event) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const direction = event.key === 'ArrowDown' ? 1 : -1;
        activeCommandIndex = filteredTehOSCommands.length ? (activeCommandIndex + direction + filteredTehOSCommands.length) % filteredTehOSCommands.length : 0;
        updateCommandPaletteSelection();
    } else if (event.key === 'Enter') {
        event.preventDefault(); executeTehOSCommand();
    } else if (event.key === 'Escape') {
        event.preventDefault(); closeCommandPalette();
    }
}

function toggleCommandPalette(force) {
    const palette = document.getElementById('commandPalette');
    const input = document.getElementById('commandPaletteInput');
    if (!palette) return;
    const shouldOpen = typeof force === 'boolean' ? force : !palette.classList.contains('open');
    palette.classList.toggle('open', shouldOpen);
    palette.setAttribute('aria-hidden', String(!shouldOpen));
    if (shouldOpen) {
        closeStartMenu();
        if (typeof toggleQuickPanel === 'function') toggleQuickPanel(false);
        input.value = ''; activeCommandIndex = 0; renderCommandPalette();
        window.setTimeout(() => input.focus(), 20);
    }
}

function closeCommandPalette() {
    const palette = document.getElementById('commandPalette');
    if (!palette) return;
    palette.classList.remove('open'); palette.setAttribute('aria-hidden', 'true');
}

let activePanelName = null;
let windowOpenOrder = [];

// Remember each app window's maximized preference across minimize, close and reload.
const WINDOW_PREFERENCES_KEY = 'tehos_window_preferences_v1';
function readWindowPreferences() {
    try {
        const value = JSON.parse(safeStorageGet(WINDOW_PREFERENCES_KEY, '{}'));
        return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    } catch (error) {
        return {};
    }
}
function shouldRestoreMaximized(name) {
    return readWindowPreferences()[name]?.maximized === true;
}
function rememberMaximizedState(name, maximized) {
    if (!name) return;
    const preferences = readWindowPreferences();
    preferences[name] = { ...(preferences[name] || {}), maximized: Boolean(maximized) };
    safeStorageSet(WINDOW_PREFERENCES_KEY, JSON.stringify(preferences));
}

const panelDetails = {
    backup: { icon: '🛟', title: 'Backup Center' },
    myComputer: { icon: '💻', title: 'Sajátgép' },
    notepad: { icon: '📝', title: 'Jegyzettömb' },
    snake: { icon: '🐍', title: 'Neon Snake' },
    focus: { icon: '⏱️', title: 'Fókusz időzítő' },
    embed: { icon: '🌐', title: 'Web' },
    music: { icon: '🎵', title: 'Zenelejátszó' },
    terminal: { icon: '⌨️', title: 'Terminál' },
    tehscript: { icon: '⚡', title: 'TehScript IDE' },
    calculator: { icon: '🧮', title: 'Számológép' },
    paint: { icon: '🖌️', title: 'Neon Paint' },
    settings: { icon: '⚙️', title: 'Beállítások' },
    files: { icon: '📁', title: 'Fájlkezelő' },
    taskmanager: { icon: '📊', title: 'Feladatkezelő' },
    notes: { icon: '🗒️', title: 'Notes Pro' },
    logger: { icon: '🧾', title: 'Error Logger' },
    webdashers: { icon: '🕹️', title: 'Web Dashers' }
};

const SESSION_RESTORE_ENABLED_KEY = 'tehos_session_restore_enabled_v1';
const WORKSPACE_SESSION_KEY = 'tehos_workspace_session_v1';
const SESSION_RESTORE_EXCLUDED = new Set(['backup', 'taskmanager', 'logger', 'embed', 'webdashers']);
let workspaceSessionTimer = null;
let isRestoringWorkspace = false;

function isSessionRestoreEnabled() {
    return safeStorageGet(SESSION_RESTORE_ENABLED_KEY, 'false') === 'true';
}

function setSessionRestoreEnabled(enabled) {
    const active = Boolean(enabled);
    safeStorageSet(SESSION_RESTORE_ENABLED_KEY, active ? 'true' : 'false');
    if (active) persistWorkspaceSession();
    showToast(active ? 'A munkamenet visszaállítása bekapcsolva.' : 'A munkamenet visszaállítása kikapcsolva.');
}

function saveWorkspaceSessionNow() {
    if (isRestoringWorkspace || !isSessionRestoreEnabled()) return;
    if (workspaceSessionTimer) clearTimeout(workspaceSessionTimer);
    workspaceSessionTimer = null;
    const stage = document.getElementById('mainStage');
    const stageRect = stage?.getBoundingClientRect();
    const windows = getOpenPanels().filter(panel => {
        const name = panel.id.replace(/^panel-/, '');
        return panelDetails[name] && !SESSION_RESTORE_EXCLUDED.has(name);
    }).map(panel => {
        const name = panel.id.replace(/^panel-/, '');
        const rect = panel.getBoundingClientRect();
        return {
            name,
            minimized: panel.classList.contains('minimized'),
            maximized: panel.classList.contains('maximized'),
            bounds: panel.classList.contains('maximized') || panel.classList.contains('snapped') ? null : {
                left: Math.round(rect.left - (stageRect?.left || 0)),
                top: Math.round(rect.top - (stageRect?.top || 0)),
                width: Math.round(rect.width),
                height: Math.round(rect.height)
            }
        };
    });
    safeStorageSet(WORKSPACE_SESSION_KEY, JSON.stringify({ savedAt: new Date().toISOString(), active: activePanelName, windows }));
}

function persistWorkspaceSession() {
    if (isRestoringWorkspace || !isSessionRestoreEnabled()) return;
    if (workspaceSessionTimer) clearTimeout(workspaceSessionTimer);
    workspaceSessionTimer = window.setTimeout(saveWorkspaceSessionNow, 90);
}

async function restoreWorkspaceSession() {
    if (!isSessionRestoreEnabled()) return;
    let saved;
    try { saved = JSON.parse(safeStorageGet(WORKSPACE_SESSION_KEY, 'null')); }
    catch (error) { return; }
    if (!saved || !Array.isArray(saved.windows)) return;
    const windows = saved.windows.filter(item => item && typeof item.name === 'string' && panelDetails[item.name] &&
        !SESSION_RESTORE_EXCLUDED.has(item.name) && panelElement(item.name));
    if (!windows.length) return;

    isRestoringWorkspace = true;
    try {
        if (windows.some(item => item.name === 'files' || item.name === 'myComputer') && typeof fmEnsureInitialized === 'function') {
            await fmEnsureInitialized();
        }
        for (const item of windows) {
            if (item.name === 'files' && typeof openFileManager === 'function') await openFileManager();
            else if (item.name === 'myComputer' && typeof openMyComputer === 'function') await openMyComputer();
            else activatePanel(item.name);

            const panel = panelElement(item.name);
            if (!panel) continue;
            if (item.maximized) {
                clearPanelGeometry(panel);
                panel.classList.add('maximized');
                rememberMaximizedState(item.name, true);
            } else {
                panel.classList.remove('maximized', 'snapped');
                rememberMaximizedState(item.name, false);
                const bounds = item.bounds;
                if (bounds && [bounds.left, bounds.top, bounds.width, bounds.height].every(Number.isFinite)) {
                    const maxWidth = Math.max(320, window.innerWidth - 64);
                    const maxHeight = Math.max(220, window.innerHeight - 24);
                    panel.style.transform = 'none';
                    panel.style.left = `${Math.max(0, Math.min(bounds.left, window.innerWidth - 64))}px`;
                    panel.style.top = `${Math.max(0, Math.min(bounds.top, window.innerHeight - 48))}px`;
                    panel.style.width = `${Math.max(320, Math.min(bounds.width, maxWidth))}px`;
                    panel.style.height = `${Math.max(220, Math.min(bounds.height, maxHeight))}px`;
                }
            }
            panel.classList.toggle('minimized', Boolean(item.minimized));
        }
        const preferred = windows.find(item => item.name === saved.active && !item.minimized);
        const lastVisible = windows.slice().reverse().find(item => !item.minimized);
        const target = preferred || lastVisible;
        if (target) focusPanel(target.name);
        else updateDesktopState();
    } catch (error) {
        console.warn('TehOS session restore failed:', error);
        showToast('Az előző munkamenet nem állítható vissza teljesen.');
    } finally {
        isRestoringWorkspace = false;
        persistWorkspaceSession();
    }
}

function panelElement(name) {
    return document.getElementById('panel-' + name);
}

function getOpenPanels() {
    return Array.from(document.querySelectorAll('.content-panel')).filter(panel => panel.classList.contains('active'));
}

function getVisiblePanels() {
    return getOpenPanels().filter(panel => !panel.classList.contains('minimized'));
}

function getPanelTitle(name) {
    if (name === 'embed') return document.getElementById('embedTitle').textContent.replace(/^🌐\s*/, '') || 'Web';
    return panelDetails[name]?.title || name;
}

function refreshTaskbar() {
    const list = document.getElementById('runningWindows');
    list.replaceChildren();
    const panels = getOpenPanels();
    panels.forEach(panel => {
        const name = panel.id.replace('panel-', '');
        const details = panelDetails[name] || { icon: '▣', title: name };
        const button = document.createElement('button');
        const isFocused = name === activePanelName && !panel.classList.contains('minimized');
        button.type = 'button';
        button.className = 'running-window-btn' + (isFocused ? ' focused' : '') + (panel.classList.contains('minimized') ? ' minimized' : '');
        button.title = getPanelTitle(name) + (panel.classList.contains('minimized') ? ' · kis méret' : '');
        button.setAttribute('aria-label', button.title);
        button.textContent = details.icon;
        button.addEventListener('click', () => toggleTaskbarWindow(name));
        if (!panel.classList.contains('minimized')) {
            const dot = document.createElement('span');
            dot.className = 'running-dot';
            button.appendChild(dot);
        }
        list.appendChild(button);
    });
}

function updateDesktopState() {
    const hasVisible = getVisiblePanels().length > 0;
    document.getElementById('desktopLayer').classList.toggle('hidden', hasVisible);
    document.getElementById('desktopClock').classList.toggle('hidden', hasVisible);
    const focusedPanel = activePanelName ? panelElement(activePanelName) : null;
    const hasFocused = !!focusedPanel && focusedPanel.classList.contains('active') && !focusedPanel.classList.contains('minimized');
    document.getElementById('windowControls').classList.toggle('visible', hasFocused);
    setMaximizeButtonState(hasFocused && focusedPanel.classList.contains('maximized'));
    refreshTaskbar();
}

function focusPanel(name) {
    const panel = panelElement(name);
    if (!panel || !panel.classList.contains('active')) return;
    if (panel.classList.contains('minimized')) panel.classList.remove('minimized');
    document.querySelectorAll('.content-panel').forEach(item => item.classList.remove('focused'));
    panel.classList.add('focused');
    activePanelName = name;
    windowOpenOrder = windowOpenOrder.filter(item => item !== name);
    windowOpenOrder.push(name);
    updateDesktopState();
    persistWorkspaceSession();
}

function activatePanel(name) {
    closeStartMenu();
    const panel = panelElement(name);
    if (!panel) return;
    const alreadyOpen = panel.classList.contains('active');
    const visibleCount = getVisiblePanels().length;
    if (!alreadyOpen) {
        const offset = Math.min(visibleCount, 5) * 24;
        clearPanelGeometry(panel);
        panel.style.left = `calc(50% + ${offset}px)`;
        panel.style.top = `calc(50% + ${offset}px)`;
        panel.style.transform = 'translate(-50%, -50%)';
        panel.classList.remove('maximized', 'minimized', 'snapped');
        panel.style.width = '';
        panel.style.height = '';
        panel.style.maxHeight = '';
        if (shouldRestoreMaximized(name)) panel.classList.add('maximized');
        panel.classList.add('active');
    } else {
        panel.classList.remove('minimized');
    }
    focusPanel(name);
}

function toggleTaskbarWindow(name) {
    const panel = panelElement(name);
    if (!panel || !panel.classList.contains('active')) return;
    if (name === activePanelName && !panel.classList.contains('minimized')) {
        minimizePanel();
    } else {
        focusPanel(name);
    }
}

function openEmbed(title, url) {
    activatePanel('embed');
    document.getElementById('embedTitle').textContent = '🌐 ' + title;
    document.getElementById('embedUrlInput').value = url;
    document.getElementById('embedFrame').src = url;
    refreshTaskbar();
}

const WEB_DASHERS_URL = 'https://tehsoft.github.io/web-dashers/';
function openWebDashers() {
    activatePanel('webdashers');
    const frame = document.getElementById('webDashersFrame');
    if (frame && frame.dataset.loaded !== 'true') {
        frame.src = WEB_DASHERS_URL;
        frame.dataset.loaded = 'true';
    }
}
function reloadWebDashers() {
    const frame = document.getElementById('webDashersFrame');
    if (!frame) return;
    frame.src = WEB_DASHERS_URL;
    frame.dataset.loaded = 'true';
}
function openWebDashersExternal() {
    window.open(WEB_DASHERS_URL, '_blank', 'noopener,noreferrer');
}

function loadCustomEmbedUrl() {
    let url = document.getElementById('embedUrlInput').value.trim();
    if (!url) return;

    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(url)) {
        if (/^[^\s.]+\.[^\s]+$/.test(url)) {
            url = 'https://' + url;
        } else if (!url.includes(' ') && /^[a-z][a-z0-9+.-]*:/i.test(url)) {
            showToast('Csak HTTP és HTTPS címek nyithatók meg.');
            return;
        } else {
            url = 'https://www.google.com/search?igu=1&q=' + encodeURIComponent(url);
        }
    }

    let parsedUrl;
    try {
        parsedUrl = new URL(url);
    } catch (error) {
        showToast('Érvénytelen webcím.');
        return;
    }
    if (!['http:', 'https:'].includes(parsedUrl.protocol) || parsedUrl.username || parsedUrl.password) {
        showToast('Csak biztonságos HTTP/HTTPS webcím használható.');
        return;
    }

    url = parsedUrl.href;
    document.getElementById('embedTitle').textContent = '🌐 Web';
    document.getElementById('embedUrlInput').value = url;
    document.getElementById('embedFrame').src = url;
    refreshTaskbar();
}

function activateNextWindow(excludedName) {
    const candidates = windowOpenOrder.slice().reverse().filter(name => name !== excludedName && panelElement(name)?.classList.contains('active') && !panelElement(name).classList.contains('minimized'));
    if (candidates.length) {
        focusPanel(candidates[0]);
    } else {
        activePanelName = null;
        document.querySelectorAll('.content-panel').forEach(panel => panel.classList.remove('focused'));
        updateDesktopState();
    }
}

function minimizePanel() {
    if (!activePanelName) return;
    const name = activePanelName;
    const panel = panelElement(name);
    if (!panel) return;
    // Keep the maximized class while hidden. Restoring from the taskbar then
    // returns the window to its previous maximized state instead of normal size.
    panel.classList.add('minimized');
    panel.classList.remove('focused');
    activateNextWindow(name);
    persistWorkspaceSession();
}

function setMaximizeButtonState(isMaximized) {
    const button = document.getElementById('maximizeWindowBtn');
    if (!button) return;
    button.innerHTML = isMaximized
        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7.5" y="4.5" width="12" height="12" rx="1.6"></rect><path d="M5 8v11h11"></path></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="5.5" width="13" height="13" rx="1.8"></rect></svg>';
    button.title = isMaximized ? 'Visszaállítás' : 'Maximalizálás';
    button.setAttribute('aria-label', isMaximized ? 'Ablak visszaállítása' : 'Ablak maximalizálása');
}

function clearPanelGeometry(panel) {
    ['position', 'left', 'top', 'right', 'bottom', 'transform', 'width', 'height', 'maxHeight'].forEach(property => {
        panel.style[property] = '';
    });
}

function toggleMaximize() {
    const panel = activePanelName && panelElement(activePanelName);
    if (!panel) return;
    const wasMaximized = panel.classList.contains('maximized');
    panel.classList.remove('snapped');
    clearPanelGeometry(panel);
    panel.classList.toggle('maximized', !wasMaximized);
    rememberMaximizedState(activePanelName, !wasMaximized);
    setMaximizeButtonState(!wasMaximized);
    persistWorkspaceSession();
}

function snapActivePanel(side) {
    const panel = activePanelName && panelElement(activePanelName);
    if (!panel) return;
    const usableWidth = Math.max(320, window.innerWidth - 46);
    const half = Math.floor(usableWidth / 2);
    panel.classList.remove('maximized', 'minimized');
    rememberMaximizedState(activePanelName, false);
    panel.classList.add('snapped');
    panel.style.position = 'fixed';
    panel.style.top = '0px';
    panel.style.bottom = '0px';
    panel.style.height = 'auto';
    panel.style.maxHeight = 'none';
    panel.style.transform = 'none';
    panel.style.width = half + 'px';
    panel.style.left = (side === 'right' ? half : 0) + 'px';
    panel.style.right = side === 'right' ? '46px' : 'auto';
    focusPanel(activePanelName);
}

function cycleWindow(reverse = false) {
    const candidates = windowOpenOrder.filter(name => {
        const panel = panelElement(name);
        return panel && panel.classList.contains('active');
    });
    if (!candidates.length) return;
    const currentIndex = candidates.indexOf(activePanelName);
    const nextIndex = reverse
        ? (currentIndex <= 0 ? candidates.length - 1 : currentIndex - 1)
        : (currentIndex + 1) % candidates.length;
    focusPanel(candidates[nextIndex]);
}

function closePanel(name) {
    const panel = panelElement(name);
    if (!panel) return;
    panel.classList.remove('active', 'minimized', 'maximized', 'focused', 'snapped');
    clearPanelGeometry(panel);
    windowOpenOrder = windowOpenOrder.filter(item => item !== name);
    if (activePanelName === name) activePanelName = null;
    activateNextWindow(name);
    refreshTaskbar();
    persistWorkspaceSession();
}

function closeActivePanel() {
    if (activePanelName) closePanel(activePanelName);
}

function clearPanels() {
    document.querySelectorAll('.content-panel').forEach(panel => {
        panel.classList.remove('active', 'minimized', 'maximized', 'focused', 'snapped');
        clearPanelGeometry(panel);
    });
    windowOpenOrder = [];
    activePanelName = null;
    updateDesktopState();
    persistWorkspaceSession();
}

function toggleFullscreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => { });
    } else {
        document.exitFullscreen().catch(() => { });
    }
}

function toggleThemeHue() {
    const matrix = !(typeof systemSettings !== 'undefined' && systemSettings.theme === 'matrix');
    if (typeof systemSettings !== 'undefined') {
        systemSettings.theme = matrix ? 'matrix' : 'red';
        systemSettings.accentColor = '';
        persistSystemSettings();
        const themeSelect = document.getElementById('settingsTheme');
        const accentInput = document.getElementById('settingsAccentColor');
        if (themeSelect) themeSelect.value = systemSettings.theme;
        if (accentInput && typeof THEME_PALETTES !== 'undefined') accentInput.value = THEME_PALETTES[systemSettings.theme].accent;
        if (typeof applySystemSettings === 'function') applySystemSettings();
    } else {
        document.body.classList.toggle('matrix-mode', matrix);
    }
}

let tehOSAudioContext = null;
let tehOSMasterGain = null;
function getTehOSAudio() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!tehOSAudioContext) {
        tehOSAudioContext = new AudioContextClass();
        tehOSMasterGain = tehOSAudioContext.createGain();
        tehOSMasterGain.gain.value = Number(safeStorageGet('tehos_system_volume', '72')) / 100;
        tehOSMasterGain.connect(tehOSAudioContext.destination);
    }
    if (tehOSAudioContext.state === 'suspended') tehOSAudioContext.resume().catch(() => {});
    return tehOSAudioContext;
}

function playRetroChime() {
    if (typeof systemSettings !== 'undefined' && systemSettings.soundsEnabled === false) return;
    const ctx = getTehOSAudio();
    if (!ctx || !tehOSMasterGain) return;
    // Hungarian note names: H4 is B4 internationally; the unnumbered A is interpreted as A4.
    const notes = [329.63, 293.66, 392.00, 349.23, 493.88, 440.00, 523.25, 493.88];
    const startAt = ctx.currentTime + 0.035;
    notes.forEach((frequency, index) => {
        const start = startAt + index * 0.17;
        const oscillator = ctx.createOscillator();
        const envelope = ctx.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(frequency, start);
        envelope.gain.setValueAtTime(0.0001, start);
        envelope.gain.exponentialRampToValueAtTime(0.17, start + 0.025);
        envelope.gain.exponentialRampToValueAtTime(0.0001, start + 0.145);
        oscillator.connect(envelope);
        envelope.connect(tehOSMasterGain);
        oscillator.start(start);
        oscillator.stop(start + 0.16);
    });
}


// Clicking any open window should bring it to the front, not only its title bar.
document.querySelectorAll('.content-panel').forEach(panel => {
    panel.addEventListener('pointerdown', () => {
        if (panel.classList.contains('active') && !panel.classList.contains('minimized')) {
            focusPanel(panel.id.replace(/^panel-/, ''));
        }
    });
});

let dragState = null;
document.querySelectorAll('.content-panel .panel-header').forEach(header => {
    header.addEventListener('pointerdown', event => {
        if (event.target.closest('button, input, textarea')) return;
        const panel = header.closest('.content-panel');
        if (panel.classList.contains('maximized')) return;
        const rect = panel.getBoundingClientRect();
        const stage = document.getElementById('mainStage').getBoundingClientRect();
        dragState = {
            panel, startX: event.clientX, startY: event.clientY,
            left: rect.left - stage.left, top: rect.top - stage.top, stage
        };
        header.setPointerCapture(event.pointerId);
    });
    header.addEventListener('pointermove', event => {
        if (!dragState || dragState.panel !== header.closest('.content-panel')) return;
        const panel = dragState.panel;
        const maxLeft = dragState.stage.width - panel.offsetWidth;
        const maxTop = dragState.stage.height - 48;
        const left = Math.max(0, Math.min(maxLeft, dragState.left + event.clientX - dragState.startX));
        const top = Math.max(0, Math.min(maxTop, dragState.top + event.clientY - dragState.startY));
        panel.style.left = left + 'px';
        panel.style.top = top + 'px';
        panel.style.transform = 'none';
    });
    const stopDrag = () => { dragState = null; persistWorkspaceSession(); };
    header.addEventListener('pointerup', stopDrag);
    header.addEventListener('pointercancel', stopDrag);
    header.addEventListener('dblclick', event => {
        if (event.target.closest('button, input, textarea')) return;
        const panel = header.closest('.content-panel');
        if (panel && panel.classList.contains('active')) {
            focusPanel(panel.id.replace(/^panel-/, ''));
            toggleMaximize();
        }
    });
});

document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        toggleCommandPalette();
        return;
    }
    if (e.key === 'Escape') {
        if (document.getElementById('commandPalette')?.classList.contains('open')) closeCommandPalette();
        closeStartMenu();
        if (document.getElementById('quickPanel')?.classList.contains('open')) toggleQuickPanel(false);
    }

    const target = e.target;
    const editing = target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
    if (editing) return;

    if (e.altKey && e.key === 'Tab') {
        e.preventDefault();
        cycleWindow(e.shiftKey);
    } else if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        snapActivePanel('left');
    } else if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        snapActivePanel('right');
    } else if (e.altKey && e.key === 'ArrowUp') {
        e.preventDefault();
        if (activePanelName) toggleMaximize();
    }
});

function sleepSystem() {
    closeStartMenu();
    setTimeout(() => {
        if (typeof startMatrixRain === 'function') {
            startMatrixRain();
        }
    }, 200);
}

function lockSystem() {
    closeStartMenu();
    const lockEl = document.getElementById('lockScreen');
    if (lockEl) lockEl.classList.add('active');
}

function unlockSystem() {
    const lockEl = document.getElementById('lockScreen');
    if (lockEl) lockEl.classList.remove('active');
    playRetroChime();
    showToast('Üdv újra, Felhasználó!');
}

function shutdownSystem() {
    closeStartMenu();
    playRetroChime();
    if (typeof stopMatrixRain === 'function') stopMatrixRain();
    const shutEl = document.getElementById('shutdownScreen');
    if (shutEl) shutEl.classList.add('active');
}

document.addEventListener('keydown', (e) => {
    const lockEl = document.getElementById('lockScreen');
    if (e.key === 'Enter' && lockEl && lockEl.classList.contains('active')) {
        unlockSystem();
    }
});

initDesktopIcons();

const commandPaletteInput = document.getElementById('commandPaletteInput');
if (commandPaletteInput) {
    commandPaletteInput.addEventListener('input', () => { activeCommandIndex = 0; renderCommandPalette(); });
    commandPaletteInput.addEventListener('keydown', handleCommandPaletteKeydown);
}

window.addEventListener('resize', persistWorkspaceSession);
window.addEventListener('pagehide', saveWorkspaceSessionNow);
document.addEventListener('DOMContentLoaded', () => {
    window.setTimeout(() => { restoreWorkspaceSession(); }, 120);
}, { once: true });
