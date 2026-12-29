'use strict';

// Récords locales, pantalla de inicio y vista de game over.
// Se carga antes de game.js: init() solo se invoca desde los eventos.

const RECORDS_KEY = 'tetris.records';
const MAX_RECORDS = 5;
const DEFAULT_NAME = 'Jugador';
const RESET_LABEL = 'Borrar récords';
const RESET_CONFIRM_LABEL = '¿Seguro? Pulsa otra vez';

const startScreen = document.getElementById('start-screen');
const playBtn = document.getElementById('play-btn');
const gameOverRecords = document.getElementById('gameover-records');
const recordNotice = document.getElementById('record-notice');
const recordForm = document.getElementById('record-form');
const recordName = document.getElementById('record-name');
const resetRecordsBtns = document.querySelectorAll('.records-reset');

let records = emptyRecords();
let storageFailed = false;
let combo = 0;
let runBestCombo = 0;
let pendingRecord = null; // { score, lines } en el top y todavía sin guardar
let ownRecord = null;     // entrada ya guardada de la última partida

function emptyRecords() {
  return { scores: [], bestCombo: 0, maxLines: 0 };
}

function isCount(value) {
  return Number.isInteger(value) && value >= 0;
}

function parseRecords(raw) {
  const result = emptyRecords();
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return result;
  }
  if (!data || typeof data !== 'object') return result;
  if (Array.isArray(data.scores)) {
    result.scores = data.scores
      .filter(e => e && typeof e.name === 'string' && isCount(e.score) && e.score > 0 && isCount(e.lines))
      .map(e => ({ name: e.name.slice(0, 12), score: e.score, lines: e.lines }))
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_RECORDS);
  }
  if (isCount(data.bestCombo)) result.bestCombo = data.bestCombo;
  if (isCount(data.maxLines)) result.maxLines = data.maxLines;
  return result;
}

// Sin almacenamiento disponible los récords viven solo en memoria.
function readRecords() {
  if (!storageFailed) {
    try {
      records = parseRecords(localStorage.getItem(RECORDS_KEY));
    } catch {
      storageFailed = true;
    }
  }
  return records;
}

function writeRecords(data) {
  records = data;
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(data));
  } catch {
    storageFailed = true;
  }
}

// Posición que ocuparía la puntuación, o -1. En empate, la más antigua queda arriba.
function recordRank(scores, value) {
  if (value <= 0) return -1;
  const index = scores.findIndex(e => e.score < value);
  const rank = index === -1 ? scores.length : index;
  return rank < MAX_RECORDS ? rank : -1;
}

function typedName() {
  return recordName.value.trim() || DEFAULT_NAME;
}

function recordRow(entry, position, isOwn) {
  const row = document.createElement('li');
  if (isOwn) row.className = 'own';
  const cells = [
    ['record-pos', `${position}.`],
    ['record-name', entry.name],
    ['record-lines', `${entry.lines} ${entry.lines === 1 ? 'línea' : 'líneas'}`],
    ['record-score', entry.score.toLocaleString()],
  ];
  for (const [className, text] of cells) {
    const cell = document.createElement('span');
    cell.className = className;
    cell.textContent = text;
    row.appendChild(cell);
  }
  return row;
}

function renderRecords() {
  const data = readRecords();
  const scores = [...data.scores];
  let own = null;
  if (pendingRecord) {
    const rank = recordRank(scores, pendingRecord.score);
    if (rank !== -1) {
      own = { name: typedName(), ...pendingRecord };
      scores.splice(rank, 0, own);
      scores.length = Math.min(scores.length, MAX_RECORDS);
    }
  }
  // Las entradas se releen del almacenamiento: la propia se reconoce por valor.
  const ownIndex = own
    ? scores.indexOf(own)
    : scores.findLastIndex(e => ownRecord &&
      e.name === ownRecord.name && e.score === ownRecord.score && e.lines === ownRecord.lines);

  for (const view of document.querySelectorAll('.records')) {
    // La pantalla de inicio nunca muestra resaltados.
    const highlight = startScreen.contains(view) ? -1 : ownIndex;
    view.querySelector('.records-list').replaceChildren(
      ...scores.map((entry, i) => recordRow(entry, i + 1, i === highlight)));
    view.querySelector('.records-empty').classList.toggle('hidden', scores.length > 0);
    view.querySelector('.records-combo').textContent = data.bestCombo;
    view.querySelector('.records-max-lines').textContent = data.maxLines;
  }
}

function showRecordForm(visible) {
  recordNotice.classList.toggle('hidden', !visible);
  recordForm.classList.toggle('hidden', !visible);
}

function savePendingRecord() {
  if (!pendingRecord) return;
  const data = readRecords();
  const rank = recordRank(data.scores, pendingRecord.score);
  if (rank !== -1) {
    ownRecord = { name: typedName(), ...pendingRecord };
    data.scores.splice(rank, 0, ownRecord);
    data.scores.length = Math.min(data.scores.length, MAX_RECORDS);
    writeRecords(data);
  }
  pendingRecord = null;
}

function disarmReset() {
  for (const btn of resetRecordsBtns) {
    btn.textContent = RESET_LABEL;
    btn.classList.remove('armed');
  }
}

// Llamada al empezar cada partida: guarda lo que quedara pendiente.
function resetRunStats() {
  savePendingRecord();
  gameOverRecords.classList.add('hidden'); // #overlay también se usa para la pausa
  ownRecord = null;
  combo = 0;
  runBestCombo = 0;
}

// Combo: piezas consecutivas que limpian al menos una línea.
function trackCombo(clearedLines) {
  combo = clearedLines ? combo + 1 : 0;
  runBestCombo = Math.max(runBestCombo, combo);
}

function showStartScreen() {
  disarmReset();
  renderRecords();
  startScreen.classList.remove('hidden');
}

function showGameOverRecords(finalScore, finalLines) {
  const data = readRecords();
  data.bestCombo = Math.max(data.bestCombo, runBestCombo);
  data.maxLines = Math.max(data.maxLines, finalLines);
  writeRecords(data);

  const qualifies = recordRank(data.scores, finalScore) !== -1;
  pendingRecord = qualifies ? { score: finalScore, lines: finalLines } : null;
  recordName.value = '';
  disarmReset();
  showRecordForm(qualifies);
  renderRecords();
  gameOverRecords.classList.remove('hidden');
  if (qualifies) recordName.focus();
}

playBtn.addEventListener('click', () => {
  startScreen.classList.add('hidden');
  init();
});

recordForm.addEventListener('submit', e => {
  e.preventDefault();
  savePendingRecord();
  showRecordForm(false);
  renderRecords();
});

recordName.addEventListener('input', renderRecords);

// Cerrar o recargar con el formulario abierto no pierde la puntuación.
window.addEventListener('pagehide', () => {
  if (!pendingRecord) return;
  savePendingRecord();
  showRecordForm(false);
});

// No todos los navegadores enfocan un botón al pulsarlo, así que blur no basta.
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('.records-reset')) disarmReset();
});

recordName.addEventListener('keydown', e => {
  e.stopPropagation(); // que P, Escape, flechas, etc. no lleguen al juego
  // Una tecla de juego mantenida al perder no debe escribirse en el nombre.
  if (e.repeat && !recordName.value.trim()) e.preventDefault();
});

for (const btn of resetRecordsBtns) {
  btn.addEventListener('click', () => {
    if (!btn.classList.contains('armed')) {
      btn.classList.add('armed');
      btn.textContent = RESET_CONFIRM_LABEL;
      return;
    }
    writeRecords(emptyRecords());
    ownRecord = null;
    disarmReset();
    renderRecords();
  });
  btn.addEventListener('blur', disarmReset);
}
