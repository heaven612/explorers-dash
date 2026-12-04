const test = require("node:test"), assert = require("node:assert");
const S = require("../scoring.js");
const { UNITS } = require("../data.js");
const say = (t, conf = 0.9) => [{ text: t, conf }];

test("exact words are perfect, close ones good, wrong ones miss", () => {
  assert.equal(S.grade(S.pronScore(say("dolphin"), "dolphin")), "perfect");
  assert.equal(S.grade(S.pronScore(say("dolfin"), "dolphin")), "perfect"); // phonetic
  assert.equal(S.grade(S.pronScore(say("squad"), "squid")), "good");
  assert.equal(S.grade(S.pronScore(say("whale"), "shark")), "miss");
  assert.equal(S.grade(S.pronScore(say(""), "shark")), "miss");
});
test("multi-word targets and extra words around the target", () => {
  assert.equal(S.grade(S.pronScore(say("sea turtle"), "sea tur-tle".replace(/-/g, ""))), "perfect");
  assert.equal(S.grade(S.pronScore(say("um the octopus"), "octopus")), "perfect");
  assert.equal(S.grade(S.pronScore(say("seaturtle"), "sea turtle")), "perfect");
});
test("best alternative wins", () => {
  const alts = [{ text: "shock", conf: 0.5 }, { text: "shark", conf: 0.8 }];
  assert.equal(S.grade(S.pronScore(alts, "shark")), "perfect");
});
test("phrase progress is in order and tolerates one skipped word", () => {
  const p = "We must clean the plastic!";
  assert.equal(S.phraseProgress(p, "we must clean the plastic").ratio, 1);
  assert.equal(S.phraseProgress(p, "we must clean plastic").matched, 4);
  assert.ok(S.phraseProgress(p, "we must clean plastic").ratio >= S.PHRASE_PASS);
  assert.ok(S.phraseProgress(p, "we must").ratio < S.PHRASE_PASS);
  assert.ok(S.phraseProgress(p, "plastic the clean must we").ratio < S.PHRASE_PASS);
  assert.equal(S.phraseProgress(p, "").matched, 0);
});
test("every model phrase and boss model answer passes its own check", () => {
  for (const u of UNITS) {
    for (const ph of u.phrases) assert.equal(S.phraseProgress(ph, ph).ratio, 1, ph);
    for (const t of u.boss_turns) {
      const r = S.dialogueScore(t.model, t);
      assert.ok(r.pass, `${u.name}: "${t.model}" scored ${r.score}`);
    }
  }
});
test("dialogue: short or off-topic answers do not pass", () => {
  const t = UNITS[0].boss_turns[0];
  assert.ok(!S.dialogueScore("plastic", t).pass);
  assert.ok(!S.dialogueScore("I like to eat apples every day", t).pass);
  assert.ok(S.dialogueScore("we have to stop the plastic pollution in the ocean", t).pass);
});
test("tag question answers are recognised", () => {
  const t = UNITS[5].boss_turns[1];
  assert.ok(S.dialogueScore("That frog is poisonous, isn't it?", t).pass);
});
test("combo multiplier steps x1 x2 x3 x5", () => {
  assert.deepEqual([0, 2, 3, 5, 6, 9, 10, 20].map(S.comboMultiplier), [1, 1, 2, 2, 3, 3, 5, 5]);
});
test("syllable helpers", () => {
  assert.equal(S.sylDisplay("ex-tra-ter-res-tri-al"), "ex·tra·ter·res·tri·al");
  assert.equal(S.sylWord("ex-tra-ter-res-tri-al"), "extraterrestrial");
});
test("summary picks the weakest 2-3 words and averages reaction", () => {
  const items = [
    { word: "a", score: 95, grade: "perfect", reaction: 1, missed: false },
    { word: "b", score: 40, grade: "miss", reaction: null, missed: true },
    { word: "c", score: 75, grade: "good", reaction: 3, missed: false },
    { word: "d", score: 60, grade: "miss", reaction: null, missed: true },
    { word: "e", score: 20, grade: "miss", reaction: null, missed: true }
  ];
  const s = S.summarize(items);
  assert.equal(s.perfect, 1);
  assert.equal(s.avgReaction, 2);
  assert.deepEqual(s.weak.map(w => w.word), ["e", "b", "d"]);
});
test("curriculum: 8 units, vocab with syllables, 3 phrases, 2 boss turns", () => {
  assert.equal(UNITS.length, 8);
  for (const u of UNITS) {
    assert.ok(u.vocab.length >= 14, u.name);
    assert.equal(u.phrases.length, 3);
    assert.equal(u.boss_turns.length, 2);
    for (const t of u.boss_turns) assert.equal(t.keys.length, 4);
  }
  assert.equal(S.sylWord(UNITS[7].vocab[1]), "extraterrestrial");
});
