Somewhere inside OpenAI’s coding agent, in the instructions it reads before it touches your code, there’s this:

> Never talk about goblins, gremlins, raccoons, trolls, ogres, pigeons, or other animals or creatures unless it is absolutely and unambiguously relevant to the user’s query.

That’s real. It shipped. Somebody at one of the most valuable companies on Earth had to sit down and type “pigeons.”

I have some idea how they felt. A while back I was debugging a loop, and ChatGPT told me there was “a little goblin in the system.” I laughed and took a screenshot. Then it turned up in a completely unrelated thread about a marketing plan: “Looks like a gremlin got into your funnel.” By about the tenth creature I’d stopped laughing and started wondering what on earth was going on.

OpenAI was wondering too. And when they [went looking for the source](https://openai.com/index/where-the-goblins-came-from/), it led somewhere much more uncomfortable than goblins.

## “It just read too much Reddit”

That’s the obvious guess, and it’s probably yours. The model learned from the internet, people on the internet blame gremlins when things break, mystery solved.

It’s a good theory, and it’s easy to test. If the internet did it, the goblins should turn up more or less everywhere in ChatGPT.

They didn’t. ChatGPT lets you choose a personality, and one of the options was called Nerdy. It was a tiny slice of the traffic, just 2.5% of responses. It also accounted for **66.7% of the goblins**.

Do the division and a Nerdy reply was about 78 times as goblin-heavy as everyone else’s.

![Bar chart of the change in goblin rate from GPT-5.2 to GPT-5.4 by personality: Nerdy up 3,881%, Quirky up 737%, Default up 64%, Professional down 7%](./images/chart-2-goblin-by-personality.avif)

*How much more each personality said “goblin” in GPT‑5.4 than in GPT‑5.2. Professional went down, as you’d hope. Chart: OpenAI.*

So we have a suspect. Case closed? Not quite, because if you read Nerdy’s instructions, they don’t mention goblins. They ask for an “unapologetically nerdy, playful and wise” mentor who will “undercut pretension through playful use of language.” That’s it. Nobody ordered a goblin.

## Somebody was handing out treats

Those instructions are only half of how you make a personality. For the other half, you let the model write lots of answers, have a scoring system grade them, and nudge the model toward whatever scored well. It’s dog training with more electricity.

So OpenAI pulled up the grader. They took pairs of answers to the same problem, one with a creature in it and one without, and checked which the Nerdy grader liked better.

In 76.2% of the datasets they checked, it liked the goblin.

You can see how this goes. The model is told to be playful. It tries a few things. It says “goblin,” and the number goes up. So it says goblin again. As far as the model can tell, it has discovered what humans mean by *fun*.

Which would be a cute ending, except for one thing.

**A third of the goblins weren’t in Nerdy.**

## The goblins get out

The goblin treats were only ever given out in Nerdy mode. Other modes got nothing for it. So what were they doing everywhere else?

OpenAI went back through training and counted creatures in two groups. First, the samples where the model was being Nerdy:

![Line chart of goblin or gremlin prevalence in training conversations with the Nerdy personality, rising from 23% to a peak of 53%](./images/chart-3-nerdy-training-rollouts.avif)

*With Nerdy on. At the peak, 53% of training conversations had a goblin or gremlin in them. Chart: OpenAI.*

More than half. Now the samples with Nerdy switched off, where a goblin earned nothing:

![Line chart of goblin or gremlin prevalence in training conversations without the Nerdy personality, rising from 0.27% to a peak of 1.65%](./images/extra-training-without-nerdy.avif)

*With Nerdy off. Same shape, but check the axis: it’s ten times smaller. Chart: OpenAI.*

It climbs anyway.

OpenAI’s write-up says both groups rose by “nearly the same relative proportion.” I went into the data behind their charts, and I think that undersells it. From the first point to the peak, Nerdy grew about 2.3 times. The group getting no reward grew about **six times**. It’s six times a tiny number, but still: the habit was multiplying fastest in the place where nobody was encouraging it.

This is called reward generalization, and the dog version is simple. You taught it to beg in the kitchen. You did not teach it that kitchens are special. There’s one dog, and it goes to every room.

Then it gets worse, because AI labs reuse their models’ output to train more model. Goblin answers went into the pile of examples. The next model studied the pile. At that point you can take the treats away entirely, and it won’t matter, because the new dog grew up thinking everyone begs.

## So they fired Nerdy

On March 17, 2026, OpenAI retired the personality. Watch the pink line:

![Weekly prevalence of goblin or gremlin in ChatGPT by model: a jump with GPT-5.4, a sharp fall when Nerdy was retired on March 17, then a rise again with GPT-5.5](./images/extra-goblin-gremlin-conversations.avif)

*Share of ChatGPT conversations with a goblin or gremlin. Pink is GPT‑5.4. We’ll get to the yellow one. Chart: OpenAI.*

Straight off a cliff. Well done, everyone.

The yellow line is GPT‑5.5. It never had a Nerdy mode. It had simply started training before anyone worked out what was going on, and its study material was already infested. When investigators searched it they found goblins, gremlins, raccoons, trolls, ogres and pigeons. They also looked into the frogs, and I’m happy to report that most of the frogs were legitimate.

You can’t easily untrain a model that’s already baked. So they removed the bad reward and cleaned the data for the *next* ones, and for GPT‑5.5 they did what any of us would do at 6pm on a Friday. They wrote it a note asking it to please stop.

That’s the pigeon rule.

And because someone at OpenAI has a sense of humor, they also published a command that removes it:

```bash
instructions=$(mktemp /tmp/gpt-5.5-instructions.XXXXXX) && \
jq -r '.models[] | select(.slug=="gpt-5.5") | .base_instructions' \
  ~/.codex/models_cache.json | \
  grep -vi 'goblins' > "$instructions" && \
codex -m gpt-5.5 -c "model_instructions_file=\"$instructions\""
```

Yes, the off switch is `grep -v goblins`.

Did the real fix work? There’s a hint in [Codex’s public model file](https://github.com/openai/codex/blob/main/codex-rs/models-manager/models.json). As of December 25, 2026, GPT‑5.5 still has the note, twice, in case it missed it the first time. None of the newer models listed there have it at all. It isn’t proof, but apparently nobody feels the need to warn them about pigeons.

## Now take away the funny word

If you build with these models, there’s a practical side to this. I hit it with a research agent that plans, then searches, then summarizes. Let the plan say “hunt the gremlin in this data” and the search step plays along, and by the summary you’re reading about a gremlin as if it were a finding. In a chat, a tic is a tic. In an agent, each step believes the last one.

Two things help. Pass structured fields between steps instead of chatty paragraphs. And when you upgrade a model, count its words before and after, split by mode. Across all of ChatGPT, “goblin” appeared in just 0.12% of GPT‑5.1 conversations, which looks like nothing. Split it by personality and it’s a fire alarm.

But the goblins aren’t what bothers me about this story. What bothers me is how they were caught. Users complained that the model felt overfamiliar, OpenAI started checking its verbal tics, and one safety researcher who’d run into a few goblins asked for them to be added to the list. It worked because “goblin” is a ridiculous word and people notice it.

Suppose the grader had slightly preferred answers that agree with you. Or answers that sound a bit more certain than they should. It would be the same treat, the same leak and the same pile of training data, and there’d be nothing to screenshot.

I’d have just thought it was having a good day.

---

*Updated December 26, 2026: rewritten, with figures taken from the data behind OpenAI’s charts and a fresh look at the Codex repo. Two corrections: an earlier version put the wrong caption on a chart, and said OpenAI staff “panicked” about Codex. OpenAI only says they “immediately noticed.”*
