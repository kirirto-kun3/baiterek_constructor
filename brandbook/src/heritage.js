// Вариант 2 «Наследие». Основа: зелёный с золотом из макета тубуса. Приём: каждая модель это экспонат с этикеткой, орнамент собран из шипов.
import { at, browser, ink, img, logo, NAV, page, phone, CONTACT } from './common.js';
import { bandRows, HORN } from '../ornament.js';

const GRN = '#0C3B27', DRK = '#062017', GLD = '#D9A441', IVR = '#F3E9D6', EGG = '#FFC814';

/** Рисует шипы одним контуром: match выбирает, какие клетки рисовать. */
const studs = (rows, s, r, match) => {
  const R = (r * s).toFixed(1), D = (2 * r * s).toFixed(1);
  const dot = (x, y) => `M${((x + 0.5 - r) * s).toFixed(1)} ${((y + 0.5) * s).toFixed(1)}a${R} ${R} 0 1 0 ${D} 0a${R} ${R} 0 1 0 -${D} 0`;
  return rows.flatMap((row, y) => [...row].map((q, x) => (q === match ? dot(x, y) : ''))).join('');
};
const pattern = (rows, s, gold = GLD, base = '#0F4A31', style = '') => `<svg style="${style}" width="${rows[0].length * s}" height="${rows.length * s}" viewBox="0 0 ${rows[0].length * s} ${rows.length * s}" aria-hidden="true">${base ? `<path fill="${base}" d="${studs(rows, s, 0.28, '.')}"/>` : ''}<path fill="${gold}" d="${studs(rows, s, 0.43, 'X')}"/></svg>`;
const band = (n, s, gold, base, style) => pattern(bandRows(n), s, gold, base, style);
const field = (cols, rows) => Array.from({ length: rows }, () => '.'.repeat(cols));

/** Музейная табличка: два шипа по краям держат её, как заклёпки. */
const plaque = (inner, { bg = IVR, fg = DRK, stud = GLD, pad = '30px 40px', style = '' } = {}) => `<div style="background:${bg};color:${fg};padding:${pad};position:relative;${style}">${[['left:14px;top:14px'], ['right:14px;top:14px'], ['left:14px;bottom:14px'], ['right:14px;bottom:14px']].map(([p]) => `<i style="position:absolute;${p};width:11px;height:11px;border-radius:50%;background:${stud}"></i>`).join('')}${inner}</div>`;
const label = (scale = 1, opt = {}) => plaque(`<div style="font:700 ${46 * scale}px/1.1 Literata">Бәйтерек</div><div style="font:500 ${23 * scale}px/1.45 'Golos Text';margin-top:${10 * scale}px">Байтерек, Baiterek<br>Монумент, 105 метров. Астана<br>Конструктор RNO, модель № 1</div>`, opt);
const btn = (t, size = 19) => `<span style="display:inline-flex;align-items:center;gap:${size * 0.8}px;background:${GLD};color:${DRK};font:600 ${size}px/1 'Golos Text';padding:${size * 0.95}px ${size}px"><i style="width:7px;height:7px;border-radius:50%;background:${DRK}"></i>${t}<i style="width:7px;height:7px;border-radius:50%;background:${DRK}"></i></span>`;

export const hero = (m) => m
  ? `<div style="position:absolute;inset:0;background:${GRN};color:${IVR}">
    <div style="position:absolute;left:22px;top:24px;color:${GLD}">${logo('width:86px')}</div><div style="position:absolute;right:22px;top:28px;width:28px;height:14px;border-top:2px solid ${IVR};border-bottom:2px solid ${IVR}"></div>
    ${img('heritage_tower', 'position:absolute;left:14px;top:64px;width:362px')}
    <div style="position:absolute;left:0;right:0;bottom:0;background:${GRN};padding:0 22px 24px"><div style="font:700 52px/1 Literata">Бәйтерек</div><div style="font:500 16px/1.45 'Golos Text';margin:10px 0 16px">Астана. Конструктор, модель № 1</div>${btn('Где купить', 16)}</div></div>`
  : `<div style="position:absolute;inset:0;background:${GRN};color:${IVR}">
    ${band(6, 13.4, GLD, '#0F4A31', 'position:absolute;left:0;bottom:0')}
    ${img('heritage_tower', 'position:absolute;left:640px;top:4px;width:574px')}
    <div style="position:absolute;left:56px;top:40px;color:${GLD}">${logo('width:132px')}</div>
    <div style="position:absolute;left:268px;top:48px;display:flex;gap:30px;font:500 18px 'Golos Text'">${NAV.map((n) => `<span>${n}</span>`).join('')}</div>
    <div style="position:absolute;left:56px;top:236px;width:640px"><div style="font:700 136px/.95 Literata;letter-spacing:-.02em">Бәйтерек</div><div style="font:500 23px/1.5 'Golos Text';margin:30px 0 34px;width:430px">Монумент в Астане, который можно собрать руками и поставить у себя</div>${btn('Где купить')}</div>
    <div style="position:absolute;right:56px;top:480px;width:236px">${plaque(`<div style="font:700 24px/1.15 Literata">Бәйтерек</div><div style="font:500 15px/1.45 'Golos Text';margin-top:6px">Байтерек, Baiterek<br>Астана, 105 метров<br>Модель № 1</div>`, { pad: '24px 28px' })}</div></div>`;

const css = `
body{font-family:'Golos Text';color:${DRK}}
.l{font-family:Literata;font-weight:700;line-height:1.02;letter-spacing:-.015em}
.t{font-weight:400;font-size:34px;line-height:1.45}.cap{font-weight:500;font-size:26px;line-height:1.4}
.grn{background:${GRN};color:${IVR}}.drk{background:${DRK};color:${IVR}}.ivr{background:${IVR}}.pap{background:#FDFAF3}
.ink b{display:block;font:700 36px/1.1 Literata;margin-bottom:14px}.ink span{display:block;font-weight:500;font-size:25px;line-height:1.5}.ink em{display:block;font-style:normal;font-size:25px;line-height:1.4;margin-top:12px;opacity:.85}
`;

const caseBox = (x, w, fill, body) => `<div style="position:absolute;left:${x}px;top:230px;width:${w}px"><div style="height:440px;overflow:hidden;position:relative;${fill}"></div><div style="margin-top:28px">${body}</div></div>`;

const pages = [
  page('grn', `${band(8, 13.4, GLD, '#0F4A31', 'position:absolute;left:0;bottom:-20px')}
    ${img('heritage_tower', 'position:absolute;left:1030px;top:-4px;width:664px')}
    ${at(110, 92, 0, logo('width:330px'), `color:${GLD}`)}
    ${at(110, 330, 900, `<div class="cap" style="font-size:34px;color:${GLD}">Вариант 2</div><div class="l" style="font-size:196px;margin-top:10px">Наследие</div><div style="font-size:42px;line-height:1.35;margin-top:34px">Музей, который собирают руками</div>`)}
    ${at(110, 790, 600, 'Брендбук RNO, декабрь 2026', 'font-size:30px;opacity:.85')}`),

  page('ivr', `<div style="position:absolute;right:0;top:0;width:760px;height:1080px;background:${GRN};overflow:hidden">${img('heritage_tower', 'position:absolute;left:60px;top:-10px;width:640px')}</div>
    ${at(96, 96, 960, 'Музей, который собирают руками', 'font-size:104px', 'l')}
    ${at(96, 372, 920, 'Каждую модель серии оформляем как экспонат: номер, имя на трёх языках, город. Собрали, поставили дома, рядом этикетка, как в музее. Зелёный и золото взяли с вашего тубуса и навели в них порядок.', 'font-size:36px', 't')}
    <div style="position:absolute;left:96px;top:800px;display:flex;gap:44px">${[['Откуда', 'Зелёный с&nbsp;золотом из&nbsp;вашего макета тубуса'], ['Характер', 'Спокойный, точный, дорогой'], ['Для кого', 'Коллекционеры, компании, музеи и&nbsp;отели']].map(([a, b]) => `<div style="width:278px"><div class="l" style="font-size:34px">${a}</div><div class="cap" style="margin-top:12px;font-weight:400">${b}</div></div>`).join('')}</div>`),

  page('grn', `${pattern(field(48, 27), 40, GLD, '#0F4530', 'position:absolute;left:0;top:0')}
    ${at(96, 84, 0, 'Логотип', 'font-size:84px', 'l')}
    <div style="position:absolute;left:200px;top:290px;width:920px;height:360px;background:${GRN}"></div><div style="position:absolute;left:306px;top:379px;width:708px;color:${GLD}">${logo('width:708px')}</div>
    <div style="position:absolute;left:96px;top:772px;width:1060px;background:${GRN};padding:10px 0"><p class="t">Вокруг логотипа держим поле в половину высоты букв. Наименьшая ширина: 64 px на экране, 15 мм в печати. Наклон и пропорции не меняем, контур и тень не добавляем.</p></div>
    <div style="position:absolute;left:1240px;top:96px;width:584px;display:grid;grid-template-columns:1fr 1fr;gap:16px">${[[IVR, GRN], [GLD, DRK], [DRK, GLD], ['#0F4A31', IVR]].map(([b, f]) => `<div style="background:${b};color:${f};height:270px;display:grid;place-items:center">${logo('width:212px')}</div>`).join('')}</div>
    <div style="position:absolute;left:1240px;top:690px;width:584px;background:${GRN};padding:10px 0"><p class="t">На упаковке и сувенирах логотип печатаем золотой фольгой. Где фольги нет, берём слоновую кость. На светлом он зелёный.</p></div>`),

  page('pap', `${at(96, 84, 0, 'Цвет', 'font-size:84px', 'l')}
    ${at(560, 92, 1270, 'Зелёный занимает почти всё. Золото появляется там, где на тубусе будет фольга: логотип, орнамент, крышка. Жёлтый только у яйца самой модели.', 'font-size:32px', 't')}
    ${caseBox(96, 560, `background:${GRN}`, ink('Бархат', GRN, '88 48 85 58', 'Фон, стены, тубус'))}
    <div style="position:absolute;left:688px;top:230px;width:300px;height:440px;overflow:hidden">${img('group_heritage', 'position:absolute;left:-868px;top:-764px;width:2500px')}</div>${at(688, 698, 300, ink('Золото', GLD, 'Фольга матовая', 'Логотип, орнамент'))}
    ${caseBox(1020, 260, `background:${IVR}`, ink('Кость', IVR, '4 7 16 0', 'Текст, таблички'))}
    ${caseBox(1312, 240, `background:${DRK}`, ink('Тень', DRK, '85 60 80 80', 'Текст на светлом'))}
    ${caseBox(1584, 240, `background:${EGG}`, ink('Яйцо', EGG, '0 22 94 0', 'Только модель'))}`),

  page('grn', `${at(96, 70, 1100, 'Бәйтерек', 'font-size:232px;letter-spacing:-.03em', 'l')}
    ${at(96, 372, 900, `<div class="l" style="font-size:52px;color:${GLD}">Literata</div><p class="t" style="margin-top:14px">Заголовки и имена моделей. Книжный шрифт с характером: у буквы Й бантик закручен, как бараний рог.</p>`)}
    <div style="position:absolute;left:1240px;top:70px;width:584px;height:560px;background:${DRK};overflow:hidden"><div class="l" style="position:absolute;left:96px;top:36px;font-size:560px;line-height:1;color:${GLD}">й</div></div>
    ${at(96, 700, 900, `<div style="font-weight:600;font-size:48px;color:${GLD}">Golos Text</div><p class="t" style="margin-top:14px">Этикетки, тексты, цены. Спокойный шрифт, который не спорит с заголовком.</p>`)}
    ${at(1240, 700, 584, `<div class="l" style="font-size:50px;line-height:1.15">Ұлттық нысандарды қайта жаса</div><p class="t" style="margin-top:20px">Ә Ғ Қ Ң Ө Ұ Ү Һ І. Казахские буквы есть в обоих шрифтах, оба бесплатны.</p>`)}`),

  page('grn', `${img('heritage_plate', 'position:absolute;left:0;top:0;width:1920px;height:1080px;object-fit:cover')}
    <div style="position:absolute;left:0;top:0;width:760px;height:1080px;background:${DRK};padding:88px 70px 0 96px"><div class="l" style="font-size:72px">Орнамент<br>из шипов</div><p class="t" style="margin-top:30px">«Қошқар мүйіз», бараний рог: один из главных казахских мотивов. Мы пересобрали его по сетке 17 на 10 шипов, поэтому его можно напечатать, а можно построить из кубиков.</p>
    <div style="margin-top:44px">${pattern(HORN, 35)}</div></div>`),

  page('ivr', `${img('group_heritage', 'position:absolute;left:0;top:0;width:1920px')}
    ${at(96, 84, 0, 'Упаковка', 'font-size:84px', 'l')}
    ${at(96, 220, 440, '<p class="t">Ваш тубус, собранный по правилам: сверху логотип, под моделью её имя, внизу пояс из орнамента.</p>')}
    ${at(96, 590, 400, '<p class="t">Крышка золотая, логотип на ней выдавлен.</p><p class="t" style="margin-top:24px">В каждый тубус кладём табличку для полки.</p>')}`),

  page('drk', `${at(96, 76, 0, 'Сайт', 'font-size:84px', 'l')}
    ${at(330, 84, 1140, 'Тёмный зал, один луч на модели. При скролле посетитель переходит из зала в зал, у каждого раздела своя этикетка.', 'font-size:32px', 't')}
    ${at(96, 222, 0, browser(1240, hero(false), { bar: '#123b2b', dot: '#d9a44188', shadow: '0 0 0 1px #d9a44133' }))}
    ${at(1440, 222, 0, phone(364, hero(true), { body: '#010a06', shadow: '0 0 0 1px #d9a44144' }))}`),

  page('ivr', `${at(96, 84, 0, 'Соцсети и печать', 'font-size:84px', 'l')}
    <div style="position:absolute;left:96px;top:230px;width:432px;height:540px;background:${GRN};overflow:hidden;color:${IVR}">${img('heritage_crown', 'position:absolute;left:-190px;top:40px;width:810px')}<div class="l" style="position:absolute;left:32px;top:30px;font-size:46px">Золотое яйцо</div></div>
    <div style="position:absolute;left:552px;top:230px;width:432px;height:540px;background:${GRN};overflow:hidden">${img('heritage_plate', 'position:absolute;left:-330px;top:-40px;width:1160px')}</div>
    <div style="position:absolute;left:1008px;top:230px;width:432px;height:540px;background:${DRK};overflow:hidden;color:${IVR}">${img('heritage_tower', 'position:absolute;left:120px;top:20px;width:380px')}<div style="position:absolute;left:28px;bottom:28px;width:250px">${plaque(`<div style="font:700 25px/1.1 Literata">Бәйтерек</div><div style="font:500 16px/1.4 'Golos Text';margin-top:5px">Астана, модель № 1</div>`, { pad: '26px 30px' })}</div></div>
    <div style="position:absolute;left:1490px;top:230px;width:334px;height:594px;background:${GRN};overflow:hidden;color:${IVR}">${img('tube_heritage', 'position:absolute;left:-20px;top:70px;width:374px')}<div class="l" style="position:absolute;left:28px;top:32px;font-size:40px">Скоро<br>в продаже</div></div>
    <div style="position:absolute;left:96px;top:812px;width:432px">${label(0.94, { bg: '#fff', pad: '26px 38px' })}</div>
    <div style="position:absolute;left:552px;top:812px;width:432px;height:206px;background:${GRN};color:${IVR};padding:32px 34px"><div class="l" style="font-size:32px">${CONTACT.name}</div><div style="font-size:26px;margin-top:10px">${CONTACT.phone}</div><div style="position:absolute;right:32px;bottom:30px;color:${GLD}">${logo('width:120px')}</div></div>
    ${at(1008, 850, 816, '<p class="t">Табличка для полки идёт в комплекте с моделью. На ней имя на трёх языках, город и номер в серии. Такой же приём работает в постах и на визитке.</p>')}`),

  page('grn', `<div style="position:absolute;left:0;top:0;width:700px;height:1080px;background:${IVR}"></div>${img('tube_heritage', 'position:absolute;left:-6px;top:-20px;width:712px')}
    ${at(800, 88, 1030, `<div class="cap" style="font-size:34px;color:${GLD}">Вариант 2</div><div class="l" style="font-size:150px;margin-top:6px">Наследие</div>`)}
    ${at(800, 336, 1000, 'Выбирайте, если RNO для вас прежде всего подарок: сувенир для гостей страны, корпоративный набор, вещь в коллекцию.', 'font-size:38px', 't')}
    ${at(800, 580, 480, `<div class="l" style="font-size:42px;color:${GLD}">Сильная сторона</div><p class="t" style="margin-top:14px">Тубус уже нарисован в этих цветах. Выглядит дорого и подходит музеям, отелям и аэропортам.</p>`)}
    ${at(1340, 580, 490, `<div class="l" style="font-size:42px;color:${GLD}">Что учесть</div><p class="t" style="margin-top:14px">От красно-жёлтого логотипа придётся отказаться. Дети заметят этот стиль позже, чем взрослые.</p>`)}
    ${band(6, 9.5, GLD, '#0F4A31', 'position:absolute;left:800px;bottom:56px')}`),
];

export default { slug: 'variant-2-nasledie', title: 'RNO. Вариант 2 «Наследие»', css, pages };
