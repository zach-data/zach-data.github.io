'use strict';
// Game data: rooms, teachers, homework topics, items, trades and grading.

const SUBJECTS = ['math', 'reading', 'science', 'library', 'coding', 'music', 'art', 'pe'];

// Doors along the hallway, left to right.
const ROOMS = [
  { id: 'math', sign: 'MATH', x: 110 },
  { id: 'reading', sign: 'READING', x: 210 },
  { id: 'science', sign: 'SCIENCE', x: 310 },
  { id: 'library', sign: 'LIBRARY', x: 410 },
  { id: 'lunch', sign: 'CAFETERIA', x: 510 },
  { id: 'coding', sign: 'CODING', x: 610 },
  { id: 'music', sign: 'MUSIC', x: 710 },
  { id: 'art', sign: 'ART', x: 810 },
  { id: 'pe', sign: 'GYM', x: 910 },
  { id: 'recess', sign: 'PLAYGROUND', x: 1010 },
];
const ROOM_BY_ID = Object.fromEntries(ROOMS.map(r => [r.id, r]));

const TEACHERS = {
  math: { name: 'MS. MILLE', subject: 'MATH' },
  reading: { name: 'MR. MINK', subject: 'READING' },
  science: { name: 'MS. PERSON', subject: 'SCIENCE' },
  library: { name: 'MRS. FORMAN', subject: 'LIBRARY' },
  coding: { name: 'MS. SIPE', subject: 'CODING' },
  music: { name: 'MS. LILE', subject: 'MUSIC' },
  art: { name: 'MR. SCARY', subject: 'ART' },
  pe: { name: 'MS. CORDER', subject: 'PHYSICAL ED' },
};

const GREET = {
  math: 'WELCOME TO MATH! GRAB A SEAT AND WE WILL GET STARTED.',
  reading: 'HELLO, READER! FIND A SEAT. TODAY IS ALL ABOUT STORIES.',
  science: 'GOGGLES ON, SCIENTISTS! JUST KIDDING. TAKE A SEAT!',
  library: 'WELCOME TO THE LIBRARY. NICE QUIET VOICES, PLEASE. HAVE A SEAT.',
  coding: 'HELLO, CODER! LET US TEACH THE COMPUTER SOMETHING NEW.',
  music: 'LA LA LA! WELCOME TO MUSIC. HAVE A SEAT, SUPERSTAR.',
  art: 'DO NOT LET MY NAME FOOL YOU, I AM VERY FRIENDLY! SIT DOWN AND GET CREATIVE.',
  pe: 'TWEET! WELCOME TO GYM, WILDCATS! HAVE A SEAT FOR A MINUTE BEFORE WE MOVE.',
};

// What each teacher says during class. Math changes with your grade level.
function lessonLines(id) {
  const big = charDef().grade >= 4;
  const L = {
    math: big
      ? ['TODAY WE ARE PRACTICING MULTIPLYING AND DIVIDING.', '7 TIMES 8 IS 56. AND 56 SPLIT INTO 8 GROUPS IS 7!', 'REMEMBER: MULTIPLYING IS JUST FAST ADDING.']
      : ['TODAY WE ARE PRACTICING ADDING AND TAKING AWAY.', 'IF YOU HAVE 5 APPLES AND GET 3 MORE, YOU HAVE 8!', 'YOU CAN COUNT ON YOUR FINGERS IF YOU NEED TO.'],
    reading: ['EVERY STORY HAS CHARACTERS, A SETTING AND A PROBLEM.', 'GOOD READERS ASK: WHY DID THE CHARACTER DO THAT?', 'WRITERS USE DETAILS SO WE CAN PICTURE THE STORY.'],
    science: ['SCIENTISTS ASK QUESTIONS AND THEN LOOK FOR ANSWERS.', 'ANIMALS, PLANETS, VOLCANOES... THERE IS SO MUCH TO LEARN!', 'ALWAYS WRITE DOWN WHAT YOU OBSERVE.'],
    library: ['BOOKS ARE SORTED ON THE SHELVES SO WE CAN FIND THEM.', 'FICTION IS MADE UP. NONFICTION IS ABOUT REAL THINGS.', 'YOU CAN BORROW A BOOK AND BRING IT BACK NEXT WEEK.'],
    coding: ['A PROGRAM IS A LIST OF STEPS FOR A COMPUTER.', 'COMPUTERS DO EXACTLY WHAT YOU SAY, IN ORDER.', 'A LOOP REPEATS STEPS SO YOU DO NOT HAVE TO WRITE THEM AGAIN.'],
    music: ['MUSIC HAS A BEAT. CLAP WITH ME: ONE, TWO, THREE, FOUR!', 'HIGH NOTES AND LOW NOTES MAKE A MELODY.', 'EVERY INSTRUMENT HAS ITS OWN SPECIAL SOUND.'],
    art: ['RED, YELLOW AND BLUE ARE THE PRIMARY COLORS.', 'MIX BLUE AND YELLOW AND YOU GET GREEN!', 'THERE ARE NO MISTAKES IN ART, ONLY HAPPY SURPRISES.'],
    pe: ['MOVING YOUR BODY MAKES YOUR HEART STRONG.', 'ALWAYS STRETCH BEFORE YOU RUN!', 'BEING A GOOD SPORT MATTERS MORE THAN WINNING.'],
  };
  return L[id];
}

// Writing topics. keys are word starts that count as "on topic".
const TOPICS = {
  reading: [
    { topic: 'A favorite book character', prompt: 'Write about your favorite character from a book. Who are they, and why do you like them?', keys: ['character', 'book', 'story', 'favorite', 'favourite', 'like', 'hero', 'read'] },
    { topic: 'A talking animal', prompt: 'Write a short story about an animal that can talk. What does it say and do?', keys: ['animal', 'talk', 'said', 'say', 'dog', 'cat', 'fox', 'bear', 'bird', 'bunny', 'rabbit', 'pig', 'cow', 'horse', 'mouse'] },
    { topic: 'A new ending', prompt: 'Think of a story you know. Write a new ending for it.', keys: ['story', 'end', 'book', 'then', 'final', 'happ', 'character'] },
  ],
  science: [
    { topic: 'Wolves', prompt: 'Write about wolves. Where do they live, what do they eat, and how does a wolf pack work?', keys: ['wolf', 'wolves', 'pack', 'howl', 'den', 'pup', 'hunt', 'forest', 'prey', 'fur'] },
    { topic: 'Volcanoes', prompt: 'Write about volcanoes. What are they, and what happens when one erupts?', keys: ['volcan', 'lava', 'magma', 'erupt', 'ash', 'mountain', 'hot', 'rock', 'smoke'] },
    { topic: 'The planets', prompt: 'Write about the planets. Which one is your favorite, and what is it like?', keys: ['planet', 'sun', 'earth', 'mars', 'jupiter', 'saturn', 'venus', 'mercury', 'neptune', 'uranus', 'space', 'orbit', 'moon', 'star'] },
  ],
  library: [
    { topic: 'Book report', prompt: 'Write a book report about a book you have read. What happens, and would you tell a friend to read it?', keys: ['book', 'author', 'story', 'character', 'read', 'chapter', 'page', 'end'] },
    { topic: 'Why libraries are great', prompt: 'Write about why libraries are great places to visit.', keys: ['librar', 'book', 'read', 'quiet', 'borrow', 'learn', 'shelf', 'shelves'] },
    { topic: 'Design a book cover', prompt: 'Make up a book. Describe its title and what the cover looks like.', keys: ['cover', 'title', 'picture', 'color', 'colour', 'book', 'draw', 'front'] },
  ],
  coding: [
    { topic: 'Steps to make a sandwich', prompt: 'Write step-by-step instructions to make a sandwich, like a program for a robot.', keys: ['bread', 'first', 'then', 'next', 'step', 'put', 'sandwich', 'last', 'finally', 'peanut', 'jelly', 'cheese'] },
    { topic: 'A robot helper', prompt: 'If you could program a robot, what would you make it do? Explain how.', keys: ['robot', 'program', 'code', 'make', 'would', 'help', 'computer', 'tell'] },
    { topic: 'Invent a video game', prompt: 'Describe a video game you would invent. What do players do, and how do they win?', keys: ['game', 'player', 'level', 'code', 'win', 'play', 'score', 'jump', 'boss'] },
  ],
  music: [
    { topic: 'Your favorite song', prompt: 'Write about your favorite song. What is it about, and why do you love it?', keys: ['song', 'music', 'sing', 'listen', 'favorite', 'favourite', 'love', 'beat', 'dance'] },
    { topic: 'An instrument to play', prompt: 'Which instrument would you like to play? What would you play on it?', keys: ['instrument', 'piano', 'guitar', 'drum', 'violin', 'flute', 'trumpet', 'play', 'music', 'sax', 'cello', 'ukulele'] },
    { topic: 'How music makes you feel', prompt: 'Write about how music makes you feel. Does some music make you happy, sleepy or want to dance?', keys: ['feel', 'happy', 'music', 'sad', 'dance', 'song', 'calm', 'sleep', 'excite'] },
  ],
  art: [
    { topic: 'Your dream painting', prompt: 'Describe a painting you would love to make. What is in it, and which colors would you use?', keys: ['paint', 'color', 'colour', 'picture', 'draw', 'art', 'brush', 'blue', 'red', 'green', 'yellow'] },
    { topic: 'Your favorite color', prompt: 'What is your favorite color? Write about why you like it and things that are that color.', keys: ['color', 'colour', 'red', 'blue', 'green', 'yellow', 'purple', 'pink', 'orange', 'black', 'white', 'favorite', 'favourite'] },
    { topic: 'A friendly monster', prompt: 'Describe a friendly monster you would draw. What does it look like and what does it like to do?', keys: ['monster', 'draw', 'eye', 'teeth', 'friend', 'color', 'colour', 'fur', 'horn', 'big'] },
  ],
  pe: [
    { topic: 'Your favorite sport', prompt: 'Write about your favorite sport or game. How do you play it?', keys: ['sport', 'ball', 'team', 'play', 'game', 'score', 'run', 'kick', 'soccer', 'basketball', 'swim'] },
    { topic: 'Why exercise is good', prompt: 'Why is exercise good for you? Write about some ways you like to move.', keys: ['exercise', 'heart', 'strong', 'health', 'muscle', 'run', 'body', 'move', 'energy'] },
    { topic: 'How to play tag', prompt: 'Explain how to play tag (or your favorite playground game) to a new student.', keys: ['tag', 'run', 'chase', 'catch', 'game', 'play', 'it', 'touch', 'friend'] },
  ],
};

// Word goals: 4th grade writes a bit more than 2nd grade.
function wordGoal(id) {
  const big = charDef().grade >= 4;
  const long = id === 'reading' || id === 'science' || id === 'library';
  return big ? (long ? 50 : 40) : (long ? 25 : 20);
}

function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

function genMath(grade) {
  const out = [];
  for (let i = 0; i < 5; i++) {
    let a, b, op, ans;
    if (grade <= 2) {
      if (i % 2 === 0) { a = ri(2, 12); b = ri(1, 9); op = '+'; ans = a + b; }
      else { a = ri(6, 18); b = ri(1, Math.min(9, a - 1)); op = '-'; ans = a - b; }
    } else {
      const k = i % 3;
      if (k === 0) { a = ri(2, 9); b = ri(2, 9); op = '×'; ans = a * b; }
      else if (k === 1) { a = ri(12, 60); b = ri(10, 39); op = '+'; ans = a + b; }
      else { b = ri(2, 9); ans = ri(2, 9); a = b * ans; op = '÷'; }
    }
    out.push({ a, b, op, ans });
  }
  return out;
}

function makeAssignment(id) {
  if (id === 'math') {
    const grade = charDef().grade;
    return {
      kind: 'math', topic: grade >= 4 ? 'Times, plus and divide' : 'Adding and taking away',
      prompt: 'Solve these 5 problems. Write each answer in the box.',
      problems: genMath(grade), goal: 5,
    };
  }
  const list = TOPICS[id];
  const t = list[(G.day - 1 + SUBJECTS.indexOf(id)) % list.length];
  const goal = wordGoal(id);
  return { kind: 'essay', topic: t.topic, prompt: t.prompt, keys: t.keys, goal };
}

// ---------------- Grading ----------------
function wordList(text) {
  return (String(text).toLowerCase().match(/[a-z']+/g) || [])
    .map(w => w.replace(/'/g, ''))
    .filter(w => w.length > 0 && w.length <= 16 && /[aeiouy]/.test(w) && !/(.)\1\1/.test(w) && !/[^aeiouy]{6,}/.test(w));
}

const GRADE_CASH = { A: 5, B: 4, C: 2, D: 1, F: 0 };

function letterFor(pts) {
  return pts >= 85 ? 'A' : pts >= 76 ? 'B' : pts >= 62 ? 'C' : pts >= 50 ? 'D' : 'F';
}

function gradeEssay(text, a) {
  const words = wordList(text);
  const n = words.length;
  const uniq = new Set(words).size;
  const variety = n ? uniq / n : 0;
  const onTopic = words.some(w => a.keys.some(k => w.startsWith(k)));
  const sentences = (String(text).match(/[.!?]/g) || []).length;
  const notes = [];
  notes.push({ ok: n >= a.goal, text: 'WORDS: ' + n + ' OF ' + a.goal });
  let grade, comment;
  if (n < a.goal * 0.3) {
    grade = 'F';
    notes.push({ ok: false, text: 'THIS LOOKS UNFINISHED' });
    comment = 'THIS ONE IS INCOMPLETE. TRY WRITING MORE NEXT TIME!';
  } else if (n >= 8 && variety < 0.35) {
    grade = 'F';
    notes.push({ ok: false, text: 'TOO MANY REPEATED WORDS' });
    comment = 'PLEASE DO NOT JUST REPEAT WORDS. TELL ME YOUR IDEAS!';
  } else {
    const pts = 55 * Math.min(1, n / a.goal) + (onTopic ? 25 : 0) + 15 * Math.min(1, variety / 0.55) + (sentences ? 5 : 0);
    grade = letterFor(pts);
    notes.push({ ok: onTopic, text: onTopic ? 'STAYED ON TOPIC' : 'WRITE MORE ABOUT THE TOPIC' });
    notes.push({ ok: variety >= 0.5, text: variety >= 0.5 ? 'NICE WORD CHOICES' : 'TRY USING DIFFERENT WORDS' });
    notes.push({ ok: sentences > 0, text: sentences ? 'USED PUNCTUATION' : 'END SENTENCES WITH A PERIOD' });
    comment = {
      A: 'OUTSTANDING WORK! I LOVED READING THIS.', B: 'GREAT JOB! JUST A LITTLE MORE NEXT TIME.',
      C: 'GOOD EFFORT. ADD MORE DETAILS NEXT TIME.', D: 'YOU CAN DO BETTER. WRITE MORE ABOUT THE TOPIC.',
      F: 'THIS NEEDS MORE WORK. YOU CAN DO IT!',
    }[grade];
  }
  return { grade, notes, comment, words: n };
}

function gradeMath(answers, a) {
  let right = 0, blank = 0;
  a.problems.forEach((q, i) => {
    const s = String(answers[i] || '').trim();
    if (!s) blank++;
    else if (parseInt(s, 10) === q.ans) right++;
  });
  const grade = right >= 5 ? 'A' : right === 4 ? 'B' : right === 3 ? 'C' : right === 2 ? 'D' : 'F';
  const notes = [{ ok: right >= 4, text: right + ' OF 5 CORRECT' }];
  if (blank) notes.push({ ok: false, text: blank + ' LEFT BLANK' });
  a.problems.forEach((q, i) => {
    const s = String(answers[i] || '').trim();
    if (parseInt(s, 10) !== q.ans) notes.push({ ok: false, text: q.a + ' ' + ({ '×': 'X', '÷': '/' }[q.op] || q.op) + ' ' + q.b + ' = ' + q.ans });
  });
  const comment = { A: 'PERFECT SCORE! MATH STAR!', B: 'SO CLOSE TO PERFECT. GREAT JOB!', C: 'GOOD TRY. LET US PRACTICE A BIT MORE.', D: 'KEEP PRACTICING, YOU WILL GET IT!', F: blank >= 4 ? 'THIS ONE IS INCOMPLETE.' : 'LET US WORK ON THESE TOGETHER.' }[grade];
  return { grade, notes: notes.slice(0, 5), comment, words: right };
}

// ---------------- Items, shops and trades ----------------
const ITEMS = {
  pencil: { name: 'PENCIL', short: 'PENCIL', price: 1 },
  paper: { name: 'PAPER', short: 'PAPER', price: 1 },
  gumdrop: { name: 'NEEDOH GUMDROP', short: 'GUMDROP', price: 4, squish: true, color: '#ff7eb6', shape: 'drop' },
  glob: { name: 'NEEDOH GROOVY GLOB', short: 'GROOVY GLOB', price: 3, squish: true, color: '#7ee07a', shape: 'glob' },
  snowball: { name: 'NEEDOH SNOWBALL', short: 'SNOWBALL', price: 5, squish: true, color: '#eef3ff', shape: 'ball' },
  nicecube: { name: 'NEEDOH NICE CUBE', short: 'NICE CUBE', price: 6, squish: true, color: '#6ec8ff', shape: 'cube' },
  dohnut: { name: 'NEEDOH DOHNUT', short: 'DOHNUT', price: 5, squish: true, color: '#ffb35c', shape: 'donut' },
  rainbow: { name: 'NEEDOH RAINBOW', short: 'RAINBOW', price: 10, squish: true, color: 'rainbow', shape: 'ball' },
};
const SQUISHES = Object.keys(ITEMS).filter(k => ITEMS[k].squish);

const SELLERS = [
  ['pencil', 'paper', 'gumdrop', 'glob', 'snowball'],
  ['pencil', 'paper', 'nicecube', 'dohnut', 'rainbow'],
];

const TRADE_POOL = [
  { give: { gumdrop: 1 }, get: { money: 5 } },
  { give: { paper: 1 }, get: { pencil: 1 } },
  { give: { pencil: 1 }, get: { paper: 1 } },
  { give: { snowball: 1 }, get: { dohnut: 1 } },
  { give: { glob: 1 }, get: { pencil: 3 } },
  { give: { paper: 2 }, get: { money: 3 } },
  { give: { dohnut: 1 }, get: { money: 6 } },
  { give: { nicecube: 1 }, get: { money: 7 } },
  { give: { money: 2 }, get: { pencil: 1, paper: 1 } },
  { give: { pencil: 3 }, get: { glob: 1 } },
  { give: { gumdrop: 1, glob: 1 }, get: { rainbow: 1 } },
  { give: { money: 3 }, get: { pencil: 2, paper: 2 } },
];
function pickOffers(n) {
  const pool = TRADE_POOL.slice();
  const out = [];
  while (out.length < n && pool.length) out.push({ ...pool.splice(Math.floor(Math.random() * pool.length), 1)[0], done: false });
  return out;
}

// ---------------- Pets and fun stuff ----------------
const PETS = [
  { id: 'cat', name: 'CAT' }, { id: 'dog', name: 'DOG' }, { id: 'fish', name: 'FISH' },
  { id: 'bird', name: 'BIRD' }, { id: 'dragon', name: 'DRAGON' }, { id: 'hamster', name: 'HAMSTER' },
];

const LUNCHES = ['PIZZA', 'TACOS', 'MAC AND CHEESE', 'CHICKEN NUGGETS', 'SPAGHETTI'];

const FUN_BOOKS = [
  { title: 'THE DRAGON WHO LOVED TACOS', pages: ['ONCE THERE WAS A DRAGON NAMED SPARKY. HE DID NOT WANT GOLD.', 'SPARKY WANTED TACOS. LOTS AND LOTS OF TACOS.', 'SO HE OPENED A TACO TRUCK. HIS FIRE COOKED THEM FAST!', 'NOW EVERYONE IN TOWN LOVES SPARKY. THE END.'] },
  { title: 'MY HAMSTER IS A SECRET AGENT', pages: ['MY HAMSTER PEANUT WEARS TINY SUNGLASSES.', 'AT NIGHT HE SNEAKS OUT OF HIS CAGE ON A MISSION.', 'HIS MISSION? FIND THE MISSING SUNFLOWER SEEDS.', 'THEY WERE IN HIS CHEEKS THE WHOLE TIME. THE END.'] },
  { title: 'THE MOON FORGOT TO GO TO BED', pages: ['ONE MORNING THE SUN CAME UP, BUT THE MOON STAYED.', '"I AM NOT SLEEPY!" SAID THE MOON. THE STARS GIGGLED.', 'THE SUN SANG A LULLABY. THE MOON YAWNED.', 'AND THE MOON FLOATED OFF TO BED. GOODNIGHT, MOON. THE END.'] },
  { title: 'PIRATES OF THE PUDDLE', pages: ['CAPTAIN FROG SAILED A LEAF ACROSS THE BIG PUDDLE.', 'HIS CREW WAS TWO BEETLES AND A VERY BRAVE SNAIL.', 'THEY FOUND A TREASURE: A SHINY BLUE BOTTLE CAP!', 'IT WAS THE BEST TREASURE EVER. THE END.'] },
  { title: 'THE CLOUD THAT RAINED LEMONADE', pages: ['IN A SUNNY TOWN THERE LIVED A SMALL PINK CLOUD.', 'WHEN IT RAINED, IT DID NOT RAIN WATER...', 'IT RAINED LEMONADE! EVERYONE BROUGHT CUPS.', 'BUT THE BEES CAME TOO. BUZZ BUZZ! THE END.'] },
];
