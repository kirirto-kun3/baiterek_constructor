// Заявка партнёра уходит в Telegram. На Vercel нужны переменные TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID.
// Пока их нет, отвечаем 503, и сайт сам предлагает отправить ту же заявку в WhatsApp.
import { check, prettyPhone } from '../site/js/form.js';

const reply = (status, body) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
const line = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);

/** Заявку принимаем только со страниц этого же сайта. */
const foreign = (h) => { const origin = h.get('origin'), host = h.get('x-forwarded-host') || h.get('host'); if (!origin || !host) return false; try { return new URL(origin).host !== host; } catch { return true; } };

/** Не больше 5 заявок с одного адреса за 10 минут. Счёт живёт в памяти одного экземпляра функции: от случайного потока спасает, от атаки нужен лимит в Vercel Firewall. */
const recent = new Map(), LIMIT = 5, WINDOW = 600000;
function tooMany(ip, now = Date.now()) {
  if (recent.size > 2000) recent.clear(); const list = (recent.get(ip) || []).filter((t) => now - t < WINDOW); list.push(now); recent.set(ip, list); return list.length > LIMIT;
}

export async function POST(request) {
  if (foreign(request.headers)) return reply(403, { ok: false });
  let data; try { const raw = await request.text(); if (raw.length > 4000) return reply(413, { ok: false }); data = JSON.parse(raw); } catch { return reply(400, { ok: false }); }
  if (!data || typeof data !== 'object') return reply(400, { ok: false });
  if (data.extra) return reply(200, { ok: true });
  const lead = { name: line(data.name, 80), company: line(data.company, 120), email: line(data.email, 120), phone: prettyPhone(line(data.phone, 24)) }, errors = check(lead);
  if (Object.keys(errors).length) return reply(422, { ok: false, errors });
  const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHAT_ID: chat } = process.env; if (!token || !chat) return reply(503, { ok: false, reason: 'not-configured' });
  if (tooMany((request.headers.get('x-forwarded-for') || 'local').split(',')[0].trim())) return reply(429, { ok: false });
  const text = `Новый партнёр с сайта RNO\n\nИмя: ${lead.name}\nКомпания: ${lead.company}\nПочта: ${lead.email}\nТелефон: ${lead.phone}`;
  try { const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }), signal: AbortSignal.timeout(8000) }); if (!r.ok) { console.error('Telegram ответил', r.status); return reply(502, { ok: false }); } } catch (e) { console.error('Telegram недоступен:', e.name); return reply(502, { ok: false }); }
  return reply(200, { ok: true });
}
