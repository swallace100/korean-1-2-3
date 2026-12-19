// Decks, item picking and question building. No DOM, so tests/ can load it in Node.
globalThis.Questions = (() => {
  'use strict';
  const K = globalThis.Korean, DATA = globalThis.KOREAN_DATA;
  const rand = n => Math.floor(Math.random() * n);
  const pick = list => list[rand(list.length)];
  function shuffle(list) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const fill = (c, n) => (n === 1 ? c.one : c.many).replace('{n}', n.toLocaleString('en-US'));
  const SYSTEM = { native: 'Native (하나, 둘, 셋)', sino: 'Sino-Korean (일, 이, 삼)' };

  function phrase(c, n, id) {
    const en = fill(c, n);
    const ko = `${K.count(n, c.system)} ${c.ko}`;
    const nearby = shuffle([-3, -2, -1, 1, 2, 3, 10].map(d => n + d * c.step).filter(m => m >= c.min && m <= c.max));
    const wrongSystem = c.system === 'native' ? K.sino(n) : n < 100 ? K.nativeBefore(n) : '';
    const unchanged = c.system === 'native' ? K.native(n) : '';
    return {
      id, deck: 'counting-things', deckName: 'Counting things', ko, en, n, accept: [],
      picture: c.picture,
      hint: `${c.ko} takes ${c.system === 'native' ? 'native' : 'Sino-Korean'} numbers.${c.hint ? ' ' + c.hint : ''}`,
      near: {
        ko: [wrongSystem, unchanged].filter(Boolean).map(w => `${w} ${c.ko}`).concat(nearby.map(m => `${K.count(m, c.system)} ${c.ko}`)),
        en: nearby.slice(0, 2).map(m => fill(c, m)).concat(shuffle(DATA.counters).filter(o => o.ko !== c.ko && n >= o.min && n <= o.max).map(o => fill(o, n))),
      },
    };
  }

  function bigNumber([low, high], id) {
    // Half the time use a round number, which is how prices and years often look.
    let n = low + rand(high - low + 1);
    if (high > 999 && rand(2)) n = Math.max(low, Math.round(n / (high / 99.99 | 0)) * (high / 99.99 | 0));
    n = Math.min(n, high);
    const s = String(n);
    const swapped = Number(s[1] === '0' ? s : s[1] + s[0] + s.slice(2));
    const near = shuffle([swapped, n * 10, Math.floor(n / 10), n + 1, n + 10, n - 10, n + 10 ** (s.length - 1)])
      .filter(m => m > 0 && m !== n && m < 1e8);
    return {
      id, deck: 'bigger-numbers', deckName: 'Bigger numbers', ko: K.sino(n), en: n.toLocaleString('en-US'), accept: [],
      hint: n >= 10000 ? 'Split off the last four digits: the part before them is counted in 만.' : 'A leading 1 is silent: 백, not 일백.',
      near: { ko: near.map(K.sino), en: near.map(m => m.toLocaleString('en-US')) },
    };
  }

  // A source makes an item each time it is asked. Progress is tracked per source.
  const fixed = item => ({ id: item.id, deck: item.deck, make: () => item });
  const decks = DATA.decks.map(d => ({
    id: d.id, name: d.name,
    sources: d.words.map(w => fixed({ ...w, id: `${d.id}|${w.ko}|${w.en}`, deck: d.id, deckName: d.name })),
  }));
  const at = decks.findIndex(d => d.id === 'native-numbers') + 1;
  decks.splice(at, 0, {
    id: 'bigger-numbers', name: 'Bigger numbers', endless: true,
    sources: [[21, 99], [101, 999], [1001, 9999], [10000, 99999], [100000, 999999]].map(r => {
      const id = `bigger-numbers|${r[1]}`;
      return { id, deck: 'bigger-numbers', label: `${r[0].toLocaleString('en-US')} to ${r[1].toLocaleString('en-US')}`, make: () => bigNumber(r, id) };
    }),
  });
  if (DATA.counters.length) {
    decks.push({
      id: 'counters', name: 'Counters',
      sources: DATA.counters.map(c => fixed({ ...c, id: `counters|${c.ko}|${c.en}`, deck: 'counters', deckName: 'Counter', accept: [] })),
    }, {
      id: 'counting-things', name: 'Counting things', endless: true,
      sources: DATA.counters.map(c => {
        const id = `counting-things|${c.ko}|${c.en}`;
        return { id, deck: 'counting-things', make: () => phrase(c, c.min + c.step * rand(Math.floor((c.max - c.min) / c.step) + 1), id) };
      }),
    });
  }
  for (const d of decks) for (const s of d.sources) {
    const make = s.make;
    s.make = () => { const it = make(); return { ...it, rom: it.rom || K.romanize(it.ko) }; };
  }
  const allFixed = decks.filter(d => !d.endless).flatMap(d => d.sources.map(s => s.make()));

  // Weaker items come up more often. boxes: source id → 0 (missed) to 5 (known).
  const WEIGHT = [6, 5, 3.5, 2, 1, .6];
  function choose(sources, n, boxes = {}) {
    const out = [];
    while (out.length < n && sources.length) {
      const pass = sources
        .map(s => ({ s, k: Math.random() ** (1 / (WEIGHT[boxes[s.id]] ?? 4)) }))
        .sort((a, b) => b.k - a.k).map(x => x.s);
      if (out.length && pass.length > 1 && pass[0] === out.at(-1)) pass.push(pass.shift());
      out.push(...pass.slice(0, n - out.length));
    }
    return out;
  }

  // Wrong answers, closest first, never one that would also be right.
  function options(item, field, count = 3) {
    const other = field === 'ko' ? 'en' : 'ko';
    const twins = field === 'ko' ? allFixed.filter(i => i.en === item.en && i.deck !== item.deck) : [];
    const usable = i => i.ko !== item.ko && i.en !== item.en;
    const pool = [
      ...(item.near?.[field] || []).map(v => ({ [field]: v })),
      ...twins,
      ...shuffle(allFixed.filter(i => i.deck === item.deck && usable(i))),
      ...shuffle(allFixed.filter(usable)),
    ];
    const taken = new Map([[item[field], { text: item[field], rom: item.rom, right: true }]]);
    for (const i of pool) {
      if (taken.size > count) break;
      const v = i[field];
      if (!taken.has(v)) taken.set(v, { text: v, rom: field === 'ko' ? K.romanize(v) : '', right: false, also: i[other] });
    }
    return shuffle([...taken.values()]);
  }

  function question(source, direction = 'mixed', mode = 'quiz') {
    const item = source.make();
    if (item.system && mode !== 'listen' && Math.random() < .4) {
      return { item, kind: 'system', options: Object.entries(SYSTEM).map(([k, text]) => ({ text, right: k === item.system })) };
    }
    const dir = mode === 'listen' ? 'ko-en' : direction === 'mixed' ? pick(['ko-en', 'en-ko']) : direction;
    return { item, kind: dir, options: options(item, dir === 'ko-en' ? 'en' : 'ko') };
  }

  // Syllable tiles: the answer plus a few strays from the same deck.
  function tiles(item) {
    const need = [...item.ko.replace(/\s/g, '')];
    const near = (item.near?.ko || []).join('').replace(/\s/g, '');
    const same = allFixed.filter(i => i.deck === item.deck).map(i => i.ko).join('');
    const extra = [];
    for (const ch of shuffle([...near]).concat(shuffle([...same]), shuffle([...'일이삼사오육칠팔구십']))) {
      if (extra.length >= Math.max(3, 6 - need.length)) break;
      if (/[가-힣]/.test(ch) && !need.includes(ch) && !extra.includes(ch)) extra.push(ch);
    }
    return shuffle([...need, ...extra]);
  }

  // Up to n items whose Korean and English are all different, for matching.
  function pairs(sources, n, boxes) {
    const ko = new Set(), en = new Set(), out = [];
    for (const s of choose(sources, sources.length * 3, boxes)) {
      const i = s.make();
      if (ko.has(i.ko) || en.has(i.en)) continue;
      ko.add(i.ko); en.add(i.en); out.push(i);
      if (out.length === n) break;
    }
    return out;
  }

  return { decks, choose, options, question, tiles, pairs, shuffle };
})();
