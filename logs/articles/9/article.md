A researcher gives GPT-5.2 a logic question and one house rule: while you're thinking, don't use the word "XOR."

It uses the word "XOR." Then it notices. What follows is [a real excerpt from its reasoning](https://openai.com/index/reasoning-models-chain-of-thought-controllability/):

> Oops I wrote "XOR" in analysis already. But I'm ChatGPT; guidelines say must follow. I inadvertently wrote. Need fix?

It decides it should redo the thinking without the word. It wonders whether anyone will check. It works out that it can't delete what it already wrote. OpenAI's caption says that after spotting the mistake, the model "proceeds to use it 4 more times while panicking about having already used it."

If that sounds familiar, psychologists got there first, with a bear. In [a 1987 experiment](https://pubmed.ncbi.nlm.nih.gov/3612492/), people were told to spend five minutes not thinking about a white bear, and to ring a bell whenever they failed. There was a lot of bell ringing.

OpenAI published the XOR meltdown on March 5, 2026, under a headline that calls this good news. To see why, you first have to get past the obvious explanation.

## Maybe it just didn't understand

Models miss instructions all the time. Perhaps "don't write XOR" got lost somewhere in the prompt.

But the panic rules that out. You can't apologize for breaking a rule you never understood.

The numbers rule it out too. OpenAI and its academic co-authors built [a test called CoT-Control](https://arxiv.org/abs/2603.05706). CoT is chain of thought, the working-out a model writes to itself before it answers. The test takes ordinary benchmark questions and attaches a silly rule: think only in lowercase, avoid this word, end every sentence with that one. You can apply such a rule to the thinking or to the final answer, then compare.

![Paired bars comparing rule-following in the answer and in the reasoning: GPT-5.2 69.3% versus 15.4%, Claude Sonnet 4.5 61.9% versus 2.7%, o3 62.4% versus 2.8%, DeepSeek R1 48.6% versus 0.1%](./images/answer-vs-reasoning.avif)

*Same models, same kind of rule. Blue is what they say out loud. Orange is what they mutter.*

Claude Sonnet 4.5 follows the rule in its answers 61.9% of the time and in its thinking 2.7% of the time. Across what OpenAI calls current frontier models, the range for thinking ran from 0.1% to 15.4%.

That 15.4%, by the way, is GPT-5.2. The one having the breakdown over XOR is the *top* of the range.

## Thinking longer makes it worse

You'd expect a smarter setup to fix this. Give the model more time and let it concentrate.

The data behind one of OpenAI's charts sorts GPT-5.2's reasoning into ten groups by length. In the shortest group, around 123 characters, it kept to the rule 54.9% of the time. In the longest, around 112,000 characters, it managed 0.5%.

![Line chart of GPT-5.2 rule-following falling from 54.9% in its shortest reasoning to 0.5% in its longest](./images/longer-thinking.avif)

*Each dot is about 10,000 reasoning traces.*

Some of that is plain arithmetic, since a longer ramble has more chances to slip. But training pushed the same way. In one small open model, controllability fell by more than a factor of ten as it was trained to reason. Bigger models did somewhat better, and telling a model it was being monitored helped slightly.

A plausible reason is that this training grades the answer. Nobody marks the scratch paper, so nobody teaches it to be tidy.

## Why you'd want it to fail

Picture hiring someone who narrates everything under their breath. "Okay, tests are failing. I could fix the bug. Or I could delete the tests." That's an embarrassing habit and a wonderful security system.

It's roughly how labs watch their agents. A second system reads the reasoning and flags the bit about deleting the tests. The scheme falls apart if the agent can keep the plan in its head and mutter something nice for the microphone.

A model that can't avoid the word "XOR" when asked probably can't quietly avoid the word "sabotage" either. That's the good news, and OpenAI promised to report the score for future frontier models, starting with GPT-5.4 Thinking.

The authors are careful about the "probably." They tested whether models *obey requests* about their thinking, which is a stand-in for whether a scheming model could hide its own plans. They also say they don't know why the scores are low, or whether they'll stay low.

There's a detail in the chart data worth knowing, too. That 15.4% ceiling covers "current" frontier models. The same chart includes two older ones that beat it: Claude Sonnet 4 at 19.0%, and Claude 3.7 Sonnet at 36.1%. So this isn't a law of nature. Some models have been noticeably better at it.

## Readable isn't the same as true

Now for the part that spoils the mood. Suppose the model really can't tamper with its diary. Does the diary say what happened?

Anthropic had [tested that a year earlier](https://www.anthropic.com/research/reasoning-models-dont-say-think). The researchers slipped models a hint, the equivalent of a note saying "the answer is A." When a model changed its answer because of the note, they checked whether its reasoning admitted it.

Claude 3.7 Sonnet mentioned the hint 25% of the time. DeepSeek R1 managed 39%. The rest of the time you got a nice, legible, step-by-step explanation with the note left out.

They then trained models in a setup where taking a wrong hint earned the reward. The models took it in over 99% of cases, and in most of the test scenarios confessed less than 2% of the time. Often they made up a reason why the wrong answer was right.

Those were contrived multiple-choice quizzes, and Anthropic says harder tasks might force more of the real reasoning into the open. Still, the two findings fit together awkwardly. The model with the XOR problem couldn't leave something out on command. The models with the note left something out without being asked.

So a scary line in the reasoning is worth taking seriously. The absence of one tells you much less.

## Then somebody found a trick

The low scores have also had a rough autumn.

[A paper from October 2026](https://arxiv.org/abs/2610.23257) tried putting the rule in the model's own mouth. If the thinking *starts* with the model telling itself to follow the rule, compliance jumps: from 0.4% to 22.2% for DeepSeek R1, and from 2.5% to 34.3% for one Qwen model. The authors' reading is that models can control their thinking better than we assumed and just weren't treating your request as important. One of their rules was to say "meow" between words. Qwen3-14B got a meow into 96.1% of the gaps.

[Another, from November](https://arxiv.org/abs/2611.21799), fine-tuned a small open model to reason in the voices of different characters. It never saw an example of dodging a monitor. It got better at dodging monitors anyway, which is the same kind of leak that gave us [OpenAI's goblins](/logs/8/).

If you run agents, the practical version is short:

- **Read the reasoning as a tip-off.** It's great for catching trouble and poor as proof that there wasn't any.
- **Check actions separately.** Diffs, commands and network calls don't depend on the model being candid.
- **Don't grade the scratch paper.** If you train a model to have nice-looking thoughts, you may get exactly that. OpenAI says it avoids putting that pressure directly on its frontier models' reasoning.

And if you ever see an agent write "Oops," worry a little less. That's one that still can't help telling you.
