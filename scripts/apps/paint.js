let paintColor = '#FF1744';
let isPainting = false;
let paintInitialized = false;
let paintResizeObserver = null;
let paintBackingRatio = 1;

function paintPixelRatio() {
    return Math.min(window.devicePixelRatio || 1, 2);
}

function resizePaintCanvas() {
    const canvas = document.getElementById('paintCanvas');
    const wrap = canvas?.parentElement;
    if (!canvas || !wrap) return;

    const width = Math.max(1, Math.floor(wrap.clientWidth || 640));
    const height = Math.max(1, Math.floor(wrap.clientHeight || 360));
    const ratio = paintPixelRatio();
    const targetWidth = Math.round(width * ratio);
    const targetHeight = Math.round(height * ratio);

    if (canvas.width === targetWidth && canvas.height === targetHeight) return;

    // Keep the current drawing in a temporary canvas before changing the backing size.
    let previous = null;
    if (paintInitialized && canvas.width > 0 && canvas.height > 0) {
        previous = document.createElement('canvas');
        previous.width = canvas.width;
        previous.height = canvas.height;
        previous.getContext('2d').drawImage(canvas, 0, 0);
    }

    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    if (previous) {
        ctx.drawImage(previous, 0, 0, previous.width, previous.height, 0, 0, width, height);
    } else {
        ctx.fillStyle = '#09090D';
        ctx.fillRect(0, 0, width, height);
    }
    paintBackingRatio = ratio;
    paintInitialized = true;
}

function initPaintCanvas() {
    resizePaintCanvas();

    const wrap = document.getElementById('paintCanvas')?.parentElement;
    if (wrap && !paintResizeObserver && 'ResizeObserver' in window) {
        paintResizeObserver = new ResizeObserver(() => {
            if (paintInitialized) resizePaintCanvas();
        });
        paintResizeObserver.observe(wrap);
    }
}

function openPaintPanel() {
    activatePanel('paint');
    setTimeout(initPaintCanvas, 50);
}

function setPaintColor(color, btn) {
    paintColor = color;
    document.querySelectorAll('.paint-swatch').forEach(el => el.classList.remove('active'));
    if (btn) btn.classList.add('active');
}

function clearPaintCanvas() {
    resizePaintCanvas();
    const canvas = document.getElementById('paintCanvas');
    if (!canvas) return;
    const ratio = paintPixelRatio();
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = '#09090D';
    ctx.fillRect(0, 0, canvas.width / ratio, canvas.height / ratio);
    ctx.restore();
    showToast('Vászon törölve.');
}

function savePaintCanvas() {
    const canvas = document.getElementById('paintCanvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = 'tehos-rajz.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('Rajz elmentve (tehos-rajz.png)!');
}

const paintCanvasEl = document.getElementById('paintCanvas');
if (paintCanvasEl) {
    const getPos = event => {
        const rect = paintCanvasEl.getBoundingClientRect();
        return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };

    const configureBrush = context => {
        const size = Number(document.getElementById('paintBrushSize')?.value || 5);
        context.lineWidth = size;
        context.lineCap = 'round';
        context.lineJoin = 'round';
        context.strokeStyle = paintColor;
        context.shadowBlur = paintColor === '#09090D' ? 0 : 10;
        context.shadowColor = paintColor;
    };

    paintCanvasEl.addEventListener('pointerdown', event => {
        if (event.button !== undefined && event.button !== 0) return;
        isPainting = true;
        paintCanvasEl.setPointerCapture(event.pointerId);
        const context = paintCanvasEl.getContext('2d');
        const position = getPos(event);
        configureBrush(context);
        context.beginPath();
        context.moveTo(position.x, position.y);
        // A click without movement should still leave a visible dot.
        context.lineTo(position.x + 0.01, position.y + 0.01);
        context.stroke();
    });

    paintCanvasEl.addEventListener('pointermove', event => {
        if (!isPainting) return;
        const context = paintCanvasEl.getContext('2d');
        const position = getPos(event);
        configureBrush(context);
        context.lineTo(position.x, position.y);
        context.stroke();
    });

    const stopPaint = event => {
        isPainting = false;
        if (event?.pointerId !== undefined && paintCanvasEl.hasPointerCapture(event.pointerId)) {
            paintCanvasEl.releasePointerCapture(event.pointerId);
        }
    };
    paintCanvasEl.addEventListener('pointerup', stopPaint);
    paintCanvasEl.addEventListener('pointercancel', stopPaint);
    paintCanvasEl.addEventListener('lostpointercapture', () => { isPainting = false; });
}
