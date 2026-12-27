const SYSTEM_SETTINGS_KEY = 'tehos_system_settings_v1';
const SYSTEM_DEFAULTS = {
    userName: 'Felhasználó',
    theme: 'red',
    wallpaper: 'default',
    animations: true,
    showClock: true,
    idleTimeout: 60000,
    doNotDisturb: false
};

function readSystemSettings() {
    try {
        const saved = JSON.parse(safeStorageGet(SYSTEM_SETTINGS_KEY, '{}'));
        return { ...SYSTEM_DEFAULTS, ...(saved && typeof saved === 'object' ? saved : {}) };
    } catch (error) {
        return { ...SYSTEM_DEFAULTS };
    }
}

let systemSettings = readSystemSettings();

function persistSystemSettings() {
    return safeStorageSet(SYSTEM_SETTINGS_KEY, JSON.stringify(systemSettings));
}

function applySystemSettings() {
    document.body.classList.toggle('matrix-mode', systemSettings.theme === 'matrix');
    document.body.classList.remove('wallpaper-default', 'wallpaper-plain', 'wallpaper-grid');
    document.body.classList.add('wallpaper-' + (['default', 'plain', 'grid'].includes(systemSettings.wallpaper) ? systemSettings.wallpaper : 'default'));
    document.body.classList.toggle('no-animations', !systemSettings.animations);

    const clock = document.getElementById('desktopClock');
    if (clock) clock.classList.toggle('settings-hidden', !systemSettings.showClock);

    const userName = systemSettings.userName || SYSTEM_DEFAULTS.userName;
    document.querySelectorAll('.user-pill span, .lock-user').forEach(element => {
        element.textContent = userName;
    });

    const idleSelector = document.getElementById('settingsIdleTimeout');
    if (idleSelector && String(systemSettings.idleTimeout) !== idleSelector.value) idleSelector.value = String(systemSettings.idleTimeout);

    if (typeof configureIdleTimeout === 'function') configureIdleTimeout(Number(systemSettings.idleTimeout));
    if (typeof updateQuickPanelState === 'function') updateQuickPanelState();
}

function populateSystemSettingsForm() {
    const values = {
        settingsUserName: systemSettings.userName,
        settingsTheme: systemSettings.theme,
        settingsWallpaper: systemSettings.wallpaper,
        settingsAnimations: systemSettings.animations,
        settingsShowClock: systemSettings.showClock,
        settingsIdleTimeout: String(systemSettings.idleTimeout)
    };
    Object.entries(values).forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (!element) return;
        if (element.type === 'checkbox') element.checked = Boolean(value);
        else element.value = value;
    });
}

function saveSystemSettings() {
    const nameInput = document.getElementById('settingsUserName');
    systemSettings = {
        ...systemSettings,
        userName: (nameInput.value.trim() || SYSTEM_DEFAULTS.userName).slice(0, 32),
        theme: document.getElementById('settingsTheme').value === 'matrix' ? 'matrix' : 'red',
        wallpaper: document.getElementById('settingsWallpaper').value,
        animations: document.getElementById('settingsAnimations').checked,
        showClock: document.getElementById('settingsShowClock').checked,
        idleTimeout: Number(document.getElementById('settingsIdleTimeout').value)
    };
    const saved = persistSystemSettings();
    applySystemSettings();
    showToast(saved ? 'A rendszerbeállítások mentve.' : 'Beállítások alkalmazva erre a munkamenetre; tartós mentés nem érhető el.');
}

function resetSystemSettings() {
    systemSettings = { ...SYSTEM_DEFAULTS };
    populateSystemSettingsForm();
    const saved = persistSystemSettings();
    applySystemSettings();
    showToast(saved ? 'Az alapértelmezett beállítások visszaállítva.' : 'Alapértékek alkalmazva erre a munkamenetre; tartós mentés nem érhető el.');
}

function toggleDoNotDisturb() {
    systemSettings.doNotDisturb = !systemSettings.doNotDisturb;
    const saved = persistSystemSettings();
    updateQuickPanelState();
    const stateLabel = systemSettings.doNotDisturb ? 'Ne zavarjanak mód bekapcsolva.' : 'Ne zavarjanak mód kikapcsolva.';
    showToast(saved ? stateLabel : stateLabel + ' (csak erre a munkamenetre).');
}

function isDoNotDisturbEnabled() {
    return Boolean(systemSettings.doNotDisturb);
}

function setQuickVolume(value) {
    const volume = Math.max(0, Math.min(1, Number(value) / 100));
    const audio = document.getElementById('musicAudio');
    const musicSlider = document.getElementById('musicVolume');
    if (musicSlider) musicSlider.value = String(value);
    if (audio) {
        audio.volume = volume;
        audio.muted = false;
    }
    safeStorageSet('tehos_system_volume', String(value));
}

function updateNetworkStatus() {
    const status = document.getElementById('quickNetworkStatus');
    if (!status) return;
    const online = navigator.onLine;
    status.textContent = online ? 'Csatlakoztatva' : 'Offline';
    status.classList.toggle('is-online', online);
    status.classList.toggle('is-offline', !online);
}

function toggleQuickPanel(force) {
    const panel = document.getElementById('quickPanel');
    const shouldOpen = typeof force === 'boolean' ? force : !panel.classList.contains('open');
    panel.classList.toggle('open', shouldOpen);
    panel.setAttribute('aria-hidden', String(!shouldOpen));
    if (shouldOpen) {
        document.getElementById('quickPanelDate').textContent = new Date().toLocaleString('hu-HU', { weekday: 'long', month: 'long', day: 'numeric' });
        updateNetworkStatus();
        renderNotifications();
    }
}

function updateQuickPanelState() {
    const button = document.getElementById('quickDndBtn');
    if (button) {
        button.classList.toggle('active', isDoNotDisturbEnabled());
        button.querySelector('span').textContent = 'Ne zavarjanak: ' + (isDoNotDisturbEnabled() ? 'be' : 'ki');
    }
    const themeButton = document.getElementById('quickThemeBtn');
    if (themeButton) themeButton.classList.toggle('active', document.body.classList.contains('matrix-mode'));
}

function getNotificationHistory() {
    try {
        const data = JSON.parse(safeStorageGet('tehos_notifications_v1', '[]'));
        return Array.isArray(data) ? data : [];
    } catch (error) {
        return [];
    }
}

let notificationHistory = getNotificationHistory();

function addNotification(message) {
    const item = { id: Date.now() + Math.random(), message: String(message), time: new Date().toLocaleTimeString('hu-HU', { hour: '2-digit', minute: '2-digit' }) };
    notificationHistory.unshift(item);
    notificationHistory = notificationHistory.slice(0, 30);
    safeStorageSet('tehos_notifications_v1', JSON.stringify(notificationHistory));
    if (document.getElementById('quickPanel')?.classList.contains('open')) renderNotifications();
}

function renderNotifications() {
    const list = document.getElementById('notificationList');
    if (!list) return;
    list.replaceChildren();
    if (!notificationHistory.length) {
        const empty = document.createElement('div');
        empty.className = 'quick-empty';
        empty.textContent = 'Még nincsenek értesítések.';
        list.appendChild(empty);
        return;
    }
    notificationHistory.forEach(item => {
        const row = document.createElement('div');
        row.className = 'notification-item';
        const message = document.createElement('span');
        message.textContent = item.message;
        const time = document.createElement('small');
        time.textContent = item.time;
        row.append(message, time);
        list.appendChild(row);
    });
}

function clearNotifications() {
    notificationHistory = [];
    safeStorageSet('tehos_notifications_v1', '[]');
    renderNotifications();
    showToast('Az értesítési előzmények törölve.', { notification: false });
}

function initSystemApp() {
    populateSystemSettingsForm();
    applySystemSettings();
    const savedVolume = safeStorageGet('tehos_system_volume', '72');
    const volumeSlider = document.getElementById('quickVolume');
    if (volumeSlider) volumeSlider.value = savedVolume;
    setQuickVolume(savedVolume);
    updateNetworkStatus();
    updateQuickPanelState();
}

window.addEventListener('online', updateNetworkStatus);
window.addEventListener('offline', updateNetworkStatus);
window.addEventListener('DOMContentLoaded', initSystemApp, { once: true });
