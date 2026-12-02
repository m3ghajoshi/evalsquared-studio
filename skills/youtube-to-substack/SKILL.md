---
name: "youtube-to-substack"
description: "Turn an Evals Channel YouTube video (transcript, audio or link) into an engaging, publish-ready Substack article. Use when asked to write up, adapt or repurpose a video as a post."
---

# YouTube video → Substack article

The goal is a post that stands on its own for a reader who will never watch the video, while making the ones who do want to click play. It is an adaptation, not a transcript: spoken pacing, repetition and "as you can see here" moments get rewritten for the page.

## 1. Gather the source material

Get these before writing anything:

- **The words.** In order of preference:
  1. A transcript the user attached or one saved in the project (e.g. `claude/<episode>-episode-transcript.md`; check with `project_search`).
  2. The narration audio file. Transcribe it in the workspace (try `pip install faster-whisper --break-system-packages`; if the model download is blocked, say so and ask for a transcript).
  3. A YouTube URL. Try WebFetch on it for title/description. The shell usually can't reach YouTube, so if no transcript comes back, ask the user to paste one (YouTube → "Show transcript" → copy) rather than guessing at content.
- **Episode notes and sources** from the project (e.g. `claude/<episode>-episode-notes.md`, `claude/<episode>-youtube-metadata.md`). The metadata doc gives the final title, chapters and source links.
- **The video URL** for the embed and CTA. If missing, leave a clear `[VIDEO URL]` placeholder.

## 2. Distill before drafting

Write a short private outline first:

- **The one-sentence thesis**: what the benchmark *really* tells us (the channel's whole angle is "what it really means"), not just what it measures.
- **3–5 load-bearing moments** from the video: a striking example prompt, a surprising score gap, a flaw in the methodology, a real-world implication.
- **Every number and claim** with where it came from. Anything not backed by the notes/sources gets checked with WebSearch or cut.
- **What the video can show that text can't** (a GIF, a chart, a side-by-side), so you know where images belong.

## 3. Article structure

Target 900–1,600 words. Substack readers skim on phones: short paragraphs (1–4 sentences), H2 section headers, and one idea per section.

1. **Title** (≤ 60 chars): a claim or a question, not just the benchmark name. Give 3 options.
2. **Subtitle** (≤ 120 chars): the stakes in one line. This doubles as the email preview text.
3. **Hook** (first 2–3 sentences): open on the most concrete thing: a specific prompt, a number that doesn't add up, a scene. Never open with "In this post…" or "Today we're looking at…".
4. **Video embed**: the YouTube URL alone on its own line right after the hook (Substack auto-embeds it), with a one-line lead-in like "Prefer to watch? The full episode is here."
5. **What the benchmark is**: plain-language explainer, a short paragraph. One concrete example task, quoted or paraphrased.
6. **What the results say**: the headline numbers, with context (vs. human baseline, vs. other models, vs. last version). A small table if comparing 3+ models.
7. **What it really means**: the analytical heart. Methodology caveats, what's being measured vs. claimed, who benefits from the framing, real-world implications. This is where the post earns its keep over the video.
8. **The takeaway**: 2–3 sentences. A clear opinion, honestly hedged where the evidence is thin.
9. **Close**: a question for comments, then a subscribe nudge and a pointer to the YouTube channel.
10. **Sources**: numbered list of links (paper, leaderboard, blog posts).

## 4. Voice

- First person, Megha's voice: a working evals engineer explaining to smart non-specialists. Reflective, skeptical, occasionally wry; never hype.
- Define jargon once, in passing. No unexplained acronyms.
- Prefer specific over general: "GPT-X solved 41 of 220 tasks" beats "performed modestly".
- Keep it her opinion, not her employer's: no internal or non-public information, ever. If the transcript contains anything that sounds internal, flag it to the user instead of including it.
- Cut spoken-word tics: "so", "basically", "let's dive in", "as I mentioned", visual references ("look at this chart") unless the image is placed there.

## 5. Visuals

Mark image slots inline as `[IMAGE: description — suggested source, e.g. GIF from 02:15 or chart of scores]`. Aim for one every ~300 words. Every chart gets a caption that states the takeaway, not just the subject.

## 6. Check before delivering

- Every number matches the notes/sources; every source link is real.
- Read the hook and takeaway alone: do they make sense without the rest?
- Nothing quoted from third-party articles beyond a short phrase; paraphrase and link instead.
- Word count is in range; no paragraph over ~80 words.

## 7. Deliver

- Make the article a Docs artifact (it exports to Markdown for pasting into Substack's editor), with the 3 title options and the subtitle at the top in a short "Publishing notes" block, then the article.
- Also save the markdown to the project as `claude/<episode>-substack-article.md` with `project_write` so it sits beside the other episode docs.
- In the reply: one line on the angle taken, the recommended title, and anything that needs the user (missing video URL, image slots to fill, claims to double-check).