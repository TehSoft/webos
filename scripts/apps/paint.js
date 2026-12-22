let paintColor = '#FF1744';
let isPainting = false;
let paintInitialized = false;

function initPaintCanvas() {
    const canvas = document.getElementById('paintCanvas');
    if (!canvas) return;
    const wrap = canvas.parentElement;
    canvas.width = wrap.clientWidth || 640;
    canvas.height = wrap.clientHeight || 360;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#09090D';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    paintInitialized = true;
}

function openPaintPanel() {
    activatePanel('paint');
    setTimeout(() => {
        if (!paintInitialized) initPaintCanvas();
    }, 30);
}

function setPaintColor(color, btn) {
    paintColor = color;
    document.querySelectorAll('.paint-swatch').forEach(el => el.classList.remove('active'));
    if (btn) btn.classList.add('active');
}

function clearPaintCanvas() {
    const canvas = document.getElementById('paintCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#09090D';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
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
    const getPos = (e) => {
        const rect = paintCanvasEl.getBoundingClientRect();
        return {
            x: (e.clientX - rect.left) * (paintCanvasEl.width / rect.width),
            y: (e.clientY - rect.top) * (paintCanvasEl.height / rect.height)
        };
    };

    paintCanvasEl.addEventListener('pointerdown', (e) => {
        isPainting = true;
        paintCanvasEl.setPointerCapture(e.pointerId);
        const ctx = paintCanvasEl.getContext('2d');
        const pos = getPos(e);
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y);
    });

    paintCanvasEl.addEventListener('pointermove', (e) => {
        if (!isPainting) return;
        const ctx = paintCanvasEl.getContext('2d');
        const pos = getPos(e);
        const size = document.getElementById('paintBrushSize').value;
        ctx.lineWidth = size;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = paintColor;
        ctx.shadowBlur = paintColor === '#09090D' ? 0 : 10;
        ctx.shadowColor = paintColor;
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();
    });

    const stopPaint = () => { isPainting = false; };
    paintCanvasEl.addEventListener('pointerup', stopPaint);
    paintCanvasEl.addEventListener('pointercancel', stopPaint);
}
