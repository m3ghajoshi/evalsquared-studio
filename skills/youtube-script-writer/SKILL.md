---
name: "youtube-script-writer"
description: "Write or edit an engaging, story-first spoken YouTube script (3-4 min) for the Evals Channel: research an idea, then polish it to sound conversational. For informative explainers use educational-script-writer."
---

# YouTube Script Writer and Editor (engaging, story-first)

This is the **engaging** script writer: hook, tension, twist, payoff. Its job is to make people want to keep watching. If the person wants an informative, teach-first explainer (a viewer should be able to explain the topic afterward), use the `educational-script-writer` skill instead. If it is unclear which they want, ask in one short line, defaulting to this one.

One skill for the whole script pipeline: research, write, then edit for the ear. A script is written for the ear. Most drafts, especially ones that start as research notes or a Substack post, are written for the eye: long clause-stacks, passive hedging, undefined terms, numbers with no picture attached. A listener gets one pass at a fixed speed and cannot re-read, so those things lose them.

## Pick the mode

| The person gives you | Mode | Do |
|---|---|---|
| An idea + an intro paragraph (no script yet) | **Write** | Parts A, B, C, then Output (write) |
| An existing script, transcript or Substack draft, asking to edit, tighten, punch up, humanize or check it | **Edit** | Part B only (plus Part C checks), then Output (edit) |
| A script plus an idea to rework or re-research | **Write**, using the script as the draft and the intro as voice anchor | Parts A, B, C |

If the mode is unclear, pick the likeliest and say which in one line. If a required input is missing (idea or intro paragraph for Write; the script for Edit), ask for it in one short message. Do not start researching without the intro paragraph: the voice is half the deliverable. Resolve everything else with a sensible default.

## Hard constraints (all modes)

- **Runtime: 3-4 minutes for new Evals Channel scripts.** About 150 spoken words per minute. Target **450-570 words** of narration, never above **600**. Count spoken text only (not `[VISUAL]` cues, titles, sources). If over, cut; do not speed the reading up. In Edit mode use the person's runtime target if given, but a script from this skill never exceeds 600 words.
- **Spoken, not written.** The script is recorded as audio and laid over a series of GIFs. Every sentence must work by ear.
- **Match the author's voice.** The intro paragraph (or, in Edit mode, an older episode or the lines in the draft that already sound most like speech) is the voice anchor. The intro is used as the opening of a new script, lightly tightened only if needed, unless the person says otherwise. Borrow mechanics from the reference creators below, never their personality or catchphrases. A script that sounds like an imitation of Cleo is a worse edit than one that sounds like the author on a good day.
- **Every factual claim is traceable** to a source found during research (or, in Edit mode, already in the draft). No numbers from memory.
- **Copyright:** paraphrase. Any direct quote is under 15 words, one per source.
- **No employer disclosure line** in any script, even when the topic involves the author's employer or a competitor. Base content only on public material. If an edited draft has one, remove it and note the removal.
- **No "why this belongs on an evals channel" lines.** The channel covers many topics. Never add a line that justifies the topic's place on the channel or ties it back to evals (for example "a health check is just an eval"). If a draft has one, remove it and note it. Let the story stand on its own.

---

## Part A: Research and structure (Write mode only)

### A1. Research before writing

Research deeply, then compress ruthlessly. The audience can tell when a short script comes from shallow research.

1. **Find the primary source first**: the paper, report, benchmark page, company post, filing, dataset or transcript. Fetch and read it; do not rely on summaries of it. For benchmarks and evals, open the tasks, read the methodology and look at how the score is built.
2. **Run separate searches for each angle**, not one combined query: the primary source; the strongest supporting take; the strongest critical take; coverage and social reaction; current numbers and dates. For a contested idea, search each side separately.
3. **Look for what the headline misses.** The best scripts answer "what is everyone overlooking?" Candidates: how the number is constructed, who wrote or funded it, sample size and variance, what is excluded, incentives of the source, scaffold vs model differences, definitions that quietly change the meaning.
4. **Verify every number** against its source. Check dates. Where sources conflict, say so in your notes and either resolve it or narrate the disagreement honestly.
5. **Pick one concrete example** (a real task, a real quote under 15 words, a real failure, a real number) that makes the abstract point tangible. One vivid example beats five thin ones.
6. Keep a running list of sources (title + URL) and a one-line note on what each supports.

Scale effort to the topic: usually 8-15 searches/fetches. Use subagents for parallel angles if available; otherwise do it directly.

### A2. Profile the voice from the intro paragraph

Before writing, note (privately, in a few lines):

- **Person and stance**: first-person "I"? Addresses "you"? Insider, skeptic, explainer, enthusiast?
- **Sentence rhythm**: average length, fragments, punchy one-liners after long sentences, rhetorical questions.
- **Register**: casual vs formal, contractions, slang, jargon level, how technical terms are introduced.
- **Devices**: humor type (dry, wry, self-deprecating), analogies, lists of three, repetition, direct challenges to common takes, numbers-first openings.
- **Opening move**: cold open on a surprising fact? A contrarian claim? A question?
- **Signature phrases** to echo sparingly.

Evals Channel house voice (from the GDPx episode): conversational first person; an insider who "actually opened the tasks" and read the transcripts; opens with a surprising fact or a split in public reaction; reframes a binary debate ("both camps are wrong"); explains terms in plain language with a human analogy ("like testing a new hire by handing them a perfectly organized folder"); uses specific numbers; ends by asking whether to trust the thing, for the right question. The intro paragraph still wins if it differs.

### A3. Find the angle and structure (3-4 minutes)

One video, one idea. Choose a single thesis more interesting than the headline and cut everything that does not serve it.

| Beat | Time | Words | Job |
|---|---|---|---|
| Hook | 0:00-0:20 | ~50 | The intro paragraph: surprising fact, tension or contrarian take. A reason to stay. |
| Context | 0:20-0:55 | ~80 | What it is and why anyone cares, in plain words. Quick "who I am" only if the intro already does it. |
| Look inside | 0:55-2:15 | ~200 | The core: open the thing up. The concrete example, how the number/claim is built, what it really measures. |
| What's missed | 2:15-2:55 | ~110 | The overlooked caveat, twist or reframe. The payoff. |
| Verdict + close | 2:55-3:30 | ~85 | A clear takeaway the viewer can repeat, and a forward-looking line or question. Short call to action in the creator's voice. |

Rules:
- The times above assume a ~3:30 video. Stretch the middle beats to reach 4:00 if the idea earns it; never go past 4:00 and never pad to reach 3:00.
- Hook within the first 15 seconds. No throat-clearing, no "in this video we will."
- Introduce each number or term once, simply, then reuse it. Two or three statistics in a row at most.
- Plant a small open loop early ("but the number isn't the interesting part") and close it before the end.
- Have a take. Say what the evidence supports and where it is uncertain. Do not both-sides everything into mush.
- Re-hook around the midpoint ("but here's what I found when I looked closer").

### A4. Draft with visual cues

Draft the narration following Part B's sentence rules as you write (so the first draft is already close to spoken). After each paragraph add a short `[VISUAL: ...]` line suggesting the GIF or imagery (reaction GIF, metaphor made literal, animated chart, screen of the real artifact). Aim for a change every ~3-6 seconds of narration. Cues are suggestions, not part of the word count. Avoid copyrighted characters or logos where possible. Mark a beat of silence or emphasis with a line break, not stage directions.

---

## Part B: Edit for the ear (Edit mode, and the polish pass in Write mode)

In Write mode, run this on your own draft before delivering, and treat your research facts as settled. In Edit mode, the facts and sources in the draft are settled; if a fix needs new research, flag it rather than researching.

Reference mechanics are studied from Cleo Abram (primary; moderate-confidence evidence from caption transcripts of about 14 videos plus interview recaps) and Ask Cat GPT (provisional; low confidence, since no video transcripts were readable and what is known comes from secondary pages about her short-form posts). Borrow how terms are glossed, how numbers get a human scale, where short sentences land. Keep the author's personality.

**Edit level:** default **standard**. Offer **light** (scorecard plus flagged lines with suggested fixes, no full rewrite) or **heavy** (propose a beat outline first, restructure) if the draft calls for it or the person asks. Write mode always uses standard.

### B1. Measure first
Save the script to a file, then save the analyzer below as `analyze.py` and run `python3 -I analyze.py script.txt 540` (second argument is the target word count; optional). It is deterministic and catches what the eye skips. Treat output as leads, not verdicts: sentence splitting and jargon detection are approximate, it only sees digits (a number spelled out as "twelve" is not counted), and it cannot judge whether a line scans aloud.

```python
import re, sys, statistics as st
raw = open(sys.argv[1], encoding="utf-8").read()
target = int(sys.argv[2]) if len(sys.argv) > 2 else None
keep = [l for l in raw.splitlines() if not re.match(r"\s*(#|\[.*\]\s*$|(title|subtitle|sources?)\s*:)", l, re.I)]
text = re.sub(r"\[[^\]]*\]|[*_`>]", "", " ".join(keep))
for a in ["U.S.", "e.g.", "i.e.", "vs.", "Dr.", "Mr.", "Mrs."]:
    text = text.replace(a, a.replace(".", "․"))
sents = [s.replace("․", ".").strip() for s in re.split(r"(?<=[.!?])[\"')]*\s+(?=[\"'(]?[A-Z0-9])", text) if s.strip()]
wc = lambda s: len(re.findall(r"[A-Za-z0-9$%][\w'’$%.,-]*", s))
L = [wc(s) for s in sents]; N = sum(L); low = text.lower()
first = lambda s: (re.match(r"[\"'(]*([A-Za-z']+)", s) or [0, ""])[1].lower()
PIV = {"so", "but", "and", "okay", "ok", "wait", "well", "now", "right", "look"}
WRITTEN = ["furthermore", "moreover", "additionally", "subsequently", "consequently", "utilize", "comprises", "in order to", "in terms of",
           "it is important to note", "it should be noted", "it is worth noting", "in conclusion", "in this video", "welcome back", "delve", "leverage", "robust", "substantial", "significantly"]
DOWN = ["simply", "obviously", "of course", "as you know", "clearly", "needless to say"]
HEDGE = ["may", "might", "could", "perhaps", "possibly", "potentially", "appears", "seems", "suggests", "arguably", "somewhat", "likely"]
GLOSS = ["meaning", "means", "that is", "that's", "in other words", "basically", "think of", "like ", "imagine", "called", "stands for", "short for", "the code that", "error bars"]
JARGON = ["saturat", "contaminat", "scaffold", "harness", "held-out", "leaderboard", "rubric", "grader", "agentic", "rollout", "overfit", "variance", "confidence interval", "baseline", "ceiling"]
hits = lambda words: {w: len(re.findall(r"\b" + re.escape(w) + r"\b", low)) for w in words if re.search(r"\b" + re.escape(w) + r"\b", low)}
print(f"Length: {N} words, ~{N/150:.1f} min at 150 wpm" + (f" (target {target}, over by {max(0, N-target)})" if target else ""))
print(f"Sentences: {len(L)}; mean {st.mean(L):.1f}, median {st.median(L)}, longest {max(L)}; {round(100*sum(n<=5 for n in L)/len(L))}% are <=5 words")
if st.mean(L) < 9 and len(L) >= 15 and max(L) <= 22: print("STACCATO: all short. Let some ideas run as one 15-25 word sentence, then land short.")
print("Over 35 words:", [(i + 1, n) for i, n in enumerate(L) if n > 35] or "none")
runs, cur = [], []
for i, n in enumerate(L + [0]):
    if n > 22: cur.append(i + 1)
    else:
        if len(cur) >= 3: runs.append((cur[0], cur[-1]))
        cur = []
print("Dense runs (3+ sentences >22 words, no short beat):", runs or "none")
op = [first(s) for s in sents]
print(f"Pivot openers: {sum(w in PIV for w in op)} ({round(100*sum(w in PIV for w in op)/len(op))}%); stacked 3-in-a-row at:", [i + 1 for i in range(len(op) - 2) if all(w in PIV for w in op[i:i + 3])] or "none")
spoken = len(re.findall(r"\w+(?:n't|'s|'re|'ve|'ll|'d|'m|n’t|’s|’re|’ve|’ll|’d|’m)\b", text))
stiff = {w: len(re.findall(p, text, re.I)) for w, p in [("it is", r"\bit is\b"), ("do not", r"\bdo not\b"), ("cannot", r"\bcannot\b"), ("that is", r"\bthat is\b"), ("is not", r"\bis not\b")] if re.search(p, text, re.I)}
print(f"Contractions used: {spoken}; uncontracted: {stiff or 'none'}")
print("Written-register phrases:", hits(WRITTEN) or "none"); print("Talk-down words:", hits(DOWN) or "none")
print("Passive-looking:", len(re.findall(r"\b(?:is|are|was|were|be|been|being)\s+(?:\w+ly\s+)?(?:\w+ed|shown|made|done|given|seen|taken|known|found|built|written)\b", text, re.I)))
print("Parentheticals/semicolons:", len(re.findall(r"\([^)]{3,}\)", text)), "/", text.count(";"))
q = [i + 1 for i, s in enumerate(sents) if s.endswith("?")]
addr = 100 * len(re.findall(r"\b(?:you|your|we|let.s|our)\b", low)) / N
print(f"Questions: {len(q)} (first quarter: {sum(i <= max(1, len(sents)//4) for i in q)}); you/we/let's per 100 words: {addr:.1f}")
print("Hedges per 100 words:", round(100*sum(hits(HEDGE).values())/N, 1), "| sentences with 2+ hedges:", [i + 1 for i, s in enumerate(sents) if sum(bool(re.search(r"\b" + h + r"\b", s.lower())) for h in HEDGE) >= 2] or "none")
num = [i + 1 for i, s in enumerate(sents) if re.search(r"\d", s)]
print("Stat stacks (3+ numeric sentences in a row):", [(a, a + 2) for a in num if a + 1 in num and a + 2 in num and a - 1 not in num] or "none")
unq = [a for a in dict.fromkeys(re.findall(r"\b[A-Z]{2,}[A-Za-z]*\b", text)) if not any(g in " ".join(sents[next(i for i, s in enumerate(sents) if a in s):][:3]).lower() for g in GLOSS)]
unj = [j for j in JARGON if re.search(r"\b" + j, low) and not any(g in " ".join(sents[next(i for i, s in enumerate(sents) if re.search(r"\b" + j, s.lower())):][:3]).lower() for g in GLOSS)]
print("Possibly unglossed (may be false positives):", unq + unj or "none")
o = " ".join(sents[:5]); e = " ".join(sents[-3:]).lower()
has_num = bool(re.search(r"\d", o)); clear = bool(re.match(r"\s*(hi|hey|hello|welcome|in this video|today we)", o, re.I))
print(f"Opening: number in first 5 sentences={has_num}, questions={o.count('?')}, throat-clearing={clear}")
fwd = bool(re.search(r"\?|next time|next one|coming up|i.ll be watching", e)); sell = bool(re.search(r"like and subscribe|smash|hit the bell", e))
print(f"Ending: question/forward look={fwd}, hard sell={sell}")
```

If Python is unavailable, do the same checks by eye from the lists in B3 and B4.

### B2. Read it aloud, in your head
Go through the script as a narrator would. Mark every spot where you would run out of breath, trip over a clause, or hear a phrase nobody says out loud ("it is important to note"). This finds what the analyzer cannot: a 20-word sentence that still does not scan, or a 40-word one that flows fine.

### B3. Structure pass
Ask the question, not just the checkbox.

**Opening** (for a 3-4 minute video, the first 20-30 seconds; Cleo's own openings run 45-110 seconds in 12-23 minute videos because she has a camera and a scene, so compress)
- A concrete number, scene or split in opinion in the first few sentences, no throat-clearing.
- One or two questions the video will actually answer, plus a one-line roadmap. Her recipe: scene, quantified stakes, two or three questions, roadmap, a spoken handoff.
- Optional (Ask Cat GPT pattern, low confidence): name what the listener already thinks or dreads before teaching, as in "I know you don't wanna hear about AI, okay?". Only if it fits the author.

**Middle**
- A countable spine (three things, five tests) so the listener always knows where they are.
- Each abstract idea gets at least one of: plain description, human-scale number, analogy, demo. One running analogy introduced early, called back by name, and revised as understanding deepens, rather than a new analogy each paragraph.
- A human or comic beat, failure or surprise in each section, and a re-hook around the midpoint ("here's the kicker", "but before I show you"). Each section ends on a tension the next one answers.
- Statistics broken up: no more than two or three in a row.
- Honest caveats built in. Flag simplifications as simplifications, and state small samples.

**Ending**
- Widen from the specific thing to what it means, give the viewer one sentence they can repeat, and loop back to the opening question, line or joke.
- Any call to action is short, soft and after the payoff. Several of Cleo's videos have none; a hard-sell line before the payoff is the weakest option.

### B4. Sentence pass
- **Rhythm.** A long setup sentence (clauses chained with "and", "so", "but") is followed by a short landing of one to four words rather than another long sentence. Break up stretches where every sentence is the same length, and split sentences over about 35 words. These thresholds are rules of thumb: leave a long sentence alone if it reads smoothly aloud. Watch the opposite failure: if every sentence is short the script sounds like a telegram. Let an idea run as one connected 15-25 word sentence, then land it short.
- **Register.** Contractions. Swap written connectors for spoken ones (table below). Cut "it is important to note that" and say the thing. No filler openers ("Basically," "Let's dive in") unless the author's voice clearly uses them.
- **Pivots.** "So", "But", "And", "Okay", "Wait", "Well" are good in small doses and a tic when stacked. Flag three in a row, or a script where nearly every sentence starts that way. Do not add any to an author whose voice does not use them.
- **Glossing.** Every term gets its meaning within a sentence or two: plain description first and label second ("flooding a system with fake traffic, what's called a denial of service attack"), or label then a one-clause gloss. If a gloss would take too long, cut the term. Spell out acronyms the way they are spoken on first use; avoid stacked abbreviations.
- **Numbers.** One number per beat. Say numbers the way you would speak them and round where rounding is honest ("about one in eight"). A big or small number gets a human-scale comparison (a hair as wide as the Earth; one answer a minute for nine days). Verify any arithmetic you add.
- **Hedging.** State known things flat. Mark the one unknown thing once, with an attribution or first-person marker ("we don't really know", "some researchers think", "I think"). Replace stacks like "may potentially suggest" with one marker; keep opinion separate from fact.
- **Voice.** Active verbs and named actors. Replace "it has been shown" with who showed it, or ask the author if the source does not say.
- **Address.** Where natural, "you", "we" and "let's", and voice the listener's likely objection and answer it in the same section ("so we solved it, right?" then a flat no).
- **Ear.** No parentheticals, nested clauses, tables or anything that only works on a page. Anywhere you run out of breath, split the sentence.
- **Tone.** Earnest and optimistic without hype, briefly self-deprecating, humor tied to the topic that never undercuts a fact.

| Written | Spoken |
|---|---|
| Furthermore / Additionally / Moreover | And / Plus / Also, or just start the next sentence |
| However | But |
| Therefore / Thus / Consequently | So |
| In order to | To |
| It is important to note that | (cut it, then say the thing) |
| In terms of methodology | How they scored it |
| Utilize | Use |
| Substantial / significant | Say the number, or "big" |
| In conclusion | (cut; state the takeaway) |

### B5. Guard the facts
Editing for sound must not change what is claimed. Credibility is accuracy, so this outranks every style rule.
- Never add a statistic, date, name, quote or source that is not in the draft or your research notes. If a scale comparison needs an outside fact, ask the author or mark `[CHECK: ...]`. Do not guess.
- Do not turn a hedge into a certainty or the reverse. When shortening "may not generalize", keep the uncertainty.
- Keep every number the author gave unless cutting it is a deliberate choice you list in the change log.
- Remove any employer disclosure or "why this is on an evals channel" line and note it in the change log (see Hard constraints).

### B6. Re-measure
Save the edited script to a file and run the analyzer again. Report real "after" numbers, not estimates, and check that the flags you set out to fix are gone and no new ones appeared (common one: breaking long sentences into pivots that now start three sentences in a row).

If the input was an auto-transcript of narration the author already recorded, two extra rules apply. First, separate transcription artifacts (stutters, false starts, missing sentence breaks, inconsistent spellings such as "per cent" and "percent") from real writing problems, and fix the artifacts without treating them as the author's style. Second, say which edits would need a re-record or a trim in the audio edit, so the text and the take do not silently diverge.

### B7. Don't overdo it
Every device applied everywhere sounds like parody. At most about one "imagine" or scene per minute, one running analogy, one direct question per section, and no more than one joke you are unsure about. If a part already passes a check, leave it alone: preserve the author's good lines word for word, and say you did.

---

## Part C: Final checks (before delivering, both modes)

1. **Word count** of narration only, measured with the analyzer: 450-570 target, 600 hard max (3-4 minutes). State the count and estimated runtime (words / 150).
2. **Fact check**: every number, date, name and quote matches a source. Remove anything you cannot verify.
3. **Voice check**: reread the intro paragraph (or voice anchor), then the script. Would the same person say all of it? Fix drift, especially drift toward the reference creators.
4. **Insight check** (Write mode): does the script say something the headline coverage did not? If not, dig deeper or change the angle.
5. **Ear check**: no sentence that is hard to say aloud.
6. **Quote check**: any direct quote under 15 words, one per source.
7. **Constraint check**: no employer disclosure, no "belongs on an evals channel" framing.

## Rewrite examples
Original illustrations on AI-benchmark material. Use them to name the move; never paste them into a script, and write the rewrite in the author's own register.

- **Gloss, plain first.** Stiff: "Benchmark contamination, wherein test items inadvertently appear in a model's training corpus, may compromise the validity of reported performance." Spoken: "Imagine you're studying for an exam, and the night before, someone slips you the exact questions. You ace it. But did you learn anything? That's contamination. The test was in the training data. So the score? Basically meaningless."
- **Number to human scale.** Stiff: "The dataset comprises 12,500 problems, a substantial increase over its predecessor." Spoken: "12,500 problems. Answer one a minute and that's about nine days, no sleep." (12,500 minutes is about 8.7 days; say "about".)
- **One attributed hedge, the rest flat.** Stiff: "It has been suggested by some researchers that these results may not generalize." Spoken: "Some researchers think this score won't hold up outside the lab. Honestly? We don't know yet. But here's what we do know: the test hasn't changed since 2022." (Keep a fact like that only if the source says it.)
- **Scene and question as a hook.** Stiff: "The evaluation assesses an autonomous agent's capacity to identify and exploit vulnerabilities in a sandboxed environment." Spoken: "Here's the test. Put an AI agent in a locked room and tell it to find a way out. No hints. Then we watch. Does it pick the lock, or find a door nobody knew was there?"
- **Break a stat stack.** Stiff: "The model scored 31%, the runner-up 29.9%, the human baseline 74%, the previous record 22%." Spoken: "31 percent. That's the top score, and the runner-up is just over a point behind. Now the humans? 74. So the gap isn't between two models. It's between all of them and a person."
- **Split the long sentence, land the short one.** Stiff: "The tasks were curated by contractors who selected issues resolved by human maintainers, and each task is graded by hidden unit tests, some of which may be overly strict and could penalize valid solutions." Spoken: "Contractors picked the tasks. They chose bugs that real maintainers had already fixed. Then each answer gets graded by hidden tests. Some of those tests are strict. Too strict, maybe. A correct fix can still fail."
- **Everyday reframing (low confidence, optional).** Stiff: "Large language models generate text by predicting the most probable subsequent token." Spoken: "It's basically autocomplete. Really fancy autocomplete. It guesses the next word, then the next, and keeps going." Add a one-line honest limit if the simplification is load-bearing.
- **Ending that widens and loops back.** Stiff: "In conclusion, the benchmark is a valuable contribution, but results should be interpreted with caution." Spoken: "So should you trust the number? For one question, yes: can it fix a bug without help? For the bigger one, whether it replaces an engineer, it's silent."

## Output (Write mode)

Deliver, in this order:

1. **Title options** (3, plain and curiosity-driven, no clickbait the script does not pay off).
2. **The script**: narration paragraphs, each followed by its `[VISUAL: ...]` line. Narration is plain prose with no markdown inside it so it can be pasted straight into a recording or text-to-speech tool.
3. **Stats line**: narration word count and estimated runtime, measured with the analyzer.
4. **Fact notes**: each key claim mapped to its source, flagging anything uncertain or disputed.
5. **Sources**: `[Title](URL)` list of everything the script draws on.
6. **Polish note** (two or three lines): the main spoken-voice fixes made in the edit pass, and anything left alone on purpose. Do not dump a full change log.
7. **Optional**: one line offering a tighter 90-second cut or a punchier alternate hook.

The script is writing the creator will record and may revise, so make it a doc (for example in the Docs type) when a document is the right container, and save it to the Evals Channel project alongside the other episode materials. If the person only wants to skim it, give the script in the reply instead.

## Output (Edit mode)

Deliver in this order, scannable, because the author is mid-production:

1. **Verdict** (two or three sentences): does it sound spoken, and what is the biggest single issue. Mention runtime only if it changed meaningfully or is over target.
2. **Scorecard**, one row per area with a status and one line of evidence: Opening, Middle structure, Sentence rhythm, Register, Glossing, Numbers, Hedging, Ending. Statuses: Strong, Fine, Needs work, Not assessable (for example when an excerpt has no ending).
3. **Edited script**: paste-ready spoken text with no markdown inside the narration. Keep the author's `[VISUAL: ...]` cues. Mark anything needing the author's input with `[CHECK: ...]`.
4. **What I changed and why**: the five to eight changes that matter, each a short before and after plus the reason. Name the pattern; do not list every edit. Also list what you deliberately left alone.
5. **Questions for you**: facts to verify, a comparison you want a real number for, a term you could not gloss without help.
6. **Stats line**: words and estimated runtime, before and after, measured with the analyzer.

If the draft is already strong, say so and give a few precise suggestions instead of rewriting for the sake of it. For long, keepable scripts, put the edited version in a document (a Docs artifact where available) and keep the verdict and change log in the reply; for short ones, put everything in the reply.

## Scope and extending
- This skill writes and edits scripts. It does not produce the Substack version, the thumbnail, or the YouTube title/description package (separate skills).
- Ask Cat GPT is under-evidenced. If the person pastes six or more transcripts of her videos, or of any creator they want to sound like, read them, compare the patterns above against them, and offer to propose an updated version of this skill saying which patterns are confirmed, which are wrong, and what is new. Do this only when asked or when transcripts are given.

## Anti-patterns
- A tour of everything known about the topic. One thesis only.
- Summarizing the headline and stopping. The value is in what is under it.
- An overlong script that needs fast reading to fit. Cut instead.
- Rewriting the author's voice into Cleo's. Borrow mechanics, not personality or catchphrases.
- Generic AI-explainer phrasing that does not sound like the intro paragraph.
- Unverified stats, invented quotes, or confident claims the sources do not support. Adding facts, numbers or analogies that were not checked.
- Hedging every sentence. State what is supported; flag what is not once.
- Applying every spoken-voice pattern to every paragraph.
- Flagging only. A verdict with no rewrite is rarely what a creator mid-production wants (unless they asked for a light edit).
- Over-cutting. Do not trim the one vivid example or the honest caveat to save words; cut throat-clearing and the third example instead.
- Trusting the analyzer over your own ear.