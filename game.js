/* The Explorer's Dash — engine: Canvas 2D, voice control, 3-phase run per unit. */
(function () {
  'use strict';
  const S = window.Scoring, UNITS = window.UNITS;
  const $ = id => document.getElementById(id);
  const cv = $('cv'), ctx = cv.getContext('2d');
  const W = 960, H = 540, GROUND = 410, PX = 210;
  let scale = 1, ox = 0, oy = 0;
  const COARSE = matchMedia('(pointer:coarse)').matches;
  const LOW = COARSE && Math.min(screen.width, screen.height) < 600; // phones: skip costly glow, fewer particles
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, LOW ? 2 : 3);
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    scale = Math.min(cv.width / W, cv.height / H);
    ox = (cv.width - W * scale) / 2; oy = (cv.height - H * scale) / 2;
  }
  addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200)); resize();

  /* ---------- save data ---------- */
  const KEY = 'explorers-dash.v1';
  const SKINS = [
    { id: 'runner', name: 'Explorer', cost: 0, c: '#00f0ff' },
    { id: 'astronaut', name: 'Astronaut', cost: 500, c: '#ffffff' },
    { id: 'diver', name: 'Tech Diver', cost: 1000, c: '#27c3ff' },
    { id: 'jungle', name: 'Jungle Explorer', cost: 1500, c: '#7bff6a' },
    { id: 'jet', name: 'Jet Racer', cost: 2000, c: '#ff6a3d' }
  ];
  let save = { coins: 0, skin: 'runner', owned: ['runner'], badges: {}, sens: 1.2, speed: 'normal', aiKey: '' };
  try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* ignore */ }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } };
  const skin = () => SKINS.find(s => s.id === save.skin) || SKINS[0];

  /* ---------- audio: mic level + TTS ---------- */
  let analyser = null, freq = null, level = 0, micOK = false;
  async function initMic() {
    if (analyser || !navigator.mediaDevices) return;
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      analyser = ac.createAnalyser(); analyser.fftSize = 64;
      ac.createMediaStreamSource(st).connect(analyser);
      freq = new Uint8Array(analyser.frequencyBinCount); micOK = true;
    } catch (e) { micOK = false; }
  }
  function sampleLevel(dt) {
    let tg = 0;
    if (analyser) { analyser.getByteFrequencyData(freq); let s = 0; for (const v of freq) s += v; tg = Math.min(1, s / freq.length / 110 * save.sens); }
    level += (tg - level) * Math.min(1, dt * 12);
  }
  let voice = null;
  function pickVoice() {
    if (voice || !window.speechSynthesis) return voice;
    const vs = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
    voice = vs.find(v => /en-US/i.test(v.lang) && /Google|Natural|Aria|Jenny|Samantha/i.test(v.name)) || vs.find(v => /en-US/i.test(v.lang)) || vs[0] || null;
    return voice;
  }
  if (window.speechSynthesis) speechSynthesis.onvoiceschanged = pickVoice;
  function speak(text, o = {}) {
    const cb = o.cb;
    if (!window.speechSynthesis) { setTimeout(() => cb && cb(), Math.min(3500, text.length * 55)); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; u.rate = o.rate || 0.92; u.pitch = o.pitch || 1;
    const v = pickVoice(); if (v) u.voice = v;
    if (G) G.muted = true;
    let done = false;
    const fin = () => { if (done) return; done = true; setTimeout(() => { if (G) G.muted = false; }, 350); cb && cb(); };
    u.onend = fin; u.onerror = fin;
    setTimeout(fin, Math.max(2500, text.length * 130));
    speechSynthesis.speak(u);
  }

  /* ---------- speech recognition ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, recWanted = false, minIdx = 0, lastLen = 0;
  function startRec() {
    recWanted = true;
    if (!SR || rec) return;
    rec = new SR(); rec.lang = 'en-US'; rec.interimResults = true; rec.continuous = true; rec.maxAlternatives = 3;
    minIdx = 0; lastLen = 0;
    rec.onresult = e => {
      lastLen = e.results.length;
      const i = e.results.length - 1;
      if (i < minIdx) return;
      const r = e.results[i];
      feed(Array.from(r).map(a => ({ text: a.transcript, conf: a.confidence })), r.isFinal);
    };
    rec.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { recWanted = false; warn('Microphone blocked. Allow it in the address bar, or use Developer mode to test with the keyboard.'); } };
    rec.onend = () => { rec = null; if (recWanted) setTimeout(startRec, 200); };
    try { rec.start(); } catch (e) { rec = null; }
  }
  function stopRec() { recWanted = false; if (rec) { try { rec.abort(); } catch (e) { /* ignore */ } } }
  const markTarget = () => { minIdx = lastLen; };
  function warn(msg) { const w = $('warn'); w.textContent = msg; w.classList.remove('hidden'); }

  /* ---------- run state ---------- */
  let G = null, dev = false, last = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function genBG() { return [0, 1, 2].map(() => ({ ph: rnd(0, 99), f1: rnd(0.004, 0.008), f2: rnd(0.011, 0.02), amp: rnd(30, 60) })); }

  function newRun(ui, phase) {
    const u = UNITS[ui];
    G = {
      u, ui, phase: 0, t: 0, rt: 0, scroll: 0, v: 160, ts: 1, slowT: 0, score: 0, streak: 0, energy: 3,
      shake: 0, parts: [], amb: [], trail: [], bg: genBG(), act: null, flash: 0, introT: 0,
      listening: false, muted: false, fast: save.speed === 'fast', stats: [], gems: [], talking: false, done: false,
      vocab: Object.fromEntries(u.vocab.map(s => [S.sylWord(s), s]))
    };
    $('menu').classList.add('hidden'); $('summary').classList.add('hidden');
    $('hud').classList.remove('hidden'); $('devbar').classList.toggle('hidden', !dev);
    $('hUnit').textContent = `Unit ${u.id} · ${u.name}`;
    setPhase(phase || 1);
  }

  const PHASE_INFO = {
    1: ['PHASE 1 · PRONUNCIATION SPRINT', 'Say the word on each obstacle before you reach it!', 'Phase 1 · Dash'],
    2: ['PHASE 2 · RHYTHM DASH', 'Read the whole phrase to boost away from the danger!', 'Phase 2 · Rhythm'],
    3: ['PHASE 3 · GUARDIAN CHECKPOINT', 'Listen and answer in your own words!', 'Phase 3 · Boss']
  };
  function setPhase(n) {
    G.phase = n; G.listening = false; G.act = null;
    $('hPhase').textContent = PHASE_INFO[n][2];
    $('coach').classList.add('hidden'); $('boss').classList.add('hidden');
    const intro = document.createElement('div'); intro.id = 'intro';
    intro.innerHTML = `<h2>${PHASE_INFO[n][0]}</h2><p>${PHASE_INFO[n][1]}</p>`;
    document.body.appendChild(intro); setTimeout(() => intro.remove(), 2500);
    G.introT = 2.3;
    if (n === 1) G.p1 = { queue: shuffle(G.u.vocab).slice(0, 8), i: 0, ob: null, gapT: 0.5 };
    if (n === 2) G.p2 = { i: 0, tl: 0, hits: [], gap: 60, boost: 0, wait: 0, fin: false, started: false };
    if (n === 3) G.p3 = { turn: 0, tries: 0, state: 'wait', gate: 0, boss: 0, lastSay: '', lastT: 0, started: false };
    markTarget(); startRec();
  }
  function endPhase() {
    if (G.phase < 3) setPhase(G.phase + 1);
    else finishRun();
  }

  /* ---------- helpers: popups, slowmo, particles ---------- */
  function pop(text, color) {
    const d = document.createElement('div'); d.className = 'pop'; d.textContent = text; d.style.color = color || '#fff';
    $('banner').appendChild(d); setTimeout(() => d.remove(), 1000);
  }
  function addScore(base) { const m = S.comboMultiplier(G.streak); G.score += base * m; }
  function slow(sec) { G.slowT = Math.max(G.slowT, sec); }
  function emit(x, y, n, color, spd, g = 300) {
    for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), s = rnd(0.2, 1) * spd; G.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 0, ml: rnd(0.4, 0.9), c: color, s: rnd(2, 5), g }); }
  }
  function record(word, score, grade, reaction, missed) { G.stats.push({ word, score, grade, reaction, missed }); }
  function coach(word, cb) {
    const syl = G.vocab[word.toLowerCase()] || word;
    const c = $('coach');
    c.querySelector('.big').textContent = S.sylWord(syl).replace(/(^|\s)\S/g, m => m.toUpperCase());
    c.querySelector('.syl').textContent = S.sylDisplay(syl);
    c.classList.remove('hidden');
    speak(S.sylWord(syl), { rate: 0.7, cb: () => { setTimeout(() => { c.classList.add('hidden'); cb && cb(); }, 500); } });
  }

  /* ---------- speech dispatch ---------- */
  function feed(list, final) {
    if (!G || !G.listening || G.muted || G.introT > 0 || paused()) return;
    if (G.phase === 1) p1Speech(list);
    else if (G.phase === 2) p2Speech(list, final);
    else if (G.phase === 3) p3Speech(list, final);
  }

  /* ---------- PHASE 1 ---------- */
  function spawnOb() {
    const p = G.p1, word = S.sylWord(p.queue[p.i]);
    const T = (G.fast ? 3.4 : 4.8) * Math.pow(0.94, p.i);
    const startX = W + 80;
    p.ob = { word, syl: p.queue[p.i], x: startX, v: (startX - PX - 60) / T, st: 'app', type: p.i % 3, spawnT: G.rt, result: null, best: 0, trig: 100, retryT: 0, stumbled: false, fired: false };
    G.listening = true; markTarget();
  }
  function p1Speech(list) {
    const ob = G.p1.ob; if (!ob) return;
    const sc = S.pronScore(list, ob.word), gr = S.grade(sc);
    if (ob.st === 'app') {
      if (gr === 'miss' || sc <= ob.best || ob.fired) return;
      const first = !ob.result; ob.best = sc;
      const res = ob.stumbled ? 'good' : gr; // retried words never earn PERFECT
      if (res !== ob.result) { ob.result = res; if (first) ob.reaction = G.rt - ob.spawnT; pop(res === 'perfect' ? 'PERFECT!' : 'GOOD!', res === 'perfect' ? '#ffe14d' : '#7bff6a'); }
    } else if (ob.st === 'blocked' && gr !== 'miss') {
      ob.result = 'good'; ob.best = sc; ob.st = 'app'; ob.v = 120; ob.trig = 100; ob.stumbled = true;
      pop('GOOD!', '#7bff6a');
    }
  }
  function stumble(ob) {
    ob.st = 'blocked'; ob.stumbled = true; ob.x = PX + 75; ob.retryT = 0;
    G.energy = Math.max(0, G.energy - 1); G.streak = 0; G.shake = 0.5; G.shield = 1;
    emit(PX + 20, GROUND - 30, 24, '#6ea8ff', 260);
    pop('SHIELD!', '#6ea8ff'); slow(2.4); G.listening = false;
    record(ob.word, Math.max(10, ob.best), 'miss', null, true);
    coach(ob.word, () => { if (G && G.p1 && G.p1.ob === ob) { ob.retryT = 7; G.listening = true; markTarget(); } });
  }
  function startAct(res) {
    G.act = { k: res === 'perfect' ? 'dash' : 'jump', t: 0, dur: 0.9 };
    const ob = G.p1.ob;
    if (res === 'perfect') { G.streak++; addScore(100); G.flash = 0.3; }
    else { if (!ob.stumbled) G.streak++; addScore(ob.stumbled ? 20 : 60); }
    if (!ob.stumbled) record(ob.word, ob.best, res, ob.reaction, false);
    if (G.streak > 0 && G.streak % 3 === 0 && G.energy < 3) G.energy++;
    const m = S.comboMultiplier(G.streak); if (m > 1 && G.streak > 0 && [3, 6, 10].includes(G.streak)) pop('COMBO x' + m, '#ff4fd8');
    ob.fired = true;
  }
  function updP1(dt, rdt) {
    const p = G.p1;
    if (!p.ob) {
      G.v += (150 + p.i * 8 - G.v) * Math.min(1, dt * 2);
      if (p.i >= p.queue.length) { if (!G.act) endPhase(); return; }
      p.gapT -= dt; if (p.gapT <= 0) spawnOb();
      return;
    }
    const ob = p.ob; G.listening = ob.st !== 'dead';
    if (ob.st === 'app' || ob.st === 'pass') {
      ob.x -= ob.v * dt; G.v += (ob.v - G.v) * Math.min(1, dt * 3);
      const d = ob.x - PX;
      if (ob.st === 'app') {
        if (ob.result && !G.act && d <= ob.trig) startAct(ob.result);
        if (ob.result === 'perfect' && d < 48 && G.act && G.act.k === 'dash') { emit(ob.x, GROUND - 30, 40, G.u.accent, 380); G.shake = 0.3; p.i++; p.ob = null; p.gapT = 0.7; return; }
        if (ob.fired) ob.st = 'pass';
        else if (!ob.result && d <= 70 && !ob.stumbled) stumble(ob);
      }
      if (ob.st === 'pass' && ob.x < PX - 80) { p.i++; p.ob = null; p.gapT = 0.6; }
    } else if (ob.st === 'blocked') {
      G.v += (0 - G.v) * Math.min(1, dt * 4);
      if (ob.retryT > 0) {
        ob.retryT -= rdt;
        if (ob.retryT <= 0) { // anti-frustration: smash through after the retry window
          emit(ob.x, GROUND - 30, 40, '#6ea8ff', 380); G.shake = 0.3; pop('SHIELD BREAK!', '#6ea8ff'); p.i++; p.ob = null; p.gapT = 0.8;
        }
      }
    }
  }

  /* ---------- PHASE 2 ---------- */
  function startPhrase() {
    const p = G.p2, ph = G.u.phrases[p.i];
    p.tl = G.fast ? 8 : 11; p.hits = S.clean(ph).map(() => false); p.started = true; p.wait = 0; G.listening = true; markTarget();
  }
  function p2Speech(list, final) {
    const p = G.p2; if (!p.started || p.wait > 0) return;
    const ph = G.u.phrases[p.i];
    let best = null;
    for (const c of list) { const r = S.phraseProgress(ph, c.text); if (!best || r.matched > best.matched) best = r; }
    if (!best) return;
    best.hits.forEach((h, i) => {
      if (h && !p.hits[i]) { p.hits[i] = true; p.boost = 1; p.gap = Math.min(100, p.gap + 8); addScore(25); emit(PX + 40, GROUND - 40, 12, G.u.accent2, 240, 0); G.gems.push({ x: W - 100, y: rnd(GROUND - 140, GROUND - 40) }); }
    });
    if (best.matched === best.total || (final && best.ratio >= S.PHRASE_PASS)) completePhrase();
  }
  function completePhrase() {
    const p = G.p2; p.wait = 1.1; G.listening = false;
    G.streak++; addScore(120); p.boost = 1.8; p.gap = Math.min(100, p.gap + 20); G.flash = 0.25;
    S.clean(G.u.phrases[p.i]).forEach(() => { G.stats.push({ word: '', score: 90, grade: 'perfect', reaction: null, missed: false, phrase: true }); });
    pop('NITRO BOOST!', '#00f0ff');
    const m = S.comboMultiplier(G.streak); if ([3, 6, 10].includes(G.streak)) pop('COMBO x' + m, '#ff4fd8');
  }
  function failPhrase() {
    const p = G.p2, words = G.u.phrases[p.i].split(/\s+/).map(w => w.replace(/[^A-Za-z']/g, ''));
    G.streak = 0; G.energy = Math.max(0, G.energy - 1); p.gap = Math.max(12, p.gap - 15); G.listening = false; slow(2.4); p.wait = 99;
    const miss = words.filter((w, i) => !p.hits[i] && w.length > 3).map(w => w.toLowerCase());
    const w = miss[0] || words[words.length - 1];
    miss.slice(0, 2).forEach(m => record(m, 35, 'miss', null, true));
    pop('KEEP GOING!', '#6ea8ff');
    coach(w, () => { if (G && G.p2 === p) p.wait = 0.4; });
    p.failed = true;
  }
  function updP2(dt, rdt) {
    const p = G.p2;
    G.v += (360 + (p.boost > 0 ? 220 : 0) - G.v) * Math.min(1, dt * 3);
    if (p.boost > 0) p.boost -= rdt;
    if (!p.started && !p.fin) { p.wait -= 0; startPhrase(); return; }
    p.gap = Math.max(0, p.gap - (G.fast ? 3.2 : 2.4) * dt);
    if (p.gap <= 0) { p.gap = 35; G.energy = Math.max(0, G.energy - 1); G.shake = 0.6; G.shield = 1; pop('SHIELD!', '#6ea8ff'); emit(PX, GROUND - 30, 24, '#6ea8ff', 260); }
    if (p.wait > 0 && p.wait < 90) {
      p.wait -= rdt;
      if (p.wait <= 0) { p.i++; p.failed = false; if (p.i >= G.u.phrases.length) { p.fin = true; p.started = false; endPhase(); } else startPhrase(); }
    } else if (p.wait >= 90) { /* coach showing */ }
    else if (p.wait <= 0 && G.listening) { p.tl -= rdt; if (p.tl <= 0) failPhrase(); }
    else if (p.wait <= 0 && !G.listening && p.failed) { p.failed = false; p.started = false; if (p.i + 1 >= G.u.phrases.length) { p.i++; endPhase(); } else { p.i++; startPhrase(); } }
  }

  /* ---------- PHASE 3 ---------- */
  function bossSay(text, cb) {
    G.talking = true; $('sub').innerHTML = `<b>${G.u.boss}:</b> ${text}`;
    speak(text, { pitch: G.u.pitch, rate: 0.9, cb: () => { if (!G) return; G.talking = false; cb && cb(); } });
  }
  function startTurn() {
    const p = G.p3, t = G.u.boss_turns[p.turn];
    p.state = 'npc'; p.tries = 0; G.listening = false;
    $('chips').innerHTML = t.chips.map(c => `<span>${c}</span>`).join('');
    bossSay(t.npc, () => { p.state = 'listen'; p.lastSay = ''; G.listening = true; markTarget(); });
  }
  function p3Speech(list, final) {
    const p = G.p3; if (p.state !== 'listen') return;
    p.lastSay = list.map(c => c.text).sort((a, b) => b.length - a.length)[0] || ''; p.lastT = G.rt;
    if (final) evalTurn(p.lastSay);
  }
  async function aiEval(turn, said) {
    const key = save.aiKey; if (!key) return null;
    try {
      const ctl = new AbortController(); setTimeout(() => ctl.abort(), 6000);
      const prompt = `You are ${G.u.boss}, a friendly NPC talking to a 10-year-old English learner. You asked: "${turn.npc}". Target grammar: ${G.u.grammar}. The child said: "${said}". Reply with JSON only: {"pass":boolean,"reply":"one short spoken sentence, max 20 words. If pass is false, ask an open-ended follow-up that helps the child say more."}. Pass if the answer is on topic and a reasonable English sentence.`;
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent', {
        method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json' } })
      });
      const j = await r.json();
      const o = JSON.parse(j.candidates[0].content.parts[0].text);
      return typeof o.pass === 'boolean' && o.reply ? o : null;
    } catch (e) { return null; }
  }
  async function evalTurn(said) {
    const p = G.p3; if (p.state !== 'listen') return;
    p.state = 'eval'; G.listening = false;
    const t = G.u.boss_turns[p.turn], off = S.dialogueScore(said, t);
    const ai = await aiEval(t, said);
    if (!G || G.p3 !== p) return;
    const pass = ai ? ai.pass : off.pass;
    if (pass) { G.streak++; addScore(150); pop('GREAT!', '#7bff6a'); bossSay(ai ? ai.reply : t.praise, nextTurn); }
    else {
      p.tries++; G.streak = 0;
      if (p.tries >= 2) { pop('LET ME HELP', '#6ea8ff'); bossSay(`Let me help you. You can say: ${t.model}`, nextTurn); }
      else bossSay(ai ? ai.reply : t.nudge, () => { p.state = 'listen'; p.lastSay = ''; G.listening = true; markTarget(); });
    }
  }
  function nextTurn() {
    const p = G.p3; p.turn++;
    if (p.turn >= G.u.boss_turns.length) { p.state = 'open'; $('chips').innerHTML = ''; $('sub').innerHTML = `<b>${G.u.boss}:</b> The gate is open! Badge: ${G.u.badge}`; G.flash = 0.6; emit(780, 300, 60, G.u.accent, 420, 120); setTimeout(() => G && G.p3 === p && finishRun(), 2600); }
    else startTurn();
  }
  function updP3(dt, rdt) {
    const p = G.p3;
    G.v += (30 - G.v) * Math.min(1, dt * 2);
    p.boss = Math.min(1, p.boss + rdt * 0.8);
    if (!p.started && p.boss >= 1) { p.started = true; $('boss').classList.remove('hidden'); startTurn(); }
    if (p.state === 'open') p.gate = Math.min(1, p.gate + rdt * 0.6);
    if (p.state === 'listen' && p.lastSay && G.rt - p.lastT > 2.2) evalTurn(p.lastSay);
  }

  /* ---------- finish + summary ---------- */
  function finishRun() {
    if (!G || G.done) return; G.done = true; document.body.classList.remove('playing'); G.listening = false; stopRec();
    G.score += 300; save.coins += G.score; save.badges[G.u.id] = true; persist();
    $('hud').classList.add('hidden'); $('boss').classList.add('hidden'); $('devbar').classList.add('hidden'); $('coach').classList.add('hidden');
    const p1 = G.stats.filter(s => !s.phrase), phr = G.stats.filter(s => s.phrase).length;
    const sm = S.summarize(p1);
    const perfectWords = sm.perfect + phr;
    const el = $('summary');
    el.innerHTML = `<h1>${G.u.badge}<small>UNIT ${G.u.id} COMPLETE · ${G.u.name}</small></h1>
      <div><span class="stat"><b>${perfectWords}</b>words said perfectly</span>
      <span class="stat"><b>${sm.avgReaction ? sm.avgReaction.toFixed(1) + 's' : '–'}</b>average reaction per word</span>
      <span class="stat"><b>${G.score}</b>points (banked as coins)</span></div>
      <h3>${sm.weak.length ? 'Words to practise — tap to listen' : 'No tricky words — amazing!'}</h3>
      <div class="weak">${sm.weak.map(w => `<button data-w="${w.word}">🔊 ${S.sylDisplay(G.vocab[w.word] || w.word)}<small>${w.score}%</small></button>`).join('')}</div>
      <div class="row"><button class="pri" id="again">↻ Play again</button>
      ${G.ui < 7 ? '<button class="pri" id="nextU">Next unit ▶</button>' : ''}<button id="toMenu">Menu</button></div>`;
    el.classList.remove('hidden');
    const ui = G.ui;
    el.querySelectorAll('[data-w]').forEach(b => b.onclick = () => speak(b.dataset.w, { rate: 0.75 }));
    $('again').onclick = () => start(ui); if ($('nextU')) $('nextU').onclick = () => start(ui + 1); $('toMenu').onclick = toMenu;
    G.phase = 4;
  }

  /* ---------- update ---------- */
  function update(rdt) {
    G.rt += rdt;
    const want = G.slowT > 0 ? 0.3 : 1; G.slowT = Math.max(0, G.slowT - rdt);
    G.ts += (want - G.ts) * Math.min(1, rdt * 6);
    const dt = rdt * G.ts;
    G.t += dt; G.scroll += G.v * dt; G.shake = Math.max(0, G.shake - rdt); G.flash = Math.max(0, G.flash - rdt); G.shield = Math.max(0, (G.shield || 0) - rdt);
    if (G.introT > 0) { G.introT -= rdt; G.v += (150 - G.v) * Math.min(1, dt * 2); }
    else if (G.phase === 1) updP1(dt, rdt);
    else if (G.phase === 2) updP2(dt, rdt);
    else if (G.phase === 3) updP3(dt, rdt);
    if (G.act) { G.act.t += dt; if (G.act.t >= G.act.dur) G.act = null; }
    // trail
    const m = S.comboMultiplier(G.streak);
    if (m >= 3) { G.trail.push({ x: PX, y: playerY(), h: (G.t * 300) % 360 }); }
    G.trail.forEach(t => t.x -= G.v * dt); G.trail = G.trail.filter(t => t.x > PX - 260);
    // particles
    G.parts.forEach(q => { q.l += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.g * dt; }); G.parts = G.parts.filter(q => q.l < q.ml);
    // gems
    G.gems.forEach(g => { g.x += (PX - g.x) * Math.min(1, rdt * 5); }); G.gems = G.gems.filter(g => Math.abs(g.x - PX) > 14);
    // ambient
    while (G.amb.length < (LOW ? 24 : 46)) G.amb.push({ x: rnd(0, W), y: rnd(0, H), s: rnd(1, 4), z: rnd(0.3, 1) });
    G.amb.forEach(a => ambMove(a, dt));
    if (G.u.env === 'rain' && Math.random() < rdt * 0.35) G.flash = 0.18;
    sampleLevel(rdt);
    // hud
    $('hScore').textContent = G.score; $('hEnergy').textContent = '⚡'.repeat(G.energy) + '·'.repeat(3 - G.energy);
    $('combo').textContent = m > 1 ? `COMBO x${m}` : '';
    $('mic').firstChild.style.width = Math.round(level * 100) + '%';
    if (G.phase === 3) { const bars = $('wave').children; for (let i = 0; i < bars.length; i++) bars[i].style.height = (4 + (G.listening ? level : 0) * 30 * (0.4 + 0.6 * Math.abs(Math.sin(G.rt * 8 + i)))) + 'px'; }
  }
  function ambMove(a, dt) {
    const k = G.u.env, sp = G.v * a.z;
    if (k === 'bubbles') { a.y -= 30 * a.z * dt; a.x -= sp * 0.3 * dt; }
    else if (k === 'rain') { a.y += 600 * a.z * dt; a.x -= sp * 0.4 * dt; }
    else if (k === 'stars') { a.x -= sp * 0.5 * dt; }
    else if (k === 'speed') { a.x -= sp * 1.6 * dt; }
    else if (k === 'sparks') { a.y -= 60 * a.z * dt; a.x -= sp * 0.5 * dt; }
    else if (k === 'leaves') { a.y += 40 * a.z * dt; a.x -= sp * 0.6 * dt; }
    else if (k === 'notes') { a.y -= 25 * a.z * dt; a.x -= sp * 0.35 * dt; }
    else { a.x -= sp * 0.3 * dt; a.y += Math.sin(G.t * 2 + a.s) * 12 * dt; }
    if (a.x < -20) a.x = W + 20; if (a.y < -20) a.y = H; if (a.y > H + 20) a.y = -20;
  }
  const playerY = () => {
    let y = GROUND - 22;
    if (G && G.act) { const u = G.act.t / G.act.dur; y -= (G.act.k === 'dash' ? 150 : 135) * 4 * u * (1 - u); }
    return y;
  };

  /* ---------- drawing ---------- */
  function glow(c, b) { if (LOW) return; ctx.shadowColor = c; ctx.shadowBlur = b; }
  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#05060f'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    if (G.shake > 0) ctx.translate(rnd(-1, 1) * G.shake * 14, rnd(-1, 1) * G.shake * 14);
    const u = G.u;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, u.c1); g.addColorStop(1, u.c2);
    ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, H + 40);
    // sun / planet glow
    ctx.fillStyle = u.accent + '22'; ctx.beginPath(); ctx.arc(720, 140, 90 + level * 30, 0, 7); ctx.fill();
    // ambient
    drawAmb();
    // parallax layers
    for (let l = 0; l < 3; l++) {
      const b = G.bg[l], off = G.scroll * (0.08 + l * 0.18), base = 300 + l * 42;
      ctx.fillStyle = u.layers[l]; ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 16) ctx.lineTo(x, base - (Math.sin((x + off) * b.f1 + b.ph) + Math.sin((x + off) * b.f2 * 2 + b.ph) * 0.6) * b.amp - (l === 2 ? level * 14 : 0));
      ctx.lineTo(W, H); ctx.fill();
    }
    // ground
    const gg = ctx.createLinearGradient(0, GROUND, 0, H); gg.addColorStop(0, '#0b1330'); gg.addColorStop(1, '#03040a');
    ctx.fillStyle = gg; ctx.fillRect(0, GROUND, W, H - GROUND);
    ctx.strokeStyle = u.accent; glow(u.accent, 14); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, GROUND); ctx.lineTo(W, GROUND); ctx.stroke(); glow('transparent', 0);
    ctx.strokeStyle = u.accent + '44'; ctx.lineWidth = 1;
    for (let x = -((G.scroll * 1) % 60); x < W; x += 60) { ctx.beginPath(); ctx.moveTo(x, GROUND); ctx.lineTo(x - 40, H); ctx.stroke(); }
    // audio-reactive wave columns
    const n = 32;
    for (let i = 0; i < n; i++) {
      const f = freq ? freq[i % freq.length] / 255 : 0, idle = 0.06 + 0.04 * Math.sin(G.rt * 3 + i * 0.7);
      const h = (idle + f * save.sens) * 70;
      ctx.fillStyle = (i % 2 ? u.accent : u.accent2) + '99'; ctx.fillRect(i * (W / n) + 3, H - h, W / n - 6, h);
    }
    // lightning flash
    if (G.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(0.5, G.flash)})`; ctx.fillRect(0, 0, W, H); }
    // phase content
    if (G.phase === 1 && G.p1) drawP1();
    if (G.phase === 2 && G.p2) drawP2();
    if (G.phase === 3 && G.p3) drawP3();
    drawPlayer();
    // particles
    G.parts.forEach(q => { ctx.globalAlpha = 1 - q.l / q.ml; ctx.fillStyle = q.c; glow(q.c, 8); ctx.fillRect(q.x, q.y, q.s, q.s); }); ctx.globalAlpha = 1; glow('transparent', 0);
    G.gems.forEach(q => { ctx.fillStyle = u.accent2; glow(u.accent2, 12); ctx.beginPath(); ctx.moveTo(q.x, q.y - 9); ctx.lineTo(q.x + 8, q.y); ctx.lineTo(q.x, q.y + 9); ctx.lineTo(q.x - 8, q.y); ctx.fill(); }); glow('transparent', 0);
    if (G.slowT > 0) { ctx.fillStyle = 'rgba(80,140,255,.12)'; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
  }
  function drawAmb() {
    const k = G.u.env, c = G.u.accent;
    G.amb.forEach(a => {
      ctx.globalAlpha = 0.25 + a.z * 0.5; ctx.fillStyle = c; ctx.strokeStyle = c;
      if (k === 'bubbles') { ctx.beginPath(); ctx.arc(a.x, a.y, a.s * 2.5, 0, 7); ctx.stroke(); }
      else if (k === 'rain') { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(a.x + 4, a.y - 18 * a.z); ctx.stroke(); }
      else if (k === 'speed') { ctx.fillRect(a.x, a.y, 30 * a.z + 10, 1.5); }
      else if (k === 'notes') { ctx.font = (10 + a.s * 4) + 'px sans-serif'; ctx.fillText('♪', a.x, a.y); }
      else if (k === 'leaves') { ctx.fillRect(a.x, a.y, a.s * 2, a.s); }
      else ctx.fillRect(a.x, a.y, a.s, a.s);
    });
    ctx.globalAlpha = 1;
  }
  function drawPlayer() {
    const y = playerY(), c = skin().c, u = G.u;
    // rainbow trail
    if (G.trail.length > 1) {
      ctx.lineWidth = 8; ctx.lineCap = 'round';
      for (let i = 1; i < G.trail.length; i++) { const a = G.trail[i - 1], b = G.trail[i]; ctx.strokeStyle = `hsla(${b.h},100%,60%,${i / G.trail.length * 0.7})`; ctx.beginPath(); ctx.moveTo(a.x, a.y + 4); ctx.lineTo(b.x, b.y + 4); ctx.stroke(); }
    }
    // aura (audio reactive)
    const m = S.comboMultiplier(G.streak), r = 38 + level * 70 + (m - 1) * 8;
    const rg = ctx.createRadialGradient(PX, y, 6, PX, y, r); rg.addColorStop(0, (m > 1 ? u.accent2 : c) + '88'); rg.addColorStop(1, 'transparent');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(PX, y, r, 0, 7); ctx.fill();
    if (G.shield > 0) { ctx.strokeStyle = '#6ea8ff'; ctx.lineWidth = 4; glow('#6ea8ff', 20); ctx.beginPath(); ctx.arc(PX, y, 40, 0, 7); ctx.stroke(); glow('transparent', 0); }
    ctx.save(); ctx.translate(PX, y);
    if (G.act && G.act.k === 'dash') { ctx.rotate(-(G.act.t / G.act.dur) * Math.PI * 2); emit(PX - 14, y + 10, 1, '#ff8a00', 120, 0); emit(PX - 14, y + 10, 1, '#ffe14d', 120, 0); }
    else if (G.act) ctx.rotate(-(G.act.t / G.act.dur) * 0.4);
    else ctx.rotate(Math.sin(G.scroll * 0.05) * 0.06);
    glow(c, 16); ctx.fillStyle = '#10163a'; ctx.strokeStyle = c; ctx.lineWidth = 3;
    rr(-20, -20, 40, 40, 8); ctx.fill(); ctx.stroke(); glow('transparent', 0);
    ctx.fillStyle = c; ctx.fillRect(-2, -12, 18, 10); // visor
    const id = save.skin;
    if (id === 'astronaut') { ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -4, 26, 0, 7); ctx.stroke(); }
    else if (id === 'diver') { ctx.fillStyle = '#27c3ff'; ctx.fillRect(-28, -10, 8, 26); ctx.fillStyle = '#ffe14d'; ctx.fillRect(2, -14, 14, 6); }
    else if (id === 'jungle') { ctx.fillStyle = '#9b6b2e'; ctx.fillRect(-26, -26, 52, 7); ctx.fillRect(-14, -36, 28, 12); }
    else if (id === 'jet') { ctx.fillStyle = '#ff6a3d'; ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(-36, -8); ctx.lineTo(-36, 14); ctx.fill(); }
    ctx.restore();
    // running legs
    if (!G.act && G.v > 40) { const s = Math.sin(G.scroll * 0.09) * 8; ctx.strokeStyle = c; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(PX - 8, y + 20); ctx.lineTo(PX - 8 + s, GROUND); ctx.moveTo(PX + 8, y + 20); ctx.lineTo(PX + 8 - s, GROUND); ctx.stroke(); }
  }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function label(text, x, y, size, color, sub) {
    ctx.textAlign = 'center'; ctx.font = `900 ${size}px "Segoe UI",sans-serif`;
    glow(color, 16); ctx.fillStyle = color; ctx.fillText(text, x, y); glow('transparent', 0);
    if (sub) { ctx.font = `600 ${Math.round(size * 0.42)}px "Segoe UI",sans-serif`; ctx.fillStyle = '#fff'; ctx.fillText(sub, x, y + size * 0.55); }
  }
  function drawP1() {
    const ob = G.p1.ob; if (!ob) return;
    const u = G.u, x = ob.x, ic = u.obs[ob.type];
    const col = ob.st === 'blocked' ? '#ff4f6a' : u.accent2;
    glow(col, 16); ctx.fillStyle = '#1a0f2e'; ctx.strokeStyle = col; ctx.lineWidth = 3;
    if (ob.type === 1) { ctx.fillRect(x - 6, GROUND - 90, 12, 90); ctx.strokeRect(x - 6, GROUND - 90, 12, 90); ctx.fillStyle = col; ctx.fillRect(x - 28, GROUND - 90, 56, 5); }
    else if (ob.type === 0) { ctx.beginPath(); ctx.moveTo(x - 30, GROUND); ctx.lineTo(x, GROUND - 56); ctx.lineTo(x + 30, GROUND); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else { rr(x - 28, GROUND - 56, 56, 56, 12); ctx.fill(); ctx.stroke(); }
    glow('transparent', 0);
    ctx.font = '30px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(ic, x, GROUND - 22);
    const fade = Math.min(1, Math.max(0.35, (W - x + 200) / 400));
    ctx.globalAlpha = fade;
    const lx = Math.max(150, Math.min(W - 150, x));
    const shown = ob.word.replace(/(^|\s)\S/g, m => m.toUpperCase());
    label(shown, lx, GROUND - 160, Math.min(50, 560 / Math.max(6, ob.word.length) * 1.3), ob.st === 'blocked' ? '#ffe14d' : '#ffffff', S.sylDisplay(ob.syl));
    ctx.globalAlpha = 1;
    if (ob.st === 'blocked' && ob.retryT > 0) label('Say it again!', W / 2, 90, 34, '#ffe14d');
  }
  function drawP2() {
    const p = G.p2, u = G.u;
    // chaser
    const cx = PX - 70 - p.gap * 2.6;
    const hz = ctx.createLinearGradient(cx - 400, 0, cx + 60, 0); hz.addColorStop(0, '#000'); hz.addColorStop(1, '#ff2d55');
    glow('#ff2d55', 30); ctx.fillStyle = hz; ctx.beginPath(); ctx.moveTo(cx - 400, 0);
    for (let y = 0; y <= GROUND; y += 20) ctx.lineTo(cx + Math.sin(G.t * 6 + y * 0.05) * 14 + 30 * Math.sin(y * 0.03), y);
    ctx.lineTo(cx - 400, GROUND); ctx.fill(); glow('transparent', 0);
    ctx.font = '60px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🌪️', cx - 20, GROUND - 20);
    // phrase bar
    if (G.introT > 0 || p.i >= u.phrases.length) return;
    const words = u.phrases[p.i].split(/\s+/), size = Math.min(40, 880 / u.phrases[p.i].length * 1.5);
    ctx.font = `800 ${size}px "Segoe UI",sans-serif`;
    const widths = words.map(w => ctx.measureText(w + ' ').width), tot = widths.reduce((a, b) => a + b, 0);
    ctx.fillStyle = '#000a'; rr(W / 2 - tot / 2 - 20, 56, tot + 40, size + 34, 16); ctx.fill();
    ctx.strokeStyle = u.accent; ctx.lineWidth = 2; ctx.stroke();
    let x = W / 2 - tot / 2; ctx.textAlign = 'left';
    const toks = S.clean(u.phrases[p.i]);
    words.forEach((w, i) => { const hit = p.hits[i]; ctx.fillStyle = hit ? u.accent : '#fff'; if (hit) glow(u.accent, 14); ctx.fillText(w, x, 56 + size + 6); glow('transparent', 0); x += widths[i]; });
    void toks;
    // timer
    const frac = Math.max(0, p.tl / (G.fast ? 8 : 11));
    ctx.fillStyle = frac > 0.3 ? u.accent : '#ff4f6a'; ctx.fillRect(W / 2 - tot / 2 - 20, 56 + size + 34, (tot + 40) * frac, 5);
  }
  function drawP3() {
    const p = G.p3, u = G.u;
    const bx = W + 140 - p.boss * 240, by = GROUND - 90 + Math.sin(G.rt * 2) * 6;
    // gate
    const gx = 830;
    ctx.fillStyle = u.accent + '22'; ctx.strokeStyle = u.accent; glow(u.accent, 18); ctx.lineWidth = 4;
    const open = p.gate * 60;
    ctx.fillRect(gx - 40 - open, GROUND - 220, 40, 220); ctx.strokeRect(gx - 40 - open, GROUND - 220, 40, 220);
    ctx.fillRect(gx + open, GROUND - 220, 40, 220); ctx.strokeRect(gx + open, GROUND - 220, 40, 220);
    glow('transparent', 0);
    // boss
    ctx.save(); ctx.translate(bx - 120, by);
    const talk = G.talking ? 1 + Math.sin(G.rt * 20) * 0.06 : 1;
    glow(u.accent2, G.talking ? 30 : 12); ctx.fillStyle = '#10163a'; ctx.strokeStyle = u.accent2; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 58 * talk, 0, 7); ctx.fill(); ctx.stroke(); glow('transparent', 0);
    ctx.font = '70px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(u.bossEmoji, 0, 24);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Segoe UI",sans-serif'; ctx.fillText(u.boss, 0, 88);
    ctx.restore();
    if (p.state === 'listen') label('🎤 Your turn!', W / 2, 90, 32, '#ffe14d');
  }

  /* ---------- mobile: pause in portrait / background, fullscreen ---------- */
  const paused = () => document.hidden || (innerHeight > innerWidth && innerWidth < 820);
  function goFull(toggle) {
    const e = document.documentElement, f = e.requestFullscreen || e.webkitRequestFullscreen;
    const on = document.fullscreenElement || document.webkitFullscreenElement;
    if (on) { if (toggle) (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    if (!f) return;
    try {
      const r = f.call(e);
      const lock = () => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); };
      if (r && r.then) r.then(lock).catch(() => {}); else lock();
    } catch (err) { /* iPhone Safari has no element fullscreen: Add to Home Screen instead */ }
  }
  $('fs').onclick = () => goFull(true);

  /* ---------- loop ---------- */
  function frame(ts) {
    const rdt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
    if (G && G.phase >= 1 && G.phase <= 3) { if (!paused()) update(rdt); draw(); }
    else if (G) draw();
    else drawIdle(rdt);
    requestAnimationFrame(frame);
  }
  let idleT = 0;
  function drawIdle(dt) {
    idleT += dt; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#05060f'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    for (let i = 0; i < 60; i++) { ctx.fillStyle = `hsla(${(i * 20 + idleT * 20) % 360},100%,65%,.5)`; ctx.fillRect((i * 97 + idleT * 40 * (1 + i % 3)) % W, (i * 53) % H, 3, 3); }
  }

  /* ---------- menu / controls ---------- */
  function start(ui) {
    if (ui > 7) ui = 0;
    initMic(); startRec();
    if (COARSE) goFull(false);
    document.body.classList.add('playing');
    if (window.speechSynthesis) { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance('')); }
    newRun(ui, dev ? +$('devPhase').value : 1);
  }
  function toMenu() { document.body.classList.remove('playing'); stopRec(); if (window.speechSynthesis) speechSynthesis.cancel(); G = null; $('hud').classList.add('hidden'); $('boss').classList.add('hidden'); $('coach').classList.add('hidden'); $('devbar').classList.add('hidden'); $('summary').classList.add('hidden'); $('menu').classList.remove('hidden'); renderMenu(); }
  function renderMenu() {
    $('units').innerHTML = UNITS.map((u, i) => `<div class="card" style="--ac:${u.accent}" data-u="${i}"><b>${save.badges[u.id] ? '✅ ' : ''}Unit ${u.id}: ${u.name}</b><small>${u.vi}</small><small>${u.scene}</small><small>🎯 ${u.grammar}</small></div>`).join('');
    $('units').querySelectorAll('.card').forEach(c => c.onclick = () => start(+c.dataset.u));
    $('skins').innerHTML = SKINS.map(s => {
      const own = save.owned.includes(s.id);
      return `<button class="skin ${save.skin === s.id ? 'on' : ''}" data-s="${s.id}">${s.name}${own ? '' : ' 🔒 ' + s.cost}</button>`;
    }).join('');
    $('skins').querySelectorAll('button').forEach(b => b.onclick = () => {
      const s = SKINS.find(x => x.id === b.dataset.s);
      if (!save.owned.includes(s.id)) { if (save.coins < s.cost) return; save.coins -= s.cost; save.owned.push(s.id); }
      save.skin = s.id; persist(); renderMenu();
    });
    $('coins').textContent = save.coins;
    $('sens').value = save.sens; $('speed').value = save.speed; $('aiKey').value = save.aiKey;
    if (!SR) warn('This browser has no speech recognition. Use Chrome or Edge on a PC/tablet, or enable Developer mode to test with the keyboard.');
  }
  $('sens').oninput = e => { save.sens = +e.target.value; persist(); };
  $('speed').onchange = e => { save.speed = e.target.value; persist(); };
  $('aiKey').onchange = e => { save.aiKey = e.target.value.trim(); persist(); };
  $('devOn').onchange = e => { dev = e.target.checked; };
  $('exit').onclick = toMenu;

  /* ---------- developer / QA keyboard ---------- */
  function devSay(text) { if (G && G.listening) feed([{ text, conf: 0.95 }], true); }
  $('devGo').onclick = () => { devSay($('devSay').value); $('devSay').value = ''; };
  $('devSay').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') $('devGo').click(); };
  function devForce(g) {
    if (!G) return;
    if (G.phase === 1 && G.p1 && G.p1.ob) {
      const ob = G.p1.ob;
      if (ob.st === 'blocked') { if (g !== 'miss') p1Speech([{ text: ob.word, conf: 0.95 }]); }
      else if (g === 'miss') { ob.x = PX + 60; }
      else if (!ob.result) { ob.best = g === 'perfect' ? 99 : 75; ob.result = g; ob.reaction = G.rt - ob.spawnT; pop(g === 'perfect' ? 'PERFECT!' : 'GOOD!', '#ffe14d'); }
    } else if (G.phase === 2 && G.p2 && G.p2.started) {
      if (g === 'miss') G.p2.tl = 0.01; else p2Speech([{ text: G.u.phrases[G.p2.i], conf: 1 }], true);
    } else if (G.phase === 3 && G.p3) {
      const t = G.u.boss_turns[G.p3.turn];
      if (G.p3.state === 'listen') evalTurn(g === 'miss' ? 'no' : t ? t.model : '');
    }
  }
  addEventListener('keydown', e => {
    if (!dev || !G || G.phase > 3) return;
    if (e.key === '1') devForce('perfect'); else if (e.key === '2') devForce('good'); else if (e.key === '3') devForce('miss');
    else if (e.key === 'Enter') devForce('perfect'); else if (e.key.toLowerCase() === 'n') { if (window.speechSynthesis) speechSynthesis.cancel(); G.talking = false; endPhase(); }
  });

  /* test hook for QA */
  window.__dash = { get G() { return G; }, start, feed, devForce, step(dt){ if(G&&G.phase>=1&&G.phase<=3){update(dt);draw();} },
    setDev: v => { dev = v; $('devOn').checked = v; } };

  // 12-bar mic wave for the boss checkpoint
  $('wave').innerHTML = '<i></i>'.repeat(14);
  renderMenu(); requestAnimationFrame(frame);
})();
