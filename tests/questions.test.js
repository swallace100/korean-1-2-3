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
