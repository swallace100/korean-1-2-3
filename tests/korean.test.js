// Run with:  node --test "tests/*.test.js"
const test = require('node:test');
const assert = require('node:assert/strict');
require('../app/js/korean.js');
require('../app/js/data.js');
const { Korean: K, KOREAN_DATA: D } = globalThis;
const deck = id => D.decks.find(d => d.id === id).words;
const num = w => Number(w.en.replaceAll(',', ''));

test('number generators agree with the workbook', () => {
  for (const w of deck('sino-korean-numbers')) if (num(w) < 1e8) assert.equal(K.sino(num(w)), w.ko);
  for (const w of deck('native-numbers')) assert.equal(K.native(num(w)), w.ko);
});

test('larger and awkward Sino-Korean numbers', () => {
  for (const [n, ko] of [[365, '삼백육십오'], [1111, '천백십일'], [10000, '만'], [11000, '만천'],
    [20500, '이만오백'], [99999, '구만구천구백구십구'], [110000, '십일만'], [1006, '천육']]) assert.equal(K.sino(n), ko);
});

test('native numbers change before a counter', () => {
  for (const [n, ko] of [[1, '한'], [4, '네'], [5, '다섯'], [10, '열'], [11, '열한'], [20, '스무'], [21, '스물한'], [33, '서른세']])
    assert.equal(K.nativeBefore(n), ko);
});

test('automatic romanization agrees with every hand-written one', () => {
  for (const w of [...D.decks.flatMap(d => d.words), ...D.counters]) if (w.rom) assert.equal(K.romanize(w.ko), w.rom, w.ko);
  assert.equal(K.romanize('백육'), 'baengnyuk');
  assert.equal(K.romanize('이십육'), 'isimnyuk');
  for (const [ko, rom] of [['같이', 'gachi'], ['깨끗해요', 'kkaekkeutaeyo'], ['좋다', 'jota'], ['많고', 'manko'], ['좋아요', 'joayo'], ['없어요', 'eopseoyo'], ['읽는', 'ingneun'], ['-(으)ㄹ 수 있다', '-(eu)l su itda']]) assert.equal(K.romanize(ko), rom);
});

test('months join 월, with two irregular', () => {
  const months = D.decks.find(d => d.id === 'months').words.map(w => w.ko);
  assert.deepEqual(months, Array.from({ length: 12 }, (_, i) => K.month(i + 1)));
});

test('typed answers', () => {
  const june = deck('months').find(w => w.en === 'June');
  const nov = deck('months').find(w => w.en === 'November');
  assert.ok(K.matches(' 유월 ', june));
  assert.ok(K.matches('Yuwol', june));
  assert.ok(K.matches('ｙｕｗｏｌ', june));
  assert.ok(!K.matches('육월', june));
  assert.ok(!K.matches('', june));
  assert.ok(K.matches('sipilwol', nov));
  assert.ok(K.matches('세권', { ko: '세 권' }));
  assert.ok(K.matches('공', deck('sino-korean-numbers')[0]));
});
