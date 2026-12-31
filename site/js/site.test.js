// Запуск: node --test site/js/site.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { check, message, PHONE, prettyPhone, wa } from './form.js';
import { pacer } from './pace.js';
import { ANCHORS, anchorAt, frontX, KINDS, LENGTH, locate, SCENES, track } from './timeline.js';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8'), text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<br>/g, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

test('лента: сцены идут подряд, прогресс не прыгает', () => {
  let prev = { i: 0, p: 0, w: 0 };
  for (let T = 0; T <= LENGTH; T += 0.01) { const q = locate(T); assert.ok(q.i === prev.i || (q.i === prev.i + 1 && prev.w > 0.95), `T ${T.toFixed(2)}`); assert.ok(q.i !== prev.i || (q.p >= prev.p && q.w >= prev.w)); assert.ok(q.w === 0 || q.p === 1); prev = q; }
  assert.equal(prev.i, SCENES.length - 1); assert.deepEqual(locate(-5), locate(0)); assert.deepEqual(locate(999), locate(LENGTH));
});

test('меню: каждый раздел открывает свою сцену без хвоста среза', () => {
  for (const [hash, id] of Object.entries(ANCHORS)) { const q = locate(anchorAt(hash)); assert.equal(SCENES[q.i].id, id); assert.equal(q.w, 0); }
  assert.equal(anchorAt('нет-такого'), null);
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) if (id !== 'rno') assert.ok(ANCHORS[id], `ссылка #${id}`);
});

test('разметка: есть все сцены в том же порядке, строк партнёров столько же, сколько фигур', () => {
  const ids = [...html.matchAll(/<section class="scene[^"]*" id="([^"]+)" data-theme="([^"]+)"/g)].map((m) => [m[1], m[2]]); assert.deepEqual(ids, SCENES.map((s) => [s.id, s.theme]));
  assert.equal(html.match(/<ul class="kinds[\s\S]*?<\/ul>/)[0].match(/<li>/g).length, KINDS.length);
});

test('срез: фронт приходит из-за правого края и уходит за левый', () => {
  const W = 1280, rise = 270, lead = 200; assert.ok(frontX(0, W, rise, lead) - lead >= W); assert.ok(frontX(1, W, rise, lead) + rise <= 0);
  for (let w = 0.01, prev = Infinity; w <= 1; w += 0.01) { const x = frontX(w, W, rise, lead); assert.ok(x < prev); prev = x; }
  assert.deepEqual(track([[0, 1], [1, 3]], 0.5), [2]);
});

test('тексты заказчика на месте', () => {
  for (const t of ['У каждого своя причина собрать RNO', 'покупает воспоминание о Казахстане', 'возможность провести время с ребёнком', 'частичка архитектурного наследия', 'оригинальный национальный подарок', 'Мы — RNO, казахстанский бренд, объединяющий любимое увлечение нашего детства, национальную культуру и коллекционирование.', 'Мы создаём архитектурные конструкторы, позволяющие каждому прикоснуться к истории и культуре Казахстана через увлекательный процесс сборки.', 'Каждая модель объединяет поколения, развивает воображение и воспитывает уважение к национальному наследию.', 'RNO — Recreate National Objects.', 'Собрано вами', 'Покажите, где живёт ваш Бәйтерек.', 'Делитесь фотографиями собранных моделей, отмечайте нас в социальных сетях и становитесь частью сообщества RNO.', '#СобериКазахстан #RNOkz #BuildKazakhstan', 'Совсем скоро здесь появится список наших официальных партнёров, у которых вы сможете приобрести конструкторы RNO.', 'Следите за обновлениями и будьте в числе первых, кто соберёт свой Бәйтерек!', 'Давайте создавать вместе', 'Мы открыты к сотрудничеству с компаниями, разделяющими нашу любовь к Казахстану и стремление познакомить мир с его культурой.', 'Сувенирные магазины', 'Гостиницы и отели', 'Аэропорты и авиакомпании', 'Туристические операторы', 'Торговые сети', 'Музеи и культурные центры', 'Казахстанские бренды', 'Наш системный админ уже бежит к маркетологам с Вашими данными!', 'Спасибо за обращение)', 'Валеев Мейрам Бекболатович', '+7 705 988 89 30', 'Ұлттық нысандарды қайта жаса', 'Recreate National Objects', 'Воссоздавай национальные объекты']) assert.ok(text.includes(t), t);
  assert.ok(!html.includes('®'), 'знак ® ставим только после подтверждения регистрации');
});

test('форма: понятные ошибки и чистый номер', () => {
  assert.deepEqual(Object.keys(check({})), ['name', 'company', 'email', 'phone']);
  assert.deepEqual(check({ name: 'Айгерим', company: 'Отель', email: 'a@b.kz', phone: '+7 701 123 45 67' }), {});
  for (const email of ['a@', 'a b@c.kz', '@b.kz', 'a@b']) assert.ok(check({ email }).email, email);
});

test('телефон: свои номера в любой записи, чужие без изменений, неполные не проходят', () => {
  const same = { '+7 701 123 45 67': ['87011234567', '7 (701) 123-45-67', '701 123 45 67', '7011234567', '+77011234567', '+8 701 123 45 67', ' 8-701-123-45-67 '], '+7 705 988 89 30': ['7059888930', '705 988 89 30', '8 705 988 89 30'], '+7 916 123 45 67': ['9161234567', '89161234567'] };
  for (const [want, list] of Object.entries(same)) for (const v of list) { assert.equal(prettyPhone(v), want, v); assert.equal(prettyPhone(prettyPhone(v)), want, 'повторная обработка не портит'); assert.equal(check({ phone: v }).phone, undefined, v); }
  for (const [v, want] of [['+86 138 0013 8000', '+8613800138000'], ['+82 10 1234 5678', '+821012345678'], ['+44 20 7946 0958', '+442079460958'], ['0044 20 7946 0958', '+442079460958'], ['+1 312 555 0123', '+13125550123'], ['86 138 0013 8000', '+8613800138000']]) { assert.equal(prettyPhone(v), want, v); assert.equal(check({ phone: v }).phone, undefined, v); }
  for (const v of ['+7 705 988 89 3', '7 705 988 89 301', '8701123456', '3125550123', '123', '+7 70', 'звоните', '+1234567890123456']) { assert.ok(check({ phone: v }).phone, v); assert.equal(prettyPhone(v), v, 'неверный номер остаётся таким, каким его ввели'); }
  assert.equal(prettyPhone(''), ''); assert.equal(prettyPhone(undefined), '');
});

test('WhatsApp: номер из контактов, текст заявки кодируется целиком', () => {
  assert.ok(text.replace(/\D/g, '').includes(PHONE)); const lead = { name: 'А & Б', company: '«Есиль» #1', email: 'a@b.kz', phone: '+7 701 123 45 67' }, u = new URL(wa(message(lead)));
  assert.equal(u.host + u.pathname, `wa.me/${PHONE}`); assert.equal(u.searchParams.get('text'), message(lead)); assert.equal(u.hash, '');
});

test('чёткость: снижается, когда кадры не успевают, и не трогается, когда всё хорошо', () => {
  const run = (pace, ms, frames) => { const out = []; for (let i = 0; i < frames; i++) { const q = pace(ms / 1000); if (q !== null) out.push(+q.toFixed(2)); } return out; };
  assert.deepEqual(run(pacer(), 16.7, 2000), []); assert.deepEqual(run(pacer(), 8.3, 2000), []); assert.deepEqual(run(pacer(), 45, 2000), [0.8, 0.64, 0.51, 0.5]);
  const p = pacer(); assert.deepEqual(run(p, 40, 90), [0.8]); assert.deepEqual(run(p, 16, 2000), [], 'помогло: дальше не снижаем');
});
test('чёткость: на 30 кадрах режима энергосбережения возвращается к полной и больше не меняется', () => {
  const p = pacer(), out = []; for (let i = 0; i < 3000; i++) { const q = p(1 / 30); if (q !== null) out.push(+q.toFixed(2)); } assert.deepEqual(out, [0.8, 0.64, 1]);
});
test('чёткость: долгий простой вкладки не считается медленным кадром', () => { const p = pacer(); for (let i = 0; i < 500; i++) assert.equal(p(3), null); });
