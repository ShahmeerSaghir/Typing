/**
 * wordLists.js — Word banks and quote collections for all test modes.
 * Optimized for natural typing rhythm and common English frequency.
 */

// ── Common English words (frequency-weighted for realistic WPM tests) ──
export const COMMON_WORDS = [
  'the','be','to','of','and','a','in','that','have','it','for','not','on','with',
  'he','as','you','do','at','this','but','his','by','from','they','we','say','her',
  'she','or','an','will','my','one','all','would','there','their','what','so','up',
  'out','if','about','who','get','which','go','me','when','make','can','like','time',
  'no','just','him','know','take','people','into','year','your','good','some','could',
  'them','see','other','than','then','now','look','only','come','its','over','think',
  'also','back','after','use','two','how','our','work','first','well','way','even',
  'new','want','because','any','these','give','day','most','us','great','between',
  'need','large','often','hand','high','place','hold','turn','here','why','help',
  'put','keep','point','city','play','small','number','off','always','move','try',
  'kind','head','food','body','music','color','face','wood','main','open','seem',
  'together','next','white','children','begin','got','walk','example','ease','paper',
  'group','always','both','mark','book','letter','until','mile','river','car','feet',
  'care','second','enough','plain','girl','usual','young','ready','above','ever',
  'red','list','though','feel','talk','bird','soon','body','dog','family','direct',
  'pose','leave','song','measure','door','product','black','short','numeral','class',
  'wind','question','happen','complete','ship','area','half','rock','order','fire',
  'south','problem','piece','told','knew','pass','since','top','whole','king','space',
  'heard','best','hour','better','during','hundred','five','remember','step','early',
  'hold','west','ground','interest','reach','fast','five','sing','listen','six','table',
  'travel','less','morning','ten','simple','several','vowel','toward','power','town',
  'fine','drive','spoke','contain','front','teach','week','final','gave','green',
  'oh','quick','develop','ocean','warm','free','minute','strong','special','mind',
  'behind','clear','tail','produce','fact','street','inch','multiply','nothing',
  'course','stay','wheel','full','force','blue','object','decide','surface','deep',
  'moon','island','foot','system','busy','test','record','boat','common','gold',
  'possible','plane','stead','dry','wonder','laugh','thousand','ago','ran','check',
];

// ── Programming words for Code mode ──
export const CODE_WORDS = [
  'function','const','let','var','return','async','await','import','export','default',
  'class','extends','constructor','this','super','new','null','undefined','true','false',
  'if','else','for','while','do','switch','case','break','continue','try','catch','finally',
  'throw','typeof','instanceof','in','of','delete','void','yield','from','as','static',
  'get','set','prototype','array','object','string','number','boolean','symbol','bigint',
  'map','filter','reduce','forEach','find','push','pop','shift','unshift','splice','slice',
  'join','split','includes','indexOf','keys','values','entries','assign','create','promise',
  'resolve','reject','then','catch','all','race','any','allSettled','setTimeout','fetch',
  'console','log','error','warn','document','window','event','target','listener','callback',
  'closure','scope','hoisting','mutation','immutable','pure','side','effect','render','state',
  'prop','hook','component','element','virtual','dom','jsx','tsx','node','module','require',
];

// ── Quotes for Quote mode ──
export const QUOTES = [
  {
    id: 'q1',
    text: "The only way to do great work is to love what you do. If you haven't found it yet, keep looking. Don't settle.",
    author: 'Steve Jobs',
    source: 'Stanford Commencement Speech',
  },
  {
    id: 'q2',
    text: "In the middle of every difficulty lies opportunity. The measure of intelligence is the ability to change.",
    author: 'Albert Einstein',
    source: 'Various writings',
  },
  {
    id: 'q3',
    text: "It does not matter how slowly you go as long as you do not stop. Our greatest glory is not in never falling, but in rising every time we fall.",
    author: 'Confucius',
    source: 'Analects',
  },
  {
    id: 'q4',
    text: "The future belongs to those who believe in the beauty of their dreams. Do what you can, with what you have, where you are.",
    author: 'Eleanor Roosevelt',
    source: 'You Learn by Living',
  },
  {
    id: 'q5',
    text: "Success is not final, failure is not fatal: it is the courage to continue that counts. Never let the fear of striking out keep you from playing the game.",
    author: 'Winston Churchill',
    source: 'Various speeches',
  },
  {
    id: 'q6',
    text: "Two roads diverged in a wood, and I took the one less traveled by, and that has made all the difference. The best way out is always through.",
    author: 'Robert Frost',
    source: 'The Road Not Taken',
  },
  {
    id: 'q7',
    text: "Be yourself; everyone else is already taken. You have enemies? Good. That means you've stood up for something, sometime in your life.",
    author: 'Oscar Wilde',
    source: 'Collected Works',
  },
  {
    id: 'q8',
    text: "I have not failed. I've just found ten thousand ways that won't work. Genius is one percent inspiration and ninety-nine percent perspiration.",
    author: 'Thomas Edison',
    source: 'Various interviews',
  },
];

// ── Code snippets for Code mode ──
export const CODE_SNIPPETS = [
  `const fibonacci = (n) => n <= 1 ? n : fibonacci(n - 1) + fibonacci(n - 2);`,
  `async function fetchData(url) { const res = await fetch(url); return res.json(); }`,
  `const sorted = arr.reduce((acc, val) => { acc.splice(acc.findIndex(v => v > val), 0, val); return acc; }, []);`,
  `class EventEmitter { constructor() { this.events = {}; } on(evt, fn) { (this.events[evt] ??= []).push(fn); } }`,
  `const debounce = (fn, delay) => { let timer; return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); }; };`,
];

/**
 * generateWordList(count, mode)
 * Returns an array of words for the test based on the selected mode.
 *
 * @param {number} count - Number of words to generate
 * @param {'words'|'quotes'|'code'} mode
 * @returns {string[]}
 */
export function generateWordList(count = 60, mode = 'words') {
  if (mode === 'quotes') {
    const quote = QUOTES[Math.floor(Math.random() * QUOTES.length)];
    return quote.text.split(' ');
  }

  if (mode === 'code') {
    const snippet = CODE_SNIPPETS[Math.floor(Math.random() * CODE_SNIPPETS.length)];
    const words = [];
    while (words.length < count) {
      // Mix real code snippets with code words
      words.push(...CODE_WORDS.sort(() => 0.5 - Math.random()).slice(0, 10));
    }
    return words.slice(0, count);
  }

  // Default: random common words
  const result = [];
  while (result.length < count) {
    const shuffled = [...COMMON_WORDS].sort(() => 0.5 - Math.random());
    result.push(...shuffled.slice(0, Math.min(30, count - result.length)));
  }
  return result.slice(0, count);
}

/** All test duration options in seconds */
export const TEST_DURATIONS = [15, 30, 60, 120];

/** Badge definitions for achievement system */
export const BADGE_DEFINITIONS = [
  {
    id: 'keyboard_warrior',
    name: 'Keyboard Warrior',
    description: 'Complete 10 typing tests',
    icon: '⚔️',
    color: 'neon-blue',
    requirement: { tests_completed: 10 },
  },
  {
    id: 'clean_typist',
    name: 'Clean Typist',
    description: 'Achieve 98%+ accuracy',
    icon: '✨',
    color: 'neon-green',
    requirement: { accuracy: 98 },
  },
  {
    id: 'speed_demon',
    name: 'Speed Demon',
    description: 'Hit 100+ WPM',
    icon: '⚡',
    color: 'neon-yellow',
    requirement: { wpm: 100 },
  },
  {
    id: 'lightning_fingers',
    name: 'Lightning Fingers',
    description: 'Hit 150+ WPM',
    icon: '🌩️',
    color: 'neon-purple',
    requirement: { wpm: 150 },
  },
  {
    id: 'streaker',
    name: '7-Day Streaker',
    description: 'Practice 7 days in a row',
    icon: '🔥',
    color: 'neon-red',
    requirement: { streak: 7 },
  },
  {
    id: 'marathon_typer',
    name: 'Marathon Typer',
    description: 'Complete a 2-minute test',
    icon: '🏃',
    color: 'neon-cyan',
    requirement: { duration: 120 },
  },
];
