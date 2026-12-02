---
name: "ted-ed-style-video"
description: "Turn a raw narration audio file into an original TED-Ed-style 2D animated video: cut ums and silences, then add script-driven visuals, music and SFX. Use when given a voiceover to animate."
---

# TED-Ed-style animated video from narration audio

Goal: an original video that *feels* like TED-Ed (clean, stylized, visuals that carry meaning, score that follows the script) without copying any TED-Ed frame, character, logo, music or title card. TED-Ed has no single house art style: each lesson gets its own art direction from a studio. Copy the **process and format**, not a look.

Working defaults marked (default) are informed guesses, not measured TED-Ed values. Megha can override any of them. If she has a style set for a channel (e.g. Evals Channel: hand-drawn stick figures, round heads, muted earthy palette, cream paper, on-screen content sticks to the voiceover), that style wins over the generic defaults here.

---

## 0. Inputs and setup

1. Get the narration file. Ask for the script text if it isn't provided. It's optional but makes on-screen words correct.
2. Ask (one AskUserQuestion, only if unclear): art direction / palette, genre or setting, target length. Otherwise pick and state them.
3. Tools (check, install if missing): `ffmpeg`, `whisperx` (or `faster-whisper`), `pretty_midi`, `fluidsynth` + a General MIDI SoundFont (e.g. FluidR3_GM / GeneralUser GS), `numpy`, `scipy`, `noisereduce`, `nara_wpe` (dereverb), Remotion (Node) as the renderer. Fallbacks: Revideo (MIT) or Python+cairo/Pillow frame rendering; Manim for equation/graph-heavy pieces.
   - If Hugging Face is blocked (Whisper model download fails with 403), use `sherpa-onnx` (pip) with the NeMo Parakeet TDT 0.6B int8 model + `silero_vad.onnx` from the k2-fsa/sherpa-onnx GitHub releases (`asr-models` tag). It gives token timestamps → word timestamps. It drops fillers from its text, so rely on the energy/VAD gap check below for ums.
4. **Channel name: EvalSquared.** Always credit the channel as EvalSquared on the end card (see §3).

## 1. Clean the raw narration first

Megha sends **raw, unedited recordings**: expect "ums", "uhs", false starts, repeated words and long silences. Clean the audio before anything else, because every later timestamp depends on the cleaned version.

1. Work on a copy. Never modify the original upload.
2. Light cleanup first: high-pass ~80 Hz, gentle noise reduction (`afftdn` or `noisereduce`), and remove mouth clicks if obvious. Don't over-process; the voice should still sound natural.
   - **Always remove echo / room reverb.** Run WPE dereverberation on the whole raw file before cutting (`nara_wpe`, STFT 1024/256 at 48 kHz, taps ~14, delay 3, 3–4 iterations; process bins in chunks). Then, after the edits, a gentle downward expander to shorten leftover tails between words: threshold ~30 dB under speech level, max −7 dB, ~20 ms lookahead so soft consonants (t, f, s, h) aren't swallowed, ~60 ms release. Never a hard gate.
   - Verify: measure the median energy in the 30–300 ms after word endings before and after; tails should drop several dB. Re-transcribe a few cleaned snippets to confirm no word onsets got clipped.
3. Find disfluencies:
   - Transcribe the raw file with WhisperX. Whisper tends to *drop* fillers from its text, so pass a disfluent `initial_prompt` (e.g. "Umm, so, uh, I was like, hmm, thinking...") to make it keep them.
   - Also catch fillers it still misses: voiced regions (VAD/energy above the noise floor) that no aligned word covers, ~150–800 ms long, are almost always "um"/"uh"/"hmm".
   - Always cut: um, uh, er, ah, hmm, mm, stutters ("the the", "w- what"), and false starts where she restarts a sentence. Keep the **last complete take** of a restarted line.
   - **Retakes:** when Megha messes up, she simply says the sentence (or phrase) again. Always use the version she did NOT mess up, which is normally the last one. Find retakes by reading the transcript against the script: repeated phrases ("where the managers decides where the manager decides"), a phrase that stops mid-sentence then restarts ("Microsoft hasn't released its full post… Microsoft hasn't released its full post-incident report"), or a whole line said twice after a pause. Cut the flubbed take by word index, join at quiet points with the normal pause for that boundary, and list every retake you removed in `edits.json`. Re-transcribe the cleaned file and check no fragment of a bad take remains.
   - Don't cut automatically: "like", "so", "you know", "right", "actually". These are sometimes meaningful. Flag them for review instead.
4. Tighten silences (shorten, never remove completely; zero gaps sound robotic):
   - Within a sentence: cap pauses at ~0.25–0.35 s.
   - Between sentences: ~0.4–0.6 s.
   - Between sections / topic changes: ~0.8–1.2 s (this is where music swells and scene transitions live).
   - Keep deliberate dramatic pauses the script calls for (before a reveal, the "pause now" prompt, a punchline), at up to ~1.5 s.
   - Breaths: keep natural ones but lower them ~6–10 dB; remove gasps that land mid-phrase.
5. Make clean edits: cut at low-energy points / zero crossings, 10–20 ms crossfades on every cut, and fill any gap with a short loop of her own room tone, never digital silence. Never speed up or pitch-shift her voice to save time.
6. Outputs: `narration_clean.wav` plus `edits.json` (each cut: original start/end, reason, confidence).
7. Tell Megha in 1–2 lines: how many fillers and false starts were removed, how much time was cut (e.g. 6:40 → 5:12), and any uncertain cuts or flagged words to confirm. If many cuts are low-confidence, send the cleaned audio for a quick listen before animating.
8. Re-transcribe `narration_clean.wav` for the final word timestamps (simpler and safer than remapping old ones).

## 2. The narration is the master clock

1. Transcribe the **cleaned** audio with WhisperX for word-level timestamps (`--device cpu --compute_type int8` works). Save `words.json`.
2. If the script is available, align it against the script and display script spellings, not ASR text. Numbers and symbols often come back without timestamps; interpolate them from the neighboring words.
3. Segment into **beats** → `beats.json` with `{id, start, end, text, keywords[], section, dynamic}`:
   - Hard scene break: a section change or an inter-word gap ≥ 0.7–1.0 s.
   - Soft beat (new element, same scene): clause boundary or a gap of 0.3–0.6 s.
   - Merge beats < 2 s and split beats > 8 s. Most scenes should be **3–6 s** (benchmark median ≈ 3.6 s; tighter, ≈ 3.2 s, in the first 30 s).
4. Tag every beat with a **script dynamic** from the cue table (§5): `cold_open, world, stakes, rules, pause_prompt, countdown, wrong_approach, insight, solution_step, payoff, explainer, aside_humor, end_card`.
5. `beats.json` drives everything: visuals, music cues, SFX placement, ducking envelope, captions. Show Megha the beat map (one line per beat: time, dynamic, planned visual, cue) before rendering a long video.

## 3. Structure rules

- Length 4–7 min. About 800–900 words of narration is the sweet spot.
- **Hook first.** Open on the most intriguing image or question within the first 5–10 s; no logo intro before it.
- Explainer arc: hook → context/world → core idea broken into 3–5 steps → complication/twist → resolution → one-line takeaway → end card.
- **Riddle arc** (the documented TED-Ed shape): story setup with stakes (~1–2 min) → a 5–10 s rules recap meant to be paused → "pause now" prompt with countdown → solution (~2–3 min) with a wrong approach first, then the key insight, then step-by-step deduction → payoff (often a comic button that pokes at the setup) → end card.
- End card: the channel is **EvalSquared**. Show the EvalSquared name (e.g. an "Eval²" mark with the full "EvalSquared" wordmark under it) plus credits in the pattern "Script & narration: Megha / Animation & music: EvalSquared / Sources: in the description". Never use TED-Ed's logo or name.

## 4. Visual rules

**Core principle: pictures replace words, they don't repeat them.** If the narration lists things, show the things. Draw metaphors literally ("a flood of data" = a literal flood made of data).

Art direction (pick once per video, keep consistent):
- Flat or near-flat fills, with a subtle grain/paper texture overlay (default).
- Limited palette: 4–6 dominant hues + **1 accent color reserved for the key object/idea** (default). Use color to carry meaning (day/night, before/after, right/wrong, the alternate version of a character).
- Match palette to the story: near-monochrome for a prison/noir story, saturated for fantasy or multiverse.
- Simple geometric characters with dot eyes and readable silhouettes. Characters interacting with their world carry the story.
- Clean negative space; one focal point per frame.

On-screen text:
- Sparse: labels, numbers, key terms, rules of a riddle. Never subtitle the narration on the canvas.
- Max ~6 words per text element; hold it long enough to read twice.
- Keep inside title-safe margins (~10% inset) and away from the bottom ~15% (YouTube controls). Captions go in a separate SRT from `words.json`, not burned in.

Motion and transitions:
- Prefer **continuous transformation** over hard cuts: morphs, match cuts (a shape becomes the next scene's shape), slow push-ins, pans, 2–3 layer parallax. Hard cuts are for jokes, shocks and section changes.
- A "visual change" every 3–6 s can be a new element, a morph or a camera move inside the same scene; it doesn't have to be a new scene.
- Easing: ease-in-out for camera moves, ease-out (cubic) for entrances, small overshoot spring (~5–10%) for pops; never linear except for constant drift.
- Sync: a new element lands **2–4 frames before** its keyword starts. Hold 0.5–1.5 s after a key point before moving on. Transitions run 8–15 frames.
- Diagrams/puzzle states the viewer must read: hold 5–12 s and build them up piece by piece in sync with the narration.
- Riddles: draw the puzzle state (grids, boxes, paths, counts) inside the story world, and redraw/update it on every solution step. Use the accent color to highlight the element the insight hinges on.
- Idle life: tiny secondary motion (blinks, breathing, drifting particles) so a held frame never looks frozen.

Output: 1920×1080, 24 fps (default; 30 is fine), H.264 yuv420p, AAC 48 kHz.

## 5. Music and sound: score the script, not the clock

Principles:
- **One original motif per video**, varied across moods: sparse/darker in the setup, questioning on wrong approaches, brighter and rhythmic in the solution, resolved at the payoff. Don't drop in a different unrelated track per section.
- **Genre follows setting**, composed fresh for each episode (TED-Ed riddle scores are custom, jazz-informed, and genre-matched per story):
  - Fantasy / wizards / dragons → modal folk strings, harp, frame drum, low drone.
  - Sci-fi / time travel / AI → arpeggiated synths, soft pulses, glassy pads.
  - Heist / prison / mystery → jazz-noir: muted upright bass, brushed kit, tense pizzicato, muted trumpet hits.
  - Whimsical / animals / food → marimba, pizzicato, woodblock, glockenspiel.
  - Historical / regional → instruments of that place and era, used lightly.
  - Tech/benchmark explainers → clean plucks, felt piano, light pulse, warm pad.
- Tempo by mood: ambient/reflective 60–75 BPM; cinematic underscore 70–90; dense narration 70–85; curious marimba/pizz 95–110; playful plucks 115–128.
- **Silence is a cue.** Drop the music out before the pause prompt and right before the key insight, so the next moment lands.
- Change cues on **section boundaries** from `beats.json`, ending phrases there (cut on a bar line, crossfade 250–500 ms), never mid-phrase at an arbitrary time. Use J-cuts: the next section's music can arrive ~0.5–1 s before its narration.
- Leave room for the voice: low velocities (40–70), no busy melody in the 1.5–3.5 kHz speech band while someone is talking (cut music 2.5–4 dB there), melody moves into narration gaps.
- Composer and sound designer are the same "person": SFX should be in key and in tempo with the score where possible (tuned chimes and plucks, ticks on the beat).

### Cue table (dynamic → music / SFX / visual)

| Dynamic | Music | SFX | Visual |
|---|---|---|---|
| cold_open / world | Introduce motif sparsely in genre instruments; bed only | Light ambient foley for the setting | Establishing push-in; introduce "you"/hero |
| stakes / threat | Add a layer or low hit + short swell, then back to bed | One impact or riser, no more | Close-up; darker accent |
| rules | Steady, quiet ostinato; no new melody | Soft pop/blip as each rule appears | Rules drawn in-world one by one |
| pause_prompt | Thin out ~0.5–1 s before; resolve; short silence | Single sting/button on the prompt | Freeze frame + prompt text |
| countdown | Silence, or a tick per number on the beat | Tuned tick/blip | 3‑2‑1 numerals |
| wrong_approach | Motif in an "off"/questioning voicing (sus/minor, detuned) | Soft "nope" thud when it fails | Diagram crossed out / dissolves |
| insight | Dropout just before → motif returns brighter | Shimmer/chime on the insight word | Accent color reveals the key element |
| solution_step | Brighter rhythmic cue (pizz/marimba feel), steady pulse | Small accent on 1–2 events per sentence, max | Puzzle state updated each step |
| explainer (neutral) | Gentle bed at 70–85 BPM | Whoosh on morphs, pops on entrances | One idea per shot |
| aside_humor | Brief stop or comic instrument flourish | Cartoon accent (boing, record scratch, sparingly) | Quick cut gag |
| payoff | Resolve to tonic, swell, or comic sting on the last gag | Button synced to the final gag | Wide shot; hero triumphant |
| end_card | Short tail or outro of the motif | None | Credits |

SFX density: about one meaningful SFX per 3–6 s. Every SFX is tied to a visible event, placed 1–3 frames before it. Whoosh for moves/morphs, pop for entrances, tick for countdowns/counters, riser into reveals, impact for stakes.

### Generating audio (original only, no copyrighted music)

- Music: compose in Python with `pretty_midi` (2–4 bar loopable sections per cue, layers added or removed per beat), render with FluidSynth + a GM SoundFont, crossfade sections to exact beat lengths. Write cues to stems: `bed`, `melody`, `perc`, `stings`.
- SFX via numpy:
  - whoosh: band-passed noise with a sweeping center frequency, 0.3–0.6 s, fade in/out
  - pop: sine falling ~800→200 Hz over 60–100 ms, fast attack
  - tick: 5–15 ms filtered click, tuned to the key if possible
  - riser: noise plus an upward sine sweep over 1–3 s
  - chime/shimmer: two or three detuned bell partials in the key, 1–2 s decay
  - impact: low sine thump (~50–60 Hz) + short noise burst
- CC0 samples (e.g. Freesound CC0) only to fill gaps; check each file's license.

### Mix targets

| Bus | Target |
|---|---|
| Narration | −16 LUFS integrated; HPF ~80 Hz, gentle 3:1 compression |
| Music under speech | ~20 dB below voice (≈ −36 to −38 LUFS); WCAG AAA asks ≥20 dB |
| Music in gaps/transitions | Up 4–8 dB, with 250–400 ms ramps |
| SFX | 6–12 dB under voice peaks; louder only in narration gaps |
| Master | −14 LUFS integrated, true peak ≤ −1 dBTP |

Ducking: build a gain envelope from `words.json` speech regions (more predictable), or use ffmpeg `sidechaincompress` with the narration as the key. Finish with a two-pass `loudnorm` to −14 LUFS / −1 dBTP. Check with `ffmpeg -af ebur128`.

**Balance narration and music (always).** The voice must sit clearly on top, but the music should still be audible and carry the mood:
- Normalize each music section to the same loudness before ducking (pizzicato / sparse cues otherwise come out several dB quieter than marimba / pulse cues), with only small deliberate offsets (darker cues ~−1 dB, the bright solution cue ~+1 dB).
- Measure and report: the voice-vs-music RMS gap while she is speaking should be **18–21 dB**, and the music should rise **~5–8 dB** in pauses and transitions. If the gap is under 17 dB the music is fighting the voice; over 23 dB it disappears.
- Also print music level per 5 s window and fix any window that jumps more than ~3 dB from its neighbours (usually a bus bug or an un-normalized cue).

## 6. Build order

1. Clean the raw audio (§1) and confirm cuts if needed; transcribe the cleaned file → `words.json`; segment and tag → `beats.json`; show the beat map.
2. Pick the art direction, palette (4–6 + accent), genre and motif; state them in one line.
3. Design the reusable assets (characters, props, backgrounds) as SVG.
4. Animate scene by scene in Remotion, with timings read from `beats.json`.
5. Compose music stems per cue; synthesize SFX; place SFX from the beat events.
6. Mix: duck, balance, loudnorm. Mux with the video.
7. **QA before sending:** pull frames at every beat start (ffmpeg) and look at them; check text legibility and safe areas; listen to the narration alone (check no fillers, retake fragments, echo tails, clipped words or unnatural gaps remain; re-transcribe and compare to the script) and the full mix around the pause prompt and insight; verify loudness numbers and the voice/music balance numbers above; confirm the end card says EvalSquared; confirm no static shot runs > 8 s without motion (except intentional diagram holds) and that nothing TED-Ed-branded or copied appears.
8. Deliver the MP4 + SRT captions with SendUserFile, plus a one-line note on the art direction and music genre chosen.

## 7. Don'ts

- No TED-Ed logos, title cards, characters, music or recognizable frames; no copyrighted music.
- Don't animate over raw audio: never leave ums, false starts or dead air in the final cut, but don't strip every pause either.
- Don't put the narration on screen word for word; don't fill every second with SFX.
- No linear easing, no constant zoom on everything, no stock "explainer" clip art that ignores the script's meaning.
- Don't run music at the same level under speech and in gaps.