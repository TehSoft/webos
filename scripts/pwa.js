let deferredInstallPrompt = null;

function updateInstallButton(visible) {
    const button = document.getElementById('installPwaButton');
    if (button) button.hidden = !visible;
}

async function installTehOS() {
    if (!deferredInstallPrompt) {
        showToast('A telepítés ebben a böngészőben nem érhető el.');
        return;
    }
    deferredInstallPrompt.prompt();
    const choice = await deferredInstallPrompt.userChoice;
    if (choice?.outcome === 'accepted') showToast('A TehOS telepítése elindult.');
    deferredInstallPrompt = null;
    updateInstallButton(false);
}

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./service-worker.js').catch(() => {
            // Offline caching is optional; the desktop remains fully usable without it.
        });
    });
}

window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferredInstallPrompt = event;
    updateInstallButton(true);
});

window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    updateInstallButton(false);
    showToast('A TehOS sikeresen telepítve.');
});
