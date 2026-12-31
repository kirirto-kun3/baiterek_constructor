// Этикетки тубуса для трёх вариантов айдентики. Развёртка 4096x2680, лицевая сторона по центру.
import { bandRows } from '../../brandbook/ornament.js';

export const LABEL = { w: 4096, h: 2680 };
const SLANT = Math.tan((18.62 * Math.PI) / 180);
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Нет файла ' + src)); i.src = src; });
const canvas = (w = LABEL.w, h = LABEL.h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let logo;
async function shape() { if (!logo) { const d = await (await fetch('/brandbook/assets/logo/logo.json')).json(); logo = { w: d.width, slant: d.slant, path: new Path2D(d.R + d.N + d.O) }; } return logo; }
/** Логотип шириной width, центр в (x, y). */
export function drawLogo(c, x, y, width, fill, turn = 0) { const k = width / logo.w; c.save(); c.translate(x, y); c.rotate(turn); c.scale(k, k); c.translate(-logo.w / 2, -50); c.fillStyle = fill; c.fill(logo.path, 'evenodd'); c.restore(); }
function text(c, str, x, y, font, fill, { align = 'center', spacing = '0px', stretch = 'normal' } = {}) { c.save(); c.font = font; c.fontStretch = stretch; c.letterSpacing = spacing; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillStyle = fill; c.fillText(str, x, y); c.restore(); }
const fit = (c, img, x, bottom, h) => { const w = (img.width / img.height) * h; c.drawImage(img, x - w / 2, bottom - h, w, h); };
const RENDER = '/brandbook/assets/render/';

async function fire() {
  await Promise.all([shape(), document.fonts.load("oblique 10deg 1000 100px 'RNO Flex'", 'БӘЙТЕРЕК ASTANA')]);
  const tower = await load(RENDER + 'cut_tower.webp'), a = canvas(), c = a.getContext('2d'), { w, h } = LABEL;
  c.fillStyle = '#c90809'; c.fillRect(0, 0, w, h);
  const stripe = (x, width, fill) => { c.fillStyle = fill; for (const o of [-w, -w / 2, 0, w / 2, w]) { c.beginPath(); c.moveTo(x + o, h); c.lineTo(x + o + width, h); c.lineTo(x + o + width + h * SLANT, 0); c.lineTo(x + o + h * SLANT, 0); c.fill(); } };
  const x0 = w / 2 - 830; stripe(x0, 330, '#ffea35'); stripe(x0 + 390, 200, '#ff7a1a'); stripe(x0 + 650, 90, '#fff4e2');
  drawLogo(c, w / 2, 430, 1200, '#fff'); fit(c, tower, w / 2 + 10, 2330, 1700);
  c.fillStyle = '#c90809'; c.fillRect(0, 2330, w, 350);
  text(c, 'БӘЙТЕРЕК', w / 2, 2520, "oblique 10deg 1000 176px 'RNO Flex'", '#ffea35', { stretch: 'ultra-expanded' }); text(c, 'ASTANA', w / 2, 2618, "oblique 10deg 800 66px 'RNO Flex'", '#fff', { stretch: 'ultra-expanded', spacing: '26px' });
  drawLogo(c, 0, 1240, 2000, '#fff', -Math.PI / 2); drawLogo(c, w, 1240, 2000, '#fff', -Math.PI / 2);
  return { color: a };
}

async function heritage() {
  await Promise.all([shape(), document.fonts.load("700 100px 'Literata'", 'Бәйтерек Астана'), document.fonts.load("500 100px 'Golos Text'", 'Астана')]);
  const tower = await load(RENDER + 'cut_tower.webp'), a = canvas(), m = canvas(), c = a.getContext('2d'), f = m.getContext('2d'), { w, h } = LABEL, GOLD = '#d9a441';
  c.fillStyle = '#0c3b27'; c.fillRect(0, 0, w, h); f.fillStyle = '#000'; f.fillRect(0, 0, w, h);
  const foil = (draw) => { draw(c, GOLD); draw(f, '#fff'); };
  const rows = bandRows(8), cols = rows[0].length, s = w / cols, y0 = h - 70 - rows.length * s;
  rows.forEach((r, y) => [...r].forEach((q, x) => { const px = (x + 0.5) * s, py = y0 + (y + 0.5) * s; if (q === 'X') foil((k, col) => { k.fillStyle = col; k.beginPath(); k.arc(px, py, s * 0.44, 0, 7); k.fill(); }); else { c.fillStyle = '#0a3222'; c.beginPath(); c.arc(px, py, s * 0.27, 0, 7); c.fill(); } }));
    foil((k, col) => drawLogo(k, w / 2, 372, 720, col));
  fit(c, tower, w / 2 + 6, 1880, 1370);
  text(c, 'Бәйтерек', w / 2, 2046, "700 216px 'Literata'", '#f3e9d6'); foil((k, col) => text(k, 'Астана', w / 2, 2146, "500 80px 'Golos Text'", col));
  return { color: a, foil: m };
}

async function manual() {
  await Promise.all([shape(), document.fonts.load("800 100px 'Onest'", 'Бәйтерек 0123456789'), document.fonts.load("600 100px 'Onest'", 'Астана')]);
  const art = await load(RENDER + 'line_exploded.webp'), a = canvas(), c = a.getContext('2d'), { w, h } = LABEL, INK = '#10222e';
  c.fillStyle = '#fbfaf6'; c.fillRect(0, 0, w, h); c.fillStyle = '#19a7da'; c.fillRect(0, 2350, w, 330);
  const x = w / 2, k = 2130 / art.height; c.drawImage(art, x - (art.width * k) / 2 + 20, 218, art.width * k, 2130);
  const steps = [[2100, 250], [1810, 190], [1370, 150], [890, 240], [600, 140], [352, 50]];
  steps.forEach(([y, dx], i) => { c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(x - 500, y); c.lineTo(x - dx, y); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(x - dx, y, 13, 0, 7); c.fill(); text(c, String(i + 1), x - 530, y + 58, "800 164px 'Onest'", INK, { align: 'right' }); });
  text(c, 'Бәйтерек', x, 2574, "800 206px 'Onest'", '#fff', { spacing: '-5px' }); drawLogo(c, x + 560, 1290, 1180, INK, -Math.PI / 2);
  for (const o of [0, w]) drawLogo(c, o, 1180, 1900, INK, -Math.PI / 2);
  return { color: a };
}

export const LABELS = { fire, heritage, manual };

/** Логотип на верхней грани крышки: квадратная картинка с прозрачным фоном. */
export async function lidArt(fill, width = 0.62) { await shape(); const a = canvas(1024, 1024); drawLogo(a.getContext('2d'), 512, 512, 1024 * width, fill); return a; }
