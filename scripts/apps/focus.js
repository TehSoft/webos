const focusDurations = { focus: 25 * 60, break: 5 * 60 };
let focusMode = 'focus';
let focusRemaining = focusDurations.focus;
let focusTimerInterval = null;
let focusEndAt = null;
let focusRunning = false;
let focusSessionsCompleted = Number(localStorage.getItem('modern_xp_focus_sessions') || 0);

function updateFocusDisplay() {
    const minutes = Math.floor(focusRemaining / 60).toString().padStart(2, '0');
    const seconds = (focusRemaining % 60).toString().padStart(2, '0');
    const duration = focusDurations[focusMode];
    const progress = 565.49 * (1 - focusRemaining / duration);
    document.getElementById('focusTime').textContent = minutes + ':' + seconds;
    document.getElementById('focusRingProgress').style.strokeDashoffset = progress;
    document.getElementById('focusRing').classList.toggle('break-mode', focusMode === 'break');
    document.getElementById('focusSessions').textContent = focusSessionsCompleted;
    document.getElementById('focusStartBtn').textContent = focusRunning ? 'Ⅱ Szünet' : (focusRemaining === 0 ? '↻ Új kör' : '▶ Indítás');
    document.getElementById('focusState').textContent = focusRunning
        ? (focusMode === 'focus' ? 'Most csak erre figyelj.' : 'Töltődj fel egy kicsit.')
        : (focusRemaining === 0 ? 'Szép munka! Kész vagy.' : 'Készen állsz?');
    document.querySelectorAll('.focus-mode-btn').forEach(button => {
        button.classList.toggle('active', button.dataset.mode === focusMode);
    });
}

function stopFocusInterval() {
    if (focusTimerInterval !== null) {
        clearInterval(focusTimerInterval);
        focusTimerInterval = null;
    }
}

function setFocusMode(mode) {
    if (!Object.prototype.hasOwnProperty.call(focusDurations, mode)) return;
    stopFocusInterval();
    focusRunning = false;
    focusMode = mode;
    focusRemaining = focusDurations[mode];
    focusEndAt = null;
    updateFocusDisplay();
    showToast(mode === 'focus' ? 'Fókusz mód: 25 perc.' : 'Pihenő mód: 5 perc.');
}

function startFocusTimer() {
    if (focusRunning) {
        pauseFocusTimer();
        return;
    }
    if (focusRemaining <= 0) focusRemaining = focusDurations[focusMode];
    focusRunning = true;
    focusEndAt = Date.now() + focusRemaining * 1000;
    stopFocusInterval();
    focusTimerInterval = setInterval(() => {
        focusRemaining = Math.max(0, Math.ceil((focusEndAt - Date.now()) / 1000));
        updateFocusDisplay();
        if (focusRemaining === 0) {
            stopFocusInterval();
            focusRunning = false;
            if (focusMode === 'focus') {
                focusSessionsCompleted += 1;
                localStorage.setItem('modern_xp_focus_sessions', String(focusSessionsCompleted));
            }
            updateFocusDisplay();
            showToast(focusMode === 'focus' ? 'Fókuszkör kész! Jöhet egy kis pihenő.' : 'A pihenő véget ért.');
            playRetroChime();
        }
    }, 200);
    updateFocusDisplay();
}

function pauseFocusTimer() {
    if (focusRunning && focusEndAt) {
        focusRemaining = Math.max(0, Math.ceil((focusEndAt - Date.now()) / 1000));
    }
    stopFocusInterval();
    focusRunning = false;
    focusEndAt = null;
    updateFocusDisplay();
}

function resetFocusTimer() {
    stopFocusInterval();
    focusRunning = false;
    focusEndAt = null;
    focusRemaining = focusDurations[focusMode];
    updateFocusDisplay();
    showToast('Az időzítő újraindult.');
}

updateFocusDisplay();