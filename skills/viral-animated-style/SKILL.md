---
name: "viral-animated-style"
description: "Turn raw narration audio into a ~3-min 16:9 '2D characters in a colourful 3D world' animated video: clean the audio, then add ink-outlined toon sets, one-word captions, music, SFX and the EvalSquared end card."
---

# Viral animated style (2D characters, 3D world)

Input: Megha's **raw** narration (wav, m4a or mp3) and ideally the script from `engaging-narrative-script`, which has `[SCENE: …]` cues, a cast list and Shorts cut points. Look for it in the Evals Channel project docs (`claude/*-narrative-script.md`) before asking.

Output: a 1920×1080 MP4 (~3 min) with cleaned narration, original music and SFX, one-word captions and the EvalSquared end card. Plus an SRT, and stills she can approve before the long render.

The look comes from the RicksClips3000 / AthleticAnimations shorts, measured frame by frame in the MIT-licensed study at github.com/mromidev/claude-animated-shorts (`references/STYLE_BIBLE.md`, `references/reports/*.md`):

- flat 2D cartoon characters, lit by the scene, standing in toon-shaded 3D sets;
- black ink outlines on the world;
- saturated colour with warm key light and blue-violet shadows;
- blurred backgrounds on close shots;
- a camera that glides rather than cuts.

Copy the **look and the grammar, never the content**: no characters, sets, shots or jokes from those channels, and never their names on screen.

This skill differs from `ted-ed-style-video` (flat 2D, morph transitions, scored like TED-Ed). If Megha asks for "TED-Ed style", use that one.

## 0. Plan the run and tell Megha

1. Load the kit: `project_read` the Evals Channel doc `claude/viral-animated-kit.md`. It has the setup commands and the source files:
   - `look.tsx`: lights, sky, materials, post chain;
   - `ink.ts`: world outlines;
   - `toon.ts`: character drawing;
   - `Card.tsx`: characters in 3D;
   - `camera.ts`: camera grammar;
   - `Overlay.tsx`: captions and end card;
   - a demo `index.tsx`.

   Write each file to its path in a fresh project and run the setup.
2. **Choose where to render.** This decides the whole schedule. Software WebGL in the cloud workspace (2 CPUs, measured 2026-11) costs about **3.3 s/frame at 1280×720** and **7 s/frame at 1080p** with ink, lens blur, bloom and grade. That is ~4 h for a 3-minute video at 720p/24 fps.
   - **Preferred: Megha's own computer.** Use this when a `device_bash` tool is available and a folder is connected. Check `node -v`, a Chrome or Chromium path, and `ffmpeg`. Copy the project there and render with the GPU (`--gl=angle` on Mac and Windows). The GPU should be much faster; measure it on the first chunk.
   - **Fallback: cloud workspace.** Render at **1280×720, 24 fps** and upscale to 1080p with ffmpeg lanczos (flat cartoon art upscales cleanly). Use `--browser-executable=/usr/bin/google-chrome --gl=swangle`, and set `TMPDIR` to a scratch folder.
   - Either way, render in **foreground chunks** of at most ~9 minutes each (`frames per chunk = floor(520 / measured s_per_frame)`), then concatenate. Background jobs are stopped a few minutes after a reply ends, so a render must never be left running in the background between turns.
3. Tell Megha in 2–3 lines: where it will render, the estimated time, and that she'll get stills to approve first.

## 1. Clean the raw narration (always first)

Every later timestamp depends on the cleaned file. Work on a copy and never touch the original. These rules are shared with `ted-ed-style-video`. This style is **faster and denser**: the reference runs ~3.7 words/s with almost no dead air.

1. **Dereverb and denoise.**
   - Apply WPE dereverberation (`nara_wpe`: STFT 1024/256 at 48 kHz, taps ~14, delay 3, 3–4 iterations) to the whole raw file.
   - Then high-pass at ~80 Hz and apply gentle `afftdn` / `noisereduce`.
   - After the edits, apply a soft downward expander for leftover tails: threshold ~30 dB under speech, max −7 dB, ~20 ms lookahead.
2. **Find fillers and retakes.**
   - Transcribe with WhisperX, using a disfluent `initial_prompt` ("Umm, so, uh, I was like, hmm…") so the fillers stay in the text. If Hugging Face is blocked, use `sherpa-onnx` with Parakeet TDT 0.6B int8 + `silero_vad.onnx` from the k2-fsa GitHub releases.
   - Also catch voiced gaps that no word covers (150–800 ms); these are usually "um" or "uh".
   - Cut um, uh, er, hmm, stutters and false starts.
   - **Retakes:** when Megha flubs a line she says it again. Keep the take she didn't mess up (normally the last complete one) by checking it against the script, and log each removed take.
   - Don't auto-cut "like", "so", "you know" or "right"; flag them instead.
3. **Tighten pauses for this style.** Shorten them; never zero them.

   | Pause | Length |
   |---|---|
   | Inside a sentence | 0.12–0.22 s |
   | Between sentences | 0.22–0.35 s |
   | Act boundaries | 0.45–0.7 s |
   | Deliberate beat before a payoff or after the mystery beat | up to ~0.6 s |

   Keep breaths 6–10 dB down.
4. **Make clean edits.** Cut at zero crossings with 10–20 ms crossfades, and fill gaps with her own room tone. Never speed up or pitch-shift her voice.
5. **Save outputs.** `narration_clean.wav` (48 kHz) plus `edits.json`.
6. **Report to Megha in 1–2 lines.** Give the fillers and retakes removed and the time saved (e.g. 3:41 → 3:02), and flag any uncertain cuts. If several cuts are uncertain, send the clean audio for a quick listen before animating.
7. **Re-transcribe** the clean file for word timestamps → `words.json` (`{w, s, e}`). Use the script's spelling for displayed words, and interpolate any number that has no timestamp.

## 2. Shot plan from the script (narration is the master clock)

Build `shots.json` from the `[SCENE]` cues and `words.json`. Each shot gets:

- the frames where it starts and ends;
- set, light (`day`, `golden`, `nightBlue` or `office`);
- characters with their expressions and poses over time;
- props and effects;
- camera keys and DOF.

Show Megha the plan as one line per shot (time, set, what happens, camera) before building sets for a long video.

Timing rules (measured on the reference):

- A visual reaction (expression swap, prop pop, effect sprite) lands **0–3 frames before** its word. Expression swaps happen 2 frames early, with a blink across the swap.
- Shots run 3–7 s. The light changes with the story: `day` for the setup, `golden` as stakes rise, `nightBlue` from "You see," through the explanation, then back for the payoff.
- **Camera grammar** (`camera.ts`):
  - Hard cuts only for big jumps: a place or time change, or a punchline. Elsewhere use smootherstep glides of 18–40 frames, peaking around 14–16 px/frame at 720p.
  - Every hold creeps in 0.15–0.35 %/frame (`push` in the key), up to 0.6 %/frame on a punch word. No frozen holds: QA flags 12+ identical frames.
  - Impacts get a 7-frame sign-flipping kick (`kickAt`). Use 4–5° rolls for drama or falls, glided in over 18 or more frames.
  - Change place with a continuous move (follow an object, fly through a window) or a 6–8 frame crossfade. A 4-frame white flash right after the hook is allowed.
- **Depth of field** (the `dof` and `focus` props of `<Post>`):
  - 0 on wides and establishing shots;
  - 0.8–1.0 on medium shots and close-ups, about a third of screen time;
  - focus on the speaking character's eye point (pass a world point).
- Foreground framing props (a monitor edge, a plant, a shoulder) at about a third of the focus distance, in roughly a third of medium shots and close-ups. Each one must be recognisable; a cut-off blob looks like a mistake.

## 3. Build the world

- **3–5 reusable sets** per video, from the script's set list, built from boxes, cylinders and extrusions with toon materials.
  - Typical AI/tech sets: a startup office with glass walls, a server room with blinking racks, a lab bench, a conference room, a city street. History sets (a 1950s lab, a factory) follow the same rules.
  - Add painted detail with Canvas2D textures, not geometry: plank seams, tiles, window frames, screen UIs, whiteboard scribbles, posters with invented logos.
- **Colour** (`PALETTE`, `LIGHTS`):
  - Saturated albedos; never pure black (darks stay coloured, L* ≥ ~16).
  - Warm key from the side, blue-violet shade, sky `#3e7fd2` → `#b8d0ec`, fog = horizon colour.
  - Screens and lamps are emissive above 1, so only they bloom.
- **Materials:** create once and cache. `toon()` already caches. A material or texture created inside render gets rebuilt (and its shader recompiled) every frame, which is slow on CPU WebGL.
- **Ink** runs on the world automatically. Everything that must not be outlined (character cards, effect sprites, sky) goes on layer `NOINK`; `Card` and `SkyDome` already do this.
- **Never** use postprocessing's `DepthOfFieldEffect` (≈17 s/frame on CPU). The kit's `LensLite` replaces it.

## 4. Characters and effects

- **Cast:** one `CharSpec` per recurring role, fixed for the whole video and listed in the plan. Choose a shirt colour, hair style and colour, glasses, tie and prop.
- **Shape** (`toon.ts`):
  - bean heads, about 3.5 head-heights tall;
  - single-stroke stick limbs and ink-dot hands;
  - plum outline, thicker on the shadow side;
  - no blush, no eye highlights; faces render near-white.
- **Expressions:** neutral, smug, shock, happy, worried, angry, deadpan, laugh. **Poses:** stand, point, armsUp, facepalm, walkA/walkB, type, shrug. Add new poses or expressions to `toon.ts` when the script needs them, keeping the same proportions.
- **Life:**
  - blinks every 0.5–2.3 s (`blinkAt`);
  - walk cycles alternating walkA/walkB every 6 frames at 24 fps, with a 3–7 % bob and 1–7° lean, feet planted (move the card at the stride speed);
  - a small idle bob on speakers.
- **Effects** are flat 2D sprites on cards (NOINK): speed lines, sparkles, "!" and "?", sweat drops, dust puffs, music notes, glowing data particles, a red ✕ or green ✓. Pop them in with a 3–5 frame overshoot on their word.
- **No borrowed characters or logos.** When the story names a real game, product or company (Mario, Pac-Man, ChatGPT), draw an invented stand-in: a generic side-scroller hero, ghost blobs, a chat window with a made-up logo. Never draw the real character, mascot or logo, not even recoloured.
- **Readability check** for every new prop or pose: does it read in half a second at phone size? Ambiguous silhouettes (a rope that looks like a noose, a flag that looks like a real country's) get redrawn.

## 5. Captions and end card

- `Captions` shows **one word at a time** (very short words get paired), in white heavy sans with a black outline, centred at ~70 % of frame height, hard-swapped on each word's start time from `words.json`. Nothing shows during long pauses.
- Keep the 16:9 caption band clear of important action.
- Also export an SRT (phrase-level) for YouTube.
- `EndCard` comes after the last narrated word: the Eval² mark, the "EvalSquared" wordmark, and "Script & narration: Megha · Animation & music: EvalSquared · Sources: in the description". It runs about 4 s, with the music tail under it. Captions stop before it (`until`).

## 6. Music and sound (original only)

Score the story beats, not the clock.

- **One motif per video, varied by act.**
  - Act 1: a bouncy, comedic bed at 100–120 BPM (pizzicato, marimba, light march snare, plucks).
  - Escalation: add a layer every beat or two.
  - The "You see," pivot: drop out for ~0.5 s, then a curious, sparse nightBlue version (felt piano or glassy pad, 70–85 BPM).
  - Act 3: rebuild the motif and end on a short comic sting synced to the payoff word.
- **Generate it:** compose with `pretty_midi` and render with FluidSynth + a General MIDI SoundFont. Synthesize SFX in numpy:
  - whoosh on glides and whips;
  - pop on effect sprites;
  - impact thump on kicks;
  - tick for counters;
  - chime on the insight word;
  - riser into the snap.

  Every SFX is tied to a visible event, 1–3 frames before it, at about one per 2–4 s (this style is busier than TED-Ed).
- **Mix.** The voice sits clearly on top, but this style keeps the bed present.
  - Voice at −16 LUFS: HPF ~80 Hz, 3:1 compression, plus a gentle limiter for the reference's dense, even sound.
  - Music 12–16 dB under the voice while she speaks, up 4–6 dB in gaps (250–400 ms ramps).
  - SFX 6–10 dB under voice peaks.
  - Master at −14 LUFS integrated, true peak ≤ −1 dBTP (two-pass `loudnorm`). Check with `ebur128`.
  - Report the measured voice-to-music gap while speaking, and fix any 5-second window where the music jumps by more than 3 dB.

## 7. Approve, render, assemble

1. **Stills first.** Render one still per shot (the frame 10 frames after the shot starts) at the delivery size. Put them on a contact sheet and look at every one. Check:
   - no camera inside a wall;
   - faces readable;
   - ink present on the world and absent on characters;
   - captions clear of faces;
   - colours saturated with no black holes.

   Fix the problems, then send Megha the sheet (SendUserFile) and wait for an OK on a long video.
2. **Chunked render.** `npx remotion render src/index.tsx <Comp> out/chunk_NNN.mp4 --frames=A-B …` in foreground calls. Keep going chunk after chunk, with a one-line progress note every few chunks. Then concatenate with ffmpeg (`-f concat`, stream copy).
   - For a 720p cloud render, upscale: `-vf scale=1920:1080:flags=lanczos -c:v libx264 -crf 17 -preset veryfast -pix_fmt yuv420p`.
3. **Mux** the final mix (`-map 0:v:0 -map 1:a:0`, AAC 48 kHz 192k), trimmed to the video length.
4. **QA before sending.**
   - Pull a frame every 2 s and look at the sheet.
   - Check for black, white or frozen spans (12 or more identical frames), and for a jump in brightness between chunks.
   - Listen to the narration alone: no fillers, retake fragments, echo tails or clipped words.
   - Re-check the loudness numbers.
   - Confirm the captions match the words and the end card says EvalSquared.
5. **Deliver** the MP4 and SRT with SendUserFile, plus one line on the sets, light and music choices.

## 8. Shorts

The 3D scenes can be re-shot vertically rather than cropped. Add a 1080×1920 composition that reuses the same sets, characters and timing, with per-shot vertical camera keys (closer, higher, characters centred, captions at ~62 % height).

Take the cut points, cold-open lines and loop lines from the script's Shorts plan. Trim the audio so each Short loops seamlessly (its last word runs into its first). Render each Short at 30 fps, at most 60 s.

Then hand over to `youtube-shorts-from-episode` for the captions and post copy.

## Gotchas found while building the kit

- Remotion 4.0.290's bundler crashes with TypeScript 7 ("reading 'readFile'"). Pin `typescript@5.8` and add a `tsconfig.json`.
- `--scale` doesn't shrink the WebGL work if the canvas size is hard-coded. Size `ThreeCanvas` from `useVideoConfig()` and make a 1280×720 composition for cloud renders.
- An Effect pass placed after the ink pass dropped the lines on software WebGL. Order is lens blur → ink → bloom + tone map + grade (this is what `look.tsx` does). Ink fades where the blur is strong.
- The camera must enable layer 3 (`NOINK`), or characters and sky are invisible. `applyCam` does this.
- Contact shadows are soft blobs. Card shadow-casting works but costs time on CPU; turn it off on wides if renders are slow.
- Arial Black / Helvetica Neue aren't installed in the cloud workspace; captions fall back to Inter at weight 900, which looks right. On Megha's computer the system font is used.