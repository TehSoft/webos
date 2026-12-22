const DEFAULT_TEHSCRIPT = `// Gondoltam egy számra (1 és 10 között)!
let titok = random(1, 10)
let tipp = 0

print "Gondoltam egy számra 1 és 10 között!"

repeat inf
    input tipp = "Melyik számra gondoltam? (1-10)"
    
    if tipp == titok
        print "Telitalálat! A szám a(z) " + titok + " volt!"
        toast "Gratulálok, eltaláltad!"
        beep
        break
    else
        if tipp < titok
            print tipp + " -> Ennél NAGYOBB számra gondoltam!"
        else
            print tipp + " -> Ennél KISEBB számra gondoltam!"
        end
    end
end`;

let tehScriptAbort = false;
let tehScriptRunning = false;

function openTehScript() {
    activatePanel('tehscript');
    const editor = document.getElementById('tehscriptEditor');
    if (editor && !editor.value.trim()) {
        editor.value = DEFAULT_TEHSCRIPT;
    }
}

function loadTehScriptExample() {
    const editor = document.getElementById('tehscriptEditor');
    if (editor) {
        editor.value = DEFAULT_TEHSCRIPT;
        showToast('Példakód betöltve.');
    }
}

function stopTehScript() {
    if (tehScriptRunning) {
        tehScriptAbort = true;
        showToast('Program leállítása...');
    }
}

function clearTehScriptConsole() {
    const out = document.getElementById('tehscriptConsole');
    if (out) out.replaceChildren();
}

function logTehScript(msg, type = '') {
    const out = document.getElementById('tehscriptConsole');
    if (!out) return;
    const line = document.createElement('div');
    if (type) line.className = type;
    line.textContent = msg;
    out.appendChild(line);
    out.scrollTop = out.scrollHeight;
}

function evalTehExpr(expr, vars) {
    let trimmed = expr.trim();

    // random(min, max) feloldása kifejezésen belül
    trimmed = trimmed.replace(/\brandom\(\s*([^,]+)\s*,\s*([^)]+)\s*\)/g, (_, minExpr, maxExpr) => {
        const min = Math.ceil(Number(evalMathExpr(minExpr, vars)));
        const max = Math.floor(Number(evalMathExpr(maxExpr, vars)));
        return Math.floor(Math.random() * (max - min + 1)) + min;
    });

    if (trimmed.includes('"') || /[a-zA-Z_]/.test(trimmed)) {
        const parts = trimmed.split('+').map(p => p.trim());
        if (parts.some(p => p.startsWith('"') && p.endsWith('"'))) {
            return parts.map(p => {
                if (p.startsWith('"') && p.endsWith('"')) return p.slice(1, -1);
                if (Object.prototype.hasOwnProperty.call(vars, p)) return vars[p];
                return evalMathExpr(p, vars);
            }).join('');
        }
    }
    return evalMathExpr(trimmed, vars);
}

function evalMathExpr(expr, vars) {
    let replaced = expr.replace(/\b[a-zA-Z_][a-zA-Z0-9_]*\b/g, name => {
        if (Object.prototype.hasOwnProperty.call(vars, name)) {
            const val = vars[name];
            return typeof val === 'string' ? JSON.stringify(val) : val;
        }
        throw new Error(`Ismeretlen változó: "${name}"`);
    });
    if (/[^0-9+\-*/().<>=!&|\s"']/.test(replaced)) {
        throw new Error(`Érvénytelen kifejezés: ${expr}`);
    }
    return Function('"use strict"; return (' + replaced + ')')();
}

const tehSleep = ms => new Promise(res => setTimeout(res, ms));

async function executeTehScript(code) {
    const vars = {};
    const lines = code.split('\n');

    function findBlockBounds(startIdx, endIdx, allowElse) {
        let depth = 1;
        let elseIdx = -1;
        let closeIdx = startIdx + 1;

        while (closeIdx <= endIdx && depth > 0) {
            const l = lines[closeIdx].trim();
            if (l.startsWith('repeat ') || l.startsWith('if ')) {
                depth++;
            } else if (l === 'else' && depth === 1 && allowElse) {
                if (elseIdx !== -1) throw new Error(`Dupla "else" a(z) ${closeIdx + 1}. sorban`);
                elseIdx = closeIdx;
            } else if (l === 'end') {
                depth--;
                if (depth === 0) break;
            }
            closeIdx++;
        }

        if (depth !== 0) {
            throw new Error(`Hiányzó "end" lezárás a(z) ${startIdx + 1}. sor blokkjához`);
        }
        return { elseIdx, closeIdx };
    }

    async function runBlock(startIdx, endIdx) {
        let i = startIdx;
        while (i <= endIdx) {
            if (tehScriptAbort) throw new Error('Felhasználó által megszakítva.');

            const raw = lines[i].trim();
            if (!raw || raw.startsWith('//')) {
                i++;
                continue;
            }

            if (raw === 'break') {
                return 'BREAK';
            }

            if (raw.startsWith('repeat ')) {
                const { closeIdx } = findBlockBounds(i, endIdx, false);
                const countExpr = raw.slice(7).trim();
                const isInf = countExpr === 'inf';
                const count = isInf ? Infinity : Number(evalTehExpr(countExpr, vars));

                if (!isInf && (!Number.isFinite(count) || count < 0 || count > 10000)) {
                    throw new Error(`Érvénytelen ismétlésszám (${i + 1}. sor)`);
                }

                for (let r = 0; r < count; r++) {
                    if (tehScriptAbort) throw new Error('Felhasználó által megszakítva.');
                    const signal = await runBlock(i + 1, closeIdx - 1);
                    if (signal === 'BREAK') break;
                    if (isInf) await tehSleep(20);
                }
                i = closeIdx + 1;
                continue;
            }

            if (raw.startsWith('if ')) {
                const { elseIdx, closeIdx } = findBlockBounds(i, endIdx, true);
                const condExpr = raw.slice(3).trim();
                if (evalTehExpr(condExpr, vars)) {
                    const trueEnd = elseIdx !== -1 ? elseIdx - 1 : closeIdx - 1;
                    const signal = await runBlock(i + 1, trueEnd);
                    if (signal === 'BREAK') return 'BREAK';
                } else if (elseIdx !== -1) {
                    const signal = await runBlock(elseIdx + 1, closeIdx - 1);
                    if (signal === 'BREAK') return 'BREAK';
                }
                i = closeIdx + 1;
                continue;
            }

            if (raw === 'end' || raw === 'else') {
                throw new Error(`Váratlan "${raw}" kulcsszó a(z) ${i + 1}. sorban`);
            }

            // Egysoros utasítások
            if (raw.startsWith('let ')) {
                const rest = raw.slice(4);
                const eqIdx = rest.indexOf('=');
                if (eqIdx === -1) throw new Error(`Hibás értékadás (${i + 1}. sor): hiányzó "="`);
                const varName = rest.slice(0, eqIdx).trim();
                const valExpr = rest.slice(eqIdx + 1).trim();
                vars[varName] = evalTehExpr(valExpr, vars);
            } else if (raw.startsWith('input ')) {
                const rest = raw.slice(6);
                const eqIdx = rest.indexOf('=');
                if (eqIdx === -1) throw new Error(`Hibás input (${i + 1}. sor): használat -> input valtozo = "Kérdés"`);
                const varName = rest.slice(0, eqIdx).trim();
                const promptText = String(evalTehExpr(rest.slice(eqIdx + 1).trim(), vars));
                const answer = window.prompt(promptText);
                if (answer === null) {
                    tehScriptAbort = true;
                    throw new Error('Bevitel megszakítva.');
                }
                const asNum = Number(answer.trim());
                vars[varName] = (answer.trim() !== '' && Number.isFinite(asNum)) ? asNum : answer;
            } else if (raw.startsWith('print ')) {
                const val = evalTehExpr(raw.slice(6), vars);
                logTehScript('> ' + val);
            } else if (raw.startsWith('toast ')) {
                const val = evalTehExpr(raw.slice(6), vars);
                showToast(String(val));
            } else if (raw.startsWith('sleep ')) {
                const ms = Number(evalTehExpr(raw.slice(6), vars));
                if (Number.isFinite(ms) && ms > 0) await tehSleep(ms);
            } else if (raw === 'theme') {
                toggleThemeHue();
            } else if (raw === 'beep') {
                playRetroChime();
            } else if (raw.startsWith('open ')) {
                const target = raw.slice(5).trim().toLowerCase();
                if (target === 'snake') openSnakePanel();
                else if (target === 'terminal') openTerminal();
                else activatePanel(target);
            } else {
                throw new Error(`Ismeretlen utasítás (${i + 1}. sor): ${raw}`);
            }
            i++;
        }
        return null;
    }

    await runBlock(0, lines.length - 1);
}

async function runTehScriptEditor() {
    if (tehScriptRunning) {
        showToast('Már fut egy program! Előbb állítsd le.');
        return;
    }
    clearTehScriptConsole();
    tehScriptAbort = false;
    tehScriptRunning = true;
    const code = document.getElementById('tehscriptEditor').value;
    try {
        await executeTehScript(code);
        logTehScript('✓ Program lefutott.', 'tehscript-ok');
    } catch (err) {
        logTehScript('Hiba: ' + err.message, 'tehscript-err');
    } finally {
        tehScriptRunning = false;
    }
}

const tehEditorEl = document.getElementById('tehscriptEditor');
if (tehEditorEl) {
    tehEditorEl.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') {
            e.preventDefault();
            const start = tehEditorEl.selectionStart;
            const end = tehEditorEl.selectionEnd;
            tehEditorEl.value = tehEditorEl.value.substring(0, start) + '    ' + tehEditorEl.value.substring(end);
            tehEditorEl.selectionStart = tehEditorEl.selectionEnd = start + 4;
        } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            runTehScriptEditor();
        }
    });
}