let calcExpr = '';

function updateCalcScreen() {
    const disp = document.getElementById('calcDisplay');
    if (disp) disp.textContent = calcExpr || '0';
}

function calcInput(val) {
    if (!/^[0-9.+\-*/%()]$/.test(val)) return;
    if (calcExpr === 'Hiba') calcExpr = '';

    const lastChar = calcExpr.slice(-1);
    const operators = ['+', '-', '*', '/', '%'];

    if (/^[0-9]$/.test(val)) {
        calcExpr += val;
    } else if (val === '.') {
        const currentNumber = calcExpr.split(/[+\-*/%()]/).pop();
        if (currentNumber.includes('.')) return;
        calcExpr += currentNumber === '-' ? '0.' : (currentNumber ? '.' : '0.');
    } else if (val === '(') {
        if (/[0-9)]$/.test(lastChar)) calcExpr += '*';
        calcExpr += '(';
    } else if (val === ')') {
        const openCount = (calcExpr.match(/\(/g) || []).length;
        const closeCount = (calcExpr.match(/\)/g) || []).length;
        if (openCount <= closeCount || !/[0-9)]$/.test(lastChar)) return;
        calcExpr += ')';
    } else if (operators.includes(val)) {
        if (!calcExpr) {
            if (val === '-') calcExpr = '-';
        } else if (operators.includes(lastChar)) {
            if (val === '-' && ['*', '/', '%'].includes(lastChar)) {
                calcExpr += val;
            } else if (!(val === '+' && lastChar === '-')) {
                calcExpr = calcExpr.slice(0, -1) + val;
            }
        } else if (lastChar !== '(') {
            calcExpr += val;
        } else if (val === '-') {
            calcExpr += val;
        }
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
        const expression = calcExpr;
        const result = evaluateSafeExpression(expression);
        if (typeof result !== 'number' || !Number.isFinite(result)) {
            throw new Error('A számológép csak számeredményt tud megjeleníteni.');
        }
        const hist = document.getElementById('calcHistory');
        if (hist) hist.textContent = expression + ' =';
        calcExpr = String(Number(result.toPrecision(12)));
    } catch (error) {
        calcExpr = 'Hiba';
        const hist = document.getElementById('calcHistory');
        if (hist) hist.textContent = error.message || 'Érvénytelen kifejezés';
    }
    updateCalcScreen();
}

document.addEventListener('keydown', (e) => {
    if (activePanelName !== 'calculator' || document.getElementById('fullscreenStart').classList.contains('open')) return;
    if (/^[0-9+\-*/%.()]$/.test(e.key)) {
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
