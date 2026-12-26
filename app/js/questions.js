// Decks, item picking and question building. No DOM, so tests/ can load it in Node.
globalThis.Questions = (() => {
  'use strict';
  const K = globalThis.Korean, DATA = globalThis.KOREAN_DATA, { code, t } = globalThis.Lang;
  const rand = n => Math.floor(Math.random() * n);
  const pick = list => list[rand(list.length)];
  function shuffle(list) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  // Each item's `mean` and `hint` are in the player's language, or English where there's no translation.
  const local = w => ({ mean: (code === 'ja' && w.ja) || w.en, hint: (code === 'ja' && w.hintJa) || w.hint });
  // Years (as in 년생) are written without a comma.
  const isYear = c => c.min >= 1000 && c.max <= 2100;
  const fill = (c, n) => ((code === 'ja' && c.phraseJa) || (n === 1 ? c.one : c.many)).replace('{n}', isYear(c) ? String(n) : n.toLocaleString('en-US'));
  const say = (c, n) => c.ko === '월' ? K.month(n) : `${K.count(n, c.system)} ${c.ko}`;

  function phrase(c, n, id) {
    const mean = fill(c, n), hint = local(c).hint;
    const ko = say(c, n);
    const nearby = shuffle([-3, -2, -1, 1, 2, 3, 10].map(d => n + d * c.step).filter(m => m >= c.min && m <= c.max));
    const wrongSystem = c.system === 'native' ? K.sino(n) : n < 100 ? K.nativeBefore(n) : '';
    const unchanged = c.system === 'native' ? K.native(n) : '';
    return {
      id, deck: 'counting-things', deckName: t.counting, ko, mean, n, accept: [],
      picture: c.picture,
      hint: t.takes[c.system](c.ko) + (hint ? t.space + hint : ''),
      near: {
        ko: [wrongSystem, unchanged].filter(Boolean).map(w => c.ko === '월' ? w + c.ko : `${w} ${c.ko}`).concat(nearby.map(m => say(c, m))),
        mean: nearby.slice(0, 3).map(m => fill(c, m)).concat(shuffle(DATA.counters).filter(o => o.ko !== c.ko && n >= o.min && n <= o.max).map(o => fill(o, n))),
      },
    };
  }

  // Dates and times, read the way the class worksheet drills them.
  const pad = m => String(m).padStart(2, '0');
  const clock = (h, m) => `${K.nativeBefore(h)} 시${m ? ` ${K.sino(m)} 분` : ''}`;
  const TIMES = {
    time() {
      const h = 1 + rand(12), m = rand(12) ? 1 + rand(59) : 0;
      const other = (dh, dm) => ({ h: ((h + dh + 11) % 12) + 1, m: (m + dm + 60) % 60 });
      const near = shuffle([other(1, 0), other(-1, 0), other(0, 10), other(0, 1), other(0, -5)]).filter(x => x.h !== h || x.m !== m);
      return {
        ko: clock(h, m), mean: t.time(h, pad(m), m), accept: m === 30 ? [`${K.nativeBefore(h)} 시 반`] : [],
        hint: t.hintTime,
        near: {
          // Sino-Korean hours and native minutes are the classic mistakes.
          ko: [`${K.sino(h)} 시${m ? ` ${K.sino(m)} 분` : ''}`, ...(m && m < 60 ? [`${K.nativeBefore(h)} 시 ${K.nativeBefore(m)} 분`] : []), ...near.map(x => clock(x.h, x.m))],
          mean: near.map(x => t.time(x.h, pad(x.m), x.m)),
        },
      };
    },
    half() {
      const h = 1 + rand(12), m = 1 + rand(59), pm = rand(2);
      const word = pm ? '오후' : '오전', other = pm ? '오전' : '오후', m2 = m > 49 ? m - 10 : m + 10;
      return {
        ko: `${word} ${clock(h, m)}`, mean: t.ampm(pm, h, pad(m), m), accept: [], hint: t.hintAmPm,
        near: {
          ko: [`${other} ${clock(h, m)}`, `${word} ${K.sino(h)} 시 ${K.sino(m)} 분`, `${word} ${clock((h % 12) + 1, m)}`, `${word} ${clock(h, m2)}`],
          mean: [t.ampm(!pm, h, pad(m), m), t.ampm(pm, (h % 12) + 1, pad(m), m), t.ampm(pm, h, pad(m2), m2)],
        },
      };
    },
    before() {
      const h = 1 + rand(12), m = [5, 10, 15, 20][rand(4)];
      const earlier = ((h + 10) % 12) + 1;
      return {
        ko: `${clock(h, m)} 전`, mean: t.before(h, m), accept: [], hint: t.hintBefore,
        near: { ko: [clock(h, m), clock(earlier, 60 - m), `${clock((h % 12) + 1, m)} 전`], mean: [t.time(h, pad(m), m), t.before((h % 12) + 1, m), t.time(earlier, pad(60 - m), 60 - m)] },
      };
    },
    date() {
      const mo = 1 + rand(12), d = 1 + rand([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1]);
      const ko = (a, b) => `${K.month(a)} ${K.sino(b)} 일`;
      // Nearby dates, plus month and day swapped where that makes a real date. Always at least three.
      const near = shuffle([[mo % 12 + 1, d], [(mo + 4) % 12 + 1, d], [mo, d > 20 ? d - 10 : d + 10], [mo, d > 1 ? d - 1 : d + 1]]);
      if (d <= 12 && d !== mo) near.unshift([d, mo]);
      return {
        ko: ko(mo, d), mean: t.date(mo, d), accept: [], hint: t.hintDate,
        near: {
          ko: [...(mo === 6 || mo === 10 ? [`${K.sino(mo)}월 ${K.sino(d)} 일`] : []), ...near.map(([a, b]) => ko(a, b))],
          mean: near.map(([a, b]) => t.date(a, b)),
        },
      };
    },
  };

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
      id, deck: 'bigger-numbers', deckName: t.bigger, ko: K.sino(n), mean: n.toLocaleString('en-US'), accept: [],
      hint: n >= 10000 ? t.hintMan : t.hintOne,
      near: { ko: near.map(K.sino), mean: near.map(m => m.toLocaleString('en-US')) },
    };
  }

  // Example sentences mark the part to hide with braces: 커피{를} 마셔요.
  const whole = s => s.ko.replace(/[{}]/g, '');
  const said = s => (code === 'ja' && s.ja) || s.en;
  const hidden = s => /\{(.+)\}/.exec(s.ko)[1];
  const example = w => w.sentences && { example: { ko: whole(w.sentences[0]), mean: said(w.sentences[0]) } };

  // Fill in the blank. Wrong answers come from the sentence, or from the rest of its set.
  // It shares its id with the word or pattern, so practice here counts towards it.
  function blanks(d, deckName) {
    const answers = d.words.flatMap(w => w.sentences || []).map(hidden);
    return d.words.flatMap(w => (w.sentences || []).map(s => {
      const id = `${d.id}|${w.ko}|${w.en}`, answer = hidden(s), [before, after] = s.ko.split(/\{.+\}/), { mean, hint } = local(w);
      return {
        id, deck: d.id,
        make: () => ({
          id, deck: d.id, deckName, ko: whole(s), rom: K.romanize(whole(s)), mean: said(s), accept: [],
          hint: `${w.ko} = ${mean}${hint ? `${t.stop}${hint}` : ''}`,
          blank: { before, answer, after, wrong: s.wrong.length ? s.wrong : [...new Set(answers)].filter(a => a !== answer) },
        }),
      };
    }));
  }
  function fillQuestion(source) {
    const item = source.make(), { answer, wrong } = item.blank;
    const list = [answer, ...shuffle(wrong).slice(0, 3)].map(text => ({ text, rom: K.romanize(text), right: text === answer }));
    return { item, kind: 'fill', options: shuffle(list) };
  }

  // A source makes an item each time it is asked. Progress is tracked per source.
  const fixed = item => ({ id: item.id, deck: item.deck, make: () => item });
  // Ids use the English, so progress is shared between languages.
  const decks = DATA.decks.map(d => {
    const name = (code === 'ja' && d.ja) || d.name;
    return { id: d.id, name, group: d.group, grammar: d.grammar, fill: blanks(d, name), sources: d.words.map(w => fixed({ ...w, ...local(w), ...example(w), id: `${d.id}|${w.ko}|${w.en}`, deck: d.id, deckName: name })) };
  });
  decks.splice(decks.findIndex(d => d.id === 'days-of-the-week') + 1, 0, {
    id: 'dates-and-times', name: t.dates, endless: true,
    sources: Object.entries(TIMES).map(([kind, make]) => {
      const id = `dates-and-times|${kind}`;
      return { id, deck: 'dates-and-times', make: () => ({ ...make(), id, deck: 'dates-and-times', deckName: t.dates }) };
    }),
  });
  const at = decks.findIndex(d => d.id === 'native-numbers') + 1;
  decks.splice(at, 0, {
    id: 'bigger-numbers', name: t.bigger, endless: true,
    sources: [[21, 99], [101, 999], [1001, 9999], [10000, 99999], [100000, 999999]].map(r => {
      const id = `bigger-numbers|${r[1]}`;
      return { id, deck: 'bigger-numbers', make: () => bigNumber(r, id) };
    }),
  });
  if (DATA.counters.length) {
    decks.push({
      id: 'counters', name: t.counters,
      sources: DATA.counters.map(c => fixed({ ...c, ...local(c), id: `counters|${c.ko}|${c.en}`, deck: 'counters', deckName: t.counter, accept: [] })),
    }, {
      id: 'counting-things', name: t.counting, endless: true,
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

  // Weaker items come up more often, and items due for review more again.
  // boxes: source id → 0 (missed) to 5 (known). due: source id → the day it's next due.
  const WEIGHT = [6, 5, 3.5, 2, 1, .6];
  const weight = (id, boxes, due, today) => (WEIGHT[boxes[id]] ?? 4) * (due[id] > today ? .4 : 1);
  function choose(sources, n, boxes = {}, due = {}, today = 0) {
    const out = [];
    while (out.length < n && sources.length) {
      const pass = sources
        .map(s => ({ s, k: Math.random() ** (1 / weight(s.id, boxes, due, today)) }))
        .sort((a, b) => b.k - a.k).map(x => x.s);
      if (out.length && pass.length > 1 && pass[0] === out.at(-1)) pass.push(pass.shift());
      out.push(...pass.slice(0, n - out.length));
    }
    return out;
  }

  // Flashcards: every card once. Those due (or new) come first, most overdue first, and the rest follow shuffled.
  function deal(sources, due = {}, today = 0) {
    const by = shuffle(sources).map(s => ({ s, when: due[s.id] ?? today }));
    const now = by.filter(x => x.when <= today).sort((a, b) => a.when - b.when);
    return [...now, ...by.filter(x => x.when > today)].map(x => x.s);
  }

  // Wrong answers, closest first, never one that would also be right.
  function options(item, field, count = 3) {
    // The same number in the other system is a good wrong answer. For TOPIK words it could be right.
    const twins = field === 'ko' && !item.sentences ? allFixed.filter(i => !i.sentences && i.mean === item.mean && i.deck !== item.deck) : [];
    const usable = i => i.ko !== item.ko && i.mean !== item.mean;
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
      if (!taken.has(v)) taken.set(v, { text: v, rom: field === 'ko' ? K.romanize(v) : '', right: false });
    }
    return shuffle([...taken.values()]);
  }

  function question(source, direction = 'mixed') {
    const item = source.make();
    if (item.system && Math.random() < .4) {
      return { item, kind: 'system', options: Object.entries(t.system).map(([k, text]) => ({ text, right: k === item.system })) };
    }
    const dir = direction === 'mixed' ? pick(['ko-en', 'en-ko']) : direction;
    return { item, kind: dir, options: options(item, dir === 'ko-en' ? 'mean' : 'ko') };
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

  // Up to n items whose Korean and meaning are all different, for matching.
  function pairs(sources, n, boxes, due, today) {
    const ko = new Set(), mean = new Set(), out = [];
    for (const s of choose(sources, sources.length * 3, boxes, due, today)) {
      const i = s.make();
      if (ko.has(i.ko) || mean.has(i.mean)) continue;
      ko.add(i.ko); mean.add(i.mean); out.push(i);
      if (out.length === n) break;
    }
    return out;
  }

  return { decks, choose, deal, options, question, fillQuestion, tiles, pairs, shuffle };
})();
