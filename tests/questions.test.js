const test = require('node:test');
const assert = require('node:assert/strict');
require('../app/js/data.js');
globalThis.TEST_LANG = process.env.TEST_LANG; // see japanese.test.js
require('../app/js/strings.js');
require('../app/js/korean.js');
require('../app/js/questions.js');
const { Questions: Q, Korean: K } = globalThis;

test('every source gives clean questions with exactly one right answer', () => {
  for (const d of Q.decks) for (const s of d.sources) for (let i = 0; i < 60; i++) {
    for (const dir of ['ko-en', 'en-ko']) {
      const q = Q.question(s, dir);
      const texts = q.options.map(o => o.text);
      assert.equal(texts.length, q.kind === 'system' ? 2 : 4, s.id);
      assert.equal(new Set(texts).size, texts.length, `${s.id}: ${texts}`);
      assert.equal(q.options.filter(o => o.right).length, 1);
      assert.ok(texts.every(Boolean));
      assert.ok(!/undefined|NaN|\{n\}/.test([...texts, q.item.ko, q.item.rom].join()), texts.join());
    }
  }
});

test('fill in the blank rebuilds its sentence and has one right answer', () => {
  let count = 0;
  for (const d of Q.decks) for (const s of d.fill || []) for (let i = 0; i < 20; i++) {
    const { item, options } = Q.fillQuestion(s), { before, answer, after } = item.blank;
    count++;
    assert.equal(before + answer + after, item.ko);
    assert.ok(!/[{}]|undefined/.test(item.ko + item.mean + item.hint + item.rom), item.ko);
    assert.ok(options.length >= 3 && new Set(options.map(o => o.text)).size === options.length, item.ko);
    assert.deepEqual(options.filter(o => o.right).map(o => o.text), [answer]);
    assert.ok(d.sources.some(x => x.id === s.id), s.id);
  }
  assert.ok(count > 4000);
});

test('TOPIK romanization has no leftover Hangul', () => {
  for (const d of Q.decks.filter(d => d.group === 'topik')) for (const s of [...d.sources, ...d.fill]) {
    const { rom, ko } = s.make();
    assert.ok(!/[ㄱ-ㆎ가-힣]/.test(rom), `${ko}: ${rom}`);
  }
});

test('tiles can always spell the answer', () => {
  for (const d of Q.decks) for (const s of d.sources) for (let i = 0; i < 20; i++) {
    const item = s.make(), t = Q.tiles(item);
    for (const ch of item.ko.replace(/\s/g, '')) { const at = t.indexOf(ch); assert.ok(at >= 0); t.splice(at, 1); }
    assert.ok(t.length >= 2);
  }
});

test('rounds have the right length and no back-to-back repeats', () => {
  for (const d of Q.decks) for (let i = 0; i < 50; i++) {
    const r = Q.choose(d.sources, 20);
    assert.equal(r.length, 20);
    r.slice(1).forEach((s, j) => assert.notEqual(s, r[j]));
  }
});

test('dates and times read correctly', () => {
  const src = Q.decks.find(d => d.id === 'dates-and-times').sources;
  const make = kind => src.find(s => s.id.endsWith(kind)).make;
  for (let i = 0; i < 400; i++) {
    const time = make('time')(), [h, m = 0] = time.mean.match(/\d+/g).map(Number); // 3:05, 3時5分, 3 o'clock
    assert.equal(time.ko, `${K.nativeBefore(h)} 시${m ? ` ${K.sino(m)} 분` : ''}`);
    assert.ok(K.matches(time.ko.replace(/ /g, ''), time));
    const date = make('date')();
    assert.match(date.ko, /^(유월|시월|[가-힣]+월) [가-힣]+ 일$/);
    assert.ok(!/육월|십월 /.test(date.ko), date.ko);
  }
  const half = { ...make('time')(), ko: '세 시 삼십 분', accept: ['세 시 반'] };
  assert.ok(K.matches('세시반', half));
});

test('counting with 월 and 년생', () => {
  const src = Q.decks.find(d => d.id === 'counting-things').sources;
  for (let i = 0; i < 300; i++) {
    const m = src.find(s => s.id.startsWith('counting-things|월|')).make();
    assert.equal(m.ko, K.month(m.n));
    const y = src.find(s => s.id.startsWith('counting-things|년생|')).make();
    assert.match(y.mean, /(19|20)\d\d/);
    assert.ok(!y.mean.includes(','), y.mean);
  }
});

test('generated sets never borrow wrong answers from other sets', () => {
  for (const d of Q.decks.filter(d => d.endless)) for (const s of d.sources) for (let i = 0; i < 200; i++) for (const dir of ['ko-en', 'en-ko']) {
    const q = Q.question(s, dir), field = dir === 'ko-en' ? 'mean' : 'ko';
    const near = new Set([q.item[field], ...q.item.near[field]]);
    for (const o of q.options) assert.ok(near.has(o.text), `${q.item.ko}: ${o.text}`);
  }
});

test('flashcards deal every card once, due ones first', () => {
  const { sources } = Q.decks.find(d => d.id === 'months');
  const due = { [sources[5].id]: 100, [sources[2].id]: 90, [sources[7].id]: 999 };
  for (let i = 0; i < 50; i++) {
    const order = Q.deal(sources, due, 100);
    assert.equal(new Set(order).size, 12);
    assert.equal(order[0], sources[2]);
    assert.equal(order.at(-1), sources[7]);
  }
  // Without saved dates, the order changes from one session to the next.
  const seen = new Set(Array.from({ length: 20 }, () => Q.deal(sources).map(s => s.id).join()));
  assert.ok(seen.size > 15);
});

test('weak items come up more than known ones', () => {
  const { sources } = Q.decks[0];
  const boxes = Object.fromEntries(sources.map((s, i) => [s.id, i ? 5 : 0]));
  let hits = 0;
  for (let i = 0; i < 300; i++) if (Q.choose(sources, 5, boxes).includes(sources[0])) hits++;
  assert.ok(hits > 150, String(hits));
});

test('matching boards have no ambiguous tiles', () => {
  const all = Q.decks.flatMap(d => d.sources);
  for (let i = 0; i < 50; i++) {
    const p = Q.pairs(all, 6);
    assert.equal(p.length, 6);
    assert.equal(new Set(p.map(x => x.ko)).size, 6);
    assert.equal(new Set(p.map(x => x.mean)).size, 6);
  }
});
