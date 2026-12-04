/* Pure scoring logic for The Explorer's Dash. Works in the browser (window.Scoring) and in Node (tests). */
(function (root) {
  const clean = s => String(s).toLowerCase().replace(/[’`]/g, "'").replace(/-/g, " ").replace(/'/g, "").replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter(Boolean);

  function lev(a, b) {
    const m = a.length, n = b.length, d = [];
    for (let i = 0; i <= m; i++) d[i] = [i];
    for (let j = 1; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  function stem(w) {
    for (const suf of ["ing", "ed", "es", "s"]) if (w.endsWith(suf) && w.length - suf.length >= 3) return w.slice(0, -suf.length);
    return w;
  }
  /* rough phonetic normalisation so "dolfin" ~ "dolphin" */
  function phon(s) {
    return s.toLowerCase().replace(/[^a-z]/g, "")
      .replace(/ph/g, "f").replace(/ck/g, "k").replace(/qu/g, "kw").replace(/x/g, "ks")
      .replace(/kn/g, "n").replace(/wr/g, "r").replace(/c(?=[eiy])/g, "s").replace(/c/g, "k")
      .replace(/(.)\1+/g, "$1");
  }
  const sim = (a, b) => { const x = phon(a), y = phon(b), L = Math.max(x.length, y.length); return L ? 1 - lev(x, y) / L : 0; };
  /* word-level equality, forgiving of typos / recognition slips */
  function tokEq(a, b) {
    if (a === b || stem(a) === stem(b)) return true;
    const L = Math.min(a.length, b.length);
    return (L >= 4 && lev(a, b) <= 1) || (L >= 8 && lev(a, b) <= 2);
  }
  function findPhrase(tokens, phrase, from = 0) {
    const p = clean(phrase);
    if (!p.length) return null;
    for (let i = from; i + p.length <= tokens.length; i++) {
      let ok = true;
      for (let j = 0; j < p.length; j++) if (!tokEq(p[j], tokens[i + j])) { ok = false; break; }
      if (ok) return { i, len: p.length };
    }
    return null;
  }

  /* Phase 1: how well was the target word/phrase pronounced? cands = [{text, conf}] (speech-recognition alternatives). 0..100 */
  function pronScore(cands, target) {
    const tk = clean(target), tj = tk.join("");
    let best = 0;
    for (const c of cands) {
      const ct = clean(c.text);
      if (!ct.length) continue;
      let s = 0;
      for (let L = Math.max(1, tk.length - 1); L <= tk.length + 1; L++)
        for (let i = 0; i + L <= ct.length; i++) s = Math.max(s, sim(ct.slice(i, i + L).join(""), tj));
      const conf = c.conf > 0 ? Math.min(1, c.conf / 0.9) : 1;
      best = Math.max(best, s * (0.85 + 0.15 * conf));
    }
    return Math.round(best * 100);
  }
  const PERFECT = 85, GOOD = 70;
  const grade = score => score >= PERFECT ? "perfect" : score >= GOOD ? "good" : "miss";

  /* Phase 2: in-order progress through a phrase. Skipping a single word is tolerated. */
  function phraseProgress(phrase, said) {
    const pt = clean(phrase), st = clean(said), hits = pt.map(() => false);
    let idx = 0;
    for (const tok of st) {
      if (idx >= pt.length) break;
      if (tokEq(pt[idx], tok)) { hits[idx] = true; idx++; }
      else if (idx + 1 < pt.length && tokEq(pt[idx + 1], tok)) { hits[idx + 1] = true; idx += 2; }
    }
    const matched = hits.filter(Boolean).length;
    return { matched, total: pt.length, ratio: pt.length ? matched / pt.length : 0, hits };
  }
  const PHRASE_PASS = 0.75;

  /* Phase 3 (offline evaluator): a turn lists keyword groups; a reply passes when >= 75% of groups are hit and it is not too short. */
  const DIALOGUE_PASS = 75, MIN_WORDS = 4;
  function dialogueScore(said, turn) {
    const t = clean(said);
    const hits = turn.keys.map(g => g.some(a => !!findPhrase(t, a)));
    const n = hits.filter(Boolean).length;
    const score = Math.round(100 * n / turn.keys.length);
    return { score, hits, words: t.length, short: t.length < MIN_WORDS, pass: score >= DIALOGUE_PASS && t.length >= MIN_WORDS };
  }

  function comboMultiplier(streak) { return streak >= 10 ? 5 : streak >= 6 ? 3 : streak >= 3 ? 2 : 1; }

  const sylDisplay = s => s.replace(/-/g, "·");
  const sylWord = s => s.replace(/-/g, "");

  /* items: [{word, score, grade, reaction (s) | null, missed}] */
  function summarize(items) {
    const perfect = items.filter(i => i.grade === "perfect").length;
    const react = items.map(i => i.reaction).filter(r => typeof r === "number");
    const avgReaction = react.length ? react.reduce((a, b) => a + b, 0) / react.length : 0;
    const weak = items.filter(i => i.missed || i.score < PERFECT).sort((a, b) => a.score - b.score).slice(0, 3);
    return { perfect, total: items.length, avgReaction, weak };
  }

  root.Scoring = { clean, lev, phon, sim, tokEq, findPhrase, pronScore, grade, PERFECT, GOOD, phraseProgress, PHRASE_PASS, dialogueScore, DIALOGUE_PASS, MIN_WORDS, comboMultiplier, sylDisplay, sylWord, summarize };
  if (typeof module !== "undefined") module.exports = root.Scoring;
})(typeof window !== "undefined" ? window : globalThis);
