(() => {
  'use strict';
  const K = globalThis.Korean, Q = globalThis.Questions, art = globalThis.cardArt;
  const app = document.getElementById('app'), dialog = document.getElementById('settings');
  const $ = (sel, root = app) => root.querySelector(sel);
  const $$ = (sel, root = app) => [...root.querySelectorAll(sel)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

  /* ---------- Saved state ---------- */
  const KEY = 'hana-dul-set';
  const FRESH = () => ({
    boxes: {}, xp: 0, streak: 0, lastDay: '', best: {},
    decks: Q.decks.slice(0, 2).map(d => d.id),
    set: { rom: true, speak: true, length: 10, dir: 'mixed' },
  });
  const save = (() => {
    const s = FRESH();
    try {
      const old = JSON.parse(localStorage.getItem(KEY)) || {};
      Object.assign(s, old, { set: { ...s.set, ...old.set } });
    } catch { /* storage blocked or damaged: start fresh */ }
    s.decks = s.decks.filter(id => Q.decks.some(d => d.id === id));
    return s;
  })();
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* play on without saving */ } };
  const day = (back = 0) => { const d = new Date(); d.setDate(d.getDate() - back); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const streak = () => [day(), day(1)].includes(save.lastDay) ? save.streak : 0;
  const LEARNED = 3;

  function record(item, right) {
    const box = save.boxes[item.id] ?? 0;
    save.boxes[item.id] = right ? Math.min(5, box + 1) : Math.max(0, box - 2);
    if (right) save.xp += 10;
    if (save.lastDay !== day()) { save.streak = streak() + 1; save.lastDay = day(); }
    store();
  }

  /* ---------- Speech ---------- */
  const synth = window.speechSynthesis;
  let voice = null;
  function findVoice() {
    voice = synth?.getVoices().find(v => /^ko\b/i.test(v.lang.replace('_', '-'))) || null;
    app.classList.toggle('mute', !voice);
    const b = $('[data-mode=listen]');
    if (b) modeState(b);
  }
  function say(text) {
    if (!voice) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice; u.lang = 'ko-KR'; u.rate = .85;
    synth.speak(u);
  }
  const sayButton = text => `<button class="say" type="button" data-say="${esc(text)}" aria-label="Hear it"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9Z" fill="currentColor"/><path d="M16 8.5q3 3.5 0 7M18.6 5.5q5.4 6.5 0 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>`;
  document.addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) say(b.dataset.say); });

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
  const leave = () => { synth?.cancel(); if (history.state?.away) history.back(); else home(); };
  addEventListener('popstate', () => { synth?.cancel(); home(); });
  function keys(handler) {
    const h = e => { if (!dialog.open && !e.ctrlKey && !e.metaKey && !e.altKey) handler(e); };
    document.addEventListener('keydown', h);
    const before = stop;
    stop = () => { before?.(); document.removeEventListener('keydown', h); };
  }

  const MODES = [
    { id: 'cards', name: 'Flashcards', text: 'Flip through at your own pace. Start here if it’s new.' },
    { id: 'quiz', name: 'Quiz', text: 'Pick the right answer from four.' },
    { id: 'build', name: 'Build it', text: 'Put Korean syllables in order.' },
    { id: 'type', name: 'Type it', text: 'Type the Korean, in Hangul or in English letters.' },
    { id: 'listen', name: 'Listening', text: 'Hear it, then pick what it means.' },
    { id: 'match', name: 'Matching', text: 'Pair up Korean and English against the clock.' },
    { id: 'speed', name: 'Speed round', text: '60 seconds. Right answers in a row score more.' },
  ];
  const START = { cards, quiz: () => round('quiz'), build: () => round('build'), type: () => round('type'), listen: () => round('listen'), match, speed };

  const learned = d => d.sources.filter(s => (save.boxes[s.id] ?? 0) >= LEARNED).length;
  const active = () => Q.decks.filter(d => save.decks.includes(d.id)).flatMap(d => d.sources);
  const bestText = id => id === 'speed' && save.best.speed ? `Best: ${save.best.speed} points`
    : id === 'match' && save.best.match ? `Best: ${save.best.match.toFixed(1)} s` : '';

  function modeState(b) {
    const listen = b.dataset.mode === 'listen', noVoice = listen && !voice;
    b.disabled = !save.decks.length || noVoice;
    if (listen) $('small', b).textContent = noVoice ? 'Needs a Korean voice, which this browser or device doesn’t have.' : MODES.find(m => m.id === 'listen').text;
  }

  function home() {
    show(`
    <header class="hero">
      <div class="hero-text">
        <h1 lang="ko">하나 둘 셋</h1>
        <p>Practice Korean numbers, months, days and counters.</p>
        <p class="stats">${save.xp ? `<b>${save.xp.toLocaleString('en-US')}</b> points${streak() ? ` and a <b>${streak()}-day</b> streak` : ''}` : 'Pick your cards, then pick a game.'}</p>
        <div class="row"><button class="btn" id="words">Word list</button><button class="btn" id="open-settings">Settings</button></div>
      </div>
      <div class="fan" aria-hidden="true">${['months', 'days-of-the-week', 'counting-things'].map(id => `<div class="card">${art(id)}</div>`).join('')}</div>
    </header>
    <section class="band">
      <div class="head"><h2>Cards to practice</h2><button class="link" id="all"></button></div>
      <div class="decks">${Q.decks.map(d => {
        const n = learned(d), total = d.sources.length;
        return `<button class="deck" data-deck="${esc(d.id)}"><span class="card">${art(d.id)}</span><b>${esc(d.name)}</b>
          <span class="bar"><i style="width:${n / total * 100}%"></i></span><small>${n} of ${total} learned</small></button>`;
      }).join('')}</div>
    </section>
    <section class="band games">
      <h2>Games</h2>
      <div class="modes">${MODES.map(m => `<button class="mode" data-mode="${m.id}"><b>${m.name}</b><small>${m.text}</small>${bestText(m.id) ? `<em>${bestText(m.id)}</em>` : ''}</button>`).join('')}</div>
      <p id="need" role="status"></p>
    </section>`);
    const sync = () => {
      $$('.deck').forEach(b => b.setAttribute('aria-pressed', save.decks.includes(b.dataset.deck)));
      $$('.mode').forEach(modeState);
      $('#all').textContent = save.decks.length === Q.decks.length ? 'Clear all' : 'Select all';
      $('#need').textContent = save.decks.length ? '' : 'Pick at least one set of cards to play.';
    };
    sync();
    $$('.deck').forEach(b => b.onclick = () => {
      const id = b.dataset.deck;
      save.decks = save.decks.includes(id) ? save.decks.filter(x => x !== id) : [...save.decks, id];
      store(); sync();
    });
    $('#all').onclick = () => { save.decks = save.decks.length === Q.decks.length ? [] : Q.decks.map(d => d.id); store(); sync(); };
    $$('.mode').forEach(b => b.onclick = () => go(START[b.dataset.mode]));
    $('#words').onclick = () => go(words);
    $('#open-settings').onclick = settings;
  }

  function settings() {
    const s = save.set;
    const radios = (name, label, list) => `<fieldset><legend>${label}</legend><div class="seg">${list.map(([v, t]) =>
      `<label><input type="radio" name="${name}" value="${v}"${String(s[name]) === String(v) ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;
    dialog.innerHTML = `<form method="dialog"><h2 id="settings-title">Settings</h2>
      <label class="check"><input type="checkbox" name="rom"${s.rom ? ' checked' : ''}> Show romanization</label>
      <label class="check"><input type="checkbox" name="speak"${s.speak ? ' checked' : ''}> Say answers out loud</label>
      ${voice ? '' : '<p class="note">No Korean voice was found. Add Korean to your device’s text-to-speech voices, or try Microsoft Edge.</p>'}
      ${radios('length', 'Questions in a round', [[5, 5], [10, 10], [20, 20]])}
      ${radios('dir', 'Question direction', [['mixed', 'Mixed'], ['ko-en', 'Korean first'], ['en-ko', 'English first']])}
      <div class="row"><button class="btn solid">Done</button><button class="link" type="button" id="reset">Erase progress</button></div></form>`;
    $('form', dialog).onchange = e => {
      const { name, type, value, checked } = e.target;
      s[name] = type === 'checkbox' ? checked : name === 'length' ? Number(value) : value;
      store();
    };
    const reset = $('#reset', dialog);
    reset.onclick = () => {
      if (!reset.dataset.sure) { reset.dataset.sure = 1; reset.textContent = 'Press again to erase everything'; return; }
      Object.assign(save, FRESH(), { decks: save.decks, set: save.set });
      store(); dialog.close(); home();
    };
    dialog.showModal();
  }

  /* ---------- Shared play pieces ---------- */
  const top = (label, extra = '') => `<div class="top"><button class="btn" id="quit">Quit</button>${extra}<span id="count">${label}</span></div>`;
  const progress = '<div class="bar big" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100"><i></i></div>';
  function setProgress(part) {
    const p = Math.round(part * 100), b = $('.top .bar');
    b.setAttribute('aria-valuenow', p); $('i', b).style.width = p + '%';
  }
  const rom = r => save.set.rom && r ? `<small class="rom">${esc(r)}</small>` : '';
  const koText = i => `<strong class="ko" lang="ko">${esc(i.ko)}</strong>`;
  const picture = i => !i.picture ? '' : `<span class="picture" aria-hidden="true">${esc(i.n && i.n <= 12 ? i.picture.repeat(i.n) : i.picture)}</span>`;

  function promptFor(q) {
    const i = q.item;
    if (q.kind === 'system') return `<p class="ask">Which numbers go with this counter?</p>${koText(i)}${rom(i.rom)}<p class="sub">${esc(i.en)}</p>`;
    if (q.kind === 'ko-en') return `<p class="ask">${esc(i.deckName)}: what does it mean?</p>${koText(i)}${rom(i.rom)}`;
    return `<p class="ask">${esc(i.deckName)}: what is it in Korean?</p>${picture(i)}<strong class="en">${esc(i.en)}</strong>`;
  }
  const optionList = q => `<div class="options">${q.options.map((o, n) =>
    `<button class="option" data-n="${n}"><kbd>${n + 1}</kbd><span${q.kind === 'en-ko' ? ' lang="ko"' : ''}>${esc(o.text)}${q.kind === 'en-ko' ? rom(o.rom) : ''}</span></button>`).join('')}</div>`;
  function markOptions(q, chosen) {
    $$('.option').forEach((b, n) => {
      b.disabled = true;
      if (q.options[n].right) b.classList.add('right');
      else if (n === chosen) b.classList.add('wrong');
    });
  }

  function results({ title, lines, missed = [], again }) {
    const seen = new Map(missed.map(i => [i.ko + i.en, i]));
    show(`<section class="play done"><div class="card">${art(active()[0]?.deck)}</div><h1 tabindex="-1">${title}</h1>
      ${lines.map(l => `<p>${l}</p>`).join('')}
      <div class="row"><button class="btn solid" id="again">Play again</button>${seen.size ? '<button class="btn" id="fix">Practice the ones you missed</button>' : ''}<button class="btn" id="quit">All games</button></div>
      ${seen.size ? `<h2>Worth another look</h2><ul class="list">${[...seen.values()].map(i => `<li>${sayButton(i.ko)}<b lang="ko">${esc(i.ko)}</b><span>${esc(i.en)}<small>${esc(i.rom)}</small></span></li>`).join('')}</ul>` : ''}</section>`);
    $('h1').focus({ preventScroll: true });
    $('#quit').onclick = leave;
    $('#again').onclick = again;
    if (seen.size) {
      const ids = new Set(missed.map(i => i.id));
      const weak = Q.decks.flatMap(d => d.sources).filter(s => ids.has(s.id));
      $('#fix').onclick = () => round('quiz', weak, Math.max(5, weak.length));
    }
  }

  /* ---------- Quiz, Build it, Type it, Listening ---------- */
  function round(mode, sources = active(), length = save.set.length) {
    const queue = Q.choose(sources, length, save.boxes).map(source => ({ source, retry: false }));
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
          title: part === 1 ? 'Perfect round' : part >= .7 ? 'Nicely done' : 'Round finished',
          lines: [`You got <b>${firstTry} of ${length}</b> right the first time.`], missed, again: () => round(mode, sources, length),
        });
        return;
      }
      const turn = queue.shift();
      $('#feedback').innerHTML = ''; $('#feedback').className = '';
      $('#count').textContent = turn.retry ? 'One more try' : `${done + 1} of ${length}`;
      setProgress(done / length);

      const finish = (right, item, note = '') => {
        answer = null;
        if (!turn.retry) record(item, right);
        if (right) { done++; if (!turn.retry) firstTry++; }
        else { if (!turn.retry) missed.push(item); queue.push({ source: turn.source, retry: true }); }
        setProgress(done / length);
        $('#feedback').className = right ? 'right' : 'wrong';
        $('#feedback').innerHTML = `<div><b>${right ? 'Correct' : 'Not quite'}</b>${note}
          <p><span lang="ko">${esc(item.ko)}</span> <small>${esc(item.rom)}</small> ${sayButton(item.ko)}<br>${esc(item.en)}</p>${item.hint ? `<p>${esc(item.hint)}</p>` : ''}</div><button class="btn solid" id="next">Continue</button>`;
        next = ask;
        $('#next').onclick = ask;
        $('#next').focus({ preventScroll: true });
        $('#feedback').scrollIntoView({ block: 'nearest' });
        if (save.set.speak) say(item.ko);
      };

      if (mode === 'quiz' || mode === 'listen') {
        const q = Q.question(turn.source, save.set.dir, mode);
        $('#stage').innerHTML = `<div class="prompt">${mode === 'listen'
          ? `<p class="ask">What do you hear?</p><span class="loud">${sayButton(q.item.ko)}</span>` : promptFor(q)}</div>${optionList(q)}`;
        answer = n => { markOptions(q, n); finish(q.options[n].right, q.item); };
        $$('.option').forEach((b, n) => b.onclick = () => answer?.(n));
        if (mode === 'listen') say(q.item.ko);
        return;
      }

      const item = turn.source.make();
      const prompt = `<div class="prompt">${promptFor({ item, kind: 'en-ko' })}</div>`;
      if (mode === 'type') {
        $('#stage').innerHTML = `${prompt}<form class="typing"><label for="typed">Your answer</label><div class="row"><input id="typed" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Hangul or romanization"><button class="btn solid">Check</button></div></form>`;
        const input = $('#typed');
        input.focus();
        $('.typing').onsubmit = e => {
          e.preventDefault();
          const typed = input.value;
          if (next || !typed.trim()) return;
          const right = K.matches(typed, item);
          input.disabled = $('.typing button').disabled = true;
          finish(right, item, right ? '' : `<p>You typed ${esc(typed)}</p>`);
        };
        return;
      }

      // Build it
      const tiles = Q.tiles(item), used = [];
      const need = [...item.ko.replace(/\s/g, '')].length;
      $('#stage').innerHTML = `${prompt}<div class="slots" role="group" aria-label="Your answer"></div><div class="tiles" lang="ko">${tiles.map(t => `<button class="tile">${esc(t)}</button>`).join('')}</div><button class="btn solid" id="check">Check</button>`;
      const draw = () => {
        $('.slots').innerHTML = used.map(n => `<button class="tile" lang="ko" aria-label="Remove ${esc(tiles[n])}">${esc(tiles[n])}</button>`).join('') + '<i></i>'.repeat(Math.max(0, need - used.length));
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
    const sources = active();
    const total = Math.min(save.set.length, sources.length);
    const queue = Q.choose(sources, total, save.boxes).map(s => ({ item: s.make(), again: false }));
    const missed = [];
    let done = 0, turn, flipped;
    show(`<section class="play">${top('', progress)}<button class="flash" id="flash"></button><div class="row" id="judge"><button class="btn" id="no">Still learning</button><button class="btn solid" id="yes">Got it</button></div><p class="note keys">Space flips the card. Then press 1 for still learning or 2 for got it.</p></section>`);
    $('#quit').onclick = leave;
    function draw() {
      const i = turn.item, showKo = turn.koFirst !== flipped;
      $('#flash').innerHTML = `<span class="ask">${esc(i.deckName)}</span>` + (showKo
        ? koText(i) + rom(i.rom) : `${picture(i)}<strong class="en">${esc(i.en)}</strong>`) +
        (flipped ? (i.hint ? `<span class="sub">${esc(i.hint)}</span>` : '') : '<span class="sub">Tap to flip</span>');
      $('#flash').classList.toggle('flipped', flipped);
      $$('#judge button').forEach(b => b.disabled = !flipped);
      if (showKo && save.set.speak) say(i.ko);
    }
    function deal() {
      if (!queue.length) {
        results({ title: 'Deck finished', lines: [`You knew <b>${total - missed.length} of ${total}</b> the first time.`], missed, again: cards });
        return;
      }
      turn = queue.shift(); flipped = false;
      turn.koFirst = save.set.dir === 'mixed' ? Math.random() < .5 : save.set.dir === 'ko-en';
      $('#count').textContent = `${done + 1} of ${total}`;
      setProgress(done / total);
      draw();
      $('#flash').focus({ preventScroll: true });
    }
    const flip = () => { flipped = !flipped; draw(); };
    const judge = right => {
      if (!flipped) return;
      if (!turn.again) { record(turn.item, right); if (!right) missed.push(turn.item); }
      if (right) done++; else queue.push({ item: turn.item, again: true });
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
    const all = Q.pairs(active(), 12, save.boxes);
    const half = all.length > 6 ? Math.ceil(all.length / 2) : all.length;
    const boards = [all.slice(0, half), all.slice(half)].filter(b => b.length);
    const missed = [], began = performance.now();
    let misses = 0;
    const seconds = () => (performance.now() - began) / 1000;
    show(`<section class="play wide">${top('0 s')}<p class="ask">Tap a Korean word, then its meaning.</p><div class="match"></div></section>`);
    $('#quit').onclick = leave;
    const timer = setInterval(() => { $('#count').textContent = `${Math.floor(seconds())} s`; }, 250);
    stop = () => clearInterval(timer);
    function board() {
      const items = boards.shift();
      if (!items) {
        // Only a full game of 12 pairs counts as a best time.
        const time = seconds();
        const isBest = all.length === 12 && (!save.best.match || time < save.best.match);
        if (isBest) { save.best.match = time; store(); }
        results({
          title: isBest ? 'New best time' : 'All matched',
          lines: [`<b>${time.toFixed(1)} seconds</b> with ${misses ? `${misses} ${misses === 1 ? 'mismatch' : 'mismatches'}` : 'no mismatches'}.`], missed, again: match,
        });
        return;
      }
      let picked = null, left = items.length;
      const column = side => Q.shuffle(items.map((_, n) => n)).map(n => `<button class="pair" data-n="${n}" data-side="${side}" aria-pressed="false"${side === 'ko' ? ' lang="ko"' : ''}>${esc(items[n][side])}</button>`).join('');
      $('.match').innerHTML = `<div>${column('ko')}</div><div>${column('en')}</div>`;
      $$('.pair').forEach(b => b.onclick = () => {
        const item = items[b.dataset.n];
        if (b.dataset.side === 'ko' && save.set.speak) say(item.ko);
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
    show(`<section class="play">${top(`${LIMIT} s`, progress)}<p class="score"><b id="score">0</b> points<span id="run"></span></p><div id="stage"></div></section>`);
    $('#quit').onclick = leave;
    setProgress(1);
    const tick = setInterval(() => {
      const left = Math.max(0, (ends - performance.now()) / 1000);
      $('#count').textContent = `${Math.ceil(left)} s`; setProgress(left / LIMIT);
      if (!left) finish();
    }, 200);
    stop = () => { clearInterval(tick); clearTimeout(pause); };
    function finish() {
      const isBest = score > (save.best.speed || 0);
      if (isBest) { save.best.speed = score; store(); }
      results({ title: isBest ? 'New best score' : 'Time’s up', lines: [`<b>${score} points</b>, with ${right} of ${asked} right.`], missed, again: speed });
    }
    function ask() {
      if (!queue.length) queue = Q.choose(sources, 20, save.boxes);
      q = Q.question(queue.shift(), save.set.dir, 'speed'); locked = false;
      $('#stage').innerHTML = `<div class="prompt">${promptFor(q)}</div>${optionList(q)}`;
      $$('.option').forEach((b, n) => b.onclick = () => answer(n));
    }
    function answer(n) {
      if (locked || !q.options[n]) return;
      locked = true; asked++;
      const ok = q.options[n].right;
      markOptions(q, n); record(q.item, ok);
      if (ok) { right++; run++; score += 10 + Math.min(run - 1, 10) * 2; } else { run = 0; missed.push(q.item); }
      $('#score').textContent = score;
      $('#run').textContent = run > 1 ? `${run} in a row` : '';
      pause = setTimeout(ask, ok ? 250 : 1300);
    }
    keys(e => { if (!e.repeat) answer(Number(e.key) - 1); });
    ask();
  }

  /* ---------- Word list ---------- */
  function words() {
    const row = i => `<li>${sayButton(i.ko)}<b lang="ko">${esc(i.ko)}</b><span>${esc(i.en)}${i.system ? ` (${i.system === 'native' ? 'native' : 'Sino-Korean'} numbers)` : ''}<small>${esc(i.rom)}</small>${i.hint ? `<small>${esc(i.hint)}</small>` : ''}</span></li>`;
    show(`<section class="play wide"><div class="top"><button class="btn" id="quit">Back</button></div><h1>Word list</h1>
      <div class="tips"><div><h2>Two sets of numbers</h2><p>Korean uses <b>native</b> numbers (하나, 둘, 셋) for things, people, ages and hours, and <b>Sino-Korean</b> numbers (일, 이, 삼) for dates, minutes, money and floors.</p></div>
      <div><h2>Short forms before a counter</h2><p lang="ko">하나 → 한, 둘 → 두, 셋 → 세, 넷 → 네, 스물 → 스무</p><p>So one book is 책 한 권, and three people is 세 명.</p></div></div>
      ${Q.decks.filter(d => !d.endless).map(d => `<h2>${esc(d.name)}</h2><ul class="list two">${d.sources.map(s => row(s.make())).join('')}</ul>`).join('')}</section>`);
    $('#quit').onclick = leave;
  }

  if (synth) { findVoice(); synth.addEventListener?.('voiceschanged', findVoice); } else app.classList.add('mute');
  if (history.state?.away) history.replaceState(null, '');
  home();
})();
