'use strict';

const SKIN_KEY = 'tetris.skin';

// Paleta retro (la original). Índice = tipo de pieza; 0 es vacío.
const COLORS = [
  null,
  '#4dd0e1', // I - cyan
  '#ffd54f', // O - yellow
  '#ba68c8', // T - purple
  '#81c784', // S - green
  '#e57373', // Z - red
  '#90caf9', // J - pale blue
  '#ffb74d', // L - orange
];

// Cada bloque con efectos caros (glow, textura) se pinta una sola vez en un
// canvas fuera de pantalla y luego solo se copia.
const spriteCache = new Map();

function drawSprite(context, key, px, py, size, pad, paint) {
  let sprite = spriteCache.get(key);
  if (!sprite) {
    sprite = document.createElement('canvas');
    sprite.width = sprite.height = size + pad * 2;
    const sctx = sprite.getContext('2d');
    sctx.translate(pad, pad);
    paint(sctx);
    spriteCache.set(key, sprite);
  }
  context.drawImage(sprite, px - pad, py - pad);
}

function drawRetroBlock(context, px, py, size, color) {
  context.fillStyle = color;
  context.fillRect(px + 1, py + 1, size - 2, size - 2);
  // highlight
  context.fillStyle = 'rgba(255,255,255,0.12)';
  context.fillRect(px + 1, py + 1, size - 2, 4);
}

function drawNeonBlock(context, px, py, size, color) {
  drawSprite(context, `neon|${color}|${size}`, px, py, size, 10, s => {
    s.shadowColor = color;
    s.shadowBlur = 10;
    s.fillStyle = color;
    s.fillRect(2, 2, size - 4, size - 4);
    s.shadowBlur = 0;
    s.fillStyle = 'rgba(0,0,0,0.65)';
    s.fillRect(5, 5, size - 10, size - 10);
  });
}

// Rectángulo redondeado con arcTo: roundRect falta en navegadores antiguos.
function roundedPath(context, x, y, w, h, r) {
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + w, y, x + w, y + h, r);
  context.arcTo(x + w, y + h, x, y + h, r);
  context.arcTo(x, y + h, x, y, r);
  context.arcTo(x, y, x + w, y, r);
  context.closePath();
}

function drawPastelBlock(context, px, py, size, color) {
  roundedPath(context, px + 1.5, py + 1.5, size - 3, size - 3, size / 4);
  context.fillStyle = color;
  context.fill();
  // El contorno mantiene visible la pieza fantasma sobre el fondo claro.
  const ghost = context.globalAlpha < 1;
  context.strokeStyle = ghost ? '#3d2456' : 'rgba(80,50,110,0.55)';
  context.lineWidth = ghost ? 2 : 1;
  context.stroke();
  roundedPath(context, px + 5, py + 4, size - 10, size / 5, size / 10);
  context.fillStyle = 'rgba(255,255,255,0.6)';
  context.fill();
}

function drawPixelBlock(context, px, py, size, color) {
  drawSprite(context, `pixel|${color}|${size}`, px, py, size, 0, s => {
    const inner = size - 2;
    const cell = inner / 7;
    s.fillStyle = color;
    s.fillRect(1, 1, inner, inner);
    for (let i = 0; i < 7; i++) {
      for (let j = 0; j < 7; j++) {
        let shade = null;
        if (i === 0 || j === 0) shade = 'rgba(255,255,255,0.45)';
        if (i === 6 || j === 6) shade = 'rgba(0,0,0,0.4)';
        if (!shade && (i * 3 + j * 5) % 7 === 0) shade = 'rgba(0,0,0,0.25)';
        if (!shade && (i * 5 + j * 2) % 11 === 0) shade = 'rgba(255,255,255,0.3)';
        if (!shade) continue;
        s.fillStyle = shade;
        s.fillRect(1 + i * cell, 1 + j * cell, cell, cell);
      }
    }
  });
}

const SKINS = {
  retro: {
    label: 'Retro',
    colors: COLORS,
    grid: '#22222e',
    drawBlock: drawRetroBlock,
  },
  neon: {
    label: 'Neon',
    colors: [null, '#00f0ff', '#fff01f', '#d400ff', '#39ff14', '#ff1f4b', '#2f7bff', '#ff8a00'],
    grid: '#12122a',
    drawBlock: drawNeonBlock,
  },
  pastel: {
    label: 'Pastel',
    colors: [null, '#a8e6ef', '#fdeca6', '#d9b8e8', '#bfe6c0', '#f6b7bd', '#b9d4f6', '#fdd0a5'],
    grid: '#eee0f1',
    drawBlock: drawPastelBlock,
  },
  pixel: {
    label: 'Pixel art',
    colors: [null, '#29adff', '#ffcc27', '#a4508b', '#38b764', '#e43b44', '#5b6ee1', '#f77622'],
    grid: '#26263a',
    drawBlock: drawPixelBlock,
  },
};

function isSkin(name) {
  return Object.prototype.hasOwnProperty.call(SKINS, name);
}

function loadSkin() {
  try {
    const saved = localStorage.getItem(SKIN_KEY);
    if (isSkin(saved)) return saved;
  } catch {
    // sin acceso a localStorage: se usa la skin por defecto
  }
  return 'retro';
}

let skinName = loadSkin();
document.documentElement.dataset.skin = skinName;

function activeSkin() {
  return SKINS[skinName];
}

function syncSkinButtons() {
  for (const btn of document.querySelectorAll('[data-skin-option]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.skinOption === skinName));
  }
}

function setSkin(name) {
  if (!isSkin(name)) return;
  skinName = name;
  document.documentElement.dataset.skin = name;
  try {
    localStorage.setItem(SKIN_KEY, name);
  } catch {
    // la preferencia no se guarda, pero la skin se aplica igual
  }
  syncSkinButtons();
  document.dispatchEvent(new Event('skinchange'));
}

document.addEventListener('DOMContentLoaded', () => {
  for (const btn of document.querySelectorAll('[data-skin-option]')) {
    btn.addEventListener('click', () => {
      setSkin(btn.dataset.skinOption);
      btn.blur(); // Espacio y flechas siguen yendo al juego
    });
  }
  syncSkinButtons();
});
