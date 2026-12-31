// Сравнение трёх вариантов одной картинкой: её удобно отправить в чат рядом с PDF.
import { img, logo } from './common.js';

const row = ({ bg, fg, accent, tube, n, name, font, size, kind, text, chips }) => `<section style="position:relative;height:720px;background:${bg};color:${fg};overflow:hidden">
  ${img(tube, 'position:absolute;left:-6px;top:-74px;width:560px')}
  <div style="position:absolute;left:560px;top:64px;color:${accent}">${logo('width:170px')}</div>
  <div style="position:absolute;right:56px;top:52px;font:800 64px/1 Onest;color:${accent}">${n}</div>
  <div style="position:absolute;left:560px;top:${n === 2 ? 158 : 176}px;${font};font-size:${size}px;line-height:1">${name}</div>
  <div style="position:absolute;left:560px;top:336px;width:820px;font:700 46px/1.2 Onest">${kind}</div>
  <div style="position:absolute;left:560px;top:408px;width:800px;font:500 36px/1.4 Onest">${text}</div>
  <div style="position:absolute;left:560px;top:588px;display:flex;gap:12px">${chips.map((c) => `<i style="width:84px;height:62px;background:${c};${c === bg ? `box-shadow:inset 0 0 0 3px ${fg}` : ''}"></i>`).join('')}</div>
</section>`;

export default {
  slug: '3-varianta', title: 'RNO. Три варианта', image: [1440, 2160], css: 'body{background:none;width:1440px}',
  pages: [
    row({ bg: '#C90809', fg: '#FFF4E2', accent: '#FFEA35', tube: 'tube_fire', n: 1, name: 'Огонь', size: 128, font: "font-family:'RNO Flex';font-weight:1000;font-stretch:151%;font-style:oblique 10deg;text-transform:uppercase;color:#FFEA35", kind: 'RNO как игрушка', text: 'Красный с жёлтым из вашего логотипа. Быстро, громко, всё в движении.', chips: ['#C90809', '#FFEA35', '#FF7A1A', '#FFF4E2', '#3A0407'] }),
    row({ bg: '#0C3B27', fg: '#F3E9D6', accent: '#D9A441', tube: 'tube_heritage', n: 2, name: 'Наследие', size: 150, font: 'font-family:Literata;font-weight:700;letter-spacing:-.02em', kind: 'RNO как подарок', text: 'Зелёный с золотом из вашего тубуса. Каждая модель как экспонат в музее.', chips: ['#0C3B27', '#D9A441', '#F3E9D6', '#062017', '#FFC814'] }),
    row({ bg: '#19A7DA', fg: '#10222E', accent: '#10222E', tube: 'tube_manual', n: 3, name: 'Инструкция', size: 142, font: 'font-family:Onest;font-weight:800;letter-spacing:-.05em', kind: 'RNO как конструктор', text: 'Небо, белый и жёлтый самого Бәйтерека. Всё понятно по картинкам, без перевода.', chips: ['#19A7DA', '#FBFAF6', '#FFC814', '#10222E', '#07872F'] }),
  ],
};
