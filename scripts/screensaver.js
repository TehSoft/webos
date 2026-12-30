let matrixAnimationFrame = null;
let idleTimer = null;
let idleTimeoutMs = 60 * 1000; // Alapértelmezés: 1 perc
let matrixCanvasState = null;
let matrixLastFrameTime = 0;
const matrixFontSize = 16;
const pointerOverEmbeddedFrames = new Set();
let focusedEmbeddedFrame = null;

// A szülőoldal nem érzékeli megbízhatóan a cross-origin iframe belső
// aktivitását. Ilyenkor a képernyővédő időzítője szünetel.
function isEmbeddedFrameActive() {
    return pointerOverEmbeddedFrames.size > 0 || Boolean(focusedEmbeddedFrame);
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
            pointerOverEmbeddedFrames.add(frame);
            pauseIdleTimerForEmbeddedFrame();
        });

        frame.addEventListener('pointerleave', () => {
            pointerOverEmbeddedFrames.delete(frame);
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
    const parsed = Number(value);
    idleTimeoutMs = Number.isFinite(parsed) ? Math.max(0, parsed) : 60 * 1000;
    resetIdleTimer();
}

function getMatrixThemeColors() {
    const styles = getComputedStyle(document.body);
    return {
        accent: styles.getPropertyValue('--accent').trim() || '#00e676',
        bright: styles.getPropertyValue('--accent-bright').trim() || '#69f0ae',
        background: styles.getPropertyValue('--surface-base').trim() || '#050507'
    };
}

function resizeMatrixCanvas() {
    const canvas = document.getElementById('matrixCanvas');
    if (!canvas || !matrixCanvasState || !matrixCanvasState.ctx) return;

    const width = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 1);
    const height = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 1);
    const pixelRatio = Math.min(Math.max(window.devicePixelRatio || 1, 1), 2.5);
    const previousDrops = matrixCanvasState.drops;

    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);

    const ctx = matrixCanvasState.ctx;
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const columns = Math.max(1, Math.ceil(width / matrixFontSize));
    matrixCanvasState.width = width;
    matrixCanvasState.height = height;
    matrixCanvasState.pixelRatio = pixelRatio;
    matrixCanvasState.drops = Array.from({ length: columns }, (_, index) => {
        return Number.isFinite(previousDrops[index])
            ? previousDrops[index]
            : -Math.random() * 40;
    });

    ctx.fillStyle = matrixCanvasState.colors.background;
    ctx.fillRect(0, 0, width, height);
}

function drawMatrixFrame(timestamp) {
    if (!matrixCanvasState || !matrixCanvasState.canvas.classList.contains('active')) {
        matrixAnimationFrame = null;
        return;
    }

    // Kb. 30 FPS: a képernyővédő maradjon látványos, de ne terhelje túl a böngészőt.
    if (timestamp - matrixLastFrameTime >= 33) {
        matrixLastFrameTime = timestamp;
        const { ctx, width, height, drops, colors, chars } = matrixCanvasState;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.085)';
        ctx.fillRect(0, 0, width, height);
        ctx.font = `${matrixFontSize}px ui-monospace, SFMono-Regular, Consolas, monospace`;
        ctx.textBaseline = 'top';

        for (let column = 0; column < drops.length; column++) {
            const character = chars[Math.floor(Math.random() * chars.length)];
            const x = column * matrixFontSize;
            const y = drops[column] * matrixFontSize;
            const isHighlight = Math.random() > 0.965;

            ctx.fillStyle = isHighlight ? colors.bright : colors.accent;
            ctx.globalAlpha = isHighlight ? 1 : 0.88;
            ctx.fillText(character, x, y);
            ctx.globalAlpha = 1;

            if (y > height && Math.random() > 0.975) {
                drops[column] = -Math.random() * 24;
            } else {
                drops[column] += 0.65 + Math.random() * 0.55;
            }
        }
    }

    matrixAnimationFrame = requestAnimationFrame(drawMatrixFrame);
}

function startMatrixRain() {
    const canvas = document.getElementById('matrixCanvas');
    if (!canvas || canvas.classList.contains('active')) return;

    clearTimeout(idleTimer);
    idleTimer = null;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.classList.add('active');
    matrixCanvasState = {
        canvas,
        ctx,
        width: 1,
        height: 1,
        pixelRatio: 1,
        drops: [],
        colors: getMatrixThemeColors(),
        chars: 'TEHOS01アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン'
    };

    resizeMatrixCanvas();
    matrixLastFrameTime = 0;
    matrixAnimationFrame = requestAnimationFrame(drawMatrixFrame);
}

function stopMatrixRain(resetTimer = true) {
    const canvas = document.getElementById('matrixCanvas');
    if (matrixAnimationFrame !== null) {
        cancelAnimationFrame(matrixAnimationFrame);
        matrixAnimationFrame = null;
    }

    if (canvas) {
        canvas.classList.remove('active');
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    matrixCanvasState = null;
    matrixLastFrameTime = 0;

    if (resetTimer) resetIdleTimer();
}

function resetIdleTimer() {
    clearTimeout(idleTimer);
    idleTimer = null;

    const canvas = document.getElementById('matrixCanvas');
    if (canvas && canvas.classList.contains('active')) {
        stopMatrixRain(false);
    }

    if (isEmbeddedFrameActive() || document.hidden || idleTimeoutMs <= 0) return;

    idleTimer = setTimeout(() => {
        idleTimer = null;
        startMatrixRain();
    }, idleTimeoutMs);
}

function handleScreensaverVisibilityChange() {
    if (document.hidden) {
        clearTimeout(idleTimer);
        idleTimer = null;
        stopMatrixRain(false);
    } else {
        resetIdleTimer();
    }
}

['pointermove', 'pointerdown', 'keydown', 'touchstart', 'wheel', 'scroll'].forEach(eventName => {
    document.addEventListener(eventName, resetIdleTimer, { passive: true });
});

document.addEventListener('visibilitychange', handleScreensaverVisibilityChange);
window.addEventListener('resize', () => {
    if (matrixCanvasState) resizeMatrixCanvas();
});

registerEmbeddedFrameActivity();
resetIdleTimer();
