(() => {
  'use strict';
  const K = globalThis.Korean, Q = globalThis.Questions, art = globalThis.cardArt;
  const { code, t } = globalThis.Lang;
  const app = document.getElementById('app'), dialog = document.getElementById('settings');
  const $ = (sel, root = app) => root.querySelector(sel);
  const $$ = (sel, root = app) => [...root.querySelectorAll(sel)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

  /* ---------- Saved state ---------- */
  const KEY = 'hana-dul-set';
  const FRESH = () => ({
    boxes: {}, due: {}, xp: 0, streak: 0, lastDay: '', best: {},
    decks: Q.decks.slice(0, 2).map(d => d.id),
    set: { rom: true, length: 10, dir: 'mixed' },
  });
  const save = (() => {
    const s = FRESH();
    try {
      const old = JSON.parse(localStorage.getItem(KEY)) || {};
      Object.assign(s, old, { set: { ...s.set, ...old.set }, due: old.due || {} });
    } catch { /* storage blocked or damaged: start fresh */ }
    s.decks = s.decks.filter(id => Q.decks.some(d => d.id === id));
    return s;
  })();
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* play on without saving */ } };
  const day = (back = 0) => { const d = new Date(); d.setDate(d.getDate() - back); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const streak = () => [day(), day(1)].includes(save.lastDay) ? save.streak : 0;
  const LEARNED = 3;
  // Whole days since 1970, by the local calendar, for review dates.
  const today = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  // Days until an item comes due again, by its box after the answer: missed ones today, known ones in two weeks.
  const INTERVAL = [0, 1, 2, 4, 7, 14];

  function record(item, right) {
    const box = save.boxes[item.id] ?? 0;
    save.boxes[item.id] = right ? Math.min(5, box + 1) : Math.max(0, box - 2);
    save.due[item.id] = today() + INTERVAL[save.boxes[item.id]];
    if (right) save.xp += 10;
    if (save.lastDay !== day()) { save.streak = streak() + 1; save.lastDay = day(); }
    store();
  }

  /* ---------- Screens ---------- */
  let stop = null; // ends timers and key handlers of the screen being left
  function show(html) {
    stop?.(); stop = null;
    app.innerHTML = html;
    scrollTo(0, 0);
  }
  function go(screen) { // one history entry per visit away from home, so Back returns home
    if (!history.state?.away) history.pushState({ away: true }, '');
    screen();
  }
  const leave = () => { if (history.state?.away) history.back(); else home(); };
  addEventListener('popstate', home);
  function keys(handler) {
    const h = e => { if (!dialog.open && !e.ctrlKey && !e.metaKey && !e.altKey) handler(e); };
    document.addEventListener('keydown', h);
    const before = stop;
    stop = () => { before?.(); document.removeEventListener('keydown', h); };
  }

  const START = { cards, quiz: () => round('quiz'), build: () => round('build'), type: () => round('type'), fill: () => round('fill'), match, speed };

  const learned = d => d.sources.filter(s => (save.boxes[s.id] ?? 0) >= LEARNED).length;
  // What the chosen sets offer a game. Grammar patterns like -고 싶다 can't be spelled out, so Build it and Type it skip them.
  const active = mode => Q.decks.filter(d => save.decks.includes(d.id)).flatMap(d =>
    mode === 'fill' ? d.fill || [] : d.grammar && ['build', 'type'].includes(mode) ? [] : d.sources);
  const bestText = id => id === 'speed' && save.best.speed ? t.bestScore(save.best.speed)
    : id === 'match' && save.best.match ? t.bestTime(save.best.match.toFixed(1)) : '';

  const isDue = s => s.id in save.due && save.due[s.id] <= today();
  const meter = d => {
    const n = learned(d), total = d.sources.length, due = d.endless ? 0 : d.sources.filter(isDue).length;
    return `<span class="bar"><i style="width:${n / total * 100}%"></i></span><small>${t.learned(n, total)}${due ? `<br><b>${t.dueToday(due)}</b>` : ''}</small>`;
  };

  function home() {
    const groups = { all: Q.decks.filter(d => d.group !== 'topik'), topik: Q.decks.filter(d => d.group === 'topik') };
    show(`
    <header class="hero">
      <div class="hero-text">
        <h1 lang="ko">하나 둘 셋</h1>
        <p>${t.tagline}</p>
        <p class="stats">${save.xp ? t.stats(save.xp.toLocaleString('en-US'), streak()) : t.start}</p>
        <div class="row"><button class="btn" id="words">${t.wordList}</button><button class="btn" id="open-settings">${t.settings}</button>${code === 'ja' ? '<a class="btn" id="lang" href="?lang=en" lang="en">English</a>' : '<a class="btn" id="lang" href="?lang=ja" lang="ja">日本語</a>'}</div>
      </div>
      <div class="fan" aria-hidden="true">${['months', 'days-of-the-week', 'counting-things'].map(id => `<div class="card">${art(id)}</div>`).join('')}</div>
    </header>
    <section class="band">
      <div class="head"><h2>${t.cardsHead}</h2><button class="link" id="all"></button></div>
      <div class="decks">${groups.all.map(d => `<button class="deck" data-deck="${esc(d.id)}"><span class="card">${art(d.id)}</span><b>${esc(d.name)}</b>${meter(d)}</button>`).join('')}</div>
    </section>
    ${groups.topik.length ? `<section class="band topik">
      <div class="head"><h2>${t.topikHead}</h2><button class="link" id="topik"></button></div>
      <p>${t.topikNote}</p>
      <div class="sets">${groups.topik.map(d => `<button class="deck set" data-deck="${esc(d.id)}"><b>${esc(d.name)}</b><span class="sample" lang="ko">${d.sources.slice(0, 3).map(s => esc(s.make().ko)).join(', ')}</span>${meter(d)}</button>`).join('')}</div>
    </section>` : ''}
    <section class="band games">
      <h2>${t.gamesHead}</h2>
      <div class="modes">${Object.entries(t.modes).map(([id, [name, text]]) => `<button class="mode" data-mode="${id}"><b>${name}</b><small>${text}</small>${bestText(id) ? `<em>${bestText(id)}</em>` : ''}</button>`).join('')}</div>
      <p id="need" role="status"></p>
    </section>`);
    const full = list => list.every(d => save.decks.includes(d.id));
    const sync = () => {
      $$('.deck').forEach(b => b.setAttribute('aria-pressed', save.decks.includes(b.dataset.deck)));
      $$('.mode').forEach(b => {
        const { mode } = b.dataset;
        b.disabled = !active(mode).length;
        // Say why a game is off when the chosen sets don't suit it.
        $('small', b).textContent = b.disabled && save.decks.length ? (mode === 'fill' ? t.needTopik : t.needWords) : t.modes[mode][1];
      });
      for (const [id, list] of Object.entries(groups)) if (list.length) $('#' + id).textContent = full(list) ? t.clearAll : t.selectAll;
      $('#need').textContent = save.decks.length ? '' : t.needCards;
    };
    sync();
    $$('.deck').forEach(b => b.onclick = () => {
      const id = b.dataset.deck;
      save.decks = save.decks.includes(id) ? save.decks.filter(x => x !== id) : [...save.decks, id];
      store(); sync();
    });
    for (const [id, list] of Object.entries(groups)) if (list.length) $('#' + id).onclick = () => {
      const rest = save.decks.filter(x => !list.some(d => d.id === x));
      save.decks = full(list) ? rest : [...rest, ...list.map(d => d.id)];
      store(); sync();
    };
    $$('.mode').forEach(b => b.onclick = () => go(START[b.dataset.mode]));
    $('#words').onclick = () => go(words);
    $('#open-settings').onclick = settings;
  }

  function settings() {
    const s = save.set;
    const radios = (name, label, list) => `<fieldset><legend>${label}</legend><div class="seg">${list.map(([v, t]) =>
      `<label><input type="radio" name="${name}" value="${v}"${String(s[name]) === String(v) ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;
    dialog.innerHTML = `<form method="dialog"><h2 id="settings-title">${t.settings}</h2>
      <label class="check"><input type="checkbox" name="rom"${s.rom ? ' checked' : ''}> ${t.showRom}</label>
      ${radios('length', t.roundLength, [[5, 5], [10, 10], [20, 20]])}
      ${radios('dir', t.direction, [['mixed', t.mixed], ['ko-en', t.koFirst], ['en-ko', t.meanFirst]])}
      <div class="row"><button class="btn solid">${t.done}</button><button class="link" type="button" id="reset">${t.erase}</button></div></form>`;
    $('form', dialog).onchange = e => {
      const { name, type, value, checked } = e.target;
      s[name] = type === 'checkbox' ? checked : name === 'length' ? Number(value) : value;
      store();
    };
    const reset = $('#reset', dialog);
    reset.onclick = () => {
      if (!reset.dataset.sure) { reset.dataset.sure = 1; reset.textContent = t.eraseSure; return; }
      Object.assign(save, FRESH(), { decks: save.decks, set: save.set });
      store(); dialog.close(); home();
    };
    dialog.showModal();
  }

  /* ---------- Shared play pieces ---------- */
  const top = (label, extra = '') => `<div class="top"><button class="btn" id="quit">${t.quit}</button>${extra}<span id="count">${label}</span></div>`;
  const progress = `<div class="bar big" role="progressbar" aria-label="${t.progress}" aria-valuemin="0" aria-valuemax="100"><i></i></div>`;
  function setProgress(part) {
    const p = Math.round(part * 100), b = $('.top .bar');
    b.setAttribute('aria-valuenow', p); $('i', b).style.width = p + '%';
  }
  const rom = r => save.set.rom && r ? `<small class="rom">${esc(r)}</small>` : '';
  const koText = i => `<strong class="ko" lang="ko">${esc(i.ko)}</strong>`;
  const picture = i => !i.picture ? '' : `<span class="picture" aria-hidden="true">${esc(i.n && i.n <= 12 ? i.picture.repeat(i.n) : i.picture)}</span>`;

  const exampleText = i => i.example ? `<span class="example"><span lang="ko">${esc(i.example.ko)}</span><br>${esc(i.example.mean)}</span>` : '';

  function promptFor(q) {
    const i = q.item;
    if (q.kind === 'fill') {
      const { before, after } = i.blank;
      return `<p class="ask">${t.askFill}</p><strong class="ko sentence" lang="ko">${esc(before)}<span class="gap" role="img" aria-label="${t.blank}"></span>${esc(after)}</strong><p class="meaning">${esc(i.mean)}</p>`;
    }
    if (q.kind === 'system') return `<p class="ask">${t.askSystem}</p>${koText(i)}${rom(i.rom)}<p class="sub">${esc(i.mean)}</p>`;
    if (q.kind === 'ko-en') return `<p class="ask">${t.askMeaning(esc(i.deckName))}</p>${koText(i)}${rom(i.rom)}`;
    return `<p class="ask">${t.askKorean(esc(i.deckName))}</p>${picture(i)}<strong class="en">${esc(i.mean)}</strong>`;
  }
  const toKo = q => q.kind === 'en-ko' || q.kind === 'fill';
  const optionList = q => `<div class="options">${q.options.map((o, n) =>
    `<button class="option" data-n="${n}"><kbd>${n + 1}</kbd><span${toKo(q) ? ' lang="ko"' : ''}>${esc(o.text)}${toKo(q) ? rom(o.rom) : ''}</span></button>`).join('')}</div>`;
  function markOptions(q, chosen) {
    $$('.option').forEach((b, n) => {
      b.disabled = true;
      if (q.options[n].right) b.classList.add('right');
      else if (n === chosen) b.classList.add('wrong');
    });
  }

  function results({ title, lines, missed = [], again }) {
    const seen = new Map(missed.map(i => [i.ko + i.mean, i]));
    show(`<section class="play done"><div class="card">${art(active()[0]?.deck)}</div><h1 tabindex="-1">${title}</h1>
      ${lines.map(l => `<p>${l}</p>`).join('')}
      <div class="row"><button class="btn solid" id="again">${t.again}</button>${seen.size ? `<button class="btn" id="fix">${t.fix}</button>` : ''}<button class="btn" id="quit">${t.allGames}</button></div>
      ${seen.size ? `<h2>${t.missed}</h2><ul class="list">${[...seen.values()].map(i => `<li><b lang="ko">${esc(i.ko)}</b><span>${esc(i.mean)}<small>${esc(i.rom)}</small></span></li>`).join('')}</ul>` : ''}</section>`);
    $('h1').focus({ preventScroll: true });
    $('#quit').onclick = leave;
    $('#again').onclick = again;
    if (seen.size) {
      const ids = new Set(missed.map(i => i.id));
      const weak = Q.decks.flatMap(d => d.sources).filter(s => ids.has(s.id));
      $('#fix').onclick = () => round('quiz', weak, Math.max(5, weak.length));
    }
  }

  /* ---------- Quiz, Build it, Type it ---------- */
  function round(mode, sources = active(mode), length = save.set.length) {
    const queue = Q.choose(sources, length, save.boxes, save.due, today()).map(source => ({ source, retry: false }));
    const missed = [];
    let done = 0, firstTry = 0, next = null, answer = null;
    show(`<section class="play">${top('', progress)}<div id="stage"></div><div id="feedback" role="status"></div></section>`);
    $('#quit').onclick = leave;
    keys(e => {
      if (next || !answer || e.repeat) return;
      const n = Number(e.key) - 1;
      if ($$('.option')[n]) answer(n);
    });

    function ask() {
      next = null;
      if (!queue.length) {
        const part = firstTry / length;
        results({
          title: part === 1 ? t.perfect : part >= .7 ? t.good : t.finished,
          lines: [t.firstTry(firstTry, length)], missed, again: () => round(mode, sources, length),
        });
        return;
      }
      const turn = queue.shift();
      $('#feedback').innerHTML = ''; $('#feedback').className = '';
      $('#count').textContent = turn.retry ? t.retry : t.of(done + 1, length);
      setProgress(done / length);

      const finish = (right, item, note = '') => {
        answer = null;
        if (!turn.retry) record(item, right);
        if (right) { done++; if (!turn.retry) firstTry++; }
        else { if (!turn.retry) missed.push(item); queue.push({ source: turn.source, retry: true }); }
        setProgress(done / length);
        $('#feedback').className = right ? 'right' : 'wrong';
        $('#feedback').innerHTML = `<div><b>${right ? t.correct : t.wrong}</b>${note}
          <p><span lang="ko">${esc(item.ko)}</span> <small>${esc(item.rom)}</small><br>${esc(item.mean)}</p>${item.hint ? `<p>${esc(item.hint)}</p>` : ''}${exampleText(item)}</div><button class="btn solid" id="next">${t.next}</button>`;
        next = ask;
        $('#next').onclick = ask;
        $('#next').focus({ preventScroll: true });
        $('#feedback').scrollIntoView({ block: 'nearest' });
      };

      if (mode === 'quiz' || mode === 'fill') {
        const q = mode === 'fill' ? Q.fillQuestion(turn.source) : Q.question(turn.source, save.set.dir);
        $('#stage').innerHTML = `<div class="prompt">${promptFor(q)}</div>${optionList(q)}`;
        answer = n => { markOptions(q, n); finish(q.options[n].right, q.item); };
        $$('.option').forEach((b, n) => b.onclick = () => answer?.(n));
        return;
      }

      const item = turn.source.make();
      const prompt = `<div class="prompt">${promptFor({ item, kind: 'en-ko' })}</div>`;
      if (mode === 'type') {
        $('#stage').innerHTML = `${prompt}<form class="typing"><label for="typed">${t.yourAnswer}</label><div class="row"><input id="typed" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${t.placeholder}"><button class="btn solid">${t.check}</button></div></form>`;
        const input = $('#typed');
        input.focus();
        $('.typing').onsubmit = e => {
          e.preventDefault();
          const typed = input.value;
          if (next || !typed.trim()) return;
          const right = K.matches(typed, item);
          input.disabled = $('.typing button').disabled = true;
          finish(right, item, right ? '' : `<p>${t.typed(esc(typed))}</p>`);
        };
        return;
      }

      // Build it
      const tiles = Q.tiles(item), used = [];
      const need = [...item.ko.replace(/\s/g, '')].length;
      $('#stage').innerHTML = `${prompt}<div class="slots" role="group" aria-label="${t.yourAnswer}"></div><div class="tiles" lang="ko">${tiles.map(t => `<button class="tile">${esc(t)}</button>`).join('')}</div><button class="btn solid" id="check">${t.check}</button>`;
      const draw = () => {
        $('.slots').innerHTML = used.map(n => `<button class="tile" lang="ko" aria-label="${t.remove(esc(tiles[n]))}">${esc(tiles[n])}</button>`).join('') + '<i></i>'.repeat(Math.max(0, need - used.length));
        $$('.tiles .tile').forEach((b, n) => b.disabled = used.includes(n));
        $('#check').disabled = !used.length;
        $$('.slots .tile').forEach((b, at) => b.onclick = () => { if (!next) { used.splice(at, 1); draw(); } });
      };
      draw();
      $$('.tiles .tile').forEach((b, n) => b.onclick = () => {
        if (next) return;
        used.push(n); draw();
        if (used.length >= need) $('#check').focus({ preventScroll: true });
      });
      $('#check').onclick = () => {
        const built = used.map(n => tiles[n]).join('');
        $$('.tile').forEach(b => b.disabled = true);
        $('#check').hidden = true;
        finish([item.ko, ...item.accept].some(a => K.squash(a) === built), item);
      };
    }
    ask();
  }

  /* ---------- Flashcards ---------- */
  function cards() {
    // Every card in the chosen sets, due ones first. A missed card comes back a few cards later, until it's known.
    const queue = Q.deal(active(), save.due, today()).map(s => ({ item: s.make(), again: false }));
    const total = queue.length, missed = [], GAP = 3;
    let done = 0, turn, flipped;
    show(`<section class="play">${top('', progress)}<button class="flash" id="flash"></button><div class="row" id="judge"><button class="btn" id="no">${t.stillLearning}</button><button class="btn solid" id="yes">${t.gotIt}</button></div><p class="note keys">${t.cardKeys}</p></section>`);
    $('#quit').onclick = leave;
    function draw() {
      const i = turn.item, showKo = turn.koFirst !== flipped;
      $('#flash').innerHTML = `<span class="ask">${esc(i.deckName)}</span>` + (showKo
        ? koText(i) + rom(i.rom) : `${picture(i)}<strong class="en">${esc(i.mean)}</strong>`) +
        (flipped ? (i.hint ? `<span class="sub">${esc(i.hint)}</span>` : '') + exampleText(i) : `<span class="sub">${t.flip}</span>`);
      $('#flash').classList.toggle('flipped', flipped);
      $$('#judge button').forEach(b => b.disabled = !flipped);
    }
    function deal() {
      if (!queue.length) {
        results({ title: t.deckDone, lines: [t.knew(total - missed.length, total)], missed, again: cards });
        return;
      }
      turn = queue.shift(); flipped = false;
      turn.koFirst = save.set.dir === 'mixed' ? Math.random() < .5 : save.set.dir === 'ko-en';
      const repeat = queue.filter(q => q.again).length + (turn.again ? 1 : 0);
      $('#count').textContent = repeat ? `${t.of(done + 1, total)} · ${t.toRepeat(repeat)}` : t.of(done + 1, total);
      setProgress(done / total);
      draw();
      $('#flash').focus({ preventScroll: true });
    }
    const flip = () => { flipped = !flipped; draw(); };
    const judge = right => {
      if (!flipped) return;
      if (!turn.again) { record(turn.item, right); if (!right) missed.push(turn.item); }
      if (right) done++; else queue.splice(GAP, 0, { item: turn.item, again: true });
      deal();
    };
    $('#flash').onclick = flip;
    $('#no').onclick = () => judge(false);
    $('#yes').onclick = () => judge(true);
    keys(e => {
      if (e.repeat) return;
      if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); flip(); }
      else if (e.key === '1') judge(false);
      else if (e.key === '2') judge(true);
    });
    deal();
  }

  /* ---------- Matching ---------- */
  function match() {
    const all = Q.pairs(active(), 12, save.boxes, save.due, today());
    const half = all.length > 6 ? Math.ceil(all.length / 2) : all.length;
    const boards = [all.slice(0, half), all.slice(half)].filter(b => b.length);
    const missed = [], began = performance.now();
    let misses = 0;
    const seconds = () => (performance.now() - began) / 1000;
    show(`<section class="play wide">${top(t.secs(0))}<p class="ask">${t.matchHow}</p><div class="match"></div></section>`);
    $('#quit').onclick = leave;
    const timer = setInterval(() => { $('#count').textContent = t.secs(Math.floor(seconds())); }, 250);
    stop = () => clearInterval(timer);
    function board() {
      const items = boards.shift();
      if (!items) {
        // Only a full game of 12 pairs counts as a best time.
        const time = seconds();
        const isBest = all.length === 12 && (!save.best.match || time < save.best.match);
        if (isBest) { save.best.match = time; store(); }
        results({
          title: isBest ? t.newTime : t.matched,
          lines: [t.matchLine(time.toFixed(1), misses)], missed, again: match,
        });
        return;
      }
      let picked = null, left = items.length;
      const column = side => Q.shuffle(items.map((_, n) => n)).map(n => `<button class="pair" data-n="${n}" data-side="${side}" aria-pressed="false"${side === 'ko' ? ' lang="ko"' : ''}>${esc(items[n][side])}</button>`).join('');
      $('.match').innerHTML = `<div>${column('ko')}</div><div>${column('mean')}</div>`;
      $$('.pair').forEach(b => b.onclick = () => {
        const item = items[b.dataset.n];
        if (picked === b) { b.setAttribute('aria-pressed', false); picked = null; return; }
        if (!picked || picked.dataset.side === b.dataset.side) {
          picked?.setAttribute('aria-pressed', false);
          picked = b; b.setAttribute('aria-pressed', true); return;
        }
        const a = picked; picked = null;
        a.setAttribute('aria-pressed', false);
        if (a.dataset.n === b.dataset.n) {
          for (const x of [a, b]) { x.disabled = true; x.classList.add('gone'); }
          if (!missed.includes(item)) record(item, true);
          if (!--left) board();
          return;
        }
        misses++;
        for (const x of [a, b]) {
          const i = items[x.dataset.n];
          if (x.dataset.side === 'ko' && !missed.includes(i)) { missed.push(i); record(i, false); }
          x.classList.add('miss'); setTimeout(() => x.classList.remove('miss'), 400);
        }
      });
    }
    board();
  }

  /* ---------- Speed round ---------- */
  function speed() {
    const sources = active(), LIMIT = 60;
    let queue = [], score = 0, run = 0, right = 0, asked = 0, q = null, locked = false, pause = null;
    const missed = [], ends = performance.now() + LIMIT * 1000;
    show(`<section class="play">${top(t.secs(LIMIT), progress)}<p class="score"><b id="score">${t.score(0)}</b><span id="run"></span></p><div id="stage"></div></section>`);
    $('#quit').onclick = leave;
    setProgress(1);
    const tick = setInterval(() => {
      const left = Math.max(0, (ends - performance.now()) / 1000);
      $('#count').textContent = t.secs(Math.ceil(left)); setProgress(left / LIMIT);
      if (!left) finish();
    }, 200);
    stop = () => { clearInterval(tick); clearTimeout(pause); };
    function finish() {
      const isBest = score > (save.best.speed || 0);
      if (isBest) { save.best.speed = score; store(); }
      results({ title: isBest ? t.newScore : t.timeUp, lines: [t.speedLine(score, right, asked)], missed, again: speed });
    }
    function ask() {
      if (!queue.length) queue = Q.choose(sources, 20, save.boxes, save.due, today());
      q = Q.question(queue.shift(), save.set.dir); locked = false;
      $('#stage').innerHTML = `<div class="prompt">${promptFor(q)}</div>${optionList(q)}`;
      $$('.option').forEach((b, n) => b.onclick = () => answer(n));
    }
    function answer(n) {
      if (locked || !q.options[n]) return;
      locked = true; asked++;
      const ok = q.options[n].right;
      markOptions(q, n); record(q.item, ok);
      if (ok) { right++; run++; score += 10 + Math.min(run - 1, 10) * 2; } else { run = 0; missed.push(q.item); }
      $('#score').textContent = t.score(score);
      $('#run').textContent = run > 1 ? t.run(run) : '';
      pause = setTimeout(ask, ok ? 250 : 1300);
    }
    keys(e => { if (!e.repeat) answer(Number(e.key) - 1); });
    ask();
  }

  /* ---------- Word list ---------- */
  function words() {
    const row = i => `<li><b lang="ko">${esc(i.ko)}</b><span>${esc(i.mean)}${i.system ? t.uses[i.system] : ''}<small>${esc(i.rom)}</small>${i.hint ? `<small>${esc(i.hint)}</small>` : ''}${exampleText(i)}</span></li>`;
    const lists = Q.decks.filter(d => !d.endless);
    show(`<section class="play wide"><div class="top"><button class="btn" id="quit">${t.back}</button></div><h1>${t.wordList}</h1>
      <div class="jump">${lists.map((d, n) => `<button class="btn" data-n="${n}">${esc(d.name)}</button>`).join('')}</div>
      <div class="tips"><div><h2>${t.tip1}</h2><p>${t.tip1Text}</p></div>
      <div><h2>${t.tip2}</h2><p lang="ko">하나 → 한, 둘 → 두, 셋 → 세, 넷 → 네, 스물 → 스무</p><p>${t.tip2Text}</p></div></div>
      ${lists.map(d => `<h2 class="list-head" tabindex="-1">${esc(d.name)}</h2><ul class="list two">${d.sources.map(s => row(s.make())).join('')}</ul>`).join('')}</section>`);
    $('#quit').onclick = leave;
    $$('.jump .btn').forEach(b => b.onclick = () => { const h = $$('.list-head')[b.dataset.n]; h.scrollIntoView(); h.focus({ preventScroll: true }); });
  }

  if (history.state?.away) history.replaceState(null, '');
  home();
})();
