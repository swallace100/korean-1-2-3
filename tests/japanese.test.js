// Runs every question test again in Japanese, plus checks on the translations themselves.
process.env.TEST_LANG = 'ja';
require('./questions.test.js');
const test = require('node:test');
const assert = require('node:assert/strict');
const { Lang, Questions: Q, KOREAN_DATA: D } = globalThis;
const numeral = s => /^[\d,]+$/.test(s);

test('both languages have the same strings', () => {
  const shape = o => Object.entries(o).map(([k, v]) => [k, typeof v === 'object' ? shape(v) : typeof v]);
  assert.deepEqual(shape(Lang.all.ja), shape(Lang.all.en));
});

test('everything in the workbook has Japanese', () => {
  assert.equal(Lang.code, 'ja');
  for (const d of D.decks) {
    assert.ok(d.ja, d.name);
    for (const w of d.words) {
      assert.ok(w.ja || numeral(w.en), `${d.name}: ${w.ko}`);
      assert.ok(w.hintJa || !/[a-z]{2}/i.test(w.hint), `${d.name}: ${w.ko} hint`);
    }
  }
  for (const d of D.decks) for (const w of d.words) for (const s of w.sentences || []) assert.ok(s.ja, s.ko);
  for (const c of D.counters) assert.ok(c.ja && c.phraseJa && (c.hintJa || !c.hint), `${c.ko} / ${c.en}`);
});

test('no English reaches a Japanese player', () => {
  for (const d of Q.decks) for (const s of d.sources) for (let i = 0; i < 20; i++) for (const dir of ['ko-en', 'en-ko']) {
    const q = Q.question(s, dir);
    const seen = [d.name, q.item.deckName, q.item.mean, q.item.hint, ...q.options.map(o => o.text)].join(' ');
    assert.ok(!/[a-z]{2}/i.test(seen), seen);
  }
  for (let i = 0; i < 200; i++) for (const s of Q.decks.find(d => d.id === 'dates-and-times').sources) {
    const { mean, hint } = s.make();
    assert.ok(!/[a-z]{2}/i.test(mean + hint), mean);
  }
  for (const d of Q.decks) for (const s of d.fill || []) {
    const { mean, hint } = s.make();
    assert.ok(!/[a-z]{2}/i.test(mean + hint), mean + hint);
  }
});
