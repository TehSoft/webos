let calcExpr = '';

function updateCalcScreen() {
    const disp = document.getElementById('calcDisplay');
    if (disp) disp.textContent = calcExpr || '0';
}

function calcInput(val) {
    if (calcExpr === 'Hiba') calcExpr = '';
    const lastChar = calcExpr.slice(-1);
    const ops = ['+', '-', '*', '/', '%', '.'];
    if (ops.includes(val) && ops.includes(lastChar)) {
        calcExpr = calcExpr.slice(0, -1) + val;
    } else {
        calcExpr += val;
    }
    updateCalcScreen();
}

function calcClear() {
    calcExpr = '';
    const hist = document.getElementById('calcHistory');
    if (hist) hist.textContent = '';
    updateCalcScreen();
}

function calcBackspace() {
    if (calcExpr === 'Hiba') {
        calcClear();
        return;
    }
    calcExpr = calcExpr.slice(0, -1);
    updateCalcScreen();
}

function calcEquals() {
    if (!calcExpr) return;
    try {
        if (/[^0-9+\-*/%.()]/.test(calcExpr)) throw new Error();
        const result = Function('"use strict"; return (' + calcExpr + ')')();
        if (!Number.isFinite(result)) throw new Error();
        const hist = document.getElementById('calcHistory');
        if (hist) hist.textContent = calcExpr + ' =';
        calcExpr = String(Number(result.toFixed(8)));
    } catch {
        calcExpr = 'Hiba';
    }
    updateCalcScreen();
}

document.addEventListener('keydown', (e) => {
    if (activePanelName !== 'calculator' || document.getElementById('fullscreenStart').classList.contains('open')) return;
    if (/^[0-9+\-*/%.]$/.test(e.key)) {
        e.preventDefault();
        calcInput(e.key);
    } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        calcEquals();
    } else if (e.key === 'Backspace') {
        e.preventDefault();
        calcBackspace();
    } else if (e.key === 'Delete') {
        e.preventDefault();
        calcClear();
    }
});
