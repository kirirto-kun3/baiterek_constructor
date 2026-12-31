// Запуск: node --test api/lead.test.js. Telegram подменён, наружу ничего не уходит.
import test, { afterEach, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { POST } from './lead.js';

const good = { name: 'Айгерим', company: 'Отель «Есиль»', email: 'a@b.kz', phone: '87011234567' };
const post = async (body, headers = {}) => { const r = await POST(new Request('https://rno.test/api/lead', { method: 'POST', headers: { 'content-type': 'application/json', host: 'rno.test', 'x-forwarded-for': `10.0.0.${ip}`, ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) })); return { status: r.status, body: await r.json() }; };
let calls, logs, ip = 0;
// Каждому тесту свой адрес: иначе сработает ограничитель.
beforeEach(() => { calls = []; logs = []; ip++; process.env.TELEGRAM_BOT_TOKEN = 'test-token'; process.env.TELEGRAM_CHAT_ID = '42'; mock.method(globalThis, 'fetch', async (url, o) => { calls.push({ url: String(url), body: JSON.parse(o.body) }); return new Response('{}', { status: 200 }); }); mock.method(console, 'error', (...a) => { logs.push(a.join(' ')); }); });
afterEach(() => { mock.restoreAll(); delete process.env.TELEGRAM_BOT_TOKEN; delete process.env.TELEGRAM_CHAT_ID; });

test('верная заявка уходит в Telegram обычным текстом', async () => {
  assert.deepEqual(await post(good), { status: 200, body: { ok: true } }); assert.equal(calls.length, 1); assert.equal(calls[0].body.chat_id, '42'); assert.equal(calls[0].body.parse_mode, undefined); assert.equal(calls[0].url, 'https://api.telegram.org/bottest-token/sendMessage');
  for (const t of ['Айгерим', 'Отель «Есиль»', 'a@b.kz', '+7 701 123 45 67']) assert.ok(calls[0].body.text.includes(t), t);
});
test('ошибки в полях: 422 и список, в Telegram ничего', async () => { const r = await post({ ...good, email: 'нет' }); assert.equal(r.status, 422); assert.deepEqual(Object.keys(r.body.errors), ['email']); assert.equal(calls.length, 0); });
test('без настроек отвечает 503, чтобы сайт предложил WhatsApp', async () => { delete process.env.TELEGRAM_BOT_TOKEN; assert.equal((await post(good)).status, 503); assert.equal(calls.length, 0); });
test('Telegram отказал или недоступен: 502', async () => { mock.method(globalThis, 'fetch', async () => new Response('', { status: 401 })); assert.equal((await post(good)).status, 502); mock.method(globalThis, 'fetch', async (url) => { throw new TypeError('нет связи с ' + url); }); const r = await post(good); assert.equal(r.status, 502); assert.equal(logs.length, 2); assert.ok(![...logs, JSON.stringify(r)].join().includes('test-token'), 'токен не попадает ни в ответ, ни в лог'); });
test('бот заполнил скрытое поле: молча принимаем и не пересылаем', async () => { assert.equal((await post({ ...good, extra: 'http://spam' })).status, 200); assert.equal(calls.length, 0); });
test('мусор вместо заявки', async () => { assert.equal((await post('{')).status, 400); assert.equal((await post('null')).status, 400); assert.equal((await post('"x'.padEnd(5000, 'x') + '"')).status, 413); assert.equal(calls.length, 0); });
test('чужой сайт не может слать заявки', async () => { assert.equal((await post(good, { origin: 'https://evil.test' })).status, 403); assert.equal((await post(good, { origin: 'https://rno.test' })).status, 200); assert.equal(calls.length, 1); });
test('переводы строк в полях не подделывают строки заявки', async () => { await post({ ...good, name: 'Имя\nТелефон: 000' }); assert.equal(calls[0].body.text.split('\n').filter((l) => l.startsWith('Телефон:')).length, 1); });
test('шестая заявка подряд с одного адреса не проходит, с другого проходит', async () => { for (let i = 0; i < 5; i++) assert.equal((await post(good)).status, 200); assert.equal((await post(good)).status, 429); assert.equal(calls.length, 5); assert.equal((await post(good, { 'x-forwarded-for': '10.9.9.9' })).status, 200); });
test('испорченный номер не уходит: 422', async () => { const r = await post({ ...good, phone: '+7 705 988 89 3' }); assert.equal(r.status, 422); assert.deepEqual(Object.keys(r.body.errors), ['phone']); assert.equal((await post({ ...good, phone: '705 988 89 30' })).status, 200); assert.ok(calls[0].body.text.includes('+7 705 988 89 30')); });
