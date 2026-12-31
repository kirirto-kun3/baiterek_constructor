// Общие кирпичики трёх брендбуков: логотип, картинки, окно браузера, телефон, краски.
import fs from 'node:fs';

const L = JSON.parse(fs.readFileSync(new URL('../assets/logo/logo.json', import.meta.url), 'utf8'));
export const TAN = Math.tan((18.62 * Math.PI) / 180);

export const logo = (style = '', attrs = '') => `<svg class="logo" style="${style}" viewBox="0 0 ${L.width} 100" role="img" aria-label="RNO" fill="currentColor" fill-rule="evenodd" ${attrs}><path d="${L.R}"/><path d="${L.N}"/><path d="${L.O}"/></svg>`;
export const img = (name, style = '', alt = '') => `<img src="assets/render/${name}.webp" style="${style}" alt="${alt}">`;
export const page = (cls, html) => `<section class="p ${cls}">${html}</section>`;
/** Абсолютный блок: at(x, y, width, html, extra). */
export const at = (x, y, w, html, style = '', cls = '') => `<div class="${cls}" style="position:absolute;left:${x}px;top:${y}px;${w ? `width:${w}px;` : ''}${style}">${html}</div>`;

export const CONTACT = { name: 'Мейрам Валеев', phone: '+7 705 988 89 30' };
export const NAV = ['О компании', 'Сообщество', 'Где купить', 'Партнёрам', 'Контакты'];

/** Окно браузера: сайт свёрстан в 1440x900 и уменьшен до ширины w. */
export const browser = (w, inner, { bar = '#fff', dot = '#0002', radius = 14, shadow = '0 30px 60px #0004' } = {}) => {
  const k = w / 1440; return `<div style="width:${w}px;border-radius:${radius}px;overflow:hidden;box-shadow:${shadow}"><div style="height:34px;background:${bar};display:flex;gap:9px;align-items:center;padding-left:16px">${`<i style="width:11px;height:11px;border-radius:50%;background:${dot}"></i>`.repeat(3)}</div><div style="width:${w}px;height:${Math.round(900 * k)}px;overflow:hidden;position:relative"><div style="width:1440px;height:900px;transform:scale(${k});transform-origin:0 0;position:relative;overflow:hidden">${inner}</div></div></div>`;
};
/** Телефон: экран свёрстан в 390x844 и уменьшен до ширины w. */
export const phone = (w, inner, { body = '#111', shadow = '0 30px 60px #0005' } = {}) => {
  const k = w / 390, b = Math.round(w * 0.034); return `<div style="width:${w + b * 2}px;padding:${b}px;background:${body};border-radius:${Math.round(w * 0.15)}px;box-shadow:${shadow}"><div style="width:${w}px;height:${Math.round(844 * k)}px;border-radius:${Math.round(w * 0.115)}px;overflow:hidden;position:relative"><div style="width:390px;height:844px;transform:scale(${k});transform-origin:0 0;position:relative;overflow:hidden">${inner}</div></div></div>`;
};

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ');
/** Подпись краски. cmyk задаётся вручную: это ориентир, точный цвет подтверждает пробная печать. */
export const ink = (name, hex, cmyk, note = '') => `<div class="ink"><b>${name}</b><span>${hex}</span><span>RGB ${rgb(hex)}</span><span>${/^\d/.test(cmyk) ? 'CMYK ' + cmyk : cmyk}</span>${note ? `<em>${note}</em>` : ''}</div>`;

export const BASE_CSS = `
@import url('fonts/fonts.css');
@page{size:1920px 1080px;margin:0}
*{box-sizing:border-box;margin:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{background:#6b6b6b}
.p{position:relative;width:1920px;height:1080px;overflow:hidden;break-after:page;break-inside:avoid}
.p:last-child{break-after:auto}
img,svg{display:block}.logo{height:auto}
p{text-wrap:pretty}h1,h2,h3{text-wrap:balance;font-weight:inherit}
.abs{position:absolute}
`;
