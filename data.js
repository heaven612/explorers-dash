/* Curriculum for The Explorer's Dash: 8 units x (vocab, rhythm phrases, boss dialogue).
   Vocab entries are written with syllable breaks: "dol-phin"; spaces separate words. */
const UNITS = [
  {
    id: 1, name: "Wonders of the Sea", vi: "Đường Chạy Đáy Đại Dương", grammar: "must / have to / will / won't",
    c1: "#021b3a", c2: "#04607a", accent: "#00f0ff", accent2: "#ff4fd8", layers: ["#06406a", "#05547a", "#0a7a96"],
    env: "bubbles", obs: ["🪸", "🕸️", "🌀"], boss: "Dr. Marina", bossEmoji: "🐙", pitch: 1.15,
    badge: "🌊 Ocean Guardian", scene: "Mini-submarine through glowing reefs",
    vocab: ["dis-ap-pear", "dol-phin", "lay-er", "oc-to-pus", "re-source", "sea tur-tle", "shark", "squid", "whale", "bi-o-de-grad-a-ble", "gar-bage", "oil spill", "plas-tic", "pol-lu-tion"],
    phrases: ["We must clean the plastic!", "Sea turtles won't disappear if we help!", "We have to stop the oil spill!"],
    boss_turns: [
      { npc: "Welcome, explorer! Our coral reef is in danger. What must we do to protect it from pollution?", chips: ["must / have to", "plastic", "clean"],
        keys: [["must", "have to", "need to", "should"], ["plastic", "garbage", "oil", "pollution", "oil spill"], ["clean", "stop", "protect", "save", "pick up", "remove", "reduce"], ["sea", "reef", "ocean", "turtle", "fish", "coral", "water", "animals", "dolphin", "whale"]],
        praise: "Excellent idea! You really care about the ocean.", nudge: "Tell me more! Try a whole sentence with must or have to.", model: "We must clean the plastic from the sea." },
      { npc: "Great! And what will happen to the sea turtles if we help?", chips: ["will / won't", "disappear"],
        keys: [["will", "wont", "would"], ["turtle", "turtles", "sea turtle", "animals", "fish", "dolphins"], ["disappear", "survive", "live", "safe", "happy", "save", "help", "protect", "grow"], ["if", "we", "they"]],
        praise: "Wonderful! The gate to the deep sea is opening!", nudge: "Can you say more? What will the turtles do?", model: "Sea turtles won't disappear if we help." }
    ]
  },
  {
    id: 2, name: "Good Idea!", vi: "Đường Chạy Dây Chuyền Nhà Máy", grammar: "Imperatives / used to",
    c1: "#1b1030", c2: "#4a2a10", accent: "#ffb300", accent2: "#00e5ff", layers: ["#3a2412", "#55321a", "#7a4a22"],
    env: "sparks", obs: ["⚙️", "🔧", "⚡"], boss: "Robo-Fix", bossEmoji: "🤖", pitch: 0.6,
    badge: "⚙️ Master Inventor", scene: "Giant gears, lasers and robot conveyor belts",
    vocab: ["fail", "i-de-a", "i-mag-i-na-tion", "in-vent", "in-ven-tion", "prob-lem", "so-lu-tion", "suc-ceed", "try", "use-ful", "wheel", "lift", "move", "put", "turn", "use"],
    phrases: ["Lift the wheel and turn it fast!", "People used to travel without machines!", "Put the wheel on the machine!"],
    boss_turns: [
      { npc: "Beep boop! My new machine is stuck. How do I start it? Tell me what to do!", chips: ["Lift...", "Turn...", "Put..."],
        keys: [["lift", "turn", "put", "push", "press", "use", "move", "pull"], ["wheel", "machine", "key", "button", "gear", "handle", "it"], ["the", "then", "and", "now", "first"], ["fast", "slowly", "start", "on", "carefully", "left", "right", "up", "down", "please"]],
        praise: "Beep! That works. You are a great inventor!", nudge: "Beep? Give me a full instruction. Lift, turn or put something!", model: "Lift the wheel and turn it." },
      { npc: "Wow, it works! Did people have machines like this a long time ago?", chips: ["used to", "without"],
        keys: [["used to", "use to"], ["people", "they", "we", "humans", "children"], ["travel", "walk", "work", "live", "write", "cook", "ride", "carry", "make", "without", "horses", "hand"], ["no", "not", "didnt", "without", "machines", "machine", "before", "ago", "long"]],
        praise: "Fascinating! The factory door is open!", nudge: "Hmm, tell me more. What did people use to do?", model: "People used to travel without machines." }
    ]
  },
  {
    id: 3, name: "That's Really Interesting!", vi: "Đường Chạy Hội Trại Bí Ẩn", grammar: "who clauses",
    c1: "#10153a", c2: "#2b1a52", accent: "#b6ff3c", accent2: "#ff7ad9", layers: ["#241a4a", "#352463", "#4a3282"],
    env: "fireflies", obs: ["⛺", "🦴", "🎮"], boss: "Camp Leader Sky", bossEmoji: "🧑‍🚀", pitch: 1.0,
    badge: "🏕️ Camp Champion", scene: "Tents, giant game screens and floating fossils",
    vocab: ["a-lone", "av-a-tar", "col-lect", "com-pete", "con-trol-ler", "en-joy", "score", "screen", "take pho-tos", "to-geth-er", "bug", "com-ic book", "di-no-saur", "fos-sil", "stuffed an-i-mal"],
    phrases: ["Find the boy who collects dinosaur fossils!", "Compete together with friends who enjoy games!", "I know a girl who takes photos of bugs!"],
    boss_turns: [
      { npc: "Halt! I keep the treasure key. Who are you looking for in our camp?", chips: ["who", "collects / enjoys"],
        keys: [["who"], ["boy", "girl", "friend", "friends", "person", "kid", "man", "woman", "people", "someone"], ["collects", "collect", "enjoys", "enjoy", "likes", "plays", "loves", "has", "takes", "play", "like", "love"], ["dinosaur", "dinosaurs", "fossil", "fossils", "games", "game", "comics", "comic book", "bugs", "bug", "photos", "photo", "stuffed animal", "stuffed animals", "toys", "screen"]],
        praise: "Ah, I know that camper! Well said!", nudge: "Say more! Use the word who in your sentence.", model: "I am looking for a boy who collects fossils." },
      { npc: "Nice! And what about you? What kind of friends do you enjoy being with?", chips: ["friends who...", "together"],
        keys: [["who"], ["friends", "friend", "people", "kids", "person"], ["enjoy", "like", "love", "play", "collect", "compete", "take", "talk", "share"], ["together", "games", "game", "photos", "play", "fun", "dinosaurs", "with", "comic"]],
        praise: "Perfect! The treasure room is yours!", nudge: "Tell me more about your friends. Who are they?", model: "I like friends who enjoy games." }
    ]
  },
  {
    id: 4, name: "The Science of Fun", vi: "Đường Trượt Vật Lý Siêu Tốc", grammar: "The more..., the more... / which",
    c1: "#07102a", c2: "#12385a", accent: "#41ffa8", accent2: "#ffe14d", layers: ["#123a63", "#1b4f7c", "#2a6aa0"],
    env: "speed", obs: ["🧱", "🌀", "🚧"], boss: "Engineer Zed", bossEmoji: "🛹", pitch: 0.9,
    badge: "🛹 Physics Pro", scene: "Hoverboard ramps, gravity loops and launch pads",
    vocab: ["back-ward", "bal-ance", "fall o-ver", "force", "for-ward", "hap-pen", "pull", "push", "skat-er", "spin", "a-way from", "di-rec-tion", "grav-i-ty", "lean", "to-ward"],
    phrases: ["The more you push forward, the faster you spin!", "Gravity is a force which pulls us down!", "The more you lean, the harder you fall!"],
    boss_turns: [
      { npc: "My hoverboard keeps falling over in the curve! What force pulls it down?", chips: ["gravity", "which", "pulls"],
        keys: [["gravity", "force"], ["which", "that"], ["pulls", "pull", "pulling", "down", "pulled"], ["us", "it", "board", "skater", "everything", "things", "earth"]],
        praise: "Yes, gravity! You know your physics.", nudge: "Almost! Say a full sentence about gravity and the word which.", model: "Gravity is a force which pulls us down." },
      { npc: "How can the skater keep balance in the curve? Explain it with the more, the more!", chips: ["the more...", "the more..."],
        keys: [["the more"], ["more", "faster", "slower", "harder", "easier", "less"], ["lean", "push", "spin", "pull", "speed", "balance", "fall", "force", "slow"], ["forward", "backward", "toward", "away from", "direction", "faster", "slower", "less", "easier", "harder", "balance", "fall over"]],
        praise: "Brilliant! The finish ramp is open!", nudge: "Try again! Start with: The more you...", model: "The more you lean, the faster you turn." }
    ]
  },
  {
    id: 5, name: "Extreme Weather", vi: "Đường Chạy Tâm Bão", grammar: "be going to / zero conditional",
    c1: "#10121c", c2: "#2a2f45", accent: "#ffd84a", accent2: "#6ea8ff", layers: ["#242a3c", "#333b55", "#49536f"],
    env: "rain", obs: ["⚡", "🪵", "🌊"], boss: "Commander Gale", bossEmoji: "🌪️", pitch: 0.8,
    badge: "🌪️ Storm Chaser", scene: "Racing a tornado, dodging lightning and flying debris",
    vocab: ["bliz-zard", "drought", "e-vac-u-ate", "flood", "hur-ri-cane", "light-ning", "sand-storm", "speed", "storm", "thun-der", "tor-na-do", "e-mer-gen-cy", "flash-light", "plan", "shel-ter", "sup-plies"],
    phrases: ["If a tornado happens, we go to the shelter!", "We are going to bring flashlights and supplies!", "If lightning strikes, we stay inside!"],
    boss_turns: [
      { npc: "The storm is changing direction! What happens if a tornado comes?", chips: ["If...", "we go to the shelter"],
        keys: [["if", "when"], ["tornado", "storm", "hurricane", "flood", "lightning", "blizzard"], ["go", "shelter", "evacuate", "hide", "run", "stay", "move"], ["shelter", "basement", "safe", "home", "inside", "hide", "cellar", "bunker"]],
        praise: "Correct! Safety first. Well done!", nudge: "Say it like this: If a tornado comes, we...", model: "If a tornado comes, we go to the shelter." },
      { npc: "Good. What are you going to bring with you?", chips: ["going to", "flashlight", "supplies"],
        keys: [["going to", "gonna"], ["bring", "take", "pack", "carry", "get"], ["flashlight", "flashlights", "supplies", "water", "food", "radio", "batteries", "plan"], ["we", "i", "with", "and", "some", "shelter"]],
        praise: "Great plan! The shelter door is opening!", nudge: "What are you going to bring? Tell me a full sentence.", model: "We are going to bring flashlights and supplies." }
    ]
  },
  {
    id: 6, name: "Copycat Animals", vi: "Đường Chạy Rừng Rậm Ngụy Trang", grammar: "as... as / tag questions",
    c1: "#041a0c", c2: "#14452a", accent: "#7bff6a", accent2: "#ffea00", layers: ["#0e3a20", "#175230", "#226b3f"],
    env: "leaves", obs: ["🍃", "🪵", "🐍"], boss: "Dr. Fern", bossEmoji: "🦎", pitch: 1.2,
    badge: "🦎 Jungle Detective", scene: "Jungle obstacles disguised as leaves, sticks and snakes",
    vocab: ["cam-ou-flage", "cop-y", "hunt", "in-sect", "poi-son-ous", "pred-a-tor", "prey", "spe-cies", "spot", "stripe", "at-tack", "de-fend", "es-cape", "hide"],
    phrases: ["This insect is as green as a leaf!", "That snake is poisonous, isn't it?", "The predator is as quiet as a shadow!"],
    boss_turns: [
      { npc: "Look! Something is hiding in the leaves. It's an insect, isn't it? Describe it!", chips: ["as... as", "green"],
        keys: [["as"], ["green", "brown", "big", "small", "quiet", "fast", "tall", "thin", "long", "yellow", "red", "dangerous", "poisonous"], ["leaf", "stick", "tree", "snake", "branch", "stripe", "stripes", "tiger", "grass", "bark", "stone"], ["insect", "it", "this", "yes", "is", "its", "looks"]],
        praise: "Sharp eyes! You spotted it. Well done!", nudge: "Tell me more! Try: It is as green as a leaf.", model: "It is as green as a leaf." },
      { npc: "Be careful. That frog looks bright. Ask me a question with a tag, like isn't it?", chips: ["...isn't it?", "poisonous"],
        keys: [["isnt it", "doesnt it", "arent they", "dont they", "wasnt it", "isnt he", "isnt she", "right"], ["poisonous", "predator", "dangerous", "frog", "snake", "insect", "camouflage", "hide", "hunt", "prey"], ["is", "it", "that", "this", "they", "are"], ["a", "the", "very", "so"]],
        praise: "Excellent question! The jungle path is clear.", nudge: "Close! Add a tag at the end, like: it is poisonous, isn't it?", model: "That frog is poisonous, isn't it?" }
    ]
  },
  {
    id: 7, name: "Music in Our World", vi: "Đường Chạy Nhịp Điệu Âm Thanh", grammar: "Present perfect ever/never / comparative adverbs",
    c1: "#1a0630", c2: "#3a0a52", accent: "#ff4fd8", accent2: "#3cf0ff", layers: ["#3a1060", "#4e1a7e", "#6a2aa0"],
    env: "notes", obs: ["🥁", "🎸", "🎷"], boss: "Judge Melody", bossEmoji: "🎤", pitch: 1.1,
    badge: "🎵 Rock Star", scene: "Beat-bouncing pads, sound waves and stage lasers",
    vocab: ["band", "beat", "con-cert", "drum", "flute", "gui-tar", "lead sing-er", "pi-an-o", "prac-tice", "sax-o-phone", "vi-o-lin", "clas-si-cal", "hip hop", "jazz", "pop", "rock"],
    phrases: ["Have you ever played the guitar in a band?", "The drummer played faster than the pianist!", "I have never played the saxophone!"],
    boss_turns: [
      { npc: "Welcome to the concert! Have you ever played a musical instrument?", chips: ["Have you ever...", "I have never..."],
        keys: [["have", "ive", "never", "ever", "havent"], ["played", "play", "tried", "never", "ever"], ["guitar", "piano", "drum", "drums", "flute", "violin", "saxophone", "instrument", "music", "nothing"], ["i", "yes", "no", "never", "ive"]],
        praise: "Awesome! You sound like a real musician.", nudge: "Tell me more! Say: I have played... or I have never played...", model: "I have never played the saxophone." },
      { npc: "How did the band play today? Compare the drummer and the singer!", chips: ["faster than", "more loudly"],
        keys: [["than"], ["faster", "louder", "better", "more loudly", "more quietly", "more carefully", "more beautifully", "slower", "harder", "softer", "higher", "more"], ["drummer", "singer", "guitarist", "pianist", "band", "lead singer", "drum", "guitar", "piano", "violin"], ["played", "sang", "sings", "plays", "performed", "play"]],
        praise: "Bravo! Five stars! The stage is yours!", nudge: "Compare them! Try: The drummer played faster than the singer.", model: "The drummer played faster than the singer." }
    ]
  },
  {
    id: 8, name: "Life Out There", vi: "Đường Chạy Dải Ngân Hà", grammar: "may / might / indefinite pronouns",
    c1: "#02020f", c2: "#140a3a", accent: "#9d7bff", accent2: "#00ffd0", layers: ["#1a1250", "#271a70", "#3a2896"],
    env: "stars", obs: ["☄️", "🕳️", "🛰️"], boss: "Station Chief Nova", bossEmoji: "👽", pitch: 1.3,
    badge: "🚀 Galaxy Explorer", scene: "Asteroid fields, comets, black holes and zero gravity",
    vocab: ["com-et", "ex-tra-ter-res-tri-al", "gal-ax-y", "jour-ney", "or-bit", "plan-et", "search", "so-lar sys-tem", "space", "the u-ni-verse", "as-tro-naut", "com-mu-ni-cate", "rock-et", "space-craft", "space sta-tion"],
    phrases: ["There might be someone living on that planet!", "Nothing can stop our spacecraft in this galaxy!", "Someone might be calling us from space!"],
    boss_turns: [
      { npc: "Commander! We got a strange signal from Planet X. Who or what is out there?", chips: ["might / may", "someone", "anything"],
        keys: [["might", "may", "could"], ["someone", "anyone", "something", "anything", "nothing", "everyone", "everything", "somebody", "nobody", "anybody"], ["live", "living", "alien", "aliens", "life", "there", "planet", "extraterrestrial"], ["be", "is", "are", "there", "on", "out"]],
        praise: "Interesting theory! I agree, explorer.", nudge: "Tell me more. Say: There might be someone...", model: "There might be someone living on that planet." },
      { npc: "Interesting. What should our spacecraft do next?", chips: ["may", "nothing", "everywhere"],
        keys: [["may", "might", "can", "could", "should", "will", "must"], ["search", "explore", "go", "fly", "travel", "communicate", "land", "orbit", "send", "check", "look"], ["planet", "galaxy", "space", "signal", "everywhere", "universe", "orbit", "comet", "station", "solar system"], ["we", "our", "the", "to", "it"]],
        praise: "Great decision! Hyperdrive engaged. You did it!", nudge: "Give me a full sentence. What may we find in space?", model: "We may find something in the galaxy." }
    ]
  }
];
if (typeof window !== "undefined") window.UNITS = UNITS;
if (typeof module !== "undefined") module.exports = { UNITS };
