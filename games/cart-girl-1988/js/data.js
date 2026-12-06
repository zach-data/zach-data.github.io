'use strict';
// Drinks, ingredients, golfers, upgrades and all the banter.

const pick = a => a[(Math.random() * a.length) | 0];
const art = name => (/^[AEIOU]/.test(name) ? 'AN ' : 'A ') + name;

// kind 'find' = grab it from the cooler. kind 'mix' = build it at the cart bar.
const DRINKS = {
  birdie: { name: 'BIRDIE LIGHT', kind: 'find', cat: 'beer', price: 4, body: '#e8c860', label: '#2a6ad0', code: 'BL', shape: 'bottle', glass: '#7a5a20' },
  eagle: { name: 'EAGLE LAGER', kind: 'find', cat: 'beer', price: 5, body: '#3a7a3a', label: '#e8d8a0', code: 'EL', shape: 'bottle', glass: '#2a6a30' },
  bogey: { name: 'BOGEY BOCK', kind: 'find', cat: 'beer', price: 5, body: '#5a3418', label: '#d8302a', code: 'BB', shape: 'bottle', glass: '#4a2a12' },
  cola: { name: 'COLA', kind: 'find', cat: 'soda', price: 2, body: '#d02830', label: '#ffffff', code: 'CO', shape: 'can' },
  lemonlime: { name: 'LEMON-LIME', kind: 'find', cat: 'soda', price: 2, body: '#3aa83a', label: '#f4e040', code: 'LL', shape: 'can' },
  rootbeer: { name: 'ROOT BEER', kind: 'find', cat: 'soda', price: 2, body: '#7a4a22', label: '#f0d8a8', code: 'RB', shape: 'can' },
  water: { name: 'WATER', kind: 'find', cat: 'water', price: 1, body: '#a8dcf4', label: '#2a6ad0', code: 'H2O', shape: 'water' },
  palmer: { name: 'ARNOLD PALMER', kind: 'mix', price: 4, recipe: { tea: 2, lemonade: 2 }, garnish: 'lemon' },
  spiked: { name: 'SPIKED PALMER', kind: 'mix', price: 6, recipe: { vodka: 1, tea: 2, lemonade: 1 }, garnish: 'lemon' },
  transfusion: { name: 'TRANSFUSION', kind: 'mix', price: 7, recipe: { vodka: 1, grape: 1, ginger: 2 }, garnish: 'lime' },
  bloody: { name: 'BLOODY MARY', kind: 'mix', price: 7, recipe: { vodka: 1, tomato: 3 }, garnish: 'celery' },
  gt: { name: 'GIN AND TONIC', kind: 'mix', price: 6, recipe: { gin: 1, tonic: 3 }, garnish: 'lime' },
  shirley: { name: 'SHIRLEY TEMPLE', kind: 'mix', price: 3, recipe: { ginger: 3, grenadine: 1 }, garnish: 'cherry' },
};
const FIND_IDS = ['birdie', 'eagle', 'bogey', 'cola', 'lemonlime', 'rootbeer', 'water'];
const MIX_IDS = ['palmer', 'spiked', 'transfusion', 'bloody', 'gt', 'shirley'];

// Pourable bottles on the cart bar shelf.
const INGS = {
  vodka: { name: 'VODKA', code: 'VOD', col: '#e4eef6', glass: '#cfe2ee', cap: '#d8302a' },
  gin: { name: 'GIN', code: 'GIN', col: '#dcf2e2', glass: '#9ed4b0', cap: '#2a6ad0' },
  tea: { name: 'ICED TEA', code: 'TEA', col: '#9a5420', glass: '#9a5420', cap: '#3a2a1a' },
  lemonade: { name: 'LEMONADE', code: 'LMD', col: '#f4e66a', glass: '#f4e66a', cap: '#f0f0f0' },
  grape: { name: 'GRAPE JUICE', code: 'GRP', col: '#6a2a8a', glass: '#6a2a8a', cap: '#f0f0f0' },
  ginger: { name: 'GINGER ALE', code: 'GNG', col: '#e8cc78', glass: '#3a8a3a', cap: '#d8c040' },
  tomato: { name: 'TOMATO JUICE', code: 'TOM', col: '#c8301e', glass: '#c8301e', cap: '#3a8a3a' },
  tonic: { name: 'TONIC WATER', code: 'TON', col: '#e6f4f4', glass: '#b8dce0', cap: '#d8c040' },
  grenadine: { name: 'GRENADINE', code: 'GRN', col: '#d81840', glass: '#d81840', cap: '#1a1a1a' },
};
const ING_IDS = Object.keys(INGS);

const GARN = {
  lemon: { name: 'LEMON WHEEL' },
  lime: { name: 'LIME WHEEL' },
  celery: { name: 'CELERY STICK' },
  cherry: { name: 'CHERRY' },
};
const GARN_IDS = Object.keys(GARN);

const ITEM_NAME = id => (DRINKS[id] || INGS[id] || GARN[id]).name;

// The pro shop bar's restock list. qty is how many you get for the price.
const RESTOCK = [
  { id: 'all', name: 'TOP OFF EVERYTHING' },
  { id: 'birdie', name: 'BIRDIE LIGHT 6-PACK', qty: 6, cost: 7 },
  { id: 'eagle', name: 'EAGLE LAGER 6-PACK', qty: 6, cost: 8 },
  { id: 'bogey', name: 'BOGEY BOCK 6-PACK', qty: 6, cost: 8 },
  { id: 'cola', name: 'COLA 6-PACK', qty: 6, cost: 4 },
  { id: 'lemonlime', name: 'LEMON-LIME 6-PACK', qty: 6, cost: 4 },
  { id: 'rootbeer', name: 'ROOT BEER 6-PACK', qty: 6, cost: 4 },
  { id: 'water', name: 'WATER 6-PACK', qty: 6, cost: 3 },
  { id: 'vodka', name: 'VODKA (6 POURS)', qty: 6, cost: 10 },
  { id: 'gin', name: 'GIN (6 POURS)', qty: 6, cost: 10 },
  { id: 'tea', name: 'ICED TEA JUG', qty: 6, cost: 3 },
  { id: 'lemonade', name: 'LEMONADE JUG', qty: 6, cost: 3 },
  { id: 'grape', name: 'GRAPE JUICE', qty: 6, cost: 3 },
  { id: 'ginger', name: 'GINGER ALE', qty: 6, cost: 3 },
  { id: 'tomato', name: 'TOMATO JUICE', qty: 6, cost: 3 },
  { id: 'tonic', name: 'TONIC WATER', qty: 6, cost: 3 },
  { id: 'grenadine', name: 'GRENADINE', qty: 6, cost: 3 },
  { id: 'garnish', name: 'GARNISH TRAY', qty: 6, cost: 4 },
];

const UPGRADES = [
  { id: 'motor', name: 'TURBO MOTOR', cost: 60, desc: 'YOUR CART DRIVES 40% FASTER.' },
  { id: 'cooler', name: 'BIG COOLER', cost: 50, desc: 'HOLDS 20 OF EACH BEER, SODA AND WATER.' },
  { id: 'pager', name: 'POCKET PAGER', cost: 75, desc: 'ARROWS POINT TO THIRSTY GOLFERS.' },
  { id: 'shaker', name: 'PRO POUR SPOUTS', cost: 70, desc: 'SLOWER, STEADIER POURS. EASIER MIXING.' },
  { id: 'boombox', name: 'CART BOOMBOX', cost: 90, desc: 'GOOD TUNES. GOLFERS TIP 15% MORE.' },
  { id: 'neon', name: 'NEON UNDERGLOW', cost: 120, desc: 'TOTALLY RADICAL. GOLFERS LIKE YOU MORE.' },
];

// Five ways to offer a drink.
const APPROACHES = [
  { id: 'friendly', line: 'HI THERE! CAN I GET YOU SOMETHING COLD?' },
  { id: 'polite', line: 'GOOD AFTERNOON. MAY I OFFER YOU A BEVERAGE?' },
  { id: 'compliment', line: 'NICE SHOT OUT THERE! THAT EARNS A COLD ONE.' },
  { id: 'tease', line: 'ROUGH HOLE, HOTSHOT? I HAVE JUST THE CURE.' },
  { id: 'hustle', line: 'ICE COLD DRINKS! GET EM WHILE THEY LAST!' },
];

// How each kind of golfer feels about each approach (-1 .. +1).
const STYLE_SCORE = {
  exec: { friendly: 0, polite: 1, compliment: 0.5, tease: -0.5, hustle: -1 },
  retiree: { friendly: 1, polite: 1, compliment: 0, tease: -1, hustle: -0.5 },
  bro: { friendly: 0.5, polite: -0.5, compliment: 0.5, tease: 1, hustle: 1 },
  pro: { friendly: 0, polite: 0.5, compliment: 0.5, tease: -1, hustle: -0.5 },
  newbie: { friendly: 1, polite: 0, compliment: 0, tease: 0.5, hustle: 0.5 },
};
const TYPE_NAME = { exec: 'BIG SHOT', retiree: 'OLD TIMER', bro: 'PARTY ANIMAL', pro: 'SERIOUS GOLFER', newbie: 'BEGINNER' };

// What each kind of golfer likes to order (weights).
const PREFS = {
  exec: { gt: 3, bloody: 3, transfusion: 2, eagle: 2, water: 1, palmer: 1 },
  retiree: { palmer: 3, bloody: 2, water: 2, rootbeer: 1, shirley: 1, birdie: 1 },
  bro: { birdie: 3, eagle: 2, bogey: 2, transfusion: 3, spiked: 2, cola: 1 },
  pro: { water: 3, palmer: 3, birdie: 1, gt: 1, lemonlime: 1 },
  newbie: { spiked: 2, shirley: 2, cola: 2, lemonlime: 1, transfusion: 1, birdie: 1, rootbeer: 1 },
};

// skin: 0-3. hat: cap | visor | bucket | band | none.
const GOLFERS = [
  { id: 'walt', name: 'WALT', job: 'RETIRED DENTIST', type: 'retiree', look: { skin: 0, hair: '#d8d8d8', hat: 'cap', hatCol: '#2a4a8a', shirt: '#e8e0c0', pants: '#4a5a8a', mustache: true, glasses: true } },
  { id: 'dolores', name: 'DOLORES', job: 'CLUB CHAMPION', type: 'pro', look: { skin: 1, hair: '#a05a2a', hat: 'visor', hatCol: '#ffffff', shirt: '#f080b0', pants: '#ffffff', long: true, lips: '#c03050' } },
  { id: 'chad', name: 'CHAD', job: 'STOCKBROKER', type: 'bro', look: { skin: 0, hair: '#e8c860', hat: 'none', shirt: '#40c0c0', pants: '#e8dcb0', collar: '#40c0c0' } },
  { id: 'kowalski', name: 'MR. KOWALSKI', job: 'BANK MANAGER', type: 'exec', look: { skin: 0, hair: '#6a4a2a', hat: 'none', shirt: '#6a7a9a', pants: '#3a3a4a', bald: true, mustache: true } },
  { id: 'gloria', name: 'GLORIA', job: 'REAL ESTATE AGENT', type: 'exec', look: { skin: 2, hair: '#2a1a10', hat: 'none', shirt: '#c02040', pants: '#ffffff', big: true, lips: '#a01838' } },
  { id: 'todd', name: 'TODD', job: 'FIRST ROUND EVER', type: 'newbie', look: { skin: 0, hair: '#c07030', hat: 'bucket', hatCol: '#e0d8a0', shirt: '#f0f040', pants: '#8a6a3a', glasses: true } },
  { id: 'betty', name: 'BETTY', job: 'BRIDGE CLUB PRESIDENT', type: 'retiree', look: { skin: 0, hair: '#e8e8f4', hat: 'visor', hatCol: '#f070a0', shirt: '#a0e0a0', pants: '#ffffff', big: true, lips: '#d05070' } },
  { id: 'ricky', name: 'RICKY', job: 'AEROBICS INSTRUCTOR', type: 'bro', look: { skin: 3, hair: '#1a1010', hat: 'band', hatCol: '#ff40a0', shirt: '#ff8020', pants: '#202060', long: true } },
  { id: 'patel', name: 'DR. PATEL', job: 'HEART SURGEON', type: 'pro', look: { skin: 2, hair: '#1a1010', hat: 'cap', hatCol: '#ffffff', shirt: '#3060c0', pants: '#e8e0c8' } },
  { id: 'frank', name: 'FRANK', job: 'USED CAR SALESMAN', type: 'bro', look: { skin: 1, hair: '#3a2a1a', hat: 'none', shirt: '#e04040', pants: '#e8dcb0', mustache: true } },
  { id: 'susan', name: 'SUSAN', job: 'TAX ACCOUNTANT', type: 'newbie', look: { skin: 0, hair: '#7a4a20', hat: 'cap', hatCol: '#f0a0c0', shirt: '#ffffff', pants: '#f0a0c0', long: true, glasses: true, lips: '#c04060' } },
  { id: 'duke', name: 'DUKE', job: 'TV WEATHERMAN', type: 'exec', look: { skin: 1, hair: '#4a3020', hat: 'none', shirt: '#a0a0ff', pants: '#2a2a3a' } },
  { id: 'marcus', name: 'MARCUS', job: 'SCRATCH GOLFER', type: 'pro', look: { skin: 3, hair: '#1a1010', hat: 'cap', hatCol: '#202020', shirt: '#60a060', pants: '#2a2a2a' } },
  { id: 'ken', name: 'KEN', job: 'ORTHODONTIST', type: 'newbie', look: { skin: 1, hair: '#2a2020', hat: 'visor', hatCol: '#ffe040', shirt: '#8040c0', pants: '#e8e0c8', glasses: true } },
  { id: 'linda', name: 'LINDA', job: 'TENNIS PRO TRYING GOLF', type: 'newbie', look: { skin: 2, hair: '#4a2a1a', hat: 'band', hatCol: '#40e0e0', shirt: '#ffffff', pants: '#40e0e0', long: true, lips: '#b03050' } },
  { id: 'hank', name: 'HANK', job: 'CATTLE RANCHER', type: 'retiree', look: { skin: 1, hair: '#b0b0b0', hat: 'bucket', hatCol: '#a07a4a', shirt: '#c08060', pants: '#4a5a8a', mustache: true } },
];

const JENNY = { skin: 0, hair: '#15121c', hat: 'visor', hatCol: '#e02a3a', shirt: '#d8283a', collar: '#ffffff', jenny: true, lips: '#d0304a' };

const SITUATIONS = {
  good: ['JUST STUCK ONE TO THREE FEET. BEAMING.', 'DROPPED A LONG BIRDIE PUTT. ALL SMILES.', 'BOOMED A DRIVE RIGHT DOWN THE MIDDLE.', 'CHIPPED IN FROM THE FRINGE! HIGH FIVES.'],
  bad: ['JUST SHANKED ONE INTO THE TREES.', 'THREE-PUTTED. MUTTERING TO THEMSELVES.', 'HUNTING FOR A LOST BALL IN THE ROUGH.', 'LEFT ONE IN THE SAND TRAP. TWICE.'],
  meh: ['WAITING ON THE GROUP AHEAD.', 'STRETCHING AND SQUINTING AT THE SUN.', 'CLEANING A CLUB WITH A TOWEL.', 'CHECKING THE SCORECARD.'],
};

const REACT = {
  2: ['WELL AREN\'T YOU A RAY OF SUNSHINE.', 'NOW THAT IS SERVICE WITH A SMILE.', 'YOU JUST MADE MY WHOLE ROUND.', 'HA! I LIKE YOUR STYLE.', 'PERFECT TIMING. ARE YOU PSYCHIC?'],
  1: ['SURE, I COULD GO FOR SOMETHING.', 'OH, WHY NOT.', 'I SUPPOSE I\'VE EARNED IT.', 'PERFECT TIMING, ACTUALLY.'],
  0: ['UH... OKAY THEN.', 'NOT REALLY THE MOMENT, BUT FINE.', 'WAS THAT NECESSARY?', 'HMPH. I GUESS SO.'],
  decline: ['NO THANKS. I\'M TRYING TO CONCENTRATE.', 'PASS. MAYBE WORK ON THE PITCH.', 'NOT NOW, PLEASE.'],
};

function reactionLine(g, style, sit, mood) {
  if (style === 'compliment' && sit === 'bad') return pick(['NICE SHOT? I\'M IN THE TREES. ARE YOU TEASING ME?', 'NICE? DID YOU SEE WHERE THAT WENT?']);
  if (style === 'tease' && sit === 'good') return pick(['ROUGH? I JUST BIRDIED, HOTSHOT.', 'ROUGH HOLE? I\'M ON FIRE TODAY!']);
  if (style === 'tease' && sit === 'bad' && mood > 0) return pick(['HA! YOU SAW THAT, HUH? FINE, CURE ME.', 'DON\'T REMIND ME. YES. PLEASE.']);
  if (style === 'compliment' && sit === 'good' && mood > 0) return pick(['YOU SAW THAT? FINALLY, A WITNESS!', 'WHY THANK YOU! I\'VE BEEN PRACTICING.']);
  if (style === 'hustle' && (g.type === 'exec' || g.type === 'retiree') && mood < 2) return 'THIS ISN\'T A BALLGAME, MISS.';
  if (style === 'polite' && g.type === 'bro' && mood < 2) return 'WHOA, SO FANCY. LOOSEN UP A LITTLE!';
  if (mood === 2 && g.type === 'bro') return pick([...REACT[2], 'HA! THE CART GIRL\'S GOT JOKES. I LIKE IT.']);
  if (mood === 2 && g.type === 'retiree') return pick([...REACT[2], 'WHAT LOVELY MANNERS. YOUNG PEOPLE THESE DAYS!']);
  return pick(REACT[mood]);
}

const LINES = {
  order: ['I\'LL TAKE {A}.', 'HOW ABOUT {A}?', 'MAKE IT {A}, PLEASE.', '{D}. AND KEEP IT COLD.', 'I\'D LOVE {A}.'],
  reply: ['COMING RIGHT UP!', 'YOU GOT IT, HON.', 'GOOD CHOICE.', 'ONE {D}, ON THE WAY!', 'SAY NO MORE.'],
  cool: ['STILL WORKING ON THE LAST ONE YOU BROUGHT ME!', 'I\'M GOOD, THANKS. STILL GOT A FULL ONE.', 'ALREADY GOT ONE, HON. THANKS THOUGH!'],
  limit: ['THREE\'S MY LIMIT TODAY. I\'VE GOT TO DRIVE HOME!', 'I\'M CUTTING MYSELF OFF. SMART, RIGHT?'],
  limitJ: ['SMART THINKING. STAY HYDRATED!', 'RESPECT. HIT \'EM STRAIGHT!'],
  meh: ['THANKS, BUT I\'M GOOD FOR NOW.', 'MAYBE LATER, OKAY?', 'NOT THIRSTY YET. CATCH ME ON THE BACK NINE.'],
  mehJ: ['NO PROBLEM. I\'LL BE AROUND!', 'I\'LL KEEP IT COLD FOR YOU.'],
  subYes: ['SURE, THAT WORKS.', 'EH, CLOSE ENOUGH.', 'FINE BY ME.'],
  subNo: ['NAH. FORGET IT.', 'NO THANKS. I HAD MY HEART SET ON IT.'],
  outNo: ['WHAT KIND OF CART RUNS OUT OF {D}?', 'AW, MAN. REALLY?', 'BUMMER. MAYBE NEXT TIME.'],
};

// Banter after a drink: [golfer, Jenny]. Flirty but friendly.
const BANTER = {
  great: [
    ['YOU\'RE THE BEST THING ON THIS COURSE.', 'DON\'T LET THE GREENSKEEPER HEAR YOU.'],
    ['IF I BREAK 90 TODAY, IT\'S ALL BECAUSE OF YOU.', 'I\'LL HOLD YOU TO THAT, CHAMP.'],
    ['IS IT HOT OUT HERE, OR IS IT THE SERVICE?', 'IT\'S 88 DEGREES. IT\'S THE WEATHER.'],
    ['MARRY ME! KIDDING... MOSTLY.', 'TIP FIRST. PROPOSE NEVER.'],
    ['YOU\'VE GOT A BETTER SWING ON THAT BOTTLE THAN I DO ON A DRIVER.', 'YEARS OF PRACTICE, SWEETIE.'],
    ['SAME TIME NEXT WEEK? I\'LL BOOK A TEE TIME JUST FOR THIS.', 'RED CART, RED VISOR. YOU CAN\'T MISS ME.'],
    ['A LIFESAVER. A CUTE ONE, TOO.', 'FLATTERY GETS YOU EXTRA ICE.'],
    ['YOU SHOULD BE ON A POSTER.', 'I AM. IT\'S IN THE BREAK ROOM. IT SAYS WASH YOUR HANDS.'],
  ],
  ok: [
    ['THAT HITS THE SPOT. THANKS, HON.', 'ANYTIME. HIT \'EM STRAIGHT!'],
    ['NOT BAD AT ALL.', 'NOT BAD? I\'LL TAKE IT.'],
    ['COLD AND WET. JUST WHAT I NEEDED.', 'THAT\'S THE CART GIRL GUARANTEE.'],
    ['THANKS. YOU\'RE QUICKER THAN MY CADDY.', 'AND I DON\'T GIVE BAD ADVICE ON PUTTS.'],
  ],
  badMix: [
    ['HUH. THAT\'S AN... INTERESTING MIX.', 'IT\'S A HOUSE SPECIAL. TOTALLY ON PURPOSE.'],
    ['IS IT SUPPOSED TO BE THIS COLOR?', 'IT\'S AN EIGHTIES THING.'],
    ['I\'VE HAD BETTER FROM A GARDEN HOSE.', '...I\'LL WORK ON IT.'],
  ],
  badSlow: [
    ['TOOK YOU LONG ENOUGH. WE\'RE ALMOST ON THE NEXT TEE.', 'GOOD THINGS COME TO THOSE WHO WAIT!'],
    ['DID YOU BREW THAT YOURSELF?', 'ONLY THE FINEST FOR YOU. SLOWLY.'],
    ['MY ICE MELTED JUST WATCHING YOU.', 'THAT\'S CALLED ANTICIPATION.'],
  ],
};

function fmt(s, id) {
  const n = ITEM_NAME(id);
  return s.replace('{A}', art(n)).replace('{D}', n);
}
