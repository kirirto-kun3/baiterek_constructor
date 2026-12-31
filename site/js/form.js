// Форма партнёра. Правила проверки и текст заявки общие с тестами; отправка в /api/lead, запасной путь в WhatsApp.

export const PHONE = '77059888930';
export const wa = (text) => `https://wa.me/${PHONE}?text=${encodeURIComponent(text)}`;
export const digits = (s) => String(s || '').replace(/\D/g, '');

/** Возвращает ошибки по полям. Пустой объект: всё верно. */
export function check({ name, company, email, phone }) {
  const e = {}, t = (v) => String(v || '').trim();
  if (t(name).length < 2) e.name = 'Напишите, как к Вам обращаться';
  if (t(company).length < 2) e.company = 'Укажите название компании';
  if (!t(email)) e.email = 'Укажите почту'; else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t(email))) e.email = 'Проверьте почту: нужен адрес вида name@company.kz';
  if (!digits(phone)) e.phone = 'Укажите номер телефона'; else if (!parsePhone(phone)) e.phone = 'Проверьте номер: нужен вид +7 701 123 45 67';
  return e;
}
/**
 * Номер в международном виде или null, если цифр не хватает. Свои номера понимаем в любой записи: 8 705..., 705..., +7 705...
 * Номер другой страны принимаем с кодом и ничего в нём не меняем.
 */
export function parsePhone(v) {
  const raw = String(v || '').trim(), plus = /^(\+|00)/.test(raw); let d = digits(raw).slice(raw.startsWith('00') ? 2 : 0);
  if (!plus && d.length === 10 && /[79]/.test(d[0])) d = '7' + d;
  // 8 вместо +7: так набирают внутри страны. «+8 7..» из 11 цифр это та же привычка, стран с таким номером нет.
  if (d.length === 11 && d[0] === '8' && (!plus || d[1] === '7')) d = '7' + d.slice(1);
  if (d[0] === '7') return d.length === 11 ? ['+7', d.slice(1, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9)].join(' ') : null;
  return d.length >= (plus ? 8 : 11) && d.length <= 15 ? '+' + d : null;
}
/** Приводит верный номер к виду +7 705 988 89 30. Неверный оставляет как есть, чтобы человек увидел свою ошибку. */
export const prettyPhone = (v) => parsePhone(v) ?? String(v || '').trim();
export const message = ({ name, company, email, phone }) => `Здравствуйте! Хотим стать партнёром RNO.\nИмя: ${name}\nКомпания: ${company}\nПочта: ${email}\nТелефон: ${phone}`;

export function setupForm({ onSent }) {
  const box = document.getElementById('form-box'), form = document.getElementById('form'), send = document.getElementById('form-send'), fail = document.getElementById('form-fail'), fields = ['name', 'company', 'email', 'phone'], el = (n) => form.elements[n]; let opener = null;
  const say = (n, text) => { document.getElementById('e-' + n).textContent = text || ''; if (text) { el(n).setAttribute('aria-invalid', 'true'); el(n).setAttribute('aria-describedby', 'e-' + n); } else { el(n).removeAttribute('aria-invalid'); el(n).removeAttribute('aria-describedby'); } };
  const values = () => Object.fromEntries(fields.map((n) => [n, el(n).value.trim()]));
  const close = () => { box.close(); opener?.focus({ preventScroll: true }); };
  document.querySelectorAll('[data-open-form]').forEach((b) => b.addEventListener('click', () => { opener = b; box.showModal(); el('name').focus(); }));
  form.querySelector('[data-close-form]').addEventListener('click', close); box.addEventListener('click', (e) => { if (e.target === box) close(); }); box.addEventListener('wheel', (e) => { if (e.target === box) e.preventDefault(); }, { passive: false });
  fields.forEach((n) => { el(n).addEventListener('blur', () => { if (el(n).value.trim()) say(n, check(values())[n]); }); el(n).addEventListener('input', () => { if (el(n).hasAttribute('aria-invalid')) say(n, check(values())[n]); }); });
  el('phone').addEventListener('blur', () => { el('phone').value = prettyPhone(el('phone').value); });

  // Ушла ли заявка из WhatsApp, мы не знаем, поэтому введённое оставляем.
  const done = (viaWhatsApp) => { box.close(); if (!viaWhatsApp) form.reset(); fields.forEach((n) => say(n)); fail.hidden = true; onSent({ viaWhatsApp, opener }); };
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); el('phone').value = prettyPhone(el('phone').value); const v = values(), errors = check(v); fields.forEach((n) => say(n, errors[n])); fail.hidden = true;
    const bad = fields.find((n) => errors[n]); if (bad) return el(bad).focus();
    send.disabled = true; send.textContent = 'Отправляем'; let ok = false;
    try { const r = await fetch('/api/lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...v, extra: el('extra').value }), signal: AbortSignal.timeout(12000) }); ok = r.ok; } catch { /* нет связи: ниже предложим WhatsApp */ }
    send.disabled = false; send.textContent = 'Отправить'; if (ok) return done(false);
    fail.replaceChildren('Не получилось отправить с сайта. Отправьте заявку в WhatsApp: текст уже готов. '); const a = Object.assign(document.createElement('a'), { href: wa(message(v)), target: '_blank', rel: 'noopener', className: 'btn d', textContent: 'Открыть WhatsApp' }); a.style.marginTop = '12px'; a.addEventListener('click', () => setTimeout(() => done(true), 300)); fail.append(document.createElement('br'), a); fail.hidden = false; a.focus({ preventScroll: true }); fail.scrollIntoView({ block: 'nearest' });
  });
}
