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

let activePanelName = null;
let windowOpenOrder = [];

const panelDetails = {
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
    files: { icon: '📁', title: 'Fájlkezelő' }
};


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
}

function activatePanel(name) {
    closeStartMenu();
    const panel = panelElement(name);
    if (!panel) return;
    const alreadyOpen = panel.classList.contains('active');
    const visibleCount = getVisiblePanels().length;
    if (!alreadyOpen) {
        const offset = Math.min(visibleCount, 5) * 24;
        panel.style.left = `calc(50% + ${offset}px)`;
        panel.style.top = `calc(50% + ${offset}px)`;
        panel.style.transform = 'translate(-50%, -50%)';
        panel.classList.remove('maximized', 'minimized', 'snapped');
        panel.style.width = '';
        panel.style.height = '';
        panel.style.maxHeight = '';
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
    panel.classList.add('minimized');
    panel.classList.remove('maximized', 'focused');
    activateNextWindow(name);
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

function toggleMaximize() {
    const panel = activePanelName && panelElement(activePanelName);
    if (!panel) return;
    panel.classList.remove('snapped');
    panel.classList.toggle('maximized');
    setMaximizeButtonState(panel.classList.contains('maximized'));
}

function snapActivePanel(side) {
    const panel = activePanelName && panelElement(activePanelName);
    const stage = document.getElementById('mainStage');
    if (!panel || !stage) return;
    const bounds = stage.getBoundingClientRect();
    panel.classList.remove('maximized', 'minimized');
    panel.classList.add('snapped');
    panel.style.transform = 'none';
    panel.style.top = '0px';
    panel.style.width = Math.floor(bounds.width / 2) + 'px';
    panel.style.height = bounds.height + 'px';
    panel.style.maxHeight = 'none';
    panel.style.left = side === 'right' ? Math.floor(bounds.width / 2) + 'px' : '0px';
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
    panel.style.left = '';
    panel.style.top = '';
    panel.style.transform = '';
    panel.style.width = '';
    panel.style.height = '';
    panel.style.maxHeight = '';
    windowOpenOrder = windowOpenOrder.filter(item => item !== name);
    if (activePanelName === name) activePanelName = null;
    activateNextWindow(name);
    refreshTaskbar();
}

function closeActivePanel() {
    if (activePanelName) closePanel(activePanelName);
}

function clearPanels() {
    document.querySelectorAll('.content-panel').forEach(panel => {
        panel.classList.remove('active', 'minimized', 'maximized', 'focused', 'snapped');
        panel.style.left = '';
        panel.style.top = '';
        panel.style.transform = '';
        panel.style.width = '';
        panel.style.height = '';
        panel.style.maxHeight = '';
    });
    windowOpenOrder = [];
    activePanelName = null;
    updateDesktopState();
}

function toggleFullscreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => { });
    } else {
        document.exitFullscreen().catch(() => { });
    }
}

function toggleThemeHue() {
    const matrix = !document.body.classList.contains('matrix-mode');
    document.body.classList.toggle('matrix-mode', matrix);
    if (typeof systemSettings !== 'undefined') {
        systemSettings.theme = matrix ? 'matrix' : 'red';
        persistSystemSettings();
        const themeSelect = document.getElementById('settingsTheme');
        if (themeSelect) themeSelect.value = systemSettings.theme;
    }
    if (typeof updateQuickPanelState === 'function') updateQuickPanelState();
}

function playRetroChime() {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const notes = [659.25, 493.88, 523.25, 587.33];
        notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.08, ctx.currentTime + idx * 0.14);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.14 + 0.35);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(ctx.currentTime + idx * 0.14);
            osc.stop(ctx.currentTime + idx * 0.14 + 0.36);
        });
    } catch (e) { }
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
    const stopDrag = () => { dragState = null; };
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
    if (e.key === 'Escape') {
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
