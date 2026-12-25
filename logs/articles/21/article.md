Imagine sitting a puzzle exam where, after every single move, someone wipes your memory. You keep a list of the moves you’ve made and a few scribbled notes. You lose every thought you had while making them. Next move, please.

You’d do badly. So did GPT-5.6 Sol. On the public set of a benchmark called ARC-AGI-3 it scored 13.3%.

Then OpenAI [switched on two settings](https://openai.com/index/how-two-settings-tripled-our-arc-agi-3-scores/). Same model, same games: **38.3%**.

![Bar chart of ARC-AGI-3 public set scores: official harness 13.3%, with retained reasoning and compaction 38.3%, average human tester about 48% by OpenAI’s estimate](./images/two-settings.avif)

*Public games only. The model’s scores and the human estimate are OpenAI’s.*

The easy reading is that a company didn’t like its grade and found a way to raise it. That’s a fair suspicion. It also gets harder to hold once you see what the settings were, and then harder to drop once you see why the examiners had left them off.

## Games with no instructions

ARC-AGI-3 is a set of small 2D games. You get no rules and no goal. You press things, watch what changes and work it out. [You can play them yourself](https://arcprize.org/tasks), which explains the difficulty faster than I can.

People are good at this. Every game has been [beaten by at least two ordinary humans](https://arcprize.org/blog/arc-agi-3-human-dataset). In May 2026 ARC Prize [went through 160 replays](https://arcprize.org/blog/arc-agi-3-gpt-5-5-opus-4-7-analysis) from two leading AI models and found them mistaking the games for Tetris, Frogger and Pong.

(If humans can finish all of them, why is the human bar at 48%? Because the score counts moves. Take twice as many moves as the typical player and you don’t get half marks. The ratio [is squared](https://arxiv.org/html/2603.24621), so you get a quarter. The 48% is OpenAI’s estimate for an average tester, worked out from the official logs.)

An AI can’t hold a mouse, so a program sits in between. It shows the model the screen, takes its move, and decides what the model gets to see next. That program is called a harness. The two settings live there.

## Setting one: may I keep my thoughts?

Models like this one write private reasoning before they act. “The blue thing rotated, so maybe the button controls direction, so next I’ll try...” That’s where the actual learning is.

The official harness [threw it away after each action](https://openai.com/index/how-two-settings-tripled-our-arc-agi-3-scores/). The model could see its past moves with brief notes, and had to reconstruct its whole theory of the game, every turn, from scratch.

**Retained reasoning** keeps those thoughts.

## Setting two: may I summarize?

Conversations with a model have a size limit. When this one passed 175,000 characters, the harness deleted the oldest part. That sounds roomy until you know each screen is a 64 by 64 grid of text. Epoch AI, which reviews benchmarks, puts it at [roughly 10 to 14 frames](https://epoch.ai/benchmarks/arc-agi-3/review) of memory.

So the lesson from move three was gone by about move seventeen.

**Compaction** writes a summary of the old part before dropping it.

![Diagram: with the standard harness the model sees a frame, thinks, moves, and its reasoning is discarded; old frames drop off after 175,000 characters](./images/loop.avif)

*One turn under the original setup. The step in orange is where the learning went.*

OpenAI says the model also used six times fewer output tokens with both on, which makes sense. Thinking is expensive when you have to do all of it again each turn.

Both settings are ordinary. They’re what ChatGPT and Codex already use. So who would build a test without them?

## The examiner has a point

ARC Prize did it on purpose, and explained why in [its paper](https://arxiv.org/html/2603.24621) months earlier.

A harness can hide a lot of human cleverness. ARC Prize had researchers build one around three of the games, then tried it on others. On one game, Claude Opus 4.6 went from 0.0% to **97.1%**. On a different game, the same model with the same harness stayed at 0.0%. The harness had learned the game. The model hadn’t learned anything.

So the rule was to give everyone the same bare interface and see what the *model* brings. As the paper puts it, “future AGI systems will not need task-specific external handholding to approach new tasks.”

It’s a good rule. It also makes comparisons fair, since every company’s model gets the same treatment.

But is remembering your own thoughts “handholding”? OpenAI’s settings contain nothing about these games. They’d be the same for writing an email. You wouldn’t call it cheating if a student remembered question one while doing question two.

Put it that way and the two sides are answering different questions:

- **ARC Prize:** what can the model do when nobody helps, and everybody is treated the same?
- **OpenAI:** what can the thing people really use do?

There’s a caveat on OpenAI’s number as well. It’s from the public games, and ARC Prize [says](https://arxiv.org/html/2603.24621) those are “materially easier than the private set” and that it won’t put public scores on its official leaderboard. OpenAI ran the comparison itself, on its own model, and it sells the API it recommends at the end. On the official test, the same model had 7.8%.

I couldn’t find a direct reply from ARC Prize to the July 29 post. What it did next was better than a reply.

## They ran both

On September 3, 2026, ARC Prize [tested OpenAI’s newer model](https://arcprize.org/blog/astra), GPT-6 Astra, itself, on games that aren’t public. Once with its standard harness. Once with what it calls a Provider Adapter, which keeps reasoning and uses compaction.

![Bar chart of GPT-6 Astra at max effort on ARC-AGI-3 semi-private games: standard harness 62.7%, provider adapter 98.6%](./images/astra.avif)

*A different model and a harder set of games, so don’t compare these with the first chart. Measured by ARC Prize.*

At the same effort level: 62.7% against 98.6%. The better run was also cheaper, about $17,300 against $26,100. With reasoning effort set to “none”, the adapter run still got 96.7%, which beats the standard harness at full effort.

ARC Prize’s post has a section called “Two Harnesses, Two Questions”. It stands by the bare version, saying “We believe a future AGI should be able to solve ARC-AGI-3 under these conditions.” It also says that from now on it will publish both numbers, clearly labelled.

Nobody had to lose. The leaderboard got a second column.

## Check your own settings

This part costs you nothing. If you’ve built anything on a model’s API, you wrote a harness, perhaps without calling it one. It may be wiping the model’s memory right now, and the symptom looks just like a dumb model: slow, repetitive, re-deriving things it knew a minute ago.

Three things to look at:

1. **Does reasoning survive between tool calls?** On OpenAI’s Responses API, passing the previous response’s ID does it:

   ```python
   next_step = client.responses.create(
       model=MODEL,
       previous_response_id=last.id,
       input=tool_results,
   )
   ```

   Other providers have their own way. Look for it in the docs before you upgrade to a bigger model.
2. **What happens when the conversation gets long?** If the answer is “we drop the oldest messages”, the first thing to go is whatever it learned at the start.
3. **When you read a benchmark, find the harness.** If the table doesn’t say which one was used, you’re looking at half a result. Then check that [the questions work](/logs/20/).

I’d still like to see a model play these games with nothing but its own notes, the way ARC Prize wants. That’s the harder feat and it means more. But if you’re choosing a tool, test it with its memory switched on. You’d ask the same for yourself.
