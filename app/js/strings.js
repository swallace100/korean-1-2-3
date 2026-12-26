// Everything the app says, in English and Japanese. Word meanings come from the workbook.
// Language: ?lang= in the address, then the last choice, then the browser's language.
globalThis.Lang = (() => {
  'use strict';
  const KEY = 'hana-dul-set-lang';
  const en = {
    title: 'Hana Dul Set',
    about: 'Practice Korean numbers, months, days of the week, counters and TOPIK I basics with seven quick games.',
    tagline: 'Practice Korean numbers, dates, counters and TOPIK I basics.',
    start: 'Pick your cards, then pick a game.',
    stats: (points, days) => `<b>${points}</b> points${days ? ` and a <b>${days}-day</b> streak` : ''}`,
    wordList: 'Word list', settings: 'Settings',
    cardsHead: 'Cards to practice', selectAll: 'Select all', clearAll: 'Clear all',
    learned: (n, total) => `${n} of ${total} learned`,
    gamesHead: 'Games', needCards: 'Pick at least one set of cards to play.',
    needTopik: 'Pick a TOPIK set to play this one.', needWords: 'This one needs a set of words, not just grammar.',
    topikHead: 'TOPIK I, level 1', topikNote: 'Beginner words and grammar with example sentences. This is a starter selection, not an official list.',
    askFill: 'Fill in the blank', blank: 'blank', stop: '. ', example: 'Example',
    modes: {
      cards: ['Flashcards', 'Every card in your sets, starting with the ones due for review.'],
      quiz: ['Quiz', 'Pick the right answer from four.'],
      build: ['Build it', 'Put Korean syllables in order.'],
      type: ['Type it', 'Type the Korean, in Hangul or in English letters.'],
      fill: ['Fill in the blank', 'Complete the sentence with the right word or ending.'],
      match: ['Matching', 'Pair up Korean and English against the clock.'],
      speed: ['Speed round', '60 seconds. Right answers in a row score more.'],
    },
    bestScore: n => `Best: ${n} points`, bestTime: s => `Best: ${s} s`,

    showRom: 'Show romanization', roundLength: 'Questions in a round', direction: 'Question direction',
    mixed: 'Mixed', koFirst: 'Korean first', meanFirst: 'English first',
    done: 'Done', erase: 'Erase progress', eraseSure: 'Press again to erase everything',

    quit: 'Quit', back: 'Back', progress: 'Progress',
    askSystem: 'Which numbers go with this counter?',
    askMeaning: deck => `${deck}: what does it mean?`,
    askKorean: deck => `${deck}: what is it in Korean?`,
    again: 'Play again', fix: 'Practice the ones you missed', allGames: 'All games', missed: 'Worth another look',
    perfect: 'Perfect round', good: 'Nicely done', finished: 'Round finished',
    firstTry: (n, total) => `You got <b>${n} of ${total}</b> right the first time.`,
    retry: 'One more try', of: (n, total) => `${n} of ${total}`,
    correct: 'Correct', wrong: 'Not quite', next: 'Continue',
    yourAnswer: 'Your answer', placeholder: 'Hangul or romanization', check: 'Check',
    typed: text => `You typed ${text}`, remove: tile => `Remove ${tile}`,

    stillLearning: 'Still learning', gotIt: 'Got it', flip: 'Tap to flip',
    cardKeys: 'Space flips the card. Then press 1 for still learning or 2 for got it.',
    deckDone: 'Deck finished', knew: (n, total) => `You knew <b>${n} of ${total}</b> the first time.`,

    matchHow: 'Tap a Korean word, then its meaning.', secs: n => `${n} s`,
    newTime: 'New best time', matched: 'All matched',
    matchLine: (s, misses) => `<b>${s} seconds</b> with ${misses ? `${misses} ${misses === 1 ? 'mismatch' : 'mismatches'}` : 'no mismatches'}.`,

    score: n => `${n} points`, run: n => `${n} in a row`, newScore: 'New best score', timeUp: 'Time’s up',
    speedLine: (score, right, asked) => `<b>${score} points</b>, with ${right} of ${asked} right.`,

    uses: { native: ' (native numbers)', sino: ' (Sino-Korean numbers)' },
    tip1: 'Two sets of numbers',
    tip1Text: 'Korean uses <b>native</b> numbers (하나, 둘, 셋) for things, people, ages and hours, and <b>Sino-Korean</b> numbers (일, 이, 삼) for dates, minutes, money and floors.',
    tip2: 'Short forms before a counter', tip2Text: 'So one book is 책 한 권, and three people is 세 명.',

    dates: 'Dates and times',
    time: (h, mm, m) => m ? `${h}:${mm}` : `${h} o'clock`,
    ampm: (pm, h, mm) => `${h}:${mm} ${pm ? 'p.m.' : 'a.m.'}`,
    before: (h, m) => `${m} minutes to ${h}`,
    date: (mo, d) => `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][mo - 1]} ${d}`,
    hintTime: 'Hours take native numbers, minutes take Sino-Korean. Half past can also be 반.',
    hintAmPm: '오전 is a.m. and 오후 is p.m. They go before the time.',
    hintBefore: '전 means “before”: 네 시 십 분 전 is ten minutes to four.',
    hintDate: 'Dates take Sino-Korean numbers. June is 유월 and October is 시월.',
    toRepeat: n => `${n} to see again`, dueToday: n => `${n} due today`,
    bigger: 'Bigger numbers', counters: 'Counters', counter: 'Counter', counting: 'Counting things',
    system: { native: 'Native (하나, 둘, 셋)', sino: 'Sino-Korean (일, 이, 삼)' },
    takes: { native: c => `${c} takes native numbers.`, sino: c => `${c} takes Sino-Korean numbers.` },
    space: ' ',
    hintMan: 'Split off the last four digits: the part before them is counted in 만.',
    hintOne: 'A leading 1 is silent: 백, not 일백.',
  };
  const ja = {
    title: '하나 둘 셋 | 韓国語の数字ゲーム',
    about: '韓国語の数字、月、曜日、助数詞、TOPIK Iの基礎を7つのゲームで練習できます。',
    tagline: '韓国語の数字、日付、助数詞、TOPIK Iの基礎を練習しよう。',
    start: 'カードを選んでから、ゲームを選んでください。',
    stats: (points, days) => `<b>${points}</b>ポイント${days ? `、<b>${days}日</b>連続` : ''}`,
    wordList: '単語一覧', settings: '設定',
    cardsHead: '練習するカード', selectAll: 'すべて選ぶ', clearAll: 'すべて外す',
    learned: (n, total) => `習得 ${n} / ${total}`,
    gamesHead: 'ゲーム', needCards: 'カードを1種類以上選んでください。',
    needTopik: 'TOPIKのセットを選ぶと遊べます。', needWords: '文法以外のセットも選ぶと遊べます。',
    topikHead: 'TOPIK I（1級）', topikNote: '初級の単語と文法を例文つきで練習できます。公式の一覧ではなく、入門用に選んだものです。',
    askFill: '空いているところに入るのは？', blank: '空欄', stop: '。', example: '例文',
    modes: {
      cards: ['単語カード', '選んだセットのカードを全部、復習が必要なものから順にめくります。'],
      quiz: ['クイズ', '4つの中から正しい答えを選びます。'],
      build: ['文字ならべ', 'ハングルを正しい順に並べます。'],
      type: ['入力', '韓国語をハングルかローマ字で入力します。'],
      fill: ['穴埋め', '文の空いているところに入る言葉を選びます。'],
      match: ['ペア探し', '韓国語と日本語のペアを、できるだけ速く見つけます。'],
      speed: ['スピード勝負', '制限時間は60秒。連続で正解すると得点が増えます。'],
    },
    bestScore: n => `最高記録：${n}点`, bestTime: s => `最速記録：${s}秒`,

    showRom: '読み方をローマ字で表示する', roundLength: '1回の問題数', direction: '出題の向き',
    mixed: 'ミックス', koFirst: '韓国語から', meanFirst: '日本語から',
    done: '完了', erase: '記録を消す', eraseSure: 'もう一度押すと、すべて消えます',

    quit: 'やめる', back: '戻る', progress: '進み具合',
    askSystem: 'この助数詞に使う数字はどちら？',
    askMeaning: deck => `${deck}：どういう意味？`,
    askKorean: deck => `${deck}：韓国語で何と言う？`,
    again: 'もう一度', fix: '間違えた問題を練習', allGames: 'ゲーム一覧', missed: '復習しよう',
    perfect: '全問正解！', good: 'よくできました', finished: 'おつかれさまでした',
    firstTry: (n, total) => `${total}問中<b>${n}問</b>、一度で正解しました。`,
    retry: 'もう一度挑戦', of: (n, total) => `${n} / ${total}`,
    correct: '正解', wrong: '残念', next: '次へ',
    yourAnswer: '答え', placeholder: 'ハングルかローマ字', check: '答え合わせ',
    typed: text => `入力した答え：${text}`, remove: tile => `${tile}を外す`,

    stillLearning: 'まだ', gotIt: '覚えた', flip: 'タップしてめくる',
    cardKeys: 'スペースキーでめくり、1で「まだ」、2で「覚えた」を選べます。',
    deckDone: 'カード終了', knew: (n, total) => `${total}枚中<b>${n}枚</b>、一度でわかりました。`,

    matchHow: '韓国語と、その意味をタップしてください。', secs: n => `${n}秒`,
    newTime: '最速記録を更新！', matched: '全ペア完成',
    matchLine: (s, misses) => `タイムは<b>${s}秒</b>、${misses ? `間違いは${misses}回` : '間違いなし'}でした。`,

    score: n => `${n}点`, run: n => `${n}問連続`, newScore: '最高記録を更新！', timeUp: '時間切れ',
    speedLine: (score, right, asked) => `<b>${score}点</b>、${asked}問中${right}問正解でした。`,

    uses: { native: '（固有数詞）', sino: '（漢数詞）' },
    tip1: '2種類の数字',
    tip1Text: '韓国語には、日本語の「ひとつ、ふたつ」にあたる<b>固有数詞</b>（하나, 둘, 셋）と、「いち、に」にあたる<b>漢数詞</b>（일, 이, 삼）があります。物、人、年齢、「～時」には固有数詞を、日付、「～分」、お金、階には漢数詞を使います。',
    tip2: '助数詞の前で変わる形', tip2Text: '例えば、本1冊は책 한 권、3人は세 명です。',

    dates: '日付と時刻',
    time: (h, mm, m) => m ? `${h}時${m}分` : `${h}時`,
    ampm: (pm, h, mm, m) => `${pm ? '午後' : '午前'}${h}時${m}分`,
    before: (h, m) => `${h}時${m}分前`,
    date: (mo, d) => `${mo}月${d}日`,
    hintTime: '「～時」は固有数詞、「～分」は漢数詞を使います。30分は반（半）とも言えます。',
    hintAmPm: '오전は午前、오후は午後です。時刻の前につけます。',
    hintBefore: '전は「前」です。네 시 십 분 전は「4時10分前」です。',
    hintDate: '日付には漢数詞を使います。6月は유월、10月は시월です。',
    toRepeat: n => `もう一度：${n}枚`, dueToday: n => `今日の復習：${n}枚`,
    bigger: '大きい数', counters: '助数詞', counter: '助数詞', counting: '物を数える',
    system: { native: '固有数詞（하나, 둘, 셋）', sino: '漢数詞（일, 이, 삼）' },
    takes: { native: c => `${c}には固有数詞を使います。`, sino: c => `${c}には漢数詞を使います。` },
    space: '',
    hintMan: '日本語と同じで、4桁ごとに区切り、만（万）の単位で数えます。',
    hintOne: '先頭の1は読みません。一万も일만ではなく만と言います。',
  };
  const all = { en, ja };

  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch { /* storage blocked, or running in Node */ }
  const asked = globalThis.location ? new URLSearchParams(location.search).get('lang') : globalThis.TEST_LANG;
  const browser = globalThis.location && /^ja\b/i.test(navigator.language) ? 'ja' : 'en';
  const code = [asked, saved, browser].find(c => Object.hasOwn(all, c ?? '')) || 'en';

  if (globalThis.document) {
    if (asked === code) try { localStorage.setItem(KEY, code); } catch { /* the address still works */ }
    document.documentElement.lang = code;
    document.title = all[code].title;
    document.querySelector('meta[name=description]').content = all[code].about;
    if (code === 'ja') { // Japanese fonts are only fetched when needed
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=IBM+Plex+Sans+JP:wght@400;500;700&display=swap';
      document.head.append(link);
    }
  }
  return { code, t: all[code], all };
})();
