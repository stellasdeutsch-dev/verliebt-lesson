(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const onView = (el, cb, opts = { threshold: 0.35 }) => {
    const io = new IntersectionObserver(es => es.forEach(e => cb(e.isIntersecting, e)), opts);
    io.observe(el);
    return io;
  };

  /* ---------- Burst mark ---------- */
  const burst = (n = 10) => {
    let s = '<svg viewBox="0 0 100 100" class="burst" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="7.5">';
    for (let i = 0; i < n; i++) {
      s += `<g transform="rotate(${(i * 360) / n} 50 50)"><path class="ray-p" style="--i:${i}" d="M50 38V26.5M50 28L42.5 13.5M50 28L57.5 13.5"/></g>`;
    }
    return s + '</g></svg>';
  };
  $$('[data-burst]').forEach(el => (el.innerHTML = burst()));

  /* ---------- Pixel art ---------- */
  const ART = {
    heart: `..XXX...XXX..
.XoooX.XoooX.
XoooooXoooooX
XoooooooooooX
XoooooooooooX
.XoooooooooX.
..XoooooooX..
...XoooooX...
....XoooX....
.....XoX.....
......X......`,
    basket: `...XXXXXX...
..X......X..
.X........X.
XXXXXXXXXXXX
XooXooXooXoX
XooooooooooX
.XooooooooX.
..XXX..XXX..`,
    folder: `XXXXX.......
X...XXXXXXXX
X..........X
XXXXXXXXXXXX
X..........X
X..........X
X..........X
XXXXXXXXXXXX`
  };
  const pix = (art, { X = '#000', o = '#A9C4FF', shadow = null } = {}) => {
    const rows = art.trim().split('\n').map(r => r.trim());
    const h = rows.length, w = rows[0].length, off = shadow ? 1 : 0;
    let s = `<svg viewBox="0 0 ${w + off} ${h + off}" shape-rendering="crispEdges" aria-hidden="true">`;
    if (shadow) rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') s += `<rect x="${x + 1}" y="${y + 1}" width="1.02" height="1.02" fill="${shadow}"/>`; }));
    rows.forEach((r, y) => [...r].forEach((c, x) => {
      if (c === 'X') s += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${X}"/>`;
      else if (c === 'o') s += `<rect class="po" data-x="${x}" data-y="${y}" x="${x}" y="${y}" width="1.02" height="1.02" fill="${o}"/>`;
    }));
    return s + '</svg>';
  };
  $$('[data-pix]').forEach(el => {
    const k = el.dataset.pix;
    if (k === 'heart') el.innerHTML = pix(ART.heart, { o: '#F7F5ED', shadow: '#A9C4FF' });
    if (k === 'heart-s') el.innerHTML = pix(ART.heart, { o: '#FF6A56' });
    if (k === 'basket') el.innerHTML = pix(ART.basket, { o: '#FFB499', shadow: '#FF6A56' });
    if (k === 'folder') el.innerHTML = pix(ART.folder, { X: '#F7F5ED' });
  });

  /* ---------- Reveal on scroll ---------- */
  const rio = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); }
  }), { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
  $$('.rv').forEach(el => rio.observe(el));

  /* ---------- Scroll progress ---------- */
  const bar = $('.progress');
  const onScroll = () => {
    const h = document.documentElement;
    bar.style.setProperty('--p', (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)).toFixed(4));
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- Counters ---------- */
  $$('.count').forEach(el => {
    const to = +el.dataset.to, suf = el.dataset.suf || '';
    const fmt = v => v.toLocaleString('ru-RU') + suf;
    if (RM) { el.textContent = fmt(to); return; }
    const io = onView(el, vis => {
      if (!vis) return; io.disconnect();
      const t0 = performance.now(), dur = 1400;
      const tick = t => {
        const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = fmt(Math.round(to * e));
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  });

  /* ---------- Speech (German TTS) ---------- */
  let deVoice = null;
  const pickVoice = () => {
    const v = speechSynthesis.getVoices();
    deVoice = v.find(x => /^de[-_]/i.test(x.lang) && /Anna|Helena|Petra|Marlene|Google|Katja/i.test(x.name)) || v.find(x => /^de/i.test(x.lang)) || null;
  };
  const canSpeak = 'speechSynthesis' in window;
  if (canSpeak) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  const clean = t => t.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/[„“]/g, '').trim();
  const say = (text, el) => {
    if (!canSpeak) return;
    speechSynthesis.cancel();
    $$('.talk').forEach(x => x.classList.remove('talk'));
    const u = new SpeechSynthesisUtterance(clean(text));
    u.lang = 'de-DE'; if (deVoice) u.voice = deVoice; u.rate = 0.92;
    if (el) el.classList.add('talk');
    u.onend = u.onerror = () => el && el.classList.remove('talk');
    speechSynthesis.speak(u);
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-say]');
    if (b) say(b.dataset.say, b);
  });
  if (!canSpeak) $$('.say').forEach(b => (b.style.display = 'none'));

  /* ---------- Generic stepper ---------- */
  function stepper(root, { n, onStep, auto = 2800 }) {
    let i = 0, timer = null, user = false;
    const prev = $('[data-prev]', root), next = $('[data-next]', root), count = $('[data-count]', root), dots = $('[data-dots]', root);
    if (dots) dots.innerHTML = Array.from({ length: n }, (_, k) => `<button aria-label="Шаг ${k + 1}"></button>`).join('');
    const go = (k, fromUser) => {
      i = Math.max(0, Math.min(n - 1, k));
      onStep(i);
      if (count) count.textContent = `${i + 1}/${n}`;
      if (dots) $$('button', dots).forEach((b, j) => b.classList.toggle('on', j <= i));
      if (prev) prev.disabled = i === 0;
      if (next) next.textContent = i === n - 1 ? 'Заново ↺' : 'Дальше ⟶';
      if (fromUser) { user = true; clearInterval(timer); }
    };
    prev && prev.addEventListener('click', () => go(i - 1, true));
    next && next.addEventListener('click', () => go(i === n - 1 ? 0 : i + 1, true));
    dots && dots.addEventListener('click', e => { const b = e.target.closest('button'); if (b) go($$('button', dots).indexOf(b), true); });
    go(0);
    let started = false;
    onView(root, vis => {
      if (!vis) { clearInterval(timer); return; }
      if (user || RM || !auto) return;
      if (!started) { started = true; go(0); }
      clearInterval(timer);
      timer = setInterval(() => { if (user || i >= n - 1) { clearInterval(timer); return; } go(i + 1); }, auto);
    }, { threshold: 0.5 });
    return { go };
  }

  /* ---------- Ladder strips ---------- */
  $$('.strip').forEach(s => {
    s.tabIndex = 0; s.setAttribute('role', 'button'); s.setAttribute('aria-expanded', 'false');
    const toggle = () => {
      const open = !s.classList.contains('open');
      s.classList.toggle('open', open); s.setAttribute('aria-expanded', open);
    };
    s.addEventListener('click', e => { if (!e.target.closest('[data-say]')) toggle(); });
    s.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === s) { e.preventDefault(); toggle(); } });
  });
  const firstStrip = $('.strip.s1');
  if (firstStrip) onView(firstStrip, v => { if (v && !$('.strip.open')) setTimeout(() => { firstStrip.classList.add('open'); firstStrip.setAttribute('aria-expanded', 'true'); }, 900); }, { threshold: 0.9 });

  /* ---------- Story card (stages) ---------- */
  const SLIDES = [
    { w1: 'Blick', w2: 'verknallt', bg: 'var(--coral-2)', top: 'var(--coral)', tx: 'var(--ink)', sub: 'Tag 1', h: 'Liebe auf den ersten Blick', p: 'Любовь с первого взгляда. Один взгляд и тебя шарахнуло. verknallt от Knall — «бах, взрыв». Вот так это и ощущается.', ex: 'Ich bin in Stella verknallt.', exr: 'Я запал на Stella.' },
    { w1: 'verknallt', w2: 'verliebt', bg: 'var(--blue)', top: 'var(--coral)', tx: 'var(--ink)', sub: 'Woche 2', h: 'Schmetterlinge im Bauch', p: 'Бабочки в животе. Прямо как у нас. Прошла неделя, а не отпустило. Значит, уже verliebt. Тоже in + Akkusativ.', ex: 'Ich bin in sie verliebt.', exr: 'Я в неё влюблён.' },
    { w1: 'verliebt', w2: 'zusammen', bg: 'var(--arena)', top: 'var(--coral)', tx: 'var(--ink)', sub: 'Monat 1', h: 'Wir sind zusammen', p: 'Встречаемся. Дословно «мы вместе». С кем — mit + Dativ. Не mit sie, а mit ihr.', ex: 'Ich bin mit ihr zusammen.', exr: 'Я с ней встречаюсь.' },
    { w1: 'zusammen', w2: 'vergeben', bg: 'var(--coral)', top: 'var(--blue)', tx: 'var(--arena)', sub: 'Für immer?', h: 'Sie ist vergeben', p: 'Занята. Буквально «отдана». Самое больное слово в немецком. Если повезло — отдана тебе.', ex: 'Sorry, ich bin vergeben.', exr: 'Извини, я занята.' }
  ];
  const sc = $('#storycard');
  if (sc) {
    const seg = $('.sc-seg', sc), words = $('.sc-words', sc), arrow = $('.sc-arrow', sc), cap = $('#stageCap');
    const w1 = $('.w1', sc), w2 = $('.w2', sc), nm = $('.sc-name', sc);
    seg.innerHTML = SLIDES.map(() => '<i></i>').join('');
    const segs = $$('i', seg);
    let i = 0, t = null, visible = false;
    const DUR = 5200;
    const show = k => {
      i = (k + SLIDES.length) % SLIDES.length;
      const s = SLIDES[i];
      sc.style.setProperty('--scbg', s.bg); sc.style.setProperty('--sctop', s.top); sc.style.setProperty('--sctx', s.tx);
      words.classList.add('swap');
      setTimeout(() => { w1.textContent = s.w1; w2.textContent = s.w2; words.classList.remove('swap'); }, 220);
      arrow.classList.remove('draw'); void arrow.getBoundingClientRect(); arrow.classList.add('draw');
      sc.classList.remove('bump'); void sc.offsetWidth; sc.classList.add('bump');
      nm.innerHTML = `<span>Stella Stern</span><small>${s.sub}</small>`;
      segs.forEach((g, j) => { g.className = j < i ? 'done' : ''; g.style.setProperty('--dur', DUR + 'ms'); });
      void seg.offsetWidth; segs[i].className = 'run';
      cap.innerHTML = `<span class="cap-n">${String(i + 1).padStart(2, '0')} / 0${SLIDES.length}</span><h3>${s.h}</h3><p>${s.p}</p>
        <div class="ex"><button class="say" data-say="${s.ex}" aria-label="Послушать"><svg><use href="#spk"/></svg></button><div>${s.ex}<small>${s.exr}</small></div></div>`;
      clearTimeout(t);
      if (visible && !RM) t = setTimeout(() => show(i + 1), DUR);
    };
    $('.sc-tap.r', sc).addEventListener('click', () => show(i + 1));
    $('.sc-tap.l', sc).addEventListener('click', () => show(i - 1));
    show(0);
    onView(sc, v => { visible = v; seg.classList.toggle('paused', !v); clearTimeout(t); if (v && !RM) t = setTimeout(() => show(i + 1), DUR); }, { threshold: 0.5 });
  }

  /* ---------- Builder: Ich habe mich in dich verliebt ---------- */
  const lab = $('#lab');
  if (lab) {
    const stage = $('.stage', lab), note = $('.lab-note', lab), br = $('.bracket', lab);
    const BASE = parseFloat(getComputedStyle(stage).fontSize);
    const STEPS = [
      { t: [['verb', 'verlieben', 'v']], h: 'verlieben', p: 'Глагол «влюбляться». Но есть подвох: один он не ходит.' },
      { t: [['sich', 'sich', 'sich'], ['verb', 'verlieben', 'v']], h: 'sich verlieben', p: 'Он возвратный. Влюбляешься всегда «себя». По-русски тоже с «-ся». Тут немцы с нами заодно.' },
      { t: [['ich', 'Ich', 'pron'], ['verb', 'verliebe', 'v'], ['sich', 'mich', 'sich']], h: 'Ich verliebe mich', p: 'Спрягаем. ich → verliebe. А sich превращается в mich. Потому что влюбляюсь я, а не кто-то.',
        x: '<div class="mini"><span>ich<small>mich</small></span><span>du<small>dich</small></span><span>sie<small>sich</small></span></div>' },
      { t: [['ich', 'Ich', 'pron'], ['verb', 'verliebe', 'v'], ['sich', 'mich', 'sich'], ['in', 'in', 'prep'], ['dich', 'dich', 'akk']], h: 'in + Akkusativ', p: 'В кого? in + Akkusativ. Поэтому in dich. <span class="wrong">in dir</span> — это Dativ и ошибка. Немцы поймут, но поморщатся.' },
      { t: [['ich', 'Ich', 'pron'], ['habe', 'habe', 'aux'], ['sich', 'mich', 'sich'], ['in', 'in', 'prep'], ['dich', 'dich', 'akk'], ['verb', 'verliebt', 'v']], h: 'Perfekt. Рамка.', p: 'Прошедшее время. habe встаёт на второе место. verliebt улетает в самый конец. Всё остальное между ними. Немцы упаковывают предложение как подарок.', bracket: true }
    ];
    const need = () => {
      const kids = [...stage.children], gap = parseFloat(getComputedStyle(stage).columnGap) || 0;
      return kids.reduce((a, k) => a + k.offsetWidth, 0) + gap * Math.max(0, kids.length - 1);
    };
    const fit = () => {
      stage.style.fontSize = BASE + 'px';
      for (let t = 0; t < 3; t++) {
        const avail = stage.clientWidth, n = need();
        if (n <= avail) break;
        stage.style.fontSize = (parseFloat(stage.style.fontSize) * avail / n * 0.97) + 'px';
      }
    };
    const drawBracket = on => {
      br.innerHTML = '';
      if (!on) return;
      const a = $('[data-id="habe"]', stage), b = $('[data-id="verb"]', stage);
      if (!a || !b) return;
      const x1 = a.offsetLeft + a.offsetWidth / 2, x2 = b.offsetLeft + b.offsetWidth / 2, y = a.offsetTop + a.offsetHeight + 6, d = 22;
      const len = (x2 - x1) + d * 2 + 10;
      br.innerHTML = `<path d="M${x1} ${y}v${d}H${x2}v${-d}" style="stroke-dasharray:${len};stroke-dashoffset:${RM ? 0 : len};transition:stroke-dashoffset 1s cubic-bezier(.2,.75,.15,1) .6s"/>
        <text x="${(x1 + x2) / 2}" y="${y + d + 16}" text-anchor="middle" opacity="0" style="transition:opacity .4s 1.3s">Satzklammer · рамка</text>`;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const p = $('path', br), tx = $('text', br);
        if (p) p.style.strokeDashoffset = 0; if (tx) tx.setAttribute('opacity', 1);
      }));
    };
    let cur = -1;
    const render = k => {
      const S = STEPS[k];
      const before = new Map($$('.chip', stage).map(el => [el.dataset.id, { r: el.getBoundingClientRect(), t: el.textContent }]));
      const els = S.t.map(([id, text, cls]) => {
        let el = $(`[data-id="${id}"]`, stage);
        if (!el) { el = document.createElement('span'); el.dataset.id = id; }
        el.className = 'chip ' + cls; el.textContent = text;
        return el;
      });
      stage.replaceChildren(...els);
      fit();
      if (!RM) els.forEach((el, j) => {
        const p = before.get(el.dataset.id), n = el.getBoundingClientRect();
        if (p) {
          el.animate([{ transform: `translate(${p.r.left - n.left}px, ${p.r.top - n.top}px)` }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)' });
          if (p.t !== el.textContent) setTimeout(() => { el.classList.remove('hl'); void el.offsetWidth; el.classList.add('hl'); }, 450);
        } else {
          el.animate([{ opacity: 0, transform: 'translateY(-34px) scale(.6) rotate(-8deg)' }, { opacity: 1, transform: 'none' }], { duration: 560, delay: 280 + j * 40, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'backwards' });
        }
      });
      note.innerHTML = `<h3>${S.h}</h3><p>${S.p}</p>${S.x || ''}`;
      drawBracket(!!S.bracket);
      cur = k;
    };
    stepper(lab, { n: STEPS.length, onStep: render, auto: 3200 });
    addEventListener('resize', () => { if (cur >= 0) { fit(); drawBracket(!!STEPS[cur].bracket); } });
  }

  /* ---------- Flip: Du fehlst mir ---------- */
  const fl = $('#fliplab');
  if (fl) {
    const svg = $('.fl-lines', fl), grid = $('.flip-grid', fl), note = $('.lab-note', fl);
    const NOTES = [
      { h: 'По-русски', p: 'Я скучаю по тебе. Подлежащее — я. Я главный, я страдаю.' },
      { h: 'По-немецки', p: 'Du fehlst mir. Слова стоят как будто так же. Но роли другие.' },
      { h: 'Линии пересеклись', p: '«Я» превратилось в mir. «Тебя» превратилось в Du. Буквально: «ты отсутствуешь мне».' },
      { h: 'Падежи', p: 'Du — Nominativ, она главная. mir — Dativ, кому её не хватает. fehlen всегда с Dativ: Du fehlst mir. Er fehlt ihr.' }
    ];
    const lines = () => {
      svg.setAttribute('viewBox', `0 0 ${grid.offsetWidth} ${grid.offsetHeight}`);
      let s = '';
      const pos = el => { let x = 0, y = 0, n = el; while (n && n !== grid) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return { x, y, w: el.offsetWidth, h: el.offsetHeight }; };
      ['a', 'b', 'c'].forEach(k => {
        const a = pos($(`.fl-row.ru [data-k="${k}"]`, fl)), b = pos($(`.fl-row.de [data-k="${k}"]`, fl));
        const x1 = a.x + a.w / 2, y1 = a.y + a.h + 3, x2 = b.x + b.w / 2, y2 = b.y - 3;
        const my = (y1 + y2) / 2, len = Math.hypot(x2 - x1, y2 - y1) * 1.25 + 20;
        s += `<path class="${k === 'b' ? '' : 'x'}" style="--len:${len}" d="M${x1} ${y1}C${x1} ${my} ${x2} ${my} ${x2} ${y2}"/>`;
      });
      svg.innerHTML = s;
    };
    lines();
    addEventListener('resize', lines);
    stepper(fl, {
      n: 4, auto: 2800,
      onStep: k => {
        fl.classList.remove('s1', 's2', 's3');
        for (let j = 1; j <= k; j++) fl.classList.add('s' + j);
        note.innerHTML = `<h3>${NOTES[k].h}</h3><p>${NOTES[k].p}</p>`;
      }
    });
  }

  /* ---------- Chat with Stella ---------- */
  const CHAT = [
    { f: 'note', de: 'Montag, 23:41' },
    { f: 'me', de: 'Hey Stella! Du hast am Freitag mega gut gesungen 🎤', ru: 'Привет, Stella! Ты в пятницу мега круто пела.' },
    { f: 'st', de: 'Danke!! 😊 Warst du da?', ru: 'Спасибо!! Ты был там?' },
    { f: 'me', de: 'Ja, ganz vorne. Der mit dem roten Hoodie.', ru: 'Да, в первом ряду. Тот, что в красном худи.' },
    { f: 'st', de: 'Warte… der „Ich liebe dich“-Typ? 😂', ru: 'Стоп… тот самый парень с «Ich liebe dich»?' },
    { f: 'me', de: 'Schuldig. Ich hab seitdem Deutsch gelernt 😅', ru: 'Виновен. С тех пор я учил немецкий.' },
    { f: 'me', de: 'Hättest du Lust, mit mir einen Kaffee trinken zu gehen?', ru: 'Не хотела бы ты сходить со мной на кофе?' },
    { f: 'st', de: 'Hmm… Donnerstag nach der Uni?', ru: 'Хмм… в четверг после пар?' },
    { f: 'me', de: 'Perfekt! Ich lade dich ein ☕', ru: 'Идеально! Я угощаю.' },
    { f: 'st', de: 'Deal. Aber sag nicht gleich wieder „Ich liebe dich“ 😄', ru: 'Договорились. Только не говори сразу опять «Ich liebe dich».' },
    { f: 'note', de: 'Она запомнила. Звёзды всё помнят. Но ответила «Deal». Konjunktiv II решает.' }
  ];
  const phone = $('#phone');
  if (phone) {
    const box = $('.ph-msgs', phone), btn = $('#chatNext'), tog = $('#ruToggle');
    let i = 0, busy = false, timer = null, user = false;
    const scroll = () => { box.scrollTop = box.scrollHeight; };
    const add = m => {
      const d = document.createElement('div');
      d.className = 'msg ' + m.f;
      d.innerHTML = `<div class="bb">${m.de}</div>${m.ru ? `<div class="tr">${m.ru}</div>` : ''}`;
      if (m.f !== 'note') { d.tabIndex = 0; d.addEventListener('click', () => say(m.de, d)); }
      box.appendChild(d); scroll();
      if (/^Deal/.test(m.de)) setTimeout(() => { const r = d.getBoundingClientRect(); spark(r.left + r.width / 2, r.top + r.height / 2, 20, { kind: 'hearts' }); }, 250);
    };
    const step = () => {
      if (busy) return;
      if (i >= CHAT.length) { box.innerHTML = ''; i = 0; btn.textContent = 'Дальше ⟶'; }
      const m = CHAT[i++];
      if (m.f === 'st' && !RM) {
        busy = true;
        const ty = document.createElement('div'); ty.className = 'typing'; ty.innerHTML = '<i></i><i></i><i></i>';
        box.appendChild(ty); scroll();
        setTimeout(() => { ty.remove(); add(m); busy = false; }, 1000);
      } else add(m);
      if (i >= CHAT.length) btn.textContent = 'Заново ↺';
    };
    btn.addEventListener('click', () => { user = true; clearInterval(timer); step(); });
    tog.addEventListener('change', () => box.classList.toggle('hide-tr', !tog.checked));
    if (RM) { while (i < CHAT.length) step(); }
    else onView(phone, v => {
      clearInterval(timer);
      if (!v || user) return;
      if (i === 0) step();
      timer = setInterval(() => { if (i >= CHAT.length) { clearInterval(timer); return; } step(); }, 1900);
    }, { threshold: 0.45 });
  }

  /* ---------- Notebook ---------- */
  const nb = $('#nb');
  if (nb) {
    const st = nb.closest('.nb-stage');
    $$('.nb-page li', st).forEach((li, k) => li.style.setProperty('--k', k));
    nb.addEventListener('click', () => {
      const open = !nb.classList.contains('open');
      nb.classList.toggle('open', open); st.classList.toggle('open', open);
      nb.setAttribute('aria-expanded', open);
      if (open) { const r = nb.getBoundingClientRect(); spark(r.left + r.width / 2, r.top + r.height / 3, 16); }
    });
  }

  /* ---------- Quiz + pixel heart ---------- */
  const QUIZ = [
    { q: 'Ты знаешь её два дня. Что сказать?', o: ['Ich liebe dich.', 'Ich mag dich.', 'Ich bin vergeben.'], a: 1, ex: 'Ich mag dich — первая ступенька. Ich liebe dich на второй день это ядерная кнопка. Проверено мной.' },
    { q: 'Ich habe mich in ___ verliebt.', o: ['dir', 'dich', 'du'], a: 1, ex: 'in + Akkusativ → dich. dir это Dativ. du вообще Nominativ.' },
    { q: 'Как сказать «Я скучаю по тебе»?', o: ['Ich fehle dir.', 'Du fehlst mir.', 'Du vermisst mich.'], a: 1, ex: 'Du fehlst mir — «ты отсутствуешь мне». Ich fehle dir значит наоборот: это ты скучаешь по мне.' },
    { q: 'Самый вежливый подкат?', o: ['Ich will Kaffee mit dir.', 'Kaffee. Jetzt.', 'Hättest du Lust auf einen Kaffee?'], a: 2, ex: 'Konjunktiv II (hättest) делает фразу мягкой. will звучит как требование.' },
    { q: '«Sie hat mir einen Korb gegeben». Что случилось?', o: ['Она подарила корзину', 'Она отказала', 'Она позвала на пикник'], a: 1, ex: 'einen Korb geben — отказать. Спасибо средневековым дамам и хлипким корзинам.' }
  ];
  const ql = $('#quizList');
  if (ql) {
    const heart = $('.heart'), scoreEl = $('#score'), verdictEl = $('#verdict');
    const ROWS = [[8, 9], [6, 7], [4, 5], [2, 3], [1]];
    let score = 0, answered = 0;
    const fill = () => {
      const on = new Set(ROWS.slice(0, score).flat());
      $$('.po', heart).forEach(r => {
        const y = +r.dataset.y, x = +r.dataset.x;
        r.style.transitionDelay = (x * 35) + 'ms';
        r.setAttribute('fill', on.has(y) ? '#FF6A56' : '#F7F5ED');
      });
      heart.classList.toggle('full', score === 5);
      scoreEl.textContent = score;
      verdictEl.textContent = score === 0 ? 'сердце пустое' : score < 3 ? 'искра есть' : score < 5 ? 'почти verliebt' : 'Stella sagt: Ja ☕';
    };
    const render = () => {
      score = 0; answered = 0;
      ql.innerHTML = QUIZ.map((q, k) => `<div class="q" data-k="${k}"><span class="qn">Вопрос ${k + 1}/5</span><h3>${q.q}</h3>
        <div class="opts">${q.o.map((o, j) => `<button class="opt" data-j="${j}">${o}</button>`).join('')}</div><p class="ex">${q.ex}</p></div>`).join('') +
        '<div class="quiz-res" aria-live="polite"></div>';
      fill();
    };
    ql.addEventListener('click', e => {
      const b = e.target.closest('.opt'); if (b) {
        const box = b.closest('.q'); if (box.classList.contains('done')) return;
        const q = QUIZ[+box.dataset.k], j = +b.dataset.j;
        box.classList.add('done');
        $$('.opt', box)[q.a].classList.add('right');
        if (j === q.a) { score++; const r = b.getBoundingClientRect(); spark(r.left + r.width / 2, r.top + r.height / 2, 12, { kind: 'hearts' }); } else b.classList.add('wrong');
        answered++; fill();
        if (answered === QUIZ.length) {
          const res = $('.quiz-res', ql);
          res.innerHTML = score === 5
            ? '<b>Stella sagt «Ja». Четверг, 16:00.</b><p>Сердце полное. Ты готов. Главное — не начинай с «Ich liebe dich».</p>'
            : `<b>${score}/5. Korb пока не дали.</b><p>Но и «Ja» ещё нет. Перечитай лестницу и попробуй снова.</p><button class="btn small" data-again style="margin-top:12px;background:var(--coral);color:#000">Ещё раз ↺</button>`;
          res.classList.add('show');
          if (score === 5) setTimeout(() => confetti(90), 350);
        }
      }
      if (e.target.closest('[data-again]')) { render(); ql.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); }
    });
    render();
  }
  /* =================== WOW LAYER =================== */
  const PAL = ['#FF6A56', '#FFB499', '#A9C4FF', '#000000'];
  const HEART_MINI = pix(ART.heart, { o: '#FF6A56' });
  const rnd = (a, b) => a + Math.random() * (b - a);
  const shape = (c, k) => Math.random() < 0.45 || k === 'hearts' ? HEART_MINI
    : `<svg viewBox="0 0 2 2"><use href="#${Math.random() < 0.5 ? 'spark' : 'star'}" fill="${c}"/></svg>`;

  function spark(x, y, n = 14, { spread = 1, kind = 'mix' } = {}) {
    if (RM) return;
    for (let k = 0; k < n; k++) {
      const el = document.createElement('span'); el.className = 'pt';
      el.innerHTML = shape(PAL[Math.floor(Math.random() * 4)], kind);
      const sz = rnd(10, 26); el.style.width = el.style.height = sz + 'px';
      document.body.appendChild(el);
      const a = rnd(0, Math.PI * 2), v = rnd(60, 190) * spread;
      const dx = Math.cos(a) * v, dy = Math.sin(a) * v - rnd(40, 120), ox = x - sz / 2, oy = y - sz / 2;
      el.animate([
        { transform: `translate(${ox}px,${oy}px) scale(.2)`, opacity: 1 },
        { transform: `translate(${ox + dx}px,${oy + dy}px) scale(1) rotate(${rnd(-180, 180)}deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${ox + dx * 1.15}px,${oy + dy + 170}px) scale(.6) rotate(${rnd(-320, 320)}deg)`, opacity: 0 }
      ], { duration: rnd(900, 1500), easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => el.remove();
    }
  }
  function confetti(n = 70) {
    if (RM) return;
    for (let k = 0; k < n; k++) {
      const el = document.createElement('span'); el.className = 'pt';
      el.innerHTML = shape(PAL[k % 4]);
      const sz = rnd(12, 30); el.style.width = el.style.height = sz + 'px';
      document.body.appendChild(el);
      const x = rnd(0, innerWidth), drift = rnd(-90, 90);
      el.animate([
        { transform: `translate(${x}px,-40px) rotate(0)` },
        { transform: `translate(${x + drift}px,${innerHeight + 60}px) rotate(${rnd(-540, 540)}deg)` }
      ], { duration: rnd(1800, 3200), delay: rnd(0, 800), easing: 'cubic-bezier(.3,.1,.6,1)', fill: 'backwards' }).onfinish = () => el.remove();
    }
  }

  // tap-to-sparkle on the big visual surfaces
  $$('.poster, .outro-card, .final, .storycard, .korb-vis, .spec-big').forEach(el =>
    el.addEventListener('pointerdown', e => {
      if (e.target.closest('a, .btn, .say')) return;
      spark(e.clientX, e.clientY, 12);
    }));

  // split section headings into words for a staggered rise
  $$('.h2').forEach(h => {
    const words = h.textContent.trim().split(/\s+/);
    h.innerHTML = words.map((w, k) => `<span class="w"><span style="--wi:${k}">${w}</span></span>`).join(' ');
    h.classList.add('split');
  });

  // hero: floating hearts + twinkles, scroll parallax, pointer tilt
  const fx = $('.p-fx');
  if (fx && !RM) {
    let h = '';
    for (let k = 0; k < 10; k++) {
      const sz = rnd(14, 28).toFixed(0);
      h += `<span class="fx float" style="left:${rnd(38, 92).toFixed(1)}%;bottom:${rnd(0, 32).toFixed(1)}%;width:${sz}px;height:${sz}px;--t:${rnd(6, 11).toFixed(1)}s;--dl:${(-rnd(0, 10)).toFixed(1)}s;--dx:${rnd(-70, 40).toFixed(0)}px;--r:${rnd(-70, 70).toFixed(0)}deg">${k % 2 ? HEART_MINI : '<svg viewBox="0 0 2 2"><use href="#star" fill="#fff" stroke="#000" stroke-width=".12"/></svg>'}</span>`;
    }
    for (let k = 0; k < 7; k++) {
      const sz = rnd(14, 32).toFixed(0);
      h += `<span class="fx tw" style="left:${rnd(34, 96).toFixed(1)}%;top:${rnd(44, 86).toFixed(1)}%;width:${sz}px;height:${sz}px;--t:${rnd(1.8, 3.4).toFixed(1)}s;--dl:${(-rnd(0, 3)).toFixed(1)}s"><svg viewBox="0 0 2 2"><use href="#spark" fill="${['#FFFFFF', '#FF6A56', '#000000'][k % 3]}"/></svg></span>`;
    }
    fx.innerHTML = h;
  }
  const poster = $('.poster');
  if (poster && !RM) {
    let raf = 0;
    addEventListener('scroll', () => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; poster.style.setProperty('--sy', Math.min(scrollY, 900).toFixed(1)); });
    }, { passive: true });
    if (matchMedia('(pointer:fine)').matches) {
      poster.addEventListener('pointermove', e => {
        const r = poster.getBoundingClientRect();
        poster.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
        poster.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
      });
      poster.addEventListener('pointerleave', () => { poster.style.setProperty('--mx', 0); poster.style.setProperty('--my', 0); });
    }
  }

  // marquee bands: speed + direction follow the scroll
  const mqs = $$('.marquee').map(m => {
    const seq = m.dataset.text.split('|').map(w => `<span class="it">${w}<i>${burst()}</i></span>`).join('');
    m.innerHTML = `<div class="mq">${seq}${seq}${seq}${seq}</div>`;
    return { m, tr: $('.mq', m), x: 0, dir: +(m.dataset.dir || 1), vis: false, w: 0 };
  });
  mqs.forEach(o => onView(o.m, v => (o.vis = v), { threshold: 0 }));
  if (!RM && mqs.length) {
    let lastY = scrollY, vel = 0;
    const loop = () => {
      const dy = scrollY - lastY; lastY = scrollY;
      vel += (dy - vel) * 0.12;
      const sign = vel < -0.4 ? -1 : 1, speed = 0.7 + Math.min(Math.abs(vel), 60) * 0.35;
      const skew = Math.max(-10, Math.min(10, -vel * 0.35));
      mqs.forEach(o => {
        if (!o.vis) return;
        if (!o.w) { o.w = o.tr.scrollWidth / 4; o.x = o.dir < 0 ? -o.w : 0; }
        o.x -= speed * o.dir * sign;
        if (o.x <= -2 * o.w) o.x += o.w;
        if (o.x > 0) o.x -= o.w;
        o.tr.style.transform = `translate3d(${o.x}px,0,0) skewX(${skew}deg)`;
      });
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  // scrolly: "Ich liebe dich" falls apart, "mag" drops in
  const boom = $('#boom');
  if (boom && !RM) {
    const slot = $('.bm-b', boom), word = $('.bm-word', boom), mag = $('.bm-mag', boom), xx = $('.bm-x', boom);
    slot.innerHTML = [...'liebe'].map(c => `<span class="lt">${c}</span>`).join('');
    const lts = $$('.lt', slot).map(el => ({ el, dx: rnd(-170, 170), dy: rnd(300, 640), r: rnd(-220, 220) }));
    const cl = v => Math.max(0, Math.min(1, v)), seg = (p, a, b) => cl((p - a) / (b - a));
    const eo = t => 1 - Math.pow(1 - t, 3);
    const eb = t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
    let raf = 0;
    const upd = () => {
      raf = 0;
      const r = boom.getBoundingClientRect(), p = cl(-r.top / Math.max(1, r.height - innerHeight));
      const s1 = eo(seg(p, 0, 0.26)), s2 = seg(p, 0.3, 0.56), s3 = seg(p, 0.6, 0.8);
      word.style.setProperty('--sc', (2.6 - 1.6 * s1 + 0.22 * eo(s3)).toFixed(3));
      lts.forEach((o, k) => {
        const t = eo(cl(s2 * 1.35 - k * 0.07));
        o.el.style.transform = `translate(${o.dx * t}px,${o.dy * t}px) rotate(${o.r * t}deg)`;
        o.el.style.opacity = (1 - t).toFixed(3);
      });
      const m = eb(s3);
      mag.style.opacity = s3 > 0 ? 1 : 0;
      mag.style.transform = `translateY(${((1 - m) * -70).toFixed(2)}vh) rotate(${((1 - m) * -14).toFixed(2)}deg)`;
      const ph = p < 0.3 ? 'a' : p < 0.6 ? 'b' : 'c';
      if (boom.dataset.phase !== ph) {
        const prevPh = boom.dataset.phase; boom.dataset.phase = ph;
        if (ph === 'c' && prevPh === 'b') setTimeout(() => { const b = mag.getBoundingClientRect(); spark(b.left + b.width / 2, b.top + b.height / 2, 20, { kind: 'hearts', spread: 1.3 }); }, 380);
      }
      xx.classList.toggle('on', p > 0.36 && p < 0.6);
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
    addEventListener('resize', upd); upd();
  }

  // gentle 3D tilt on cards (mouse only)
  if (matchMedia('(pointer:fine)').matches && !RM) {
    $$('.post, .shot, .rev, .pain, .q, .browser').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.classList.add('tilt');
        el.style.transform = `perspective(900px) rotateY(${(x * 7).toFixed(2)}deg) rotateX(${(-y * 7).toFixed(2)}deg) translateY(-4px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }
})();
