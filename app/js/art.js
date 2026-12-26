// Hwatu-style card pictures, one per deck. Each fills a 100 x 120 box.
globalThis.cardArt = (() => {
  'use strict';
  const R = '#d3202a', K = '#17120f', Y = '#ffc62b', W = '#fffdf6', P = '#5b3fa0', G = '#23703f';
  const blossom = (x, y, s, c = R) => `<g transform="translate(${x} ${y}) scale(${s})">` +
    [0, 72, 144, 216, 288].map(a => `<circle cy="-7" r="6.2" fill="${c}" transform="rotate(${a})"/>`).join('') +
    `<circle r="4" fill="${Y}"/></g>`;
  const pine = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-26 8Q-30-6-15-8Q-10-22 3-16Q18-22 20-7Q33-4 27 8Z" fill="${G}"/><path d="M-26 8Q-12 0 0 6Q14 0 27 8Z" fill="${K}"/></g>`;
  const goose = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-18-7Q-8-11 0 0Q8-11 18-7Q8-5 3 5L0 9L-3 5Q-8-5-18-7Z" fill="${K}"/>`;
  const iris = (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 0Q-15-3-16 12Q-6 14 0 4Q6 14 16 12Q15-3 0 0Z" fill="${P}"/><path d="M0 6Q-9-6 0-17Q9-6 0 6Z" fill="#7d5fca"/><circle cy="4" r="2.6" fill="${Y}"/></g>`;
  const mum = (x, y, r) => `<g transform="translate(${x} ${y})">` +
    Array.from({ length: 12 }, (_, i) => `<ellipse cy="${-r * .62}" rx="${r * .2}" ry="${r * .42}" fill="${Y}" stroke="${R}" stroke-width="1" transform="rotate(${i * 30})"/>`).join('') + `<circle r="${r * .26}" fill="${R}"/></g>`;
  const ART = {
    'sino-korean-numbers': `<rect width="100" height="120" fill="${W}"/><circle cx="66" cy="36" r="24" fill="${R}"/><path d="M20 120Q34 84 24 52L32 50Q44 86 38 120Z" fill="${K}"/>${pine(30, 50, 1)}${pine(66, 78, .9)}${pine(22, 92, .75)}`,
    'native-numbers': `<rect width="100" height="120" fill="${Y}"/><path d="M0 98H100V120H0Z" fill="${K}"/><path d="M24 104Q18 70 26 46M50 104V34M76 104Q82 76 74 58" stroke="${G}" stroke-width="5" fill="none"/><path d="M36 106Q30 70 40 56Q42 84 44 106ZM62 106Q62 78 70 70Q68 90 70 106ZM8 106Q4 84 12 74Q16 90 16 106Z" fill="${G}"/>${iris(26, 42)}${iris(51, 29)}${iris(74, 54)}`,
    'bigger-numbers': `<rect width="100" height="120" fill="${R}"/><circle cx="50" cy="50" r="27" fill="${Y}"/>${[0, 1, 2].map(i => `<path d="M${-30 + i * 10} ${74 + i * 17}${' q10 -15 20 0'.repeat(8)} V120 H-30Z" fill="${i % 2 ? W : K}"/>`).join('')}`,
    'months': `<rect width="100" height="120" fill="${W}"/><path d="M100 0V34Q78 42 66 26Q50 22 52 0Z" fill="${Y}"/><path d="M14 120Q26 84 44 72Q68 58 80 22L86 25Q80 60 60 74Q80 72 92 84L89 89Q70 78 50 84Q34 94 28 120Z" fill="${K}"/>${blossom(30, 78, 1.25)}${blossom(62, 50, 1.4)}${blossom(84, 84, 1.05)}${blossom(26, 34, .9)}${blossom(84, 24, .9)}`,
    'days-of-the-week': `<rect width="100" height="120" fill="${R}"/><circle cx="50" cy="46" r="31" fill="${W}"/><path d="M0 120V92Q28 62 56 76Q80 66 100 88V120Z" fill="${K}"/>`,
    'counters': `<rect width="100" height="120" fill="${W}"/><path d="M0 120V96Q50 84 100 96V120Z" fill="${K}"/>${mum(27, 34, 25)}${mum(77, 28, 17)}<path d="M30 66H86Q84 98 66 100H50Q32 98 30 66Z" fill="${R}"/><ellipse cx="58" cy="66" rx="28" ry="7" fill="${Y}"/><path d="M47 100H69L72 107H44Z" fill="${R}"/>`,
    'counting-things': `<rect width="100" height="120" fill="${Y}"/><circle cx="66" cy="42" r="26" fill="${R}"/><path d="M0 120V98Q30 84 60 98Q82 88 100 98V120Z" fill="${K}"/>${goose(32, 30, 1.05)}${goose(58, 52, 1.2)}${goose(28, 74, .9)}`,
  };
  ART['dates-and-times'] = `<rect width="100" height="120" fill="${R}"/><circle cx="50" cy="56" r="36" fill="${W}"/>` +
    Array.from({ length: 12 }, (_, i) => `<rect x="48.5" y="23" width="3" height="${i % 3 ? 5 : 9}" fill="${K}" transform="rotate(${i * 30} 50 56)"/>`).join('') +
    `<path d="M50 56L50 33" stroke="${K}" stroke-width="5" stroke-linecap="round"/><path d="M50 56L66 64" stroke="${K}" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="56" r="4.5" fill="${Y}"/><path d="M0 120V104Q50 94 100 104V120Z" fill="${K}"/>`;
  const other = `<rect width="100" height="120" fill="${Y}"/>${blossom(50, 58, 2.6)}${blossom(20, 22, 1)}${blossom(82, 98, 1)}`;
  return id => `<svg viewBox="0 0 100 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ART[id] || other}</svg>`;
})();
