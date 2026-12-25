# House style: Veritasium structure, Fireship sentences

How articles in `logs/articles` are written. Veritasium decides what order things come in. Fireship decides how long a sentence is allowed to be.

## The structure (Veritasium)

1. **Open on something concrete that shouldn't be true.** An event, a number or a quote, in the first two sentences. No "AI is changing everything" warm-up.
2. **Say the wrong answer out loud.** State the explanation most readers already believe, fairly, as if it could be right.
3. **Break it with evidence.** One measurement that the wrong answer can't survive.
4. **Explain the mechanism.** What actually happens, step by step, with the real code, config or data.
5. **Twist.** The part that is still odd after the explanation. If there isn't one, don't fake it.
6. **Pay off the opening.** Return to the first example, which should now make sense.
7. **Zoom out once.** One idea the reader can use elsewhere. Then stop.

## The sentences (Fireship)

- Short and dense. If a sentence survives deletion without loss, delete it.
- Deadpan. State the absurd fact plainly and move on. Never explain the joke.
- Every joke carries information. If removing it loses only the laugh, remove it.
- Show the actual thing: the command, the diff, the config line, the system prompt.
- Define a term in the sentence where it first appears, in under ten words.
- Say what to do. The reader should leave with a decision or a command.

## Sounding like a person

- Write it the way you'd tell a friend who's good at computers. Contractions, asides, "you", the odd one-word reply.
- Let the reader guess first, then make the guess fail. Voice their objection ("just lock the files, then") and answer it.
- End a section on a problem, not a summary. The next heading picks it up.
- Mix sentence lengths. A run of clipped lines reads as automated as a run of long ones.
- Don't end every paragraph with a slogan. One good last line per article is plenty.
- Set up a running detail and bring it back (the frogs, the refund habit).
- Admit it when you got something wrong. It's more fun to read than authority.

## Titles

Build the title around the strangest true thing in the article, and leave out the explanation: "The Strange Reason OpenAI Had to Ban Goblins", not "Reward Generalization in RLHF". Clickbait is allowed on one condition: the article delivers exactly what the title promises, and someone who reads both doesn't feel cheated.

Search terms go in the `<title>` tag in `logs/{id}/index.html`. The headline is for people.

Don't put a `# H1` in `article.md`. The page prints `title` from `src/data/logPosts.js` above the excerpt, which is where the hook belongs.

The excerpt sits right under the title, so it must not give away the ending.

## Facts

- Every number links to its primary source: the paper, the docs, the repo. Not a blog post about the paper.
- Label what kind of claim it is: *measured* (independent), *vendor-claimed*, or *my opinion*.
- Name what the source did **not** test. Most bad AI comparisons are two benchmarks that never met.
- Date anything that changes: versions, defaults, prices.
- First person is only for things that happened to the author. Never invent an anecdote.
- Corrections go at the bottom, dated, saying what was wrong. Don't fix errors silently.

## Before publishing

- [ ] The first two sentences contain a specific event, number or quote
- [ ] The common wrong belief is stated, then tested
- [ ] Every number has a primary link, opened and checked
- [ ] The question in the title is answered
- [ ] The opening example comes back
- [ ] Read aloud once; anything you would never say is rewritten
- [ ] Each image is described by what it shows, and the caption matches the chart
- [ ] No sentence works equally well in someone else's article
- [ ] `readTime` is word count ÷ 220, rounded up
- [ ] `lastmod`, and `dateModified` in `logs/{id}/index.html`, are bumped

## Why these rules

Backed by research:

- **State the misconception first.** In a study of 364 first-year physics students, videos that raised and refuted misconceptions beat plain exposition by effect sizes of about 0.8. Students with low prior knowledge gained most, and well-prepared students lost nothing ([Muller et al.](https://doi.org/10.1111/j.1365-2729.2007.00248.x); Derek Muller is the creator of Veritasium).
- **No decorative trivia.** Across 58 studies, interesting but irrelevant details made people learn less ([Sundararajan & Adesope, 2020](https://doi.org/10.1007/s10648-020-09522-4)). This is why jokes have to carry the point.
- **Open a question the reader knows they can't answer.** Curiosity comes from noticing a gap in what you know (Loewenstein's information-gap theory, 1994).
- **Honest but strong titles.** Muller separates attention-getting, accurate titles from misleading ones in [Clickbait is Unreasonably Effective](https://www.youtube.com/watch?v=S2xHZPH5Sng).

Judgement, not measurement: the sentence-level rules are a reading of Fireship's "100 seconds" format and interviews about it. No transcripts were analysed.
