# The Explorer's Dash

A voice-controlled runner for kids aged 10–11. **The child's voice is the only controller**: say the word on each obstacle to dash over it, read rhythm phrases to boost away from danger, then talk to a guardian NPC to open the gate. No fill-in-the-blank, no multiple choice.

Stack: plain HTML5 Canvas + vanilla JS (no build, no dependencies), same pattern as `explorers-mission`.
Speech: `SpeechRecognition` (en-US) + `speechSynthesis` + Web Audio `AnalyserNode` (audio-reactive visuals).

## Run
```
cd projects/explorers-dash
python -m http.server 8000
```
Open http://localhost:8000 in **Chrome or Edge** (PC/tablet) and allow the microphone (needs `localhost` or https).

## Test
```
node --test tests/
```
Covers pronunciation grading, phrase progress, offline dialogue evaluation, combo, syllables, summary and curriculum integrity.

## How a unit plays (8 units, all unlocked)
1. **Phase 1 – Pronunciation Sprint.** 8 vocabulary words from the unit appear over obstacles with syllables. Score >= 85 = PERFECT (fire backflip, combo), 70–84 = GOOD (jump). Miss = shield (−1 energy, 2.4 s bullet-time, coach overlay `ex·tra·ter·res·tri·al` + model voice), then the child retries; after 7 s the shield smashes through. The game never hard-stops.
2. **Phase 2 – Rhythm Dash.** 3 phrases per unit; each word recognised in order lights up and gives Nitro. A hazard chases the runner; a stumbled phrase triggers the coach on a missed word.
3. **Phase 3 – Guardian checkpoint.** NPC speaks (with subtitles), 2 turns, 2–3 hint chips only. Offline evaluator: keyword/fuzzy match, pass at **>= 75 %** of keyword groups and >= 4 words; a short answer gets an open-ended nudge, a second miss gets a model sentence. Finish = Explorer badge.

Combo x2/x3/x5 (3/6/10 in a row): aura, then a rainbow trail. Points become coins that unlock skins (Astronaut, Tech Diver, Jungle Explorer, Jet Racer). The summary screen shows perfect words, average reaction time and the 2–3 weakest words with a replay button.

## Settings and QA
- Menu: mic sensitivity (visuals), speed Normal/Fast.
- **Developer / QA** (collapsed in the menu): enable keyboard debug — `1` perfect, `2` good, `3` miss, `Enter` pass, `N` skip phase — a typed "simulate speech" box that goes through the same pipeline, and a start-phase selector, so QA can run all 8 units without a microphone.
- Optional Gemini API key (stored only in this browser's localStorage) for open-ended AI dialogue. When set, the child's transcribed text is sent to Google; empty = fully offline. Never commit a key.

## Files
`index.html` UI · `manifest.json`/`icon.svg` home-screen install · `game.js` engine · `scoring.js` tested logic · `data.js` curriculum · `tests/`

## Known limits
Speech recognition quality varies by browser/mic; thresholds in `scoring.js` (`PERFECT`, `GOOD`, `DIALOGUE_PASS`) are the knobs to tune after testing with real children. Not verified here with a real microphone or at 60 FPS.

## Tablet and phone
Landscape layout scales to any screen; portrait shows a "turn your device" prompt and pauses the game. Starting a unit on a touch device goes fullscreen and locks landscape where the browser allows (iPhone Safari has no fullscreen: use Share > Add to Home Screen for the installed fullscreen app). Phones use a lighter render mode (no glow blur, fewer particles). Needs Chrome on Android or Chrome/Edge on tablets for speech recognition; iOS Safari recognition is unreliable.
