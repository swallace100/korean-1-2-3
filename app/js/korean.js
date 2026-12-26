// Korean number words and romanization. No DOM, so tests/ can load it in Node.
globalThis.Korean = (() => {
  'use strict';
  const DIGITS = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
  const ONES = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉'];
  const TENS = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];
  const SHORT = { 하나: '한', 둘: '두', 셋: '세', 넷: '네' };

  function under10k(n) {
    let out = '';
    for (const [size, unit] of [[1000, '천'], [100, '백'], [10, '십'], [1, '']]) {
      const d = Math.floor(n / size) % 10;
      if (d) out += (d === 1 && unit ? '' : DIGITS[d]) + unit;
    }
    return out;
  }

  // 0 to 99,999,999. Exactly one 만 is said without 일.
  function sino(n) {
    if (n === 0) return '영';
    const man = Math.floor(n / 10000);
    return (man ? (man === 1 ? '' : under10k(man)) + '만' : '') + under10k(n % 10000);
  }

  const native = n => TENS[Math.floor(n / 10)] + ONES[n % 10];

  // The form used in front of a counter: 한 개, 두 개, 스무 개, 스물한 개.
  function nativeBefore(n) {
    if (n === 20) return '스무';
    const one = ONES[n % 10];
    return TENS[Math.floor(n / 10)] + (SHORT[one] || one);
  }

  // Months join 월 and two lose a sound: 유월 (not 육월), 시월 (not 십월).
  const month = n => ({ 6: '유월', 10: '시월' })[n] || sino(n) + '월';

  const count = (n, system) => system === 'native' ? nativeBefore(n) : sino(n);

  // Revised Romanization, following sound changes inside each word.
  const START = 'g kk n d tt r m b pp s ss - j jj ch k t p h'.split(' ');
  const VOWEL = 'a ae ya yae eo e yeo ye o wa wae oe yo u wo we wi yu eu ui i'.split(' ');
  const END = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];
  // ㅎ at the end of a syllable (also in ㄶ and ㅀ) merges into a following ㄱ, ㄷ or ㅈ: 좋고 → joko.
  const BEFORE_H = { 6: 'n', 15: 'l', 27: '' }, H_MERGE = { g: 'k', d: 't', j: 'ch' };
  // Bare consonants in grammar patterns such as -(으)ㄹ.
  const JAMO = { ㄴ: 'n', ㄹ: 'l', ㅂ: 'p' };
  // How a final consonant sounds when it slides onto a following vowel.
  const LINK = ['', 'g', 'kk', 'ks', 'n', 'nj', 'n', 'd', 'r', 'lg', 'lm', 'lb', 'ls', 'lt', 'lp', 'r', 'm', 'b', 'ps', 's', 'ss', 'ng', 'j', 'ch', 'k', 't', 'p', ''];
  const NASAL = { k: 'ng', t: 'n', p: 'm' };

  function romanizeWord(word) {
    // 육 and 여 pick up an extra ㄴ after another number: 십육 → 심뉵, 열여섯 → 열려섯.
    const sounds = word.replace(/([십백천만억])육/g, '$1뉵').replace(/([열물른흔쉰순든])여/g, '$1녀');
    const parts = [...sounds].map(ch => {
      const c = ch.charCodeAt(0) - 0xac00;
      return c < 0 || c > 11171 ? null : [Math.floor(c / 588), Math.floor(c / 28) % 21, c % 28];
    });
    let out = '', start = null;
    parts.forEach((p, i) => {
      if (!p) { out += JAMO[sounds[i]] || sounds[i]; start = null; return; }
      const [s, v, e] = p;
      out += (start ?? START[s].replace('-', '')) + VOWEL[v];
      start = null;
      const next = parts[i + 1];
      let end = END[e];
      if (next && e) {
        const ns = START[next[0]];
        if (ns === '-') { // 이 also softens ㄷ and ㅌ: 같이 → gachi
          end = next[1] === 20 && e === 25 ? 'ch' : next[1] === 20 && e === 7 ? 'j' : LINK[e]; start = '';
        } else if (e in BEFORE_H && H_MERGE[ns]) { end = BEFORE_H[e]; start = H_MERGE[ns]; }
        else if (end === 't' && ns === 'h') { end = ''; start = 't'; } // 못해요 → motaeyo
        else if (end === 'l' && (ns === 'n' || ns === 'r')) start = 'l';
        else if (end === 'n' && ns === 'r') { end = 'l'; start = 'l'; }
        else if (NASAL[end] && 'nmr'.includes(ns)) { end = NASAL[end]; if (ns === 'r') start = 'n'; }
        else if ((end === 'm' || end === 'ng') && ns === 'r') start = 'n';
      }
      out += end;
    });
    return out;
  }
  const romanize = text => text.split(' ').map(romanizeWord).join(' ');
  const romanizePlain = text => [...text.replace(/\s/g, '')].map(romanizeWord).join('');

  const squash = s => s.normalize('NFKC').toLowerCase().replace(/[\s.,!?'’\-]/g, '');

  // Accept Hangul, or romanization with or without the sound changes.
  function matches(typed, item) {
    const t = squash(typed);
    if (!t) return false;
    const good = [item.ko, ...(item.accept || [])];
    return [...good, ...good.map(romanize), ...good.map(romanizePlain), item.rom || '']
      .some(g => squash(g) === t);
  }

  return { sino, native, nativeBefore, count, month, romanize, matches, squash };
})();
