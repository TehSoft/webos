const gridCount = 21;
let tileSize = 20;
let snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
let food = { x: 15, y: 10 };
let dx = 1;
let dy = 0;
let score = 0;

function resizeSnakeCanvas() {
    const canvas = document.getElementById('snakeCanvas');
    const stage = canvas ? canvas.parentElement : null;
    if (!canvas || !stage) return;

    const availableWidth = stage.clientWidth - 16;
    const availableHeight = stage.clientHeight - 36;
    const rawSize = Math.max(210, Math.min(availableWidth, availableHeight));
    const snappedSize = Math.floor(rawSize / gridCount) * gridCount;

    if (canvas.width !== snappedSize) {
        canvas.width = snappedSize;
        canvas.height = snappedSize;
        tileSize = snappedSize / gridCount;
    }
}

function openSnakePanel() {
    activatePanel('snake');
    setTimeout(() => {
        resizeSnakeCanvas();
        resetSnake();
    }, 30);
}

function resetSnake() {
    resizeSnakeCanvas();
    snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
    dx = 1;
    dy = 0;
    score = 0;
    document.getElementById('snakeScore').textContent = score;
    placeFood();
}

function placeFood() {
    food = {
        x: Math.floor(Math.random() * gridCount),
        y: Math.floor(Math.random() * gridCount)
    };
}

function gameLoop() {
    if (activePanelName !== 'snake' || document.getElementById('fullscreenStart').classList.contains('open')) {
        return;
    }
    resizeSnakeCanvas();
    const canvas = document.getElementById('snakeCanvas');
    const ctx = canvas.getContext('2d');
    const size = canvas.width;

    const head = {
        x: (snake[0].x + dx + gridCount) % gridCount,
        y: (snake[0].y + dy + gridCount) % gridCount
    };

    if (snake.some(seg => seg.x === head.x && seg.y === head.y)) {
        resetSnake();
        return;
    }

    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) {
        score += 10;
        document.getElementById('snakeScore').textContent = score;
        placeFood();
    } else {
        snake.pop();
    }

    ctx.fillStyle = '#09090D';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.lineWidth = 1;
    for (let i = 1; i < gridCount; i++) {
        const pos = i * tileSize;
        ctx.beginPath();
        ctx.moveTo(pos, 0);
        ctx.lineTo(pos, size);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, pos);
        ctx.lineTo(size, pos);
        ctx.stroke();
    }

    ctx.fillStyle = '#FF1744';
    ctx.beginPath();
    ctx.arc(food.x * tileSize + tileSize / 2, food.y * tileSize + tileSize / 2, tileSize * 0.34, 0, Math.PI * 2);
    ctx.fill();

    const pad = Math.max(2, Math.round(tileSize * 0.1));
    snake.forEach((seg, i) => {
        ctx.fillStyle = i === 0 ? '#FFFFFF' : '#FF5252';
        ctx.fillRect(seg.x * tileSize + pad, seg.y * tileSize + pad, tileSize - pad * 2, tileSize - pad * 2);
    });
}

setInterval(gameLoop, 115);

document.addEventListener('keydown', function (e) {
    if (activePanelName === 'snake' && !document.getElementById('fullscreenStart').classList.contains('open')) {
        if ((e.key === 'ArrowUp' || e.key === 'w') && dy === 0) { dx = 0; dy = -1; }
        if ((e.key === 'ArrowDown' || e.key === 's') && dy === 0) { dx = 0; dy = 1; }
        if ((e.key === 'ArrowLeft' || e.key === 'a') && dx === 0) { dx = -1; dy = 0; }
        if ((e.key === 'ArrowRight' || e.key === 'd') && dx === 0) { dx = 1; dy = 0; }
    }
});
