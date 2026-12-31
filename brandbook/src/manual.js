// Вариант 3 «Инструкция». Основа: сама модель и небо над Астаной. Приём: бренд говорит языком инструкции по сборке: цифра, рисунок, стрелка.
import { at, browser, img, logo, NAV, page, phone, CONTACT } from './common.js';

const SKY = '#19A7DA', INK = '#10222E', WHT = '#FBFAF6', YEL = '#FFC814', GRN = '#07872F', SND = '#DFC78F', GRY = '#A3A8AE';

const box = (x, y, w, h, inner, { bg = WHT, bw = 4, r = 12, style = '' } = {}) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${bg};border:${bw}px solid ${INK};border-radius:${r}px;overflow:hidden;${style}">${inner}</div>`;
/** Полоса прогресса: кубики с двумя шипами, собранные жёлтые. */
const progress = (done, { n = 8, w = 58, x = 0, y = 0, off = WHT } = {}) => { const h = w * 0.36, s = w * 0.2, bw = Math.max(2, w * 0.05); return `<svg style="position:absolute;left:${x}px;top:${y}px" width="${n * (w + 4) + bw}" height="${h + s * 0.7 + bw * 2}" aria-hidden="true">${Array.from({ length: n }, (_, i) => { const X = i * (w + 4) + bw / 2, f = i < done ? YEL : off; return `<g fill="${f}" stroke="${INK}" stroke-width="${bw}"><rect x="${X + w * 0.16}" y="${bw / 2}" width="${s}" height="${s}"/><rect x="${X + w * 0.6}" y="${bw / 2}" width="${s}" height="${s}"/><rect x="${X}" y="${bw / 2 + s * 0.62}" width="${w - bw}" height="${h}"/></g>`; }).join('')}</svg>`; };
/** Шапка шага: крупная цифра, название, прогресс справа внизу. */
const step = (n, title, off) => `${at(90, 34, 0, n, `font-size:230px;line-height:1;font-weight:800;letter-spacing:-.05em`)}${at(n === '1' ? 210 : 250, 92, 0, title, 'font-size:84px;line-height:1;font-weight:800;letter-spacing:-.03em;white-space:nowrap')}${progress(+n, { x: 1330, y: 1014, off })}`;
const qty = (name, n, w) => `<div style="display:flex;flex-direction:column;align-items:center">${img(name, `width:${w}px;height:${w}px;object-fit:contain`)}<b style="font-size:${Math.max(20, w * 0.2)}px;margin-top:4px">${n}×</b></div>`;
/** Башня: ниже линии готовая вещь, выше чертёж. cut: доля высоты, где проходит граница. */
const half = (x, y, w, cut) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${Math.round((w * 2050) / 1300)}px">${img('manual_line', `position:absolute;inset:0;width:100%;clip-path:inset(0 0 ${100 - cut}% 0)`)}${img('manual_photo', `position:absolute;inset:0;width:100%;clip-path:inset(${cut}% 0 0 0)`)}</div>`;
const arrow = (x, y, len, rot = 0, w = 26, fill = YEL) => `<svg style="position:absolute;left:${x}px;top:${y}px;transform:rotate(${rot}deg);transform-origin:0 50%;overflow:visible" width="${len}" height="${w * 2}" aria-hidden="true"><path d="M2 ${w * 0.62}H${len - w * 1.3}V4L${len - 3} ${w}L${len - w * 1.3} ${w * 2 - 4}V${w * 1.38}H2Z" fill="${fill}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/></svg>`;
/** Кнопка сделана как кубик сбоку: шипы сверху, контур как в инструкции. */
const btn = (t, size = 22) => `<span style="position:relative;display:inline-block;margin-top:${size * 0.5}px">${[0.7, 2.2, 3.7].map((l) => `<i style="position:absolute;left:${size * l}px;top:${-size * 0.38}px;width:${size * 0.8}px;height:${size * 0.5}px;background:${YEL};border:3px solid ${INK};border-bottom:0"></i>`).join('')}<b style="position:relative;display:block;background:${YEL};border:3px solid ${INK};padding:${size * 0.72}px ${size * 1.15}px;font-size:${size}px;line-height:1;font-weight:800">${t}</b></span>`;

export const hero = (m) => m
  ? `<div style="position:absolute;inset:0;background:${SKY};color:${INK}"><div style="position:absolute;left:22px;top:24px">${logo('width:88px')}</div><div style="position:absolute;right:22px;top:26px;width:28px;height:17px;border-top:4px solid ${INK};border-bottom:4px solid ${INK}"></div>
    <div style="position:absolute;left:20px;top:78px;font-weight:800;font-size:68px;letter-spacing:-.04em;line-height:1">Бәйтерек</div>
    ${half(16, 122, 358, 47)}<div style="position:absolute;left:0;right:0;bottom:0;height:138px;background:${SKY}"></div>
    <div style="position:absolute;left:22px;bottom:58px">${btn('Где купить', 17)}</div><div style="position:absolute;left:190px;bottom:62px;font-weight:600;font-size:16px;line-height:1.3">Листайте,<br>чтобы собрать</div>${progress(4, { n: 8, w: 39, x: 22, y: 804 })}</div>`
  : `<div style="position:absolute;inset:0;background:${SKY};color:${INK}">
    <div style="position:absolute;left:52px;top:38px">${logo('width:146px')}</div><div style="position:absolute;right:52px;top:44px;display:flex;gap:32px;font-weight:600;font-size:18px">${NAV.map((n) => `<span>${n}</span>`).join('')}</div>
    <div style="position:absolute;left:52px;top:150px;font-weight:800;font-size:178px;letter-spacing:-.05em;line-height:1">Бәйтерек</div>
    ${half(760, 62, 548, 47)}
    <div style="position:absolute;left:58px;top:362px;width:460px;font-weight:600;font-size:24px;line-height:1.4">Конструктор главного монумента Астаны. Листайте вниз: чертёж станет вещью.</div>
    <div style="position:absolute;left:58px;top:490px">${btn('Где купить', 23)}</div>
    ${box(58, 610, 470, 178, `<div style="display:flex;justify-content:space-around;align-items:center;height:100%">${qty('part_egg', 1, 104)}${qty('part_arm', 12, 104)}${qty('part_tree', 4, 104)}</div>`, { bw: 3, r: 8 })}
    ${progress(4, { n: 12, w: 44, x: 58, y: 826 })}</div>`;

const css = `
body{font-family:Onest;color:${INK}}
.t{font-weight:500;font-size:34px;line-height:1.4}.cap{font-weight:600;font-size:26px;line-height:1.35}
h2{font-weight:800;letter-spacing:-.02em}
.sky{background:${SKY}}.wht{background:${WHT}}.yel{background:${YEL}}.ink{background:${INK};color:${WHT}}
.hex b{display:block;font-weight:800;font-size:36px;letter-spacing:-.02em;margin-bottom:8px}.hex span{display:block;font-weight:500;font-size:25px;line-height:1.45}
`;

const color = (x, y, w, name, hex, cmyk, note, pic) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px" class="hex">${img(pic, `width:${w}px;height:${Math.round(w * 0.74)}px;object-fit:cover;margin:0 0 14px -8px`)}<b>${name}</b><span>${hex}</span><span>RGB ${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ')}</span><span>CMYK ${cmyk}</span><span style="margin-top:8px;font-weight:600">${note}</span></div>`;
const small = (x, name, hex, pic) => `<div style="position:absolute;left:${x}px;top:846px;display:flex;align-items:center;gap:14px" class="hex">${img(pic, 'width:150px;height:112px;object-fit:cover')}<div><b style="font-size:28px;margin:0">${name}</b><span>${hex}</span></div></div>`;
const call = (x, y, w, title, text) => at(x, y, w, `<h2 style="font-size:36px;line-height:1.1">${title}</h2><p class="cap" style="margin-top:10px;font-weight:500">${text}</p>`);
const line = (d) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="4"/>`;

const pages = [
  page('sky', `${half(1040, -34, 706, 47)}
    <svg class="abs" style="left:0;top:0" width="1920" height="1080" aria-hidden="true"><path d="M1560 489H1830" stroke="${INK}" stroke-width="4" stroke-dasharray="14 12"/></svg>
    ${at(1640, 436, 190, 'Чертёж', 'text-align:right', 'cap')}${at(1640, 508, 190, 'Готово', 'text-align:right', 'cap')}
    ${at(96, 88, 0, logo('width:330px'))}
    ${at(96, 322, 940, '<div class="cap" style="font-size:34px">Вариант 3</div><div style="font-weight:800;font-size:158px;line-height:1;letter-spacing:-.05em;margin-top:14px">Инструк&shy;ция</div>'.replace('&shy;', ''))}
    ${at(96, 552, 760, 'Бренд устроен как набор: понятен по картинкам и собирается по шагам', 'font-size:42px;line-height:1.32;font-weight:600;text-wrap:balance')}
    ${at(96, 886, 600, 'Брендбук RNO, декабрь 2026', '', 'cap')}${progress(0, { x: 96, y: 958 })}`),

  page('wht', `${at(96, 84, 1010, 'Цифра, рисунок, стрелка', 'font-size:104px;line-height:1;font-weight:800;letter-spacing:-.04em')}
    ${at(1190, 92, 640, 'Инструкцию понимают без перевода. Берём её язык для всего: тубуса, сайта, постов. Туристу из любой страны словарь не нужен.', '', 't')}
    ${[['Открой', img('line_tube', 'position:absolute;left:104px;top:4px;width:350px')], ['Собери', img('line_step3', 'position:absolute;left:118px;top:-42px;width:322px')], ['Поставь', img('line_step5', 'position:absolute;left:118px;top:-28px;width:322px')]].map(([t, pic], i) => box(96 + i * 584, 350, 560, 500, `${pic}<div style="position:absolute;left:26px;top:14px;font-weight:800;font-size:96px;line-height:1">${i + 1}</div><div style="position:absolute;right:26px;top:30px;font-weight:800;font-size:38px">${t}</div>`, { bg: SKY })).join('')}
    <div style="position:absolute;left:96px;top:886px;display:grid;grid-template-columns:repeat(3,560px);gap:24px">${[['Откуда', 'Цвета самой модели и небо над Астаной'], ['Характер', 'Ясный, дружелюбный, современный'], ['Для кого', 'Туристы, взрослые сборщики, дети']].map(([a, b]) => `<div><h2 style="font-size:36px">${a}</h2><p class="cap" style="font-weight:500;margin-top:6px">${b}</p></div>`).join('')}</div>`),

  page('sky', `${step('1', 'Логотип')}
    ${box(96, 290, 940, 430, `<div style="position:absolute;left:166px;top:134px;width:600px">${logo('width:600px')}</div><svg class="abs" style="left:0;top:0" width="932" height="422" fill="none" stroke="${INK}" stroke-width="2" aria-hidden="true"><path d="M91 134H841M91 284H841M166 40V382M766 40V382" stroke-dasharray="8 8" opacity=".55"/><rect x="91" y="59" width="750" height="300"/></svg><div style="position:absolute;left:440px;top:76px;font-weight:700;font-size:26px">½ высоты</div>`)}
    ${at(96, 752, 940, 'Поле вокруг: половина высоты букв. Наименьшая ширина: 64 px на экране, 15 мм в печати. Форму букв не меняем, печатаем одним цветом.', '', 't')}
    ${img('sign_stud', 'position:absolute;left:1130px;top:52px;width:660px')}
    ${at(1130, 716, 690, 'Знак RNO: шип с логотипом. Как клеймо на каждой детали. Идёт в аватар, на иконку сайта и на крышку.', '', 't')}
    <div style="position:absolute;left:96px;top:912px;display:flex;gap:14px">${[[SKY, INK], [WHT, INK], [YEL, INK], [INK, WHT]].map(([b, f]) => `<div style="width:224px;height:112px;border:4px solid ${INK};border-radius:8px;background:${b};color:${f};display:grid;place-items:center">${logo('width:140px')}</div>`).join('')}</div>`),

  page('wht', `${step('2', 'Цвета как детали', SKY)}
    ${at(1010, 90, 820, 'Каждая краска взята из набора. У следующей модели добавятся свои детали и свои цвета, а небо, белый и жёлтый останутся.', 'font-size:32px', 't')}
    ${color(96, 262, 400, 'Небо', SKY, '74 17 4 0', 'Главный фон', 'brick_sky')}${color(538, 262, 400, 'Белый', WHT, '0 1 3 0', 'Бумага, корпус тубуса', 'brick_white')}${color(980, 262, 400, 'Яйцо', YEL, '0 22 94 0', 'Кнопки, крышка, знак', 'brick_yellow')}${color(1422, 262, 400, 'Чернила', INK, '90 72 55 66', 'Текст и контур', 'brick_ink')}
    ${small(96, 'Ель', GRN, 'brick_green')}${small(470, 'Площадь', SND, 'brick_sand')}${small(880, 'Плата', GRY, 'brick_grey')}`),

  page('yel', `${step('3', 'Шрифт')}
    ${at(86, 268, 1700, 'Бәйтерек', 'font-size:372px;line-height:1;font-weight:800;letter-spacing:-.055em;white-space:nowrap')}
    ${at(96, 716, 800, '<h2 style="font-size:56px">Onest</h2><p class="t" style="margin-top:14px">Один шрифт на всё. Жирный 800 для цифр и заголовков, средний 500 для текста. Читается издалека и с телефона.</p>')}
    ${at(1010, 716, 820, '<h2 style="font-size:46px;line-height:1.15">Ұлттық нысандарды қайта жаса</h2><p class="t" style="margin-top:16px">Ә Ғ Қ Ң Ө Ұ Ү Һ І. Казахские буквы на месте. Лицензия открытая, платить не нужно.</p>')}`),

  page('sky', `${step('4', 'Язык инструкции')}
    ${box(520, 262, 880, 700, `<div style="position:absolute;left:34px;top:10px;font-weight:800;font-size:190px;line-height:1;letter-spacing:-.05em">7</div>${img('line_step4', 'position:absolute;left:404px;top:-104px;width:462px')}<div style="position:absolute;left:36px;top:230px;width:320px;border:4px solid ${INK};border-radius:10px;background:${SKY};padding:22px 10px;display:flex;justify-content:space-around">${qty('part_arm', 12, 128)}${qty('part_window', 6, 128)}</div>${arrow(378, 268, 150, -30)}${progress(7, { n: 9, w: 42, x: 36, y: 646, off: '#fff' })}`)}
    <svg class="abs" style="left:0;top:0" width="1920" height="1080" aria-hidden="true">${line('M430 372H556')}${line('M430 640H556')}${line('M1500 372H1330')}${line('M430 872H912V584')}${line('M1500 916H972')}</svg>
    ${call(96, 338, 330, 'Цифра', 'Самый крупный элемент страницы. Порядок виден сразу.')}
    ${call(96, 606, 330, 'Детали', 'Рисунок и количество. Слова не нужны.')}
    ${call(1516, 338, 330, 'Рисунок', 'Плоский цвет и контур. Ракурс всегда один.')}
    ${call(96, 838, 330, 'Стрелка', 'Жёлтая, одна на шаг: куда ставить детали.')}${call(1516, 842, 330, 'Полоса', 'Сколько собрано и сколько осталось.')}`),

  page('sky', `${img('group_manual', 'position:absolute;left:0;top:0;width:1920px')}${step('5', 'Упаковка')}
    ${at(96, 292, 560, '<p class="t">Тубус сделан как огромный кубик 1×1: круглый корпус и шип сверху. Белый ствол и жёлтый верх повторяют сам Бәйтерек.</p>')}
    ${at(96, 588, 520, '<p class="t">На корпусе модель в разобранном виде, поэтому понятно, что внутри.</p><p class="t" style="margin-top:24px">Пустой тубус не выбрасывают: это деталь для полки.</p>')}`),

  page('ink', `<div style="color:${WHT}">${step('6', 'Сайт')}</div>
    ${at(520, 72, 1010, 'Каждый экран показывает один шаг. Листают вниз, граница ползёт вверх, и чертёж становится вещью.', 'font-size:32px', 't')}
    ${at(96, 260, 0, browser(1170, hero(false), { bar: '#23404f', dot: '#ffffff66', radius: 12 }))}
    ${at(1410, 224, 0, phone(352, hero(true), { body: '#000', shadow: '0 0 0 2px #ffffff22' }))}`).replace('left:1330px;top:1014px', 'left:1330px;top:1200px'),

  page('wht', `${step('7', 'Соцсети и печать', SKY)}
    ${box(96, 270, 420, 525, `<div style="position:absolute;left:28px;top:24px;font-weight:800;font-size:60px;line-height:.98;letter-spacing:-.03em">Собери<br>Казахстан</div>${img('manual_top', 'position:absolute;left:10px;top:150px;width:396px')}`, { bg: SKY })}
    ${box(540, 270, 420, 525, `<div style="display:flex;justify-content:center;padding-top:28px">${img('part_egg', 'width:330px')}</div><div style="position:absolute;left:28px;bottom:26px;font-weight:800;font-size:92px;line-height:.9">1×</div><div style="position:absolute;right:28px;bottom:30px;font-weight:700;font-size:28px;text-align:right;line-height:1.2">Золотое<br>яйцо</div>`, { bg: WHT })}
    ${box(984, 270, 420, 525, `${img('sign_stud', 'position:absolute;left:14px;top:24px;width:384px')}<div style="position:absolute;left:28px;bottom:28px;font-weight:800;font-size:38px;line-height:1.05">#Собери&#8203;Казахстан</div>`, { bg: YEL })}
    ${box(1490, 270, 334, 594, `<div style="position:absolute;left:26px;top:24px;font-weight:800;font-size:46px;line-height:1;letter-spacing:-.03em">Скоро<br>в продаже</div>${img('line_tube', 'position:absolute;left:-10px;top:112px;width:346px')}`, { bg: SKY })}
    ${box(96, 822, 420, 182, `<div style="padding:26px 28px"><div style="font-weight:800;font-size:31px">${CONTACT.name}</div><div style="font-weight:500;font-size:26px;margin-top:6px">${CONTACT.phone}</div></div><div style="position:absolute;right:26px;bottom:24px">${logo('width:110px')}</div>`)}
    ${box(540, 822, 420, 182, `<div style="height:100%;display:grid;place-items:center">${logo('width:250px')}</div>`, { bg: YEL })}
    ${at(984, 818, 440, 'Один пост показывает одну деталь или один шаг. Серия постов собирает модель целиком.', 'font-size:31px', 't')}`),

  page('yel', `${img('tube_manual', 'position:absolute;left:60px;top:-46px;width:730px')}
    ${at(850, 84, 980, '<div class="cap" style="font-size:34px">Вариант 3</div><div style="font-weight:800;font-size:150px;line-height:1;letter-spacing:-.05em;margin-top:10px">Инструкция</div>')}
    ${at(850, 330, 960, 'Выбирайте, если RNO для вас прежде всего современный конструктор, понятный любому: и туристу, и ребёнку, и взрослому.', 'font-size:38px', 't')}
    ${at(850, 570, 460, '<h2 style="font-size:42px">Сильная сторона</h2><p class="t" style="margin-top:12px">Небо, белый и жёлтый: цвета самого Бәйтерека и флага. Хорошо ложится на сайт, где всё собирается на глазах.</p>')}
    ${at(1370, 570, 460, '<h2 style="font-size:42px">Что учесть</h2><p class="t" style="margin-top:12px">Тубус придётся перерисовать: нужна крышка в форме шипа, её надо согласовать с фабрикой.</p>')}
    ${progress(8, { w: 100, x: 850, y: 948 }).replaceAll(`fill="${YEL}"`, `fill="${SKY}"`)}`),
];

export default { slug: 'variant-3-instrukciya', title: 'RNO. Вариант 3 «Инструкция»', css, pages };
