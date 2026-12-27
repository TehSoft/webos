const termOutput = document.getElementById('terminalOutput');
const termInput = document.getElementById('terminalInput');
let termHistory = [];
let termHistoryIdx = -1;

function printTerm(text, className = '') {
    const line = document.createElement('div');
    if (className) line.className = className;
    line.textContent = text;
    termOutput.appendChild(line);
    const win = document.getElementById('terminalWindow');
    win.scrollTop = win.scrollHeight;
}

function clearTerminal() {
    termOutput.replaceChildren();
}

function openTerminal() {
    activatePanel('terminal');
    if (termOutput.children.length === 0) {
        printTerm('TehOS Web Edition [Verzió 1.0.0]', 'terminal-line-sys');
        printTerm('Írd be a "help" parancsot az elérhető utasításokhoz.\n', 'terminal-line-sys');
    }
    setTimeout(() => termInput.focus(), 60);
}

function runCommand(rawCmd) {
    const trimmed = rawCmd.trim();
    printTerm('user@tehos:~$ ' + rawCmd, 'terminal-line-cmd');
    if (!trimmed) return;

    termHistory.push(trimmed);
    termHistoryIdx = termHistory.length;

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(' ');

    switch (cmd) {
        case 'help':
            printTerm(
                'Elérhető parancsok:\n' +
                '  help          - Parancsok listázása\n' +
                '  neofetch      - Rendszerinformációk megjelenítése\n' +
                '  matrix        - Képernyővédő indítása\n' +
                '  theme         - Váltás a piros és mátrixzöld téma között\n' +
                '  open [app]    - Alkalmazás indítása (calculator, paint, tehscript, snake, music, focus, notepad, computer, settings, files, webdashers)\n' +
                '  date          - Aktuális dátum és idő\n' +
                '  echo [szöveg] - Szöveg kiírása\n' +
                '  clear         - Képernyő törlése\n' +
                '  exit          - Terminál bezárása'
            );
            break;

        case 'neofetch':
            const logoLines = [
                ' ████████╗███████╗██╗  ██╗ ██████╗ ███████╗',
                ' ╚══██╔══╝██╔════╝██║  ██║██╔═══██╗██╔════╝',
                '    ██║   █████╗  ███████║██║   ██║███████╗',
                '    ██║   ██╔══╝  ██╔══██║██║   ██║╚════██║',
                '    ██║   ███████╗██║  ██║╚██████╔╝███████║',
                '    ╚═╝   ╚══════╝╚═╝  ╚═╝ ╚═════╝ ╚══════╝  WE'
            ];

            logoLines.forEach(row => {
                const line = document.createElement('div');
                line.className = 'terminal-line-cmd';
                line.style.whiteSpace = 'pre';
                line.style.lineHeight = '1.15';
                line.style.fontFamily = 'monospace';
                line.textContent = row;
                termOutput.appendChild(line);
            });

            printTerm(
                '\nOS:        TehOS Web Edition\n' +
                'Kernel:    HTML5 / CSS3 / Vanilla JS\n' +
                'Téma:      ' + (document.body.classList.contains('matrix-mode') ? 'Mátrixzöld' : 'Sötétvörös') + '\n' +
                'Felbontás: ' + window.innerWidth + 'x' + window.innerHeight + '\n' +
                'Licenc:    GNU GPLv3'
            );
            break;

        case 'matrix':
            printTerm('Mátrix képernyővédő indítása...');
            setTimeout(() => startMatrixRain(), 350);
            break;

        case 'theme':
            toggleThemeHue();
            const isMatrix = document.body.classList.contains('matrix-mode');
            printTerm('Téma átváltva: ' + (isMatrix ? 'Mátrixzöld' : 'Sötétvörös'));
            break;

        case 'open':
            const appMap = {
                calculator: () => activatePanel('calculator'),
                paint: () => openPaintPanel(),
                tehscript: () => openTehScript(),
                snake: () => openSnakePanel(),
                music: () => activatePanel('music'),
                focus: () => activatePanel('focus'),
                notepad: () => activatePanel('notepad'),
                computer: () => activatePanel('myComputer'),
                terminal: () => activatePanel('terminal'),
                settings: () => activatePanel('settings'),
                files: () => openFileManager(),
                webdashers: () => openWebDashers()
            };
            if (appMap[arg.toLowerCase()]) {
                appMap[arg.toLowerCase()]();
                printTerm('Indítás: ' + arg + '...');
            } else {
                printTerm('Ismeretlen alkalmazás. Elérhető: calculator, paint, tehscript, snake, music, focus, notepad, computer, terminal, settings, files, webdashers.');
            }
            break;

        case 'date':
            printTerm(new Date().toLocaleString('hu-HU'));
            break;

        case 'echo':
            printTerm(arg || '');
            break;

        case 'clear':
            clearTerminal();
            break;

        case 'exit':
            closePanel('terminal');
            break;

        default:
            printTerm(`bash: ${cmd}: a parancs nem található (írd be: help)`);
    }
}

termInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        runCommand(termInput.value);
        termInput.value = '';
    } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (termHistoryIdx > 0) {
            termHistoryIdx--;
            termInput.value = termHistory[termHistoryIdx];
        }
    } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (termHistoryIdx < termHistory.length - 1) {
            termHistoryIdx++;
            termInput.value = termHistory[termHistoryIdx];
        } else {
            termHistoryIdx = termHistory.length;
            termInput.value = '';
        }
    }
});
