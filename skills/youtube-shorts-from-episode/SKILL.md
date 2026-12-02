---
name: "youtube-shorts-from-episode"
description: "Cut 1-3 vertical YouTube Shorts from a finished Evals Channel episode by redrawing its scenes for 9:16 (no crops or bars), plus a ready-to-post caption for each. Use when asked for Shorts, Reels or vertical clips."
---

# Vertical Shorts from a finished episode

Turns a produced episode (made with the ted-ed-style-video workflow: cleaned narration, `words.json`, scene code, music stems/mix) into 1-3 vertical Shorts (1080x1920) and a posting caption for each one. The main rule: **the content must fill the vertical screen.** Never letterbox the 16:9 video, never blur-fill it, and never just center-crop it (wide text and side-by-side layouts get cut off). Redraw each scene in a vertical layout instead.

Default: 2 Shorts per episode unless Megha asks for a different number.

## 1. Gather inputs

- The final episode MP4 and its speed (e.g. 1.35x). **Shorts always play faster than the published episode**: default to an extra **1.2x on top of the episode speed** (episode at 1.1x → Short at 1.32x total; episode at 1.35x → 1.62x). Call it `short_speed = episode_speed × 1.2`. Megha can ask for a different multiplier, but never deliver a Short at the same speed as the episode or slower. If the extra speed makes the narration hard to follow, say so rather than quietly using a smaller multiplier.
- Word timings for the **final** narration (re-transcribe the sped-up narration if needed, so cut points are exact).
- The scene code and helpers used to render the episode (e.g. `gfx.py`, `scenes.py`) and the scene start-time list.
- The final mix (`mix_final_<speed>.wav`) and a **music+SFX bed without narration** (`bed_<speed>.wav`). If the bed doesn't exist, re-run the mix and also write `music + hits + sfx` to a file before loudnorm, and note the loudnorm gain (linear: final RMS / pre-norm RMS) so the bed matches the final level.
- The episode's YouTube metadata doc (titles, hook, fact flags) from the project.

## 2. Pick the segments

Each Short is one continuous stretch of the narration, chosen by script beat, not by clock:
- **25-45 s** at the Short's speed, i.e. after the extra 1.2x (hard max 60 s). At 1.2x a stretch of up to ~54 s at episode speed fits in 45 s, so you can pick slightly longer segments than before.
- **Starts strong**: opens on the hook, a big number or a sharp question. If the stretch starts mid-story (e.g. "But look at the deal making"), the header band (below) supplies the context.
- **Ends on a full sentence** that lands as a cliffhanger or punchline (e.g. "...bring the whole house down.", "...one guy."). Never cut mid-sentence.
- Two Shorts should cover **different** ideas (e.g. Short 1 = hook + core concept, Short 2 = the most surprising section).
- Cut points: start ~0.1-0.15 s before the first word's onset; end just after the last word's audio ends (check energy, since ASR word ends are approximate).

State the picks in one line each (time range, first and last line, why).

## 3. Vertical layout rules

Canvas 1080x1920, 24 fps, same palette, grain and vignette as the episode.

Safe zones (YouTube Shorts UI):
- **Top ~150 px**: keep clear.
- **Bottom ~380 px** (title, channel name, caption overlay): no text or key objects. Use it for the floor/ground instead (a gradient floor below the ground line), so the frame still looks full.
- **Right ~120 px** (like/comment/share buttons): no text.

Structure of every frame:
- **Header band** at the top (y ≈ 230/300): a two-line title in the episode's style, line 1 in the ink color and line 2 in the accent color, with a short accent underline. It stays on screen for the whole Short (e.g. "WHY NVIDIA CAN'T / SHRUG OFF JENSEN").
- **Content zone** under the header, down to the ground line (~y 1450 in layout coordinates).
- **Fill the screen**: after laying out a scene, scale the content zone up about 1.14x about the top-center (translate(540,400) · scale(1.14) · translate(-540,-380)) so the ground lands near y≈1620. Keep the layout coordinates' x within ~60-1000 so nothing is cut after scaling.

How to adapt each 16:9 scene (write a vertical version of each scene function, reusing the same helpers and the same keyword-timed animation):
- **Side-by-side → stacked**: two compared things (e.g. Amazon vs Nvidia buildings) go top and bottom.
- **Wide titles → two lines** ("KEY MAN" / "RISK", "SINGLE POINT" / "OF FAILURE"), ~90-140 px, centered.
- **Rows of items → fewer, larger**: e.g. 14 dominoes become 9; 8 chairs become 5.
- **Diagrams → vertical triangles or columns**: e.g. the money loop puts NVIDIA on top and the two partners at the bottom corners. Keep labels off arrow paths.
- **Characters bigger** (scale 0.8-1.25 vs 0.6-1.0 in 16:9). One focal point per frame.
- Keep the same keyword sync (elements land 2-4 frames before their word), crossfades (~0.4 s) and slow push-in.
- If something must disappear for a later reveal (e.g. red crosses before "ONE GUY"), fade it out so text never overlaps.

**End card** (~2.2 s after the last word): fade the scene to the background, then show a card "FULL STORY / ON THE CHANNEL" with animated chevrons, while the music bed plays out and fades over the last 1 s.

Rendering: map Short-local time τ to episode time as `t_orig = (segment_start + τ) * short_speed` (the faster Short speed, not the episode speed), and draw the vertical scene for `t_orig`, so the animation stays in sync with the faster voice. The end card runs at the same pace. Pipe raw BGRA frames to ffmpeg (libx264, crf 18, yuv420p). (If a Short was already rendered at episode speed, speeding up the finished file with `setpts=PTS/1.2,fps=24` + `atempo=1.2` is an acceptable fix.)

## 4. Audio

- Take the segment from the final episode mix, so the voice/music balance and loudness match the episode, and time-stretch it to `short_speed` with `atempo` (pitch-preserving; never resample or pitch-shift the voice). Fade in 0.15 s if it starts mid-music.
- At the narration end, crossfade (250 ms) into the narration-free bed from the same timestamp, lifted ~+4 dB for the end card, then fade out over the last 1 s.
- Clip-guard to about −1 dBTP. Check `ebur128`: ~−14 LUFS integrated.
- Mux with AAC 256k and `+faststart`.

## 5. Captions to post with each Short

Write one posting caption per Short (for YouTube Shorts; it also works for Reels/TikTok). Every number and claim must be said in that Short's own voiceover.

```
Title (≤100 chars, put the key words first, end with #Shorts):
<title>

Caption:
<1-2 punchy sentences, ≤150 chars: the hook or surprising fact from this Short, ending on a question or open loop>

Full video: <link to the main episode, or {url:main}>

#Tag1 #Tag2 #Tag3
```

Rules:
- The title and the header band shouldn't repeat each other word for word. The header frames the topic, and the title adds the hook or a question.
- No clickbait words, all-caps or numbers that aren't in the Short.
- 3 hashtags, the same family as the main episode (e.g. #Nvidia #JensenHuang #KeyManRisk).
- If the main video's link isn't known yet, use `{url:main}` and say so.
- Also note the upload tip: in YouTube Studio, set each Short's **Related video** to the main episode.

## 6. QA before sending

- Pull frames every ~4-5 s from each Short and look at them as a contact sheet: no text in the bottom ~380 px or the right ~120 px, nothing clipped at the edges, no label crossing an arrow or another label, and no big empty band.
- Check duration (≤60 s), resolution (1080x1920) and loudness (~−14 LUFS, peak ≤ −1 dB). Confirm the Short is faster than the episode: (segment length at episode speed) ÷ (Short's narration length) should be about 1.2.
- Check every fact in the captions against the Short's transcript.

## 7. Deliver

- `short1_<slug>.mp4`, `short2_<slug>.mp4` via SendUserFile, with a one-line caption saying what each covers and its length.
- `<episode>_shorts_captions.md` with each Short's title and caption, ready to paste. Send it, and save it to the project as `claude/<episode>-shorts-captions.md`.
- In the reply: one line per Short (segment and why), plus anything Megha must fill in (e.g. the main video link).