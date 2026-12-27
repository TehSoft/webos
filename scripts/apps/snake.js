const gridCount = 21;
let tileSize = 20;
let snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
let food = { x: 15, y: 10 };
let dx = 1;
let dy = 0;
let score = 0;
let snakeGameOver = false;

function resizeSnakeCanvas() {
    const canvas = document.getElementById('snakeCanvas');
    const stage = canvas ? canvas.parentElement : null;
    if (!canvas || !stage) return;

    const availableWidth = stage.clientWidth - 16;
    const availableHeight = stage.clientHeight - 36;
    const rawSize = Math.max(gridCount * 6, Math.min(availableWidth, availableHeight));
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
    snakeGameOver = false;
    document.getElementById('snakeScore').textContent = score;
    placeFood();
}

function placeFood() {
    const occupied = new Set(snake.map(segment => `${segment.x},${segment.y}`));
    const emptyCells = [];
    for (let y = 0; y < gridCount; y++) {
        for (let x = 0; x < gridCount; x++) {
            if (!occupied.has(`${x},${y}`)) emptyCells.push({ x, y });
        }
    }
    if (emptyCells.length === 0) {
        snakeGameOver = true;
        return;
    }
    food = emptyCells[Math.floor(Math.random() * emptyCells.length)];
}

function drawSnakeGameOver() {
    const canvas = document.getElementById('snakeCanvas');
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = 'rgba(5, 5, 8, 0.76)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `600 ${Math.max(18, tileSize * 1.25)}px system-ui, sans-serif`;
    ctx.fillText('JÁTÉK VÉGE', canvas.width / 2, canvas.height / 2 - tileSize * 0.6);
    ctx.fillStyle = '#FF8A80';
    ctx.font = `500 ${Math.max(11, tileSize * 0.58)}px system-ui, sans-serif`;
    ctx.fillText('Kattints az Újrakezdésre!', canvas.width / 2, canvas.height / 2 + tileSize * 0.8);
}

function gameLoop() {
    if (activePanelName !== 'snake' || document.getElementById('fullscreenStart').classList.contains('open') || snakeGameOver) {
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

    const eating = head.x === food.x && head.y === food.y;
    // The tail moves away on a normal step, so entering its current cell is legal.
    const collisionBody = eating ? snake : snake.slice(0, -1);
    if (collisionBody.some(segment => segment.x === head.x && segment.y === head.y)) {
        snakeGameOver = true;
        drawSnakeGameOver();
        return;
    }

    snake.unshift(head);
    if (eating) {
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

    if (snakeGameOver) drawSnakeGameOver();
}

setInterval(gameLoop, 115);

document.addEventListener('keydown', function (e) {
    if (activePanelName === 'snake' && !snakeGameOver && !document.getElementById('fullscreenStart').classList.contains('open')) {
        if ((e.key === 'ArrowUp' || e.key === 'w') && dy === 0) { dx = 0; dy = -1; }
        if ((e.key === 'ArrowDown' || e.key === 's') && dy === 0) { dx = 0; dy = 1; }
        if ((e.key === 'ArrowLeft' || e.key === 'a') && dx === 0) { dx = -1; dy = 0; }
        if ((e.key === 'ArrowRight' || e.key === 'd') && dx === 0) { dx = 1; dy = 0; }
    }
});
