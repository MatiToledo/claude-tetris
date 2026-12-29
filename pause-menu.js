'use strict';

const MIN_START_LEVEL = 1;
const MAX_START_LEVEL = 10;

const pauseMenu = document.getElementById('pause-menu');
const pauseMainView = document.getElementById('pause-main');
const pauseControlsView = document.getElementById('pause-controls');
const resumeBtn = document.getElementById('resume-btn');
const pauseRestartBtn = document.getElementById('pause-restart-btn');
const controlsBtn = document.getElementById('controls-btn');
const controlsBackBtn = document.getElementById('controls-back-btn');
const levelDownBtn = document.getElementById('level-down-btn');
const levelUpBtn = document.getElementById('level-up-btn');
const startLevelEl = document.getElementById('start-level');

const heldKeys = new Set();
const ignoredKeys = new Set(); // apretadas al cerrar el menú: no actúan hasta su keyup

function isPauseMenuOpen() {
  return !pauseMenu.classList.contains('hidden');
}

function showControlsView(show) {
  pauseMainView.classList.toggle('hidden', show);
  pauseControlsView.classList.toggle('hidden', !show);
}

function openPauseMenu() {
  showControlsView(false);
  pauseMenu.classList.remove('hidden');
  resumeBtn.focus();
}

function closePauseMenu() {
  if (document.activeElement) document.activeElement.blur();
  pauseMenu.classList.add('hidden');
  heldKeys.forEach(code => ignoredKeys.add(code));
}

function changeStartLevel(delta) {
  startLevel = Math.min(MAX_START_LEVEL, Math.max(MIN_START_LEVEL, startLevel + delta));
  startLevelEl.textContent = startLevel;
  levelDownBtn.disabled = startLevel === MIN_START_LEVEL;
  levelUpBtn.disabled = startLevel === MAX_START_LEVEL;
}

// En fase de captura sobre window: corre antes que el handler de juego de game.js.
window.addEventListener('keydown', e => {
  heldKeys.add(e.code);
  if (!e.repeat) ignoredKeys.delete(e.code);
  if (gameOver) return;

  if ((e.code === 'KeyP' || e.code === 'Escape') && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat) return;
    if (e.code === 'Escape' && isPauseMenuOpen() && !pauseControlsView.classList.contains('hidden')) {
      showControlsView(false);
      controlsBtn.focus();
    } else {
      togglePause();
    }
    return;
  }

  if (isPauseMenuOpen()) {
    // Sin preventDefault salvo en repeticiones: Tab, Enter y Espacio manejan los botones.
    e.stopImmediatePropagation();
    if (e.repeat && (e.code === 'Space' || e.code === 'Enter')) e.preventDefault();
  } else if (ignoredKeys.has(e.code)) {
    e.preventDefault();
    e.stopImmediatePropagation();
  }
}, true);

window.addEventListener('keyup', e => {
  heldKeys.delete(e.code);
  ignoredKeys.delete(e.code);
}, true);

window.addEventListener('blur', () => {
  heldKeys.clear();
  ignoredKeys.clear();
});

resumeBtn.addEventListener('click', togglePause);
pauseRestartBtn.addEventListener('click', () => {
  closePauseMenu();
  init();
});
controlsBtn.addEventListener('click', () => {
  showControlsView(true);
  controlsBackBtn.focus();
});
controlsBackBtn.addEventListener('click', () => {
  showControlsView(false);
  controlsBtn.focus();
});
levelDownBtn.addEventListener('click', () => {
  changeStartLevel(-1);
  if (levelDownBtn.disabled) levelUpBtn.focus();
});
levelUpBtn.addEventListener('click', () => {
  changeStartLevel(1);
  if (levelUpBtn.disabled) levelDownBtn.focus();
});

changeStartLevel(0);
