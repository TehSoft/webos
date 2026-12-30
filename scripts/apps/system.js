const SYSTEM_SETTINGS_KEY = 'tehos_system_settings_v1';
const SYSTEM_DEFAULTS = {
    userName: 'Felhasználó',
    theme: 'red',
    accentColor: '',
    wallpaper: 'default',
    animations: true,
    transparency: true,
    soundsEnabled: true,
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

function hexToRgb(hex) {
    const match = /^#?([a-f0-9]{6})$/i.exec(String(hex || ''));
    if (!match) return null;
    const value = parseInt(match[1], 16);
    return `${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}`;
}

const THEME_PALETTES = {
    red: { accent: '#ff1744', bright: '#ff7188', dark: '#a90d2e' },
    matrix: { accent: '#00e676', bright: '#69f0ae', dark: '#008f4c' },
    ocean: { accent: '#29b6f6', bright: '#81d4fa', dark: '#0876a8' },
    violet: { accent: '#b388ff', bright: '#d1b3ff', dark: '#7040ba' },
    amber: { accent: '#ffb300', bright: '#ffd54f', dark: '#a66f00' }
};

function mixThemeColor(hex, target, amount) {
    const source = /^#([0-9a-f]{6})$/i.exec(String(hex || ''));
    const destination = /^#([0-9a-f]{6})$/i.exec(target);
    if (!source || !destination) return hex;
    const a = [1, 3, 5].map(index => parseInt(source[1].slice(index - 1, index + 1), 16));
    const b = [1, 3, 5].map(index => parseInt(destination[1].slice(index - 1, index + 1), 16));
    return '#' + a.map((value, index) => Math.round(value + (b[index] - value) * amount).toString(16).padStart(2, '0')).join('');
}

function applyThemeColors(theme, customAccent = '') {
    const selectedTheme = THEME_PALETTES[theme] ? theme : 'red';
    const palette = THEME_PALETTES[selectedTheme];
    const accent = /^#[0-9a-f]{6}$/i.test(customAccent || '') ? customAccent : palette.accent;
    const rgb = hexToRgb(accent) || '255, 23, 68';
    document.body.dataset.theme = selectedTheme;
    document.body.classList.toggle('matrix-mode', selectedTheme === 'matrix');
    document.body.style.setProperty('--accent', accent);
    document.body.style.setProperty('--accent-rgb', rgb);
    // Derive the secondary accent tones from the chosen custom color as well,
    // so old hard-coded palette tints cannot make the UI look inconsistent.
    document.body.style.setProperty('--accent-bright', mixThemeColor(accent, '#ffffff', 0.34));
    document.body.style.setProperty('--accent-dark', mixThemeColor(accent, '#000000', 0.42));
    document.body.style.setProperty('--accent-soft', `rgba(${rgb}, .14)`);
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.setAttribute('content', accent);
}

function applySystemSettings() {
    const theme = THEME_PALETTES[systemSettings.theme] ? systemSettings.theme : 'red';
    applyThemeColors(theme, systemSettings.accentColor);
    document.body.classList.toggle('no-transparency', !systemSettings.transparency);
    document.body.classList.remove('wallpaper-default', 'wallpaper-plain', 'wallpaper-grid');
    document.body.classList.add('wallpaper-' + (['default', 'plain', 'grid'].includes(systemSettings.wallpaper) ? systemSettings.wallpaper : 'default'));
    document.body.classList.toggle('no-animations', !systemSettings.animations);

    const clock = document.getElementById('desktopClock');
    if (clock) clock.classList.toggle('settings-hidden', !systemSettings.showClock);
    const userName = systemSettings.userName || SYSTEM_DEFAULTS.userName;
    document.querySelectorAll('.user-pill span, .lock-user').forEach(element => { element.textContent = userName; });
    const idleSelector = document.getElementById('settingsIdleTimeout');
    if (idleSelector && String(systemSettings.idleTimeout) !== idleSelector.value) idleSelector.value = String(systemSettings.idleTimeout);
    if (typeof configureIdleTimeout === 'function') configureIdleTimeout(Number(systemSettings.idleTimeout));
    if (typeof updateQuickPanelState === 'function') updateQuickPanelState();
    if (typeof setQuickVolume === 'function') setQuickVolume(safeStorageGet('tehos_system_volume', '72'), false);
}


function populateSystemSettingsForm() {
    const values = {
        settingsUserName: systemSettings.userName,
        settingsTheme: systemSettings.theme,
        settingsWallpaper: systemSettings.wallpaper,
        settingsAnimations: systemSettings.animations,
        settingsAccentColor: systemSettings.accentColor || THEME_PALETTES[systemSettings.theme]?.accent || '#ff1744',
        settingsTransparency: systemSettings.transparency,
        settingsSounds: systemSettings.soundsEnabled,
        settingsShowClock: systemSettings.showClock,
        settingsVolume: safeStorageGet('tehos_system_volume', '72'),
        settingsIdleTimeout: String(systemSettings.idleTimeout)
    };
    Object.entries(values).forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (!element) return;
        if (element.type === 'checkbox') element.checked = Boolean(value);
        else element.value = value;
    });
}

function settingsThemeChanged(theme) {
    const palette = THEME_PALETTES[theme] || THEME_PALETTES.red;
    const input = document.getElementById('settingsAccentColor');
    if (input) input.value = palette.accent;
    applyThemeColors(theme, palette.accent);
}

function previewSystemAccent(hex) {
    if (!hexToRgb(hex)) return;
    const selectedTheme = document.getElementById('settingsTheme')?.value || systemSettings.theme;
    applyThemeColors(selectedTheme, hex);
}

function saveSystemSettings() {
    const nameInput = document.getElementById('settingsUserName');
    const selectedTheme = document.getElementById('settingsTheme').value;
    systemSettings = {
        ...systemSettings,
        userName: (nameInput.value.trim() || SYSTEM_DEFAULTS.userName).slice(0, 32),
        theme: THEME_PALETTES[selectedTheme] ? selectedTheme : 'red',
        accentColor: document.getElementById('settingsAccentColor').value,
        wallpaper: document.getElementById('settingsWallpaper').value,
        animations: document.getElementById('settingsAnimations').checked,
        transparency: document.getElementById('settingsTransparency').checked,
        soundsEnabled: document.getElementById('settingsSounds').checked,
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

function setQuickVolume(value, persist = true) {
    const numeric = Math.max(0, Math.min(100, Number(value) || 0));
    const volume = numeric / 100;
    const audio = document.getElementById('musicAudio');
    const musicSlider = document.getElementById('musicVolume');
    const quickSlider = document.getElementById('quickVolume');
    const label = document.getElementById('quickVolumeValue');
    const settingsSlider = document.getElementById('settingsVolume');
    const settingsLabel = document.getElementById('settingsVolumeValue');
    if (musicSlider) musicSlider.value = String(numeric);
    if (quickSlider) quickSlider.value = String(numeric);
    if (settingsSlider) settingsSlider.value = String(numeric);
    if (label) label.textContent = numeric + '%';
    if (settingsLabel) settingsLabel.textContent = numeric + '%';
    if (audio) { audio.volume = volume; audio.muted = false; }
    if (typeof tehOSMasterGain !== 'undefined' && tehOSMasterGain) tehOSMasterGain.gain.setTargetAtTime(volume, tehOSMasterGain.context.currentTime, 0.03);
    if (persist) safeStorageSet('tehos_system_volume', String(numeric));
}

function toggleSystemSounds() {
    systemSettings.soundsEnabled = !systemSettings.soundsEnabled;
    persistSystemSettings();
    const checkbox = document.getElementById('settingsSounds');
    if (checkbox) checkbox.checked = systemSettings.soundsEnabled;
    updateQuickPanelState();
    showToast(systemSettings.soundsEnabled ? 'Rendszerhangok bekapcsolva.' : 'Rendszerhangok kikapcsolva.');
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
    const soundsButton = document.getElementById('quickSoundsBtn');
    if (soundsButton) {
        soundsButton.classList.toggle('active', systemSettings.soundsEnabled);
        soundsButton.querySelector('span').textContent = 'Rendszerhangok: ' + (systemSettings.soundsEnabled ? 'be' : 'ki');
    }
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
