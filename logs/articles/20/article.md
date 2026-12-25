Here’s an exam question for an AI. Turn a book’s table of contents into Markdown, with this exact spacing:

```text
" | Chapter 1 | 1"
```

And here’s what the hidden answer key accepts:

```text
"  | Chapter 1 | 1"
```

Look at the start. The question shows one space. The answer key wants two. Do precisely what you were told, and you fail.

That’s a real task, `OpenLibrary-77c16d5`, from SWE-Bench Pro, one of the main tests used to say which AI is best at programming. On July 8, 2026, OpenAI [published an audit](https://openai.com/index/separating-signal-from-noise-coding-evaluations/) estimating that about 30% of the benchmark’s tasks are broken. It also took back its own advice to use it.

If you’ve ever picked a coding model from a leaderboard, this is about your leaderboard. (Models have also been caught [finding the answer key](/logs/10/), which is a different problem.)

## Surely it’s just a typo

One bad question in 731 wouldn’t matter. Every exam has one. So the natural reaction is to shrug, fix the space and move on.

To see why that doesn’t work, look at how the exam gets written. Nobody sits down and invents these questions. They’re harvested. You take a real open source project and find a change somebody made. The description of the change becomes the question. The tests that came with it become the hidden answer key. Then you ask the AI to make the same change and run the tests.

It’s a clever idea, and there’s a catch in it. Those tests were written by a person who had *already finished the work*. They check that person’s solution. They were never meant to be fair to a stranger who solved it another way.

OpenAI ran an automated filter over the 731 public tasks and flagged 286 suspicious ones. AI investigators dug through those, with a researcher making the final call. Separately, five experienced engineers reviewed each flagged task.

![Bar chart: OpenAI’s agent-assisted review marked 27.4% of SWE-Bench Pro public tasks as broken, human engineers marked 34.1%](./images/broken.avif)

*Two routes through the same flagged tasks. The humans were harsher. Figures are OpenAI’s.*

The agents called 200 broken. The humans called 249 broken. The damage came in [four kinds](https://openai.com/index/separating-signal-from-noise-coding-evaluations/):

- **Too strict.** The test demands a detail nobody mentioned.
- **Underspecified.** The question leaves out something the test requires.
- **Misleading.** The question points the wrong way. Hello, extra space.
- **Too lenient.** The test barely checks the feature, so half an answer passes.

The first three fail good work. The last one does the opposite, and it leads somewhere odd.

## The score that shouldn’t be possible

Try some arithmetic. This part is mine, using OpenAI’s numbers.

If 200 of 731 tasks are broken, 531 are sound. That’s 72.6% of the exam. So a model that aced every fair question and lost every broken one would score 72.6%.

The best score in OpenAI’s write-up is **80.3%**.

![Bar chart: 72.6% of SWE-Bench Pro public tasks were found sound, while the best reported model score is 80.3%](./images/ceiling.avif)

*My calculation, from the audit’s 200 broken tasks out of 731.*

To get there, a model has to pass at least 56 tasks that the audit says are broken. Use the human reviewers’ count and it’s at least 105.

Some of that is innocent. A broken question isn’t always an impossible one. A lenient test will wave you through, and you can guess a missing requirement and get lucky. But there’s a less comfortable way to know what an unwritten answer key wants, which is to have seen the project before. These are public repositories. OpenAI found exactly that [in the previous benchmark](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/), SWE-bench Verified, where a model’s private reasoning cited release notes that gave the answer away.

The Pro audit doesn’t say how much of the 80.3% is skill, luck, leniency or memory. My sums don’t either. They only show that the top of the scale has stopped meaning “good at the fair questions.”

And the same post says scores went from 23.3% to 80.3% in eight months. That’s a spectacular chart. Some of it is certainly real progress. From the score alone, you can’t tell which part.

## Someone did say

Here’s a sequence I enjoyed.

In February 2026, OpenAI [announced](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/) it would stop using SWE-bench Verified. Among the 138 hard tasks it audited there, 59.4% had material problems. Its advice was to switch to SWE-Bench Pro.

The next day, February 24, a researcher named Jonathan Gabor [posted his own check](https://www.lesswrong.com/posts/nAMhbz5sfpcynjPP5/swe-bench-pro-is-even-worse) of 100 random Pro problems. The title was “SWE-Bench Pro is even worse.” It ended: “But please, please, do not switch to SWE-Bench Pro.”

In May, a company called Datacurve [ran another audit](https://deepswe.datacurve.ai/blog/deepswe) and reported that the grader wrongly rejected good answers 24% of the time and wrongly accepted bad ones about 8% of the time. (Datacurve was launching a rival benchmark, so weigh that accordingly.)

In July, OpenAI wrote: “we retract our earlier recommendation to adopt SWE-Bench Pro.”

You could laugh at that. I’d rather have a lab that publishes the retraction than one that quietly changes the slide. OpenAI has a stake here too, though. It sells coding models, it chose what to audit, and its reviewers worked from tasks its own filter had flagged. What makes the finding solid is that several unconnected people got to a similar place. Epoch AI, an independent research group, went through the audits and [now labels the benchmark “Flawed.”](https://epoch.ai/benchmarks/swe-bench-pro/review) I couldn’t find a public response from Scale AI, whose researchers built it.

## What to do with a leaderboard now

A gap of two points between models on this test is smaller than the pile of questions that don’t work. Treat it as a tie.

For anything you’re going to pay for, make a tiny exam of your own:

1. Pick ten changes from your own project that are already finished, and that aren’t public.
2. Write each request the way you’d explain it to a new colleague.
3. Give the *request* to someone else and ask what’s unclear. If they have questions, the model did too.
4. Let the model work, then **read the ones that fail before you blame it.** Sometimes the test is wrong. Now you know how often: it was about three in ten for the professionals.
5. Read a few that pass, as well. Lenient tests never complain.

Ten honest questions won’t rank the world’s models. They’ll tell you which one can do your work, and that was what you were trying to find out from the leaderboard.

Go back to `" | Chapter 1 | 1"`. The question asks for one space. A model that gives one space gets a red mark, and the red mark goes into an average, and the average goes on a slide as evidence that it can’t code.
