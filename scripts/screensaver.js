let matrixInterval = null;
let idleTimer = null;
let idleTimeoutMs = 60 * 1000; // Alapértelmezés: 1 perc
let pointerOverEmbeddedFrame = false;
let focusedEmbeddedFrame = null;

// Cross-origin iframe-ekből a szülőoldal nem olvashatja az egér- és
// billentyűeseményeket. Amíg egy beágyazott oldal fölött van a mutató,
// vagy az iframe fókuszban van, szüneteltetjük a tétlenségi számlálót.
function isEmbeddedFrameActive() {
    return pointerOverEmbeddedFrame || Boolean(focusedEmbeddedFrame);
}

function pauseIdleTimerForEmbeddedFrame() {
    clearTimeout(idleTimer);
    idleTimer = null;
}

function resumeIdleTimerAfterEmbeddedFrame() {
    if (!isEmbeddedFrameActive()) resetIdleTimer();
}

function registerEmbeddedFrameActivity() {
    document.querySelectorAll('iframe').forEach(frame => {
        frame.addEventListener('pointerenter', () => {
            pointerOverEmbeddedFrame = true;
            pauseIdleTimerForEmbeddedFrame();
        });
        frame.addEventListener('pointerleave', () => {
            pointerOverEmbeddedFrame = false;
            if (document.activeElement === frame) focusedEmbeddedFrame = frame;
            else if (focusedEmbeddedFrame === frame) focusedEmbeddedFrame = null;
            resumeIdleTimerAfterEmbeddedFrame();
        });
        frame.addEventListener('focus', () => {
            focusedEmbeddedFrame = frame;
            pauseIdleTimerForEmbeddedFrame();
        });
        frame.addEventListener('blur', () => {
            if (focusedEmbeddedFrame === frame) focusedEmbeddedFrame = null;
            resumeIdleTimerAfterEmbeddedFrame();
        });
    });
}

function configureIdleTimeout(value) {
    idleTimeoutMs = Math.max(0, Number(value) || 0);
    resetIdleTimer();
}

function startMatrixRain() {
    const canvas = document.getElementById('matrixCanvas');
    if (!canvas || canvas.classList.contains('active')) return;
    const ctx = canvas.getContext('2d');

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    canvas.classList.add('active');

    const chars = 'TEHOS01アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン';
    const fontSize = 16;
    const columns = Math.floor(canvas.width / fontSize);
    const drops = Array(columns).fill(1);

    ctx.fillStyle = '#050507';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    clearInterval(matrixInterval);
    matrixInterval = setInterval(() => {
        ctx.fillStyle = 'rgba(5, 5, 7, 0.08)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.font = fontSize + 'px monospace';

        for (let i = 0; i < drops.length; i++) {
            const text = chars[Math.floor(Math.random() * chars.length)];
            const x = i * fontSize;
            const y = drops[i] * fontSize;

            ctx.fillStyle = Math.random() > 0.92 ? '#FFFFFF' : '#FF1744';
            ctx.fillText(text, x, y);

            if (y > canvas.height && Math.random() > 0.975) {
                drops[i] = 0;
            }
            drops[i]++;
        }
    }, 42);
}

function stopMatrixRain() {
    const canvas = document.getElementById('matrixCanvas');
    if (!canvas || !canvas.classList.contains('active')) return;
    canvas.classList.remove('active');
    clearInterval(matrixInterval);
    matrixInterval = null;
    resetIdleTimer();
}

function resetIdleTimer() {
    clearTimeout(idleTimer);
    if (isEmbeddedFrameActive()) {
        idleTimer = null;
        return;
    }
    if (idleTimeoutMs <= 0) return;
    const canvas = document.getElementById('matrixCanvas');
    if (canvas && canvas.classList.contains('active')) {
        stopMatrixRain();
        return;
    }
    idleTimer = setTimeout(() => {
        startMatrixRain();
    }, idleTimeoutMs);
}

['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'].forEach(evt => {
    document.addEventListener(evt, resetIdleTimer, { passive: true });
});

registerEmbeddedFrameActivity();
resetIdleTimer();
