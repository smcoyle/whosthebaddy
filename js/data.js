// ============================================================================
//  YOU'RE THE BADDY!  —  all the people, colours, crimes and lines
// ============================================================================

export const SKIN = {
  fair: 0xffdcc4, light: 0xf6cfae, peach: 0xf0c09a, asian: 0xf2cfa2,
  tan: 0xd9a27a, medium: 0xb97b52, brown: 0x7a4a2e,
};
export const HAIR_COL = {
  red: 0xc9481f, brown: 0x6a3f22, blonde: 0xf2c75c, black: 0x1f1a1a, grey: 0xbdbdc4,
  wig: 0xff2a2a, darkbrown: 0x3d2516,
};
export const SHIRT_COL = {
  blue: 0x3d7fe0, pink: 0xff8fc4, orange: 0xff8a26, yellow: 0xffd23a, purple: 0x8f5ad8,
  red: 0xe23b3b, green: 0x3dae4a, white: 0xf3f3f3, black: 0x27272d, teal: 0x2bb5a8, navy: 0x2c4a8a,
};
export const SHOE_COL = { red: 0xe5322d, blue: 0x2f6fe0, white: 0xf7f7f7 };
export const HAT_COL = [0xe23b3b, 0x2f6fe0, 0x3dae4a, 0xffc21f, 0x8f5ad8];

// css colours used in text highlights / UI chips
export const CSS = {
  red: '#ff5446', brown: '#c98a55', blonde: '#ffd65c', black: '#9aa0b4', grey: '#d3d3dc',
  blue: '#5aa7ff', pink: '#ff8fc4', orange: '#ff9a3c', yellow: '#ffe04a', purple: '#b98bff',
  green: '#5fd46b', white: '#ffffff',
};

// ----------------------------------------------------------------------------
//  The suspects. Visual fields drive the 3D builder (characters.js); the clue
//  fields (hair, glasses, age, male, shirt) drive the deduction logic.
//  Per-game "layers" (hat, star sticker, band-aid, shoe colour) get rolled on
//  top of these so every case is different.
// ----------------------------------------------------------------------------
export const PEOPLE = [
  {
    id: 'scott', name: 'Daddy Scott', role: 'Handsome dad. Skinny jeans. Packing heat.',
    age: 'adult', male: true, skin: 'light', hair: 'red', hairStyle: 'swoop', glasses: 'rect',
    eyes: 0x3d6b3a, height: 2.3, girth: 1.0, legs: 'skinny', pants: 0x2a3f75, shirt: 'blue',
    longSleeves: true, brows: 'normal', mouth: 'smirk', props: ['packing'], pose: 'idle',
    home: [2.9, 2.4], blip: 118, voice: { pitch: 0.85, rate: 1.0, g: 'm' },
    likes: 'Being handsome. Toy guns. His family.',
    talk: [
      "Hey bud. I'm just standing here. Being {o:handsome}. Totally normal...",
      "Yes, I'm {r:packing heat}. It's a {o:water pistol}. Don't make it weird...",
      "Have you questioned your mother? She's very {p:suspicious}. And very pretty.",
      "These are {b:skinny jeans}, Noah. A detective should notice these things.",
      "It's a {o:water pistol}, Amy. ...{r:Mostly}.",
    ],
    joke: '🔫 packing heat',
    caught: "Okay, OKAY! It was me! I was packing heat... and {o:SNACKS}! A dad's gotta eat!",
    innocent: "Me?! Buddy. I'm your {b:DAD}. Look at these skinny jeans. Would a baddy wear these?",
  },
  {
    id: 'amy', name: 'Mama Amy', role: 'Beautiful, very cute mama. Sees everything.',
    age: 'adult', male: false, skin: 'fair', hair: 'brown', hairStyle: 'medium', glasses: 'round',
    eyes: 0x5a3a22, height: 2.1, girth: 1.0, pants: 0x34406a, shirt: 'pink', lashes: true, bust: true,
    brows: 'normal', mouth: 'smile', props: ['mug'], pose: 'hold', home: [4.1, 1.9],
    blip: 200, voice: { pitch: 1.15, rate: 1.0, g: 'f' }, likes: 'Coffee. Noah. A clean house.',
    talk: [
      "Hi sweetie! Mama's just here to {g:help}. Mama would never...",
      "Did you eat your lunch? Detectives need their {o:protein}.",
      "Your father has been acting {r:weird} all day. Just saying...",
      "This is my {o:third coffee}. It's fine. Everything's fine.",
      "Scott, is that a {r:water pistol} in your pocket, or are you just happy to see me?",
    ],
    caught: "Mama was {r:TIRED}, okay?! Mama needed {o:five minutes}!",
    innocent: "Excuse me, mister?! {r:Timeout}. ...After the case.",
  },
  {
    id: 'sammy', name: 'Sammy', role: 'Blonde little boy. Blue eyes. Big gremlin energy.',
    age: 'kid', male: true, skin: 'fair', hair: 'blonde', hairStyle: 'spiky', glasses: null,
    eyes: 0x2f7fe8, height: 1.42, pants: 0x4a5b8c, shirt: 'orange', shorts: true,
    brows: 'mischief', mouth: 'grin', blush: true, props: [], pose: 'idle', fidget: true,
    home: [-5.4, -0.6], blip: 300, voice: { pitch: 1.7, rate: 1.25, g: 'm' }, likes: 'Chaos.',
    talk: [
      "Hehehehehe...",
      "I didn't do it. But if I DID do it, it would've been {o:AWESOME}.",
      "{r:*gremlin noises*}",
      "Wanna see me eat a {g:crayon}? ...Too late.",
    ],
    caught: "HEHEHEHEHE! {o:WORTH IT}!",
    innocent: "Hehe. Nope. But I {o:WISH} I did...",
  },
  {
    id: 'andy', name: 'Andy', role: 'Cute little guy. Possibly already going bald. LOVES trucks.',
    age: 'kid', male: true, skin: 'asian', hair: 'black', hairStyle: 'balding', glasses: null,
    eyes: 0x2a1a10, height: 1.38, pants: 0x3b3b48, shirt: 'yellow', shirtPrint: 'truck',
    brows: 'normal', mouth: 'smile', blush: true, props: ['truck'], pose: 'hold',
    home: [-7.4, 0.9], blip: 290, voice: { pitch: 1.6, rate: 1.1, g: 'm' }, likes: 'Trucks. Trucks. Trucks.',
    talk: [
      "Did you see the {y:garbage truck} this morning? It went BEEP BEEP BEEP.",
      "My daddy says {o:y'all} a lot. I don't know what it means.",
      "{y:Excavators} are the best trucks. Your shirt is very cool.",
      "My hair is just {g:resting}. It'll come back.",
    ],
    caught: "I just wanted to drive my truck in the {y:sandbox}... it went BEEP BEEP BEEP...",
    innocent: "Me? I was playing {y:trucks}! VROOOOM!",
  },
  {
    id: 'eva', name: 'Eva', role: 'Tutu. Bizarre red wig (black curls escaping). World Cup fanatic.',
    age: 'kid', male: false, skin: 'tan', hair: 'red', hairStyle: 'wig', glasses: null,
    eyes: 0x3a2412, height: 1.4, pants: 0xff9fd2, shirt: 'blue', shirtPrint: 'jersey', skirt: 'tutu',
    shorts: true, lashes: true, brows: 'normal', mouth: 'open', blush: true, props: ['ball'],
    pose: 'idle', fidget: true, home: [-3.3, 3.1], blip: 330, voice: { pitch: 1.8, rate: 1.15, g: 'f' },
    likes: 'The World Cup. Ballet. Her wig.', hatBan: true,
    talk: [
      "GOOOOOOOOOAAAAAAL!",
      "This is my {r:real hair}. Don't look under it...",
      "I'm a {p:ballerina} AND a {b:striker}.",
      "The World Cup is the most important thing in the {g:whole world}.",
    ],
    caught: "It was me! ...And this isn't even my {r:REAL HAIR}!",
    innocent: "{r:RED CARD!} Not me, Noah!",
  },
  {
    id: 'fabiola', name: 'Mrs. Fabiola', role: 'Teacher with a heart of gold. She loves them kids.',
    age: 'adult', male: false, skin: 'medium', hair: 'black', hairStyle: 'bun', glasses: null,
    eyes: 0x3a2412, height: 2.05, girth: 1.35, pants: 0x3a3048, shirt: 'purple', longSleeves: true,
    lashes: true, brows: 'normal', mouth: 'smile', blush: true, props: ['brooch'], pose: 'idle',
    home: [5.9, -1.4], blip: 190, voice: { pitch: 1.05, rate: 0.95, g: 'f' }, likes: 'Every single kid.',
    talk: [
      "Ay, mijo! You are the {o:best detective} in the whole school!",
      "I love all of you so much. Even the baddy. But I'm still {r:telling their mom}.",
      "Have you washed your hands today, mi amor? Detectives wash their hands.",
      "My heart is made of {y:gold}, Noah. Like a pirate treasure.",
    ],
    caught: "Ay, ay, ay! I did it for the {p:children}! ...Mostly for me.",
    innocent: "Me?! Mijo, I {p:love} you! I would never!",
  },
  {
    id: 'jackie', name: 'Jackie', role: 'Tall. Runs the whole school. Deeply, profoundly sarcastic.',
    age: 'adult', male: false, skin: 'fair', hair: 'blonde', hairStyle: 'ponytail', glasses: null,
    eyes: 0x5b7d9a, height: 2.5, girth: 1.25, pants: 0x232330, shirt: 'red', longSleeves: true,
    lashes: true, brows: 'raised', mouth: 'flat', lidded: true, props: ['clipboard', 'lanyard'], pose: 'clipboard',
    home: [7.8, -4.4], blip: 165, voice: { pitch: 0.95, rate: 0.9, g: 'f' }, likes: 'Nothing. Allegedly.',
    talk: [
      "Oh wow. A detective. In MY daycare. How {o:original}...",
      "I manage this whole school. So yes, I'm {r:thrilled} about this. Clearly.",
      "Sure, Noah. Search the cubbies. {o:Again}. I'll just stand here. Managing.",
      "This is the {b:best day} of my career. Can you tell? You can't tell.",
    ],
    caught: "Oh no. You caught me. I'm {o:SO} surprised. Wow. Amazing.",
    innocent: "Oh, great detective work. {o:Truly}. Gold star for you.",
  },
  {
    id: 'brailyn', name: 'Brailyn', role: 'Small, soft-spoken, with very cool hair.',
    age: 'kid', male: true, skin: 'brown', hair: 'black', hairStyle: 'hightop', glasses: null,
    eyes: 0x24160c, height: 1.32, pants: 0x3d4f6b, shirt: 'green', shorts: false, hatBan: true,
    brows: 'soft', mouth: 'smile', props: [], pose: 'idle', home: [-2.7, -1.6], blip: 250,
    voice: { pitch: 1.4, rate: 0.85, g: 'm', soft: true }, likes: 'Drawing. Being kind.',
    canBeBaddy: false,
    talk: [
      "...hi Noah.",
      "...I like your {y:shirt}.",
      "...I didn't see anything. But {g:good luck}.",
      "...my hair is {o:cool}, right? ...thanks.",
    ],
    caught: "...",
    innocent: "...",
  },
  {
    id: 'miles', name: 'Miles', role: 'Slightly older. Taller. Blonde bowl cut. Big kid energy.',
    age: 'kid', male: true, skin: 'light', hair: 'blonde', hairStyle: 'bowl', glasses: null,
    eyes: 0x5a7da8, height: 1.75, pants: 0x50463c, shirt: 'red', brows: 'bowl', mouth: 'smirk',
    props: [], pose: 'idle', home: [-6.7, -3.7], blip: 240, voice: { pitch: 1.3, rate: 1.0, g: 'm' },
    likes: 'Being in the big kid class.',
    talk: [
      "I'm in the {o:big kid class}, actually.",
      "My haircut was done by a professional. A {y:bowl} professional.",
      "When I was your age, we didn't HAVE baddies.",
      "I can reach the {b:top shelf}. Just saying.",
    ],
    caught: "Big kids make the {r:rules}, little dude.",
    innocent: "Bro. I'm in the {o:BIG KID CLASS}. I'm above this.",
  },
  {
    id: 'levi', name: 'Levi', role: 'Small. Looks very, very innocent. Too innocent?',
    age: 'kid', male: true, skin: 'fair', hair: 'blonde', hairStyle: 'tousled', glasses: null,
    eyes: 0x6b8fb8, height: 1.28, pants: 0x6a8a5a, shirt: 'yellow', bigEyes: true, shorts: true,
    brows: 'soft', mouth: 'smile', blush: true, props: ['lunchbox'], pose: 'hold',
    home: [1.3, -2.4], blip: 340, voice: { pitch: 1.9, rate: 1.0, g: 'm' }, likes: 'Lunch. Lunch. LUNCH.',
    talk: [
      "Hi Noah! I'm just a {g:little guy}.",
      "I would never do anything bad. I'm sooooo {g:good}.",
      "*eats lunch very politely* ...{r:GRRR}. I mean, hi!",
      "Have you ever noticed the {o:moon}? I like the moon. A lot. AROOO... I mean, hi.",
    ],
    caught: "YEAH I'M THE BADDIE!",
    innocent: "Me? I'm just a {g:little guy}! *blinks innocently*",
  },
  {
    id: 'esther', name: 'Esther', role: "Levi's mom. Ph.D. in chemistry. Seems really annoyed.",
    age: 'adult', male: false, skin: 'light', hair: 'brown', hairStyle: 'bun', glasses: 'rect',
    eyes: 0x4a3020, height: 2.12, pants: 0x2d2d38, shirt: 'white', coat: true, longSleeves: true,
    lashes: true, brows: 'annoyed', mouth: 'flat', props: ['pencil'], pose: 'crossed', footTap: true,
    home: [8.1, 2.0], blip: 175, voice: { pitch: 0.95, rate: 1.1, g: 'f' }, likes: 'Peace and quiet. Titrations.',
    talk: [
      "I have a {b:Ph.D. in chemistry} and I am spending my afternoon at a daycare crime scene.",
      "Levi, honey, we're leaving in {r:five minutes}. ...Fine. Ten.",
      "The probability that I care about this is {o:approaching zero}.",
      "I teach at the {b:university}. My students are also babies. Bigger babies.",
    ],
    caught: "It was a {b:controlled experiment}! ...With {r:uncontrolled results}.",
    innocent: "Your hypothesis is {r:wrong}. Rejected. Do better.",
  },
  {
    id: 'david', name: 'Daddy David', role: "Andy's dad. Nice guy. Looks 19. Works at Epic.",
    age: 'adult', male: true, skin: 'fair', hair: 'brown', hairStyle: 'swoop', glasses: null,
    eyes: 0x4b6d8f, height: 2.25, pants: 0x4a6a9a, shirt: 'black', shirtPrint: 'epic',
    brows: 'soft', mouth: 'smile', props: [], pose: 'idle', home: [5.5, 3.7], blip: 135,
    voice: { pitch: 1.05, rate: 1.05, g: 'm' }, likes: "Saying y'all. Unreal Engine.",
    talk: [
      "Hey there, partner! {o:Y'all} need any help?",
      "I work at {y:Epic}. Yes, the Fortnite one. No, I can't get {o:y'all} free V-Bucks.",
      "Y'all ever think about how blocks are just... {b:voxels}? Anyway.",
      "{o:Y'all} are doing great. Real proud of {o:y'all}.",
    ],
    caught: "Y'all... I'm so sorry, {o:y'all}.",
    innocent: "{o:Y'all} serious right now? Not cool, little partner.",
  },
  {
    id: 'giuseppe', name: 'Giuseppe', role: 'Bigger kid. HUGE nerd glasses. Huge nerd energy.',
    age: 'kid', male: true, skin: 'light', hair: 'black', hairStyle: 'slick', glasses: 'big',
    eyes: 0x3a2412, height: 1.58, girth: 1.3, pants: 0x3f3f55, shirt: 'white', headBoost: 0.02,
    brows: 'normal', mouth: 'smile', props: [], pose: 'idle', pinch: true, home: [-0.9, 2.7],
    blip: 230, voice: { pitch: 1.25, rate: 1.0, g: 'm', lang: 'it' }, likes: 'Math. Spaghetti. Gestures.',
    talk: [
      "Ayyy, Noah! I am-a {r:NOT} the baddy! 🤌",
      "In Italy, we solve-a the mystery with the {o:spaghetti}. 🤌",
      "My glasses, they are-a {b:big} because my brain is-a big. 🤌",
      "Mamma mia, this case... she is-a {o:complicato}. 🤌",
    ],
    caught: "Mamma mia! You got-a me! 🤌🤌🤌",
    innocent: "Ma che dici?! Not-a me! 🤌",
  },
  {
    id: 'grandma', name: 'Grandma', role: "Daddy Scott's mom. Flowing, a bit daft. Loves her iPad more than life.",
    age: 'elder', male: false, skin: 'light', hair: 'grey', hairStyle: 'long', glasses: 'round',
    eyes: 0x6a8a9a, height: 2.0, girth: 1.1, pants: 0x7a6a9a, shirt: 'purple', longSleeves: true,
    lashes: true, brows: 'soft', mouth: 'smile', props: ['ipad'], pose: 'ipad', hatBan: true,
    home: [-7.0, 4.7], blip: 185, voice: { pitch: 1.2, rate: 0.85, g: 'f' }, likes: 'Her iPad.',
    talk: [
      "Hold on sweetie, Grandma's on her {b:iPad}.",
      "Did you know the {b:iPad} has pictures of you? I have {o:4,000} of them.",
      "What? Oh, the crime? I'll {b:Google} it...",
      "Hmm? Sorry, the {b:iPad} was talking.",
    ],
    caught: "I was looking at my {b:iPad} and it just... {r:happened}.",
    innocent: "Hm? Sorry, I was on my {b:iPad}. What did I do?",
  },
  {
    id: 'grandpa', name: 'Grandpa', role: "Daddy Scott's dad. Pleated jeans. Western shirt. NEVER looks away from Noah.",
    age: 'elder', male: true, skin: 'light', hair: 'grey', hairStyle: 'receding', glasses: 'rect',
    eyes: 0x5a7a8a, height: 2.2, girth: 1.1, pants: 0x6d8fbf, pleats: true, shirt: 'red', shirtPrint: 'western',
    brows: 'soft', mouth: 'smile', props: [], pose: 'idle', watchNoah: true, home: [-5.4, 5.2],
    blip: 120, voice: { pitch: 0.75, rate: 0.85, g: 'm' }, likes: 'Noah. Only Noah. Forever.',
    talk: [
      "That's {o:my boy}.",
      "{g:(Grandpa is staring at Noah with pure, unblinking love.)}",
      "You're the best detective in the {o:whole world}. I don't even need to look at anybody else.",
      "Did I ever tell you about these {b:pleats}? Room for activities.",
    ],
    caught: "I'd do it all again, as long as {o:you} were watching, Noah.",
    innocent: "Whatever you say, Noah. You're {o:perfect}.",
  },
  {
    id: 'grantg', name: 'Grant Greenway', role: 'Dinosaur expert. Small round glasses. The FIRST Grant.',
    age: 'kid', male: true, skin: 'peach', hair: 'brown', hairStyle: 'swoop', glasses: 'round',
    eyes: 0x4a6a3a, height: 1.4, pants: 0x5a4a3a, shirt: 'green', shirtPrint: 'dino', shorts: true,
    brows: 'normal', mouth: 'open', blush: true, props: [], pose: 'idle', home: [-4.6, -4.3],
    blip: 280, voice: { pitch: 1.55, rate: 1.15, g: 'm' }, likes: 'Dinosaurs.',
    talk: [
      "RAWR! Did you know a {g:T-Rex} can't clap?",
      "I'm Grant. The {o:OTHER} Grant is over there.",
      "My glasses help me see {g:dinosaurs}. And clues.",
    ],
    caught: "A {g:T-REX} MADE ME DO IT! RAWR!",
    innocent: "Not me! I was being a {g:stegosaurus}!",
  },
  {
    id: 'granth', name: 'Grant Hepner', role: 'Curly hair full of ideas. The OTHER Grant.',
    age: 'kid', male: true, skin: 'fair', hair: 'brown', hairStyle: 'curly', glasses: null,
    eyes: 0x5a7da8, height: 1.44, pants: 0x3b4b6b, shirt: 'blue', freckles: true, hatBan: true,
    brows: 'normal', mouth: 'grin', blush: true, props: [], pose: 'idle', fidget: true, home: [0.7, -4.7],
    blip: 270, voice: { pitch: 1.5, rate: 1.2, g: 'm' }, likes: 'Cartwheels (almost).',
    talk: [
      "I'm Grant. Not THAT Grant. {o:This} Grant.",
      "I can do a {b:cartwheel}. Almost.",
      "My hair is curly because it's full of {y:ideas}.",
    ],
    caught: "It was me! The {o:OTHER} Grant is innocent!",
    innocent: "Wrong Grant! ...Wait, also not the other Grant!",
  },
  {
    id: 'grayson', name: 'Grayson', role: 'Fastest kid in daycare. Ask anybody.',
    age: 'kid', male: true, skin: 'tan', hair: 'black', hairStyle: 'spiky', glasses: null,
    eyes: 0x2a1a10, height: 1.46, pants: 0x2f3550, shirt: 'orange', brows: 'normal', mouth: 'grin',
    props: [], pose: 'idle', fidget: true, home: [3.1, -3.5], blip: 285,
    voice: { pitch: 1.55, rate: 1.25, g: 'm' }, likes: 'Running. Racing. Winning.',
    talk: [
      "¡Hola, Noah! Wanna {o:race}?",
      "I'm the {r:fastest} kid in daycare. Ask anybody.",
      "My abuela says baddies get {r:no dessert}.",
    ],
    caught: "I was going too {r:FAST}! I couldn't stop!",
    innocent: "¡No fui yo! I was {o:running laps}!",
  },
  {
    id: 'luis', name: 'Papá Luis', role: "Grayson's dad. Grill master. Magnificent mustache.",
    age: 'adult', male: true, skin: 'tan', hair: 'black', hairStyle: 'short', glasses: null,
    eyes: 0x2a1a10, height: 2.2, girth: 1.15, pants: 0x3a3a40, shirt: 'green', facial: 'mustache',
    brows: 'normal', mouth: 'smile', props: ['tongs'], pose: 'hold', home: [8.2, -0.9], blip: 125,
    voice: { pitch: 0.8, rate: 1.0, g: 'm' }, likes: 'Carne asada. Fútbol. His mustache.',
    talk: [
      "¡Órale, Noah! A detective! Just like on my {o:telenovelas}.",
      "I brought the {o:grill tongs} in case of emergency carne asada. Totally normal.",
      "This mustache? {o:Twelve years} of hard work, mijo.",
    ],
    caught: "¡Ay, no! I was going to share, I {r:promise}!",
    innocent: "¿Yo? I was guarding the {o:mustache}. It requires full attention.",
  },
  {
    id: 'greg', name: 'Daddy Greg', role: "Grant Hepner's dad. Cargo shorts. Fanny pack. Dad jokes.",
    age: 'adult', male: true, skin: 'light', hair: 'brown', hairStyle: 'receding', glasses: 'rect',
    eyes: 0x4a6a8a, height: 2.15, girth: 1.3, pants: 0x9a8a62, shorts: true, shirt: 'orange', shirtPrint: 'hawaiian',
    facial: 'goatee', brows: 'normal', mouth: 'grin', props: ['fannypack'], pose: 'idle', home: [4.6, -0.2],
    blip: 128, voice: { pitch: 0.9, rate: 1.05, g: 'm' }, likes: 'Dad jokes. Cargo pockets. Grilling (badly).',
    talk: [
      "Why did the baddy cross the playground? To get to the other {o:SLIDE}! Ha!",
      "I've got {o:fourteen pockets} on these shorts, Noah. Fourteen. Room for clues.",
      "Hi Hungry, I'm {o:Dad}. ...Classic.",
    ],
    caught: "I guess you could say I got... {r:CAUGHT RED-HANDED}! Ha! ...Oh no.",
    innocent: "Me? I'm just a regular {o:fanny pack} enthusiast!",
  },
  {
    id: 'lizzie', name: 'Aunt Lizzie', role: 'Die-hard Cal Bears fan. Raises money for a living. Never without Monte.',
    age: 'adult', male: false, skin: 'fair', hair: 'brown', hairStyle: 'ponytail', glasses: null,
    eyes: 0x3d6b3a, height: 2.15, pants: 0x34406a, shirt: 'blue', shirtPrint: 'cal', lashes: true, freckles: true,
    brows: 'normal', mouth: 'grin', props: ['foamfinger'], pose: 'hold', blip: 205,
    voice: { pitch: 1.15, rate: 1.1, g: 'f' }, likes: 'Go Bears! Capital campaigns. Monte.',
    talk: [
      "{y:GO BEARS!} ...Sorry. Reflex. {b:GO BEARS!}",
      "Noah, have you ever considered a {o:recurring monthly gift}? Even five dollars makes a difference.",
      "This mystery would make a GREAT {o:capital campaign}. 'Help Catch the Baddy.' I'm writing it down.",
      "Stanford? Never heard of it. Is that a {r:community college}?",
      "Monte, sweetie, that's not a snack. {o:Monte}. MONTE. ...Okay, it's a snack now.",
    ],
    caught: "Fine! I did it! ...For the {y:ENDOWMENT}! {b:GO BEARS!}",
    innocent: "Me?! I'm a registered {o:501(c)(3)}! I'm basically a saint!",
  },
  {
    id: 'monte', name: 'Monte', role: "Aunt Lizzie's husky. One blue eye, one brown. Heart of gold. Not very bright.",
    species: 'dog', age: 'adult', male: true, hair: 'grey', hairWord: 'fur', glasses: null, shirt: 'yellow',
    shirtWord: 'bandana', companion: 'lizzie', hatOk: true, blip: 95, mouth: 'open',
    voice: { pitch: 0.6, rate: 1.2, g: 'm' }, likes: 'Aunt Lizzie. Sticks. Eating things that are not food.',
    talk: [
      "{o:WOOF!}",
      "{g:(Monte tilts his head. One blue eye and one brown eye look at Noah with total love.)}",
      "{g:(Monte sniffs Noah's excavator shirt very thoroughly.)} ...Woof.",
      "{g:(Monte tries to eat a clue. Then a crayon. Then his own tail.)}",
      "Awooo-woo-woo! {g:(Translation: I love you. Also, where is the baddy? Also, I forgot.)}",
    ],
    caught: "{g:(Monte gives the guiltiest puppy eyes in history.)} ...Awoo?",
    innocent: "{g:(Monte wags so hard his whole back half wiggles. He did NOT do it.)}",
  },
  {
    id: 'judith', name: 'Dr. Judith', role: 'HHMI faculty. Once spent 20 years on worms. One of the Judiths.',
    age: 'elder', male: false, skin: 'light', hair: 'grey', hairStyle: 'curly', glasses: 'round',
    eyes: 0x5a7a8a, height: 2.0, girth: 1.05, pants: 0x4a4a5a, shirt: 'green', longSleeves: true, lashes: true,
    snaggle: true, brows: 'raised', mouth: 'smile', props: ['petri'], pose: 'hold', blip: 170,
    rare: true, partner: 'ditto', voice: { pitch: 0.9, rate: 0.9, g: 'f' }, likes: 'C. elegans. Science. Ditto.',
    talk: [
      "Back in my day a worm had {o:959 cells} and we LIKED it.",
      "Have you ever looked at a {g:worm} under a microscope, dear? Life-changing.",
      "{b:HHMI}. Yes, the Howard Hughes. No, not the airplane one.",
      "My colleague and I agree on {o:everything}. Don't we, Judith?",
    ],
    caught: "Fine! It was me! Thirty years of {g:worm research} and THIS is how it ends.",
    innocent: "Absurd. My {g:worms} have better alibis than you have clues.",
  },
  {
    id: 'ditto', name: 'Prof. Judith', role: 'Young professor. Half Filipino, half Native American. Says "Ditto." One of the Judiths.',
    age: 'adult', male: false, skin: 'tan', hair: 'black', hairStyle: 'long', glasses: 'round',
    eyes: 0x2a1a10, height: 2.12, pants: 0x2b3140, shirt: 'green', lashes: true,
    brows: 'soft', mouth: 'smile', props: [], pose: 'idle', blip: 210, companion: 'judith',
    rare: true, partner: 'judith', voice: { pitch: 1.15, rate: 1.0, g: 'f' }, likes: 'Whatever Judith likes. Ditto.',
    talk: [
      "Ditto.",
      "...{o:Ditto}.",
      "Ditto! {g:(She gives Noah a very supportive thumbs up.)}",
      "I would like to say something original. ...{o:Ditto}.",
    ],
    caught: "...Ditto.",
    innocent: "Not me. {o:Ditto}... wait, no. Not ditto. Just not me.",
  },
];

// the hero and the summer visitor (never suspects)
export const NOAH = {
  id: 'noah', name: 'Noah', role: 'Detective. Digs 4 clues.', age: 'kid', male: true, skin: 'fair',
  hair: 'red', hairStyle: 'tousled', glasses: null, eyes: 0x3a6a9a, height: 1.22, pants: 0x3b4b78,
  shirt: 'navy', shirtPrint: 'excavator', bigEyes: true, brows: 'determined', mouth: 'smile', blush: true,
  shorts: true, props: ['magnifier'], pose: 'detective', shoes: 'red', blip: 360,
  voice: { pitch: 1.9, rate: 1.1, g: 'm' },
};
export const LORENA = {
  id: 'lorena', name: 'Mrs. Lorena', role: 'Summer teacher. Nice energy.', age: 'adult', male: false,
  skin: 'tan', hair: 'darkbrown', hairStyle: 'ponytail', glasses: null, eyes: 0x3a2412, height: 2.4,
  girth: 0.85, pants: 0x2b3140, shirt: 'teal', lashes: true, brows: 'soft', mouth: 'smile',
  props: ['lanyard'], pose: 'idle', shoes: 'white', blip: 215, voice: { pitch: 1.2, rate: 1.0, g: 'f' },
};

// ----------------------------------------------------------------------------
// Crimes. Each location can twist them (keys in the POTTY, etc.)
export const CRIMES = [
  {
    id: 'snacks', title: 'THE CASE OF THE STOLEN SNACKS', short: 'stole the snacks', reporter: 'jackie',
    report: [
      "Attention, everyone. Somebody {r:STOLE THE SNACKS}.",
      "The goldfish crackers. The juice boxes. The fruit snacks... {r:GONE}.",
    ],
    at: {
      playground: { title: 'THE CASE OF THE STOLEN PICNIC', short: 'stole the picnic snacks', report: [
        "Attention, everyone. Somebody {r:STOLE THE PICNIC SNACKS}.",
        "The goldfish. The juice boxes. The orange slices... {r:GONE}. I had plans for those orange slices."] },
      bathroom: { title: 'THE CASE OF THE POTTY SNACKS', short: 'ate all the snacks in the bathroom stall', report: [
        "Attention. Somebody {r:STOLE THE SNACKS}... and ate them {r:IN THE BATHROOM}.",
        "There are goldfish crackers in {o:stall number three}. I am not touching them. Nobody is touching them."] },
    },
  },
  {
    id: 'naptime', title: 'THE NAPTIME CATASTROPHE', short: 'caused the naptime chaos', reporter: 'fabiola',
    report: [
      "Ay, niños! Everyone woke up from naptime and the room was... {r:CHAOS}!",
      "Pillows everywhere! {o:Glitter} on the ceiling! Somebody did this {r:ON PURPOSE}!",
    ],
    at: {
      playground: { title: 'THE PLAYGROUND CATASTROPHE', short: 'wrecked the playground during outdoor nap', report: [
        "Ay, niños! We had outdoor naptime and everyone woke up to... {r:CHAOS}!",
        "Hula hoops in the trees! Trucks on the cabin roof! Somebody did this {r:ON PURPOSE}!"] },
      bathroom: { title: 'THE TOILET PAPER CATASTROPHE', short: 'TP\'d the whole bathroom during naptime', report: [
        "Ay! Everyone woke up from naptime and the bathroom was covered in {r:TOILET PAPER}!",
        "Every roll! Even the {o:emergency rolls}! Somebody did this {r:ON PURPOSE}!"] },
    },
  },
  {
    id: 'keys', title: 'THE CASE OF THE BURIED KEYS', short: "buried Mrs. Fabiola's car keys", reporter: 'fabiola',
    report: [
      "Somebody {r:BURIED MY CAR KEYS} in the sandbox!",
      "How will I drive home?! How will I get my {o:tamales}?!",
    ],
    at: {
      bathroom: { title: 'THE CASE OF THE POTTY KEYS', short: "dropped Mrs. Fabiola's car keys in the potty", report: [
        "Somebody put my {r:CAR KEYS}... in the {r:POTTY}!",
        "They're just sitting there. In the water. {o:¡Qué asco!} How will I get my tamales?!"] },
    },
  },
];

// the places a mystery can unfold
export const LOCATIONS = [
  { id: 'classroom', label: 'Room 3', emoji: '🏰' },
  { id: 'playground', label: 'The Playground', emoji: '🛝' },
  { id: 'bathroom', label: 'The Bathroom', emoji: '🚽' },
];

export const DIFFICULTIES = [
  { id: 'rookie', label: 'Rookie', clues: 3, ponders: 5, slack: 4, autoFlip: true, emoji: '🐣' },
  { id: 'detective', label: 'Detective', clues: 5, ponders: 3, slack: 3, autoFlip: false, emoji: '🔍' },
  { id: 'master', label: 'Master Sleuth', clues: 7, ponders: 2, slack: 3, autoFlip: false, emoji: '🕵️' },
];

// the hiding spots that can sparkle with clues
export const HOTSPOTS = [
  { id: 'cubbies', name: 'cubbies', x: -8.3, z: 4.9 },
  { id: 'blocks', name: 'big blue blocks', x: -6.2, z: -1.9 },
  { id: 'reading', name: 'reading corner beanbag', x: -8.1, z: -5.4 },
  { id: 'bookshelf', name: 'bookshelf', x: -2.8, z: -5.6 },
  { id: 'castle', name: 'foam castle wall', x: 0.9, z: -6.1 },
  { id: 'snacks', name: 'snack shelf', x: 3.9, z: -5.6 },
  { id: 'sand', name: 'sand table', x: 6.5, z: -2.3 },
  { id: 'hooks', name: 'coat hooks', x: 9.0, z: -3.4 },
  { id: 'easel', name: 'art easel', x: 7.5, z: 4.6 },
  { id: 'trash', name: 'trash can', x: 9.0, z: 6.0 },
  { id: 'naps', name: 'nap mats', x: -2.4, z: 5.6 },
  { id: 'table', name: 'little table', x: 0.0, z: 1.55 },
];

export const DUDS = [
  "...a half-eaten {o:crayon}. Delicious. But not a clue.",
  "...a single {y:Cheerio}. Possibly from {o:2019}. Not a clue.",
  "...a {g:toy excavator}! Noah plays with it for a while. Oops. No clue here.",
  "...nothing but a {b:dust bunny}. It looks guilty, but bunnies can't be baddies.",
  "...somebody's {r:lost sock}. Smells like... a sock. No clue.",
  "...a drawing of a {p:horse}. Or a potato. Not a clue either way.",
  "...a sticky {o:mystery}. Noah decides not to touch it. No clue.",
];

// lines Noah says when he finds a clue (evidence first, then the fact)
export const DIG_INTROS = [
  "Noah digs through the {o:LOC}...",
  "Something's hidden in the {o:LOC}...",
  "Noah pokes around the {o:LOC}... carefully...",
  "Noah gets on his hands and knees by the {o:LOC}...",
];
