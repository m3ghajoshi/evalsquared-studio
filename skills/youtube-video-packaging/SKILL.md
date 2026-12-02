---
name: "youtube-video-packaging"
description: "Make the YouTube thumbnail, title options and description (with chapters, sources and hashtags) for a finished Evals Channel video. Use once an episode's video is produced."
---

# YouTube packaging for a produced video

Turns a finished episode (video file plus its script, transcript or captions) into everything needed to upload it: 2-3 thumbnail options, 3-5 title options with one recommended, and a ready-to-paste description with chapters. The channel explains what AI benchmarks actually measure, so the packaging has to be as honest as the episode. Every claim, number and promise in the title, thumbnail and description must appear in the voiceover.

## 1. Gather inputs

- **Video**: the final MP4. Get its duration with `ffprobe`.
- **Words with timings**, in order of preference: the episode's `.srt` captions, a WhisperX `words.json`/`beats.json` from the edit, or a fresh WhisperX run on the video's audio (`--compute_type int8` on CPU).
- **Script / transcript and episode notes**: read the project docs for the episode (e.g. `claude/<episode>-episode-notes.md`, `claude/<episode>-episode-transcript.md`). Use them for the benchmark's correct name, the authors, the sources and facts that must not be confused (for example GDPx is not GDPval).
- **Links**: the benchmark's paper, post or leaderboard, and anything shown on screen (e.g. tweets). If a link is not in the notes, find it. Don't guess a URL.

If no video or transcript is available, ask for it. Don't write packaging from memory of the topic.

## 2. Find the hook

Before writing anything, write down in one line each:
1. **The question the video answers.** Usually the episode's opening hook (e.g. "Do you think an AI could do your job?").
2. **The surprising fact.** The most striking number or result the voiceover states (e.g. "the best model scored 12%").
3. **Megha's take.** The episode's conclusion in her words.

The title, thumbnail and first two lines of the description each pull from these three lines. They should work together, not repeat each other: a thumbnail showing "12%" doesn't need "12%" in the title too.

## 3. Titles (3-5 options, recommend one)

- Hard limit 100 characters. Keep the important part within the first ~60, since longer titles get cut off in search and on mobile.
- Put the benchmark name in each title so search finds it. Use the official spelling.
- Use one of these shapes, and offer a mix:
  - A question to the viewer: "Could AI Do Your Job? The GDPx Benchmark Says…"
  - A surprising result: "The Best AI Scored 12% on This Benchmark"
  - A reframe: "What GDPx Actually Measures (It's Not What You Think)"
- The title must not promise more than the video delivers: no "AI is dead", no "SHOCKING", no all-caps, and no number the video doesn't say. Curiosity is fine, misleading is not.
- After the options, say in one line which one you recommend and why.

## 4. Thumbnail (1280×720 PNG, 2-3 variants)

YouTube specs: 1280×720 (16:9), minimum width 640 px, JPG/PNG, under 2 MB.

Design rules:
- **Match the episode's art style.** Use her hand-drawn stick-figure world: big round heads, simple tunics, muted earthy palette (olive, terracotta, tan, sage), cream paper texture. AI models are square-headed figures. No photos of real people, and no face of Megha (the channel is voiceover only).
- **One idea per thumbnail**: one subject plus one number or short phrase. Up to 4 words of text, in big, heavy type taking up about a third of the frame.
- **One accent color**: reuse the episode's accent (e.g. teal for "judgment" in the GDPx episode) on the key element only.
- **Contrast**: text needs a solid or outlined backing so it reads on cream paper. Keep it out of the bottom-right corner, where YouTube puts the timestamp.
- **Don't repeat the title.** The thumbnail shows the surprise ("12%", a worried model at a podium); the title gives the context.

How to build it:
1. Pull candidate frames from the episode's strongest scenes with ffmpeg, e.g. `ffmpeg -ss <t> -i video.mp4 -frames:v 1 -vf scale=1280:720 frame_<t>.png`. Choose the times from the beat map near the surprising fact.
2. Either use a frame as the background or redraw a simplified, bolder version of the scene as SVG in the same style. Thumbnails need fewer, larger shapes than a video frame.
3. Add the text and accent with PIL (or render the SVG with cairosvg). Check which fonts are installed (`fc-list`) and pick a heavy rounded or hand-lettered face that fits the drawings.
4. Make 2-3 variants that try different ideas (e.g. number-led, character-led, question-led), not color swaps of one idea.
5. **Small-size test**: scale each variant down to 168×94 and 320×180, then look at them with Read. If the text or main subject can't be read at 168×94, simplify and try again.
6. Save as PNG and check it's under 2 MB (otherwise save JPG at quality 90).

## 5. Description

Use this structure. The first ~150 characters show above "…more", so they have to work alone.

```
<Hook line: the question or surprise, 1 sentence>
<What the video covers, 1-2 sentences, in Megha's casual voice>

⏱ Chapters
0:00 <Intro title>
M:SS <Section>
...

📊 About <Benchmark>
<2-3 sentences: who released it, when, what it tests, key setup facts said in the video>

🔗 Sources
- <Paper / blog post title>: <URL>
- <Leaderboard>: <URL>
- <Anything shown on screen, e.g. tweets>: <URL>

#AIBenchmarks #<BenchmarkName> #AIEvals
```

Chapter rules (YouTube only shows chapters if all of these hold):
- The first chapter starts at `0:00`.
- At least 3 chapters, each at least 10 seconds long, in ascending order.
- Take the times from the captions or beat map at real section changes (the hook, what the benchmark is, how it's scored, results, the surprising examples, my take). Aim for 4-7 chapters in a 5-7 minute video.
- Chapter names: 2-5 words, plain, no clickbait ("How GDPx is scored", "Why legal scored zero", "My take").

Other rules:
- Don't include a Substack link or Substack placeholder in the description for now.
- Total description under 5,000 characters. No angle brackets (`<` `>`): YouTube rejects them, so replace every placeholder before uploading.
- Use only figures stated in the voiceover or the episode notes. If the notes and the voiceover disagree, use the voiceover and flag the mismatch to Megha.
- 3 hashtags at the end. YouTube shows the first three above the title. No more than ~5 in total.
- If a link is missing, leave a clear `[ADD LINK: …]` placeholder and list it in the final message, rather than inventing a URL.

## 6. Tags and upload settings (short list)

- 8-15 tags: the benchmark name and its variants, the lab/publisher, the models discussed, and "AI benchmark", "AI evaluation", "LLM evals". These matter less than the title and description, so keep this short.
- Category: Science & Technology. Language: English. Upload the episode's `.srt` as captions instead of relying on auto-captions.
- Altered or synthetic content disclosure: the hand-drawn animation and original music don't need it. Flag it to Megha only if the video includes realistic AI-generated footage or voice that could pass as real.

## 7. Check and deliver

Before sending, check:
- Every number and claim in the titles, thumbnails and description is said in the voiceover (search the transcript for each one).
- Chapter times match the video (spot-check 2-3 by pulling a frame or caption at that time) and meet the chapter rules above.
- Title lengths, description length and thumbnail file sizes are within limits (count them in code, don't estimate).
- Each thumbnail has been looked at at full size and at 168×94.

Deliver:
- Thumbnails: `<episode>_thumb_A.png`, `_B.png`, `_C.png`, sent with SendUserFile with a one-line caption saying which you'd pick.
- `<episode>_youtube_metadata.md` with the title options (recommended one marked, with character counts), the description in a code block ready to paste, the tags, and a list of any `[ADD LINK]` placeholders. Send it with SendUserFile and save it to the project as `claude/<episode>-youtube-metadata.md`.
- In the reply: the recommended title, the recommended thumbnail, and anything Megha must fill in or decide. Don't repeat the whole description.