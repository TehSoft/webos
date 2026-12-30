/* TehOS WE 1.3 – Notes Pro, Task Manager and Error Logger. */
const NOTES_STORAGE_KEY = 'tehos_notes_pro_v1';
const ERROR_LOG_KEY = 'tehos_error_log_v1';
let notesItems = readNotes();
let activeNoteId = null;
let errorLogItems = readErrorLog();

function readNotes() {
    try {
        const value = JSON.parse(safeStorageGet(NOTES_STORAGE_KEY, '[]'));
        return Array.isArray(value) ? value : [];
    } catch (error) { return []; }
}
function saveNotes() {
    const saved = safeStorageSet(NOTES_STORAGE_KEY, JSON.stringify(notesItems));
    const status = document.getElementById('notesSaveStatus');
    if (status) status.textContent = saved ? 'Minden módosítás mentve' : 'A mentés csak ebben a munkamenetben érhető el';
    return saved;
}
function renderNotesList() {
    const list = document.getElementById('notesList');
    if (!list) return;
    const query = (document.getElementById('notesSearch')?.value || '').trim().toLocaleLowerCase('hu');
    list.replaceChildren();
    const filtered = notesItems.filter(note => (note.title + ' ' + note.content).toLocaleLowerCase('hu').includes(query));
    if (!filtered.length) {
        const empty = document.createElement('div');
        empty.className = 'productivity-empty';
        empty.textContent = notesItems.length ? 'Nincs találat.' : 'Még nincs jegyzet. Hozz létre egyet!';
        list.appendChild(empty);
        return;
    }
    filtered.sort((a, b) => b.updatedAt - a.updatedAt).forEach(note => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'note-list-item' + (note.id === activeNoteId ? ' active' : '');
        const title = document.createElement('strong'); title.textContent = note.title || 'Névtelen jegyzet';
        const preview = document.createElement('span'); preview.textContent = (note.content || '').replace(/\s+/g, ' ').slice(0, 76) || 'Üres jegyzet';
        const date = document.createElement('small');
        date.textContent = new Date(note.updatedAt).toLocaleString('hu-HU', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        button.append(title, preview, date);
        button.addEventListener('click', () => selectNote(note.id));
        list.appendChild(button);
    });
}
function selectNote(id) {
    const note = notesItems.find(item => item.id === id);
    if (!note) return;
    activeNoteId = id;
    document.getElementById('notesTitle').value = note.title;
    document.getElementById('notesContent').value = note.content;
    renderNotesList(); updateNotePreview();
}
function createNote() {
    const now = Date.now();
    const note = { id: 'note-' + now.toString(36) + '-' + Math.random().toString(36).slice(2, 7), title: 'Új jegyzet', content: '', createdAt: now, updatedAt: now };
    notesItems.unshift(note); activeNoteId = note.id; saveNotes(); selectNote(note.id);
    document.getElementById('notesTitle').focus(); document.getElementById('notesTitle').select();
}
function updateActiveNote() {
    const note = notesItems.find(item => item.id === activeNoteId);
    if (!note) return;
    note.title = document.getElementById('notesTitle').value.trim().slice(0, 90) || 'Névtelen jegyzet';
    note.content = document.getElementById('notesContent').value;
    note.updatedAt = Date.now(); saveNotes(); renderNotesList(); updateNotePreview();
}
function deleteActiveNote() {
    if (!activeNoteId) return;
    const note = notesItems.find(item => item.id === activeNoteId);
    if (!note || !confirm('Törlöd ezt a jegyzetet?')) return;
    notesItems = notesItems.filter(item => item.id !== activeNoteId); activeNoteId = null;
    saveNotes();
    document.getElementById('notesTitle').value = ''; document.getElementById('notesContent').value = '';
    renderNotesList(); updateNotePreview();
}
function exportActiveNote() {
    const note = notesItems.find(item => item.id === activeNoteId);
    if (!note) { showToast('Nincs kiválasztott jegyzet.'); return; }
    const blob = new Blob(['# ' + note.title + '\n\n' + note.content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a');
    link.href = url; link.download = (note.title || 'jegyzet').replace(/[\\/:*?"<>|]+/g, '_') + '.md';
    link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function updateNotePreview() {
    const preview = document.getElementById('notesPreview');
    if (preview) preview.textContent = document.getElementById('notesContent')?.value || 'A Markdown-előnézet itt jelenik meg.';
}
function openNotesPro() {
    activatePanel('notes'); renderNotesList();
    if (!activeNoteId && notesItems.length) selectNote(notesItems[0].id); else updateNotePreview();
}

function renderTaskManager() {
    const list = document.getElementById('taskManagerList');
    if (!list) return;
    list.replaceChildren();
    const panels = Array.from(document.querySelectorAll('.content-panel.active')).filter(panel => panel.id !== 'panel-taskmanager');
    if (!panels.length) {
        const empty = document.createElement('div'); empty.className = 'productivity-empty';
        empty.textContent = 'Nincs más megnyitott alkalmazás.'; list.appendChild(empty);
    }
    panels.forEach(panel => {
        const name = panel.id.replace('panel-', '');
        const details = panelDetails[name] || { icon: '▣', title: name };
        const row = document.createElement('div'); row.className = 'task-row';
        const identity = document.createElement('div'); identity.className = 'task-identity';
        const icon = document.createElement('span'); icon.textContent = details.icon;
        const labels = document.createElement('div'); const title = document.createElement('strong'); title.textContent = getPanelTitle(name);
        const state = document.createElement('small'); state.textContent = panel.classList.contains('minimized') ? 'Minimalizálva' : (name === activePanelName ? 'Aktív ablak' : 'Fut');
        labels.append(title, state); identity.append(icon, labels);
        const actions = document.createElement('div'); actions.className = 'task-actions';
        const activate = document.createElement('button'); activate.type = 'button'; activate.className = 'system-button'; activate.textContent = 'Előtérbe';
        activate.addEventListener('click', () => focusPanel(name));
        const close = document.createElement('button'); close.type = 'button'; close.className = 'system-button danger'; close.textContent = 'Bezárás';
        close.addEventListener('click', () => { closePanel(name); renderTaskManager(); });
        actions.append(activate, close); row.append(identity, actions); list.appendChild(row);
    });
    const memory = document.getElementById('taskMemoryInfo');
    if (memory) {
        const bytes = performance.memory?.usedJSHeapSize;
        memory.textContent = bytes ? `JS-memória: ${(bytes / 1048576).toFixed(1)} MB` : 'JS-memória: a böngésző nem teszi elérhetővé ezt az adatot';
    }
    const device = document.getElementById('taskDeviceInfo');
    if (device) {
        const parts = [];
        if (navigator.deviceMemory) parts.push(`Eszközmemória: kb. ${navigator.deviceMemory} GB`);
        if (navigator.hardwareConcurrency) parts.push(`Logikai CPU-magok: ${navigator.hardwareConcurrency}`);
        device.textContent = parts.join(' · ') || 'Részletes hardveradatokat a böngésző nem szolgáltat.';
    }
}
function openTaskManager() { activatePanel('taskmanager'); renderTaskManager(); }

function readErrorLog() {
    try { const value = JSON.parse(safeStorageGet(ERROR_LOG_KEY, '[]')); return Array.isArray(value) ? value.slice(-250) : []; }
    catch (error) { return []; }
}
function logTehOSError(level, message, source = '', stack = '') {
    const entry = { time: new Date().toISOString(), level: String(level || 'ERROR').toUpperCase(),
        message: String(message || 'Ismeretlen hiba').slice(0, 1200), source: String(source || '').slice(0, 500), stack: String(stack || '').slice(0, 1800) };
    errorLogItems.push(entry); errorLogItems = errorLogItems.slice(-250);
    safeStorageSet(ERROR_LOG_KEY, JSON.stringify(errorLogItems));
    if (document.getElementById('panel-logger')?.classList.contains('active')) renderErrorLog();
}
window.addEventListener('error', event => logTehOSError('ERROR', event.message || 'JavaScript hiba', event.filename ? `${event.filename}:${event.lineno || 0}:${event.colno || 0}` : '', event.error?.stack || ''));
window.addEventListener('unhandledrejection', event => {
    const reason = event.reason;
    logTehOSError('ERROR', reason?.message || String(reason || 'Nem kezelt Promise-elutasítás'), 'unhandledrejection', reason?.stack || '');
});
function renderErrorLog() {
    const list = document.getElementById('errorLogList'); const count = document.getElementById('errorLogCount');
    if (!list) return;
    list.replaceChildren(); if (count) count.textContent = `${errorLogItems.length} bejegyzés`;
    if (!errorLogItems.length) {
        const empty = document.createElement('div'); empty.className = 'productivity-empty';
        empty.textContent = 'Még nincs naplózott hiba. A TehOS a következő JavaScript-hibákat itt fogja megjeleníteni.'; list.appendChild(empty); return;
    }
    errorLogItems.slice().reverse().forEach(entry => {
        const row = document.createElement('details'); row.className = 'error-log-entry';
        const summary = document.createElement('summary'); const label = document.createElement('strong');
        label.textContent = `[${entry.level}] ${entry.message}`;
        const time = document.createElement('small'); time.textContent = new Date(entry.time).toLocaleString('hu-HU');
        summary.append(label, time); row.appendChild(summary);
        const detail = document.createElement('pre'); detail.textContent = [entry.source, entry.stack].filter(Boolean).join('\n');
        row.appendChild(detail); list.appendChild(row);
    });
}
function openErrorLogger() { activatePanel('logger'); renderErrorLog(); }
function exportErrorLog() {
    const blob = new Blob([JSON.stringify(errorLogItems, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a');
    link.href = url; link.download = `tehos-error-log-${new Date().toISOString().slice(0, 10)}.json`;
    link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function clearErrorLog() {
    if (!confirm('Biztosan törlöd a teljes hibanaplót?')) return;
    errorLogItems = []; safeStorageSet(ERROR_LOG_KEY, '[]'); renderErrorLog();
}

document.addEventListener('DOMContentLoaded', () => { renderNotesList(); renderTaskManager(); renderErrorLog(); }, { once: true });
