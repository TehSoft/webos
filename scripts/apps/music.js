const musicAudio = document.getElementById('musicAudio');
const musicPlayer = document.getElementById('musicPlayer');
const musicPlayBtn = document.getElementById('musicPlayBtn');
const musicProgress = document.getElementById('musicProgress');
const musicVolume = document.getElementById('musicVolume');
const musicStatus = document.getElementById('musicStatus');
let currentMusicUrl = null;

musicAudio.volume = Math.max(0, Math.min(1, Number(safeStorageGet('tehos_system_volume', '72')) / 100));

function formatMusicTime(seconds) {
    if (!Number.isFinite(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60).toString().padStart(2, '0');
    return mins + ':' + secs;
}

function updateMusicDisplay() {
    const duration = Number.isFinite(musicAudio.duration) ? musicAudio.duration : 0;
    const current = musicAudio.currentTime || 0;
    document.getElementById('musicCurrentTime').textContent = formatMusicTime(current);
    document.getElementById('musicDuration').textContent = formatMusicTime(duration);
    musicProgress.value = duration ? Math.round((current / duration) * 1000) : 0;
    const playing = !musicAudio.paused && !musicAudio.ended;
    musicPlayer.classList.toggle('playing', playing);
    musicPlayBtn.textContent = playing ? 'Ⅱ' : '▶';
    musicPlayBtn.title = playing ? 'Szünet' : 'Lejátszás';
    
    if (!currentMusicUrl) {
        musicStatus.textContent = 'Válassz egy hangfájlt a gépedről';
    } else {
        musicStatus.textContent = playing ? 'Most szól' : (musicAudio.ended ? 'A lejátszás véget ért' : 'Készen áll a lejátszásra');
    }
}

function loadUserMusic(event) {
    const file = event.target.files[0];
    if (!file) return;

    if (currentMusicUrl) {
        URL.revokeObjectURL(currentMusicUrl);
    }

    currentMusicUrl = URL.createObjectURL(file);
    musicAudio.src = currentMusicUrl;
    document.getElementById('musicTrackTitle').textContent = file.name;
    showToast('Betöltve: ' + file.name);

    musicAudio.play().then(updateMusicDisplay).catch(() => {
        updateMusicDisplay();
    });
}

function toggleMusicPlayback() {
    if (!currentMusicUrl) {
        document.getElementById('musicFileInput').click();
        return;
    }

    if (musicAudio.paused) {
        musicAudio.play().then(updateMusicDisplay).catch(() => {
            musicStatus.textContent = 'Hiba a lejátszáskor.';
            showToast('Nem sikerült elindítani a hangfájlt.');
        });
    } else {
        musicAudio.pause();
    }
}

function stopMusic() {
    musicAudio.pause();
    musicAudio.currentTime = 0;
    updateMusicDisplay();
}

function seekMusic(value) {
    if (Number.isFinite(musicAudio.duration)) musicAudio.currentTime = (Number(value) / 1000) * musicAudio.duration;
}

function setMusicVolume(value) {
    if (typeof setQuickVolume === 'function') setQuickVolume(value);
    else musicAudio.volume = Math.max(0, Math.min(1, Number(value) / 100));
    musicAudio.muted = false;
}

function toggleMusicMute() {
    musicAudio.muted = !musicAudio.muted;
    showToast(musicAudio.muted ? 'Hang némítva.' : 'Hang visszakapcsolva.');
}

musicAudio.addEventListener('loadedmetadata', updateMusicDisplay);
musicAudio.addEventListener('timeupdate', updateMusicDisplay);
musicAudio.addEventListener('play', updateMusicDisplay);
musicAudio.addEventListener('pause', updateMusicDisplay);
musicAudio.addEventListener('ended', updateMusicDisplay);
musicAudio.addEventListener('error', () => {
    if (currentMusicUrl) {
        musicStatus.textContent = 'Nem támogatott vagy sérült hangfájl.';
        showToast('A kiválasztott fájl nem játszható le.');
    }
});
updateMusicDisplay();
