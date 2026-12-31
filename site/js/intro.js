// Заставка по брифу: «Recreate National Objects» сжимается до логотипа RNO, затем слоганы, затем срез открывает первый экран.
const $ = (s) => document.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const go = (el, frames, o) => el.animate(frames, { fill: 'both', easing: 'cubic-bezier(.2,.8,.2,1)', ...o }).finished.catch(() => {});

/** launch: поднять 3D, вернёт обещание готовности или null, если WebGL нет. warm: прогреть долю сцен под заставкой. open: показать первый экран (в этот момент башня начинает собираться). */
export async function playIntro({ launch, open, sweep, warm }) {
  const root = document.documentElement, box = $('#opening'), name = box.querySelector('.intro-name'), logo = box.querySelector('.intro-logo'), lines = [...box.querySelectorAll('.intro-line')], words = [...name.children];
  let skipped = false, release; const skip = new Promise((r) => { release = () => { skipped = true; r(); }; }), events = ['pointerdown', 'wheel', 'touchmove', 'keydown'];
  const add = () => events.forEach((e) => addEventListener(e, release, { passive: true })), drop = () => events.forEach((e) => removeEventListener(e, release));
  const step = (p) => Promise.race([p, skip]);
  await Promise.race([document.fonts.load("900 100px 'RNO Flex'", 'Recreate'), wait(1200)]); setTimeout(add, 350);
  // Кегль по самому длинному слову: заголовок занимает экран, но не упирается в края.
  const tall = innerHeight > innerWidth, stretch = (tall ? 64 : 151) + '%', widest = () => Math.max(...words.map((w) => w.offsetWidth)); words.forEach((w) => { w.style.fontStretch = stretch; }); name.style.fontSize = '100px'; name.style.fontSize = Math.min((innerWidth * 92) / widest(), innerHeight * 0.27) + 'px'; name.style.width = widest() + 'px'; name.style.visibility = 'visible';

  const show = async () => {
    // Слова влетают по очереди вдоль наклона букв и растягиваются до полной ширины.
    await step(Promise.all(words.map((w, i) => go(w, [{ transform: 'translate(-34vw, 101vw) scaleX(.4)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 640, delay: i * 130, easing: 'cubic-bezier(.16,1,.3,1)' })))); if (skipped) return;
    await step(wait(40)); if (skipped || !launch()) return; await step(wait(320)); if (skipped) return;
    // Лишние буквы втягиваются в первую, а R, N и O встают на свои места в логотипе.
    const L = logo.getBoundingClientRect(), k = L.width / 398.81, at = [[0, 131], [134.5, 131], [256, 124]];
    const heads = words.map((w) => w.querySelector('b')), tails = words.map((w) => w.querySelector('i'));
    tails.forEach((t, i) => go(t, [{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.6 }, { transform: 'translateX(-6%) scaleX(0)', opacity: 0 }], { duration: 430, delay: i * 45, easing: 'cubic-bezier(.7,0,.3,1)' }));
    await step(Promise.all(heads.map((h, i) => { const r = h.getBoundingClientRect(), cap = r.height * 0.756, s = (100 * k) / cap, x = L.left + at[i][0] * k, y = L.top + 100 * k; h.style.transformOrigin = '0 0'; const base = r.top + r.height * 0.871; return go(h, [{ transform: 'none', fontStretch: stretch }, { transform: `translate(${x - r.left - 0.01 * r.width}px, ${y - base + (base - r.top) * (1 - s)}px) scale(${s})`, fontStretch: '151%' }], { duration: 760, delay: 190 + i * 55, easing: 'cubic-bezier(.6,0,.15,1)' }); }))); if (skipped) return;
    go(name, [{ opacity: 1 }, { opacity: 0 }], { duration: 160 }); await step(go(logo, [{ opacity: 0 }, { opacity: 1 }], { duration: 160 })); if (skipped) return;
    for (const l of lines) { go(l, [{ opacity: 1, clipPath: 'polygon(-20% 0, -10% 0, -14% 100%, -24% 100%)' }, { opacity: 1, clipPath: 'polygon(-20% 0, 124% 0, 120% 100%, -24% 100%)' }], { duration: 520, easing: 'cubic-bezier(.5,0,.2,1)' }); await step(wait(540)); if (skipped) return; const last = l === lines[lines.length - 1]; await step(Promise.all([warm(last ? [0.5, 1.01] : [0, 0.5]), wait(420)])); if (skipped) return; if (!last) { await step(go(l, [{ clipPath: 'polygon(-20% 0, 124% 0, 120% 100%, -24% 100%)' }, { clipPath: 'polygon(124% 0, 124% 0, 120% 100%, 120% 100%)' }], { duration: 300, easing: 'cubic-bezier(.6,0,.8,.4)' })); if (skipped) return; } }
  };
  await show(); const ready = launch(); if (!ready) return; if (!skipped) await Promise.race([ready, wait(6000)]); // пропустили: открываем сразу, башня соберётся, как только загрузится
  try { sessionStorage.setItem('rno-intro', '1'); } catch { /* приватный режим */ }
  await sweep(() => { root.classList.add('reveal'); box.remove(); open(); }); drop(); root.classList.remove('intro', 'reveal');
}
