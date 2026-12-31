// Вариант 1 «Огонь». Основа: логотип № 1 заказчика, красный с жёлтым. Приём: всё режется под наклоном букв, 18,6 градуса.
import { at, browser, ink, img, logo, NAV, page, phone, TAN, CONTACT } from './common.js';

const RED = '#C90809', YEL = '#FFEA35', ORG = '#FF7A1A', CRM = '#FFF4E2', CHR = '#3A0407';

/** Наклонная плашка: низ сдвинут влево на высоту * tg(18,6). */
const slab = (x, y, w, h, fill, inner = '', extra = '') => { const s = h * TAN; return `<div style="position:absolute;left:${x}px;top:${y}px;width:${w + s}px;height:${h}px;background:${fill};clip-path:polygon(${s}px 0,100% 0,${w}px 100%,0 100%);${extra}">${inner}</div>`; };
const stripes = (list, w = 1920, h = 1080, style = 'position:absolute;inset:0') => `<svg style="${style}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${list.map(([x, t, c]) => `<polygon fill="${c}" points="${x},${h} ${x + t},${h} ${x + t + h * TAN},0 ${x + h * TAN},0"/>`).join('')}</svg>`;
const btn = (label, bg, fg, size = 22) => `<span class="d btn" style="background:${bg};color:${fg};font-size:${size}px">${label}</span>`;

/** Первый экран сайта в этом стиле. */
export const hero = (m) => m
  ? `<div style="position:absolute;inset:0;background:${RED}">${stripes([[-120, 60, '#A90406'], [-34, 34, ORG]], 390, 844)}
    <div style="position:absolute;left:22px;top:22px;color:${YEL}">${logo('width:92px')}</div><div style="position:absolute;right:22px;top:26px;width:28px;height:16px;border-top:4px solid ${CRM};border-bottom:4px solid ${CRM}"></div>
    <div class="d" style="position:absolute;left:18px;top:104px;font-size:52px;color:${YEL};white-space:nowrap">Бәйтерек</div>
    ${img('cut_tower', 'position:absolute;left:18px;top:118px;width:354px')}
    <div style="position:absolute;left:0;right:0;bottom:0;padding:22px;background:${RED};color:${CRM};font:600 17px/1.35 Montserrat">Архитектурный конструктор. Астана<div style="display:flex;gap:10px;margin-top:16px">${btn('Где купить', YEL, RED, 15)}${btn('Собрать', CRM, RED, 15)}</div></div></div>`
  : `<div style="position:absolute;inset:0;background:${RED}">${stripes([[250, 190, '#A90406'], [480, 110, ORG]], 1440, 900)}
    <div class="d" style="position:absolute;left:30px;top:270px;width:1390px;font-size:184px;color:${YEL};white-space:nowrap">Бәйтерек</div>
    ${img('fire_hero', 'position:absolute;left:-152px;top:-26px;width:1740px')}
    <div style="position:absolute;left:44px;top:32px;color:${YEL}">${logo('width:150px')}</div>
    <div style="position:absolute;right:44px;top:44px;display:flex;gap:34px;color:${CRM};font:600 18px Montserrat">${NAV.map((n) => `<span>${n}</span>`).join('')}</div>
    <div style="position:absolute;left:44px;bottom:44px;color:${CRM};font:600 24px/1.35 Montserrat;width:360px">Архитектурный конструктор.<br>Астана<div style="display:flex;gap:16px;margin-top:22px">${btn('Где купить', YEL, RED, 20)}</div></div>
    <div style="position:absolute;right:44px;bottom:48px;color:${CRM};font:600 20px/1.35 Montserrat;text-align:right">Листайте,<br>чтобы собрать</div></div>`;

const wrong = (inner, label) => `<div style="width:250px"><div style="height:118px;background:#fff;display:grid;place-items:center;color:${RED};overflow:hidden">${inner}</div><div class="cap" style="margin-top:12px">${label}</div></div>`;
const tile = (bg, fg) => `<div style="background:${bg};color:${fg};display:grid;place-items:center">${logo('width:250px')}</div>`;

const css = `
body{font-family:Montserrat;color:${CHR}}
.d{font-family:'RNO Flex';font-weight:1000;font-stretch:151%;font-style:oblique 10deg;text-transform:uppercase;line-height:.94;letter-spacing:-.012em}
.t{font-weight:500;font-size:34px;line-height:1.38}.cap{font-weight:500;font-size:26px;line-height:1.35}
.btn{display:inline-block;padding:.72em 1.5em .72em 1.35em;clip-path:polygon(.72em 0,100% 0,calc(100% - .72em) 100%,0 100%);letter-spacing:0;white-space:nowrap}
.red{background:${RED};color:${CRM}}.yel{background:${YEL}}.crm{background:${CRM}}.chr{background:${CHR};color:${CRM}}
.ink b{display:block;font:1000 38px/1 'RNO Flex';font-stretch:151%;font-style:oblique 10deg;text-transform:uppercase;margin-bottom:16px}.ink span{display:block;font-weight:600;font-size:27px;line-height:1.5}.ink em{display:block;font-style:normal;font-weight:500;font-size:26px;line-height:1.35;margin-top:14px}
`;

const widths = [25, 50, 75, 100, 125, 151], tones = [CRM, '#FFEFA0', YEL, '#FFB62A', ORG, '#FF4B1C'];

const pages = [
  page('red', `${stripes([[60, 240, '#A90406'], [360, 130, ORG]])}
    ${at(130, 96, 1660, logo('width:1660px'), `color:${YEL}`)}
    ${img('fire_hero', 'position:absolute;left:-141px;top:-77px;width:2162px')}
    ${at(96, 822, 0, '<div class="cap" style="font-weight:600;font-size:34px">Вариант 1</div><div class="d" style="font-size:132px;margin-top:18px">Огонь</div>')}
    ${at(1390, 930, 434, 'Брендбук RNO<br>Декабрь 2026', 'text-align:right;font-weight:600;font-size:34px;line-height:1.35')}`),

  page('yel', `${slab(1090, 0, 900, 1080, RED)}${img('fire_low', 'position:absolute;left:1128px;top:-52px;width:760px')}
    ${at(96, 92, 1290, 'Логотип<br>уже бежит', `font-size:140px;color:${RED}`, 'd')}
    ${at(96, 430, 860, 'Буквы RNO наклонены на 18,6°. По этому углу режем всё остальное: полосы, плашки, фото и переходы на сайте. Тубус стоит на полке, а выглядит так, будто он на ходу.', 'font-size:38px', 't')}
    <div style="position:absolute;left:96px;top:772px;display:flex;gap:46px">${[['Откуда', 'Красный и жёлтый из&nbsp;вашего логотипа&nbsp;№&nbsp;1'], ['Характер', 'Быстрый, громкий, горячий'], ['Для кого', 'Семьи с детьми и туристы']].map(([a, b]) => `<div style="width:236px"><div class="d" style="font-size:27px;color:${RED}">${a}</div><div class="cap" style="margin-top:14px">${b}</div></div>`).join('')}</div>`),

  page('crm', `${at(96, 80, 0, 'Логотип', `font-size:84px;color:${RED}`, 'd')}
    <svg class="abs" style="left:96px;top:210px" width="1010" height="470" viewBox="0 0 1010 470" fill="none" stroke="${RED}" stroke-width="2" aria-hidden="true"><rect x="25" y="25" width="960" height="410" stroke-dasharray="10 9"/><path d="M0 128H1010M0 332H1010" opacity=".45"/>${[128, 378, 824].map((x) => `<path d="M${x - 45 * TAN} 377L${x + 249 * TAN} 83" opacity=".45"/>`).join('')}</svg>
    ${at(223, 338, 814, logo('width:814px'), `color:${RED}`)}
    ${at(96, 700, 1010, 'Наклон 18,6° не меняем. Свободное поле вокруг равно половине высоты букв. Наименьшая ширина: 64 px на экране, 15 мм в печати.', '', 't')}
    <div style="position:absolute;left:1190px;top:80px;width:634px;height:600px;display:grid;grid-template-columns:1fr 1fr;gap:14px">${tile(RED, YEL)}${tile(RED, '#fff')}${tile(YEL, RED)}${tile(CHR, YEL)}</div>
    <div style="position:absolute;left:96px;top:866px;display:flex;gap:24px">${[
      wrong(`<div style="transform:skewX(18.6deg)">${logo('width:180px')}</div>`, 'Не выпрямлять'), wrong(`<div style="transform:scaleX(.62)">${logo('width:200px')}</div>`, 'Не сжимать'),
      wrong(logo('width:180px', 'style="fill:none;stroke:#C90809;stroke-width:3"').replace('fill="currentColor"', 'fill="none" stroke="#C90809" stroke-width="3"'), 'Не обводить'), wrong(`<div style="color:#07872F">${logo('width:180px')}</div>`, 'Не менять цвет')].join('')}</div>
    ${at(1190, 866, 634, 'На красном логотип жёлтый или белый. На жёлтом красный. На тёмном жёлтый.', '', 't')}`),

  page('chr', `${slab(110, 0, 2200, 1080, RED)}${slab(680, 0, 1600, 1080, YEL)}${slab(1080, 0, 1200, 1080, CRM)}${slab(1460, 0, 1000, 1080, ORG)}
    ${at(72, 80, 0, 'Цвет', `font-size:84px;color:${YEL}`, 'd')}
    ${at(72, 236, 300, ink('Уголь', CHR, '45 95 85 78', 'Текст'))}
    ${at(492, 88, 420, 'Красный занимает половину любой плоскости. Жёлтый держит логотип и кнопки. Оранжевый живёт только в полосах.', '', 't')}
    ${at(268, 700, 420, ink('Красный', RED, '14 100 100 5', 'Половина площади'))}
    <div style="color:${CHR}">${at(852, 700, 290, ink('Жёлтый', YEL, '3 2 88 0', 'Логотип, кнопки'))}${at(1250, 700, 270, ink('Сливки', CRM, '0 4 12 0', 'Фон для текста'))}${at(1636, 700, 260, ink('Жар', ORG, '0 65 95 0', 'Полосы'))}
    </div>
    ${at(176, 972, 500, 'CMYK для ориентира, точный цвет подтвердит пробная печать', 'font-size:24px', 'cap')}`),

  page('chr', `${at(96, 72, 1160, widths.map((w, i) => `<div style="font-stretch:${w}%;color:${tones[i]};font-size:132px;line-height:1.02;white-space:nowrap">Бәйтерек</div>`).join(''), '', 'd')}
    ${at(96, 922, 1100, 'Чем быстрее листают сайт, тем шире становятся буквы.', `font-size:34px;color:${YEL}`, 't')}
    ${at(1268, 84, 560, `<div class="d" style="font-size:44px;color:${YEL}">Roboto Flex</div><p class="t" style="margin-top:18px">Заголовки. Самое широкое и жирное начертание с наклоном: ближайший родственник букв логотипа.</p>`)}
    ${at(1268, 420, 560, `<div style="font-weight:700;font-size:50px;color:${YEL}">Montserrat</div><p class="t" style="margin-top:14px">Тексты и подписи. Он уже стоит под вашим логотипом в строке Recreate National Objects.</p>`)}
    ${at(1268, 742, 560, `<div style="font-weight:600;font-size:46px;line-height:1.25">Ұлттық нысандарды қайта жаса</div><p class="t" style="margin-top:22px">Ә Ғ Қ Ң Ө Ұ Ү Һ І<br>Казахские буквы есть в обоих шрифтах, оба бесплатны.</p>`)}`),

  page('chr', `${at(96, 80, 0, 'Полосы, срез, полёт', `font-size:84px;color:${YEL}`, 'd')}
    ${slab(70, 218, 430, 560, CRM, stripes([[40, 150, RED], [215, 90, ORG], [330, 44, YEL]], 620, 560, 'position:absolute;left:0;top:0'))}
    ${slab(640, 218, 430, 560, YEL, img('fire_low', 'position:absolute;left:-190px;top:-90px;width:960px'))}
    ${slab(1210, 218, 430, 560, ORG, img('fire_bricks', 'position:absolute;left:-10px;top:-120px;width:640px'))}
    ${[[96, 'Полосы', 'Красная, оранжевая, жёлтая. Ширина убывает: 10, 6 и 3 части.'], [666, 'Срез', 'Фото и плашки режем под углом букв, без скруглений.'], [1236, 'Полёт', 'Кубики летят вдоль того же угла, снизу вверх.']].map(([x, a, b]) => at(x, 820, 500, `<div class="d" style="font-size:42px;color:${YEL}">${a}</div><p class="t" style="margin-top:14px;font-size:32px">${b}</p>`)).join('')}`),

  page('yel', `${img('group_fire', 'position:absolute;left:0;top:0;width:1920px')}
    ${at(96, 80, 0, 'Упаковка', `font-size:58px;color:${RED}`, 'd')}
    ${at(96, 206, 400, 'Полосы обвивают тубус спиралью. Когда его крутят в руках или на сайте, они бегут вверх.', '', 't')}
    ${at(96, 560, 390, `<p class="t">Спереди изделие и имя модели.</p><p class="t" style="margin-top:22px">Сзади логотип во весь рост, его видно через весь магазин.</p>`)}`),

  page('chr', `${slab(1180, 0, 1100, 1080, RED)}${at(96, 78, 0, 'Сайт', `font-size:84px;color:${YEL}`, 'd')}
    ${at(470, 76, 1060, 'Имя модели во всю ширину, башня стоит перед буквами. При скролле она рассыпается и собирается заново.', '', 't')}
    ${at(96, 222, 0, browser(1240, hero(false), { bar: '#5a0a0d', dot: '#ffffff55' }))}
    ${at(1440, 222, 0, phone(364, hero(true)))}`),

  page('crm', `${at(96, 80, 0, 'Соцсети и печать', `font-size:84px;color:${RED}`, 'd')}
    <div style="position:absolute;left:96px;top:222px;width:432px;height:540px;background:${RED};overflow:hidden">${stripes([[20, 110, '#A90406'], [150, 60, ORG]], 432, 540)}<div class="d" style="position:absolute;left:30px;top:34px;font-size:62px;font-stretch:88%;color:${YEL}">Собери<br>Казахстан</div>${img('cut_tower', 'position:absolute;left:150px;top:170px;width:330px')}</div>
    <div style="position:absolute;left:552px;top:222px;width:432px;height:540px;background:${YEL};overflow:hidden">${img('fire_low', 'position:absolute;left:-150px;top:-10px;width:760px')}<div style="position:absolute;left:30px;top:32px;color:${RED}">${logo('width:170px')}</div></div>
    <div style="position:absolute;left:1008px;top:222px;width:432px;height:540px;background:${ORG};overflow:hidden">${img('fire_bricks', 'position:absolute;left:-40px;top:-146px;width:560px')}<div class="d" style="position:absolute;left:30px;bottom:34px;font-size:46px;color:${CHR}">#Собери<br>Казахстан</div></div>
    <div style="position:absolute;left:1490px;top:222px;width:334px;height:594px;background:${RED};overflow:hidden">${stripes([[-60, 70, '#A90406'], [26, 40, ORG]], 334, 594)}${img('tube_fire', 'position:absolute;left:-26px;top:16px;width:386px')}<div class="d" style="position:absolute;left:26px;top:34px;font-size:38px;color:${YEL}">Скоро<br>в продаже</div></div>
    <div style="position:absolute;left:96px;top:806px;width:432px;height:206px;background:${CHR};color:${CRM};padding:30px 32px"><div style="font-weight:700;font-size:30px">${CONTACT.name}</div><div style="font-weight:500;font-size:26px;margin-top:8px">${CONTACT.phone}</div><div style="position:absolute;right:30px;bottom:28px;color:${YEL}">${logo('width:130px')}</div></div>
    <div style="position:absolute;left:552px;top:806px;width:432px;height:206px;background:${RED};overflow:hidden;color:${YEL};display:grid;place-items:center">${stripes([[60, 70, '#A90406'], [150, 40, ORG]], 432, 206)}<div style="position:relative">${logo('width:270px')}</div></div>
    ${at(1008, 812, 440, 'Пост, сторис и визитка собираются из одних и тех же полос. Крупный заголовок, одна башня, один фон.', '', 't')}`),

  page('red', `${slab(-420, 0, 960, 1080, YEL)}${img('tube_fire', 'position:absolute;left:-46px;top:-20px;width:712px')}
    ${at(930, 80, 900, '<div class="cap" style="font-weight:600;font-size:34px">Вариант 1</div><div class="d" style="font-size:150px;margin-top:6px;color:#FFEA35">Огонь</div>')}
    ${at(930, 330, 890, 'Выбирайте, если RNO для вас прежде всего игрушка: подарок на эмоциях, для семьи, заметный с другого конца магазина.', 'font-size:38px', 't')}
    ${at(930, 590, 410, `<div class="d" style="font-size:32px;color:${YEL}">Сильная сторона</div><p class="t" style="margin-top:16px">Логотип и цвета у вас уже есть. Остаётся дать им правила и движение.</p>`)}
    ${at(1396, 590, 440, `<div class="d" style="font-size:32px;color:${YEL}">Что учесть</div><p class="t" style="margin-top:16px">Красный с жёлтым напоминает LEGO. Отстраиваемся полосами и наклоном, но сравнивать будут.</p>`)}
    <div style="position:absolute;left:930px;top:944px;display:flex">${[YEL, ORG, CRM, CHR].map((c) => `<i style="width:150px;height:76px;background:${c};margin-right:-12px;clip-path:polygon(26px 0,100% 0,calc(100% - 26px) 100%,0 100%)"></i>`).join('')}</div>`),
];

export default { slug: 'variant-1-ogon', title: 'RNO. Вариант 1 «Огонь»', css, pages };
