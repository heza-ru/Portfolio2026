On April 2, 2026, an engineer opened [a GitHub issue](https://github.com/anthropics/claude-code/issues/42796) with the title "Claude Code is unusable for complex engineering tasks with the Feb updates."

She brought receipts: 6,852 session files, 234,760 tool calls, week-by-week tables. In her team's logs, Claude had gone from reading 6.6 files for every edit to reading 2. It had become the colleague who fixes your code without opening it first.

The report also had an unusual analyst. "This analysis was produced by Claude," it says. Claude had been asked to review its own work, and it wasn't impressed.

People had been grumbling for weeks. Anthropic had been looking into it since early March. And, [by its own account](https://www.anthropic.com/engineering/april-23-postmortem), neither its internal use nor its tests could reproduce the problem at first.

So who was wrong?

## The two popular theories

Theory one: they secretly made it dumber to save money. Every AI company gets accused of this, about every model, roughly monthly.

Theory two: it's in your head. The magic wears off, your project gets messier, and you start noticing the mistakes you used to forgive.

Anthropic's postmortem, published on April 23, 2026, supports neither. It says the company never intentionally degrades its models, and that the API was unaffected. By its account, the model underneath was fine.

What changed was everything wrapped around it, three times.

![Timeline: March 4 default effort lowered, March 26 caching bug ships, April 7 effort reverted, April 10 bug fixed, April 16 prompt line added, April 20 prompt line removed, April 23 postmortem published](./images/timeline.avif)

*The first two overlapped. The third arrived six days after the second was fixed, just in time to spoil the recovery.*

## One: they turned the thinking down

Claude Code has an effort setting, which controls how long the model thinks before it acts. On high, it sometimes thought for so long that the app looked frozen. So on March 4, the default went to medium.

This one wasn't hidden. There was a pop-up. Anthropic's tests showed "slightly lower intelligence with significantly less latency," which sounds like a decent trade until you're the one debugging at midnight. You could switch back with `/effort`, and most people didn't, because most people never change a default.

Anthropic now calls it "the wrong tradeoff," and dates the reversal to April 7.

## Two: they gave it amnesia

This is the good one.

As Claude works, it keeps notes on its own reasoning: why it made that edit, what it already ruled out. Those notes cost money to reload if you leave a session and come back later. So on March 26, Anthropic shipped an optimization. If you'd been away for over an hour, clear out the old notes, once, and carry on.

It cleared them once. Then it did it again on the next turn, and the one after that, for the rest of the session.

Go to lunch, come back, and you were working with someone who could see everything they'd done and had no idea why. Hence the forgetfulness, the repetition, the odd choices. (Wiping a model's reasoning also [ruins its test scores](/logs/21/).) It got worse if you sent a message mid-task: the reasoning from the *current* turn went too.

There's an insult on top. Throwing the notes away every turn also broke caching, the trick that makes repeated requests cheap. Anthropic believes that's why people were reporting that their usage limits drained faster than expected. The optimization meant to cut costs had people paying extra for a more forgetful Claude.

It got past human reviewers, automated reviewers, unit tests, end-to-end tests and the company's own staff using the product. You needed a stale session to trigger it, and two unrelated experiments happened to be masking it internally.

After the fix on April 10, Anthropic gave the guilty code to its AI reviewers. Opus 4.7 found the bug. Opus 4.6, one of the models that had been losing its memory, did not.

## Three: they told it to keep things short

Opus 4.7 came out on April 16, and it talks a lot. So this went into Claude Code's instructions:

> Length limits: keep text between tool calls to ≤25 words. Keep final responses to ≤100 words unless the task requires more detail.

It looks harmless. It had been through weeks of internal testing without a problem. Then, during the investigation, Anthropic removed its instructions one line at a time and ran a wider set of tests. One of them showed a 3% drop, for both Opus 4.6 and 4.7. The line was gone by April 20.

If you've ever added "be concise" to a prompt, that's worth a minute of your time. (See also: [the time OpenAI had to ban goblins](/logs/8/).)

## Why the tests looked fine

Imagine three people reporting a fault with the same elevator. One says it's slow, one says it forgets their floor, one says it has stopped announcing things. Each rides at a different time. The engineer goes for a ride and it works.

That's Anthropic's explanation, minus the elevator. Each change hit a different slice of users on a different schedule, so together they "looked like broad, inconsistent degradation." Early on, the reports were hard to tell apart from normal grumbling. And a bug that needs an idle hour won't show up in a test that never goes to lunch.

It had also happened before. In [an earlier postmortem](https://www.anthropic.com/engineering/a-postmortem-of-three-recent-issues) covering August and September 2025, users complained first, the evaluations "simply didn't capture the degradation," and the cause turned out to be three overlapping bugs. That time they were in the servers.

## The bit that still doesn't fit

Go back to the engineer with the receipts. Here are her team's logs, by week.

![Line chart of files read per file edited in one team's Claude Code logs, falling from 6.3 in the week of February 2 to 2.8 by February 16, before the March 4 effort change, and reaching 1.6 by March 30](./images/reads-per-edit.avif)

*One team's data, from the GitHub issue. I left out the first week (21.8), because the logs only begin on January 30.*

Most of the fall happens in mid-February. Anthropic's first culprit arrives on March 4.

Boris Cherny, of the Claude Code team, [replied on the issue](https://github.com/anthropics/claude-code/issues/42796) on April 6. He pointed to one more change: on February 9, with Opus 4.6, the model started deciding for itself how long to think. He also disputed part of the analysis. The report blamed a feature that hides Claude's thinking, and he said that hiding it doesn't reduce it.

The postmortem doesn't mention February 9. That doesn't prove anything. It's one team, and their work may have changed as well. But if you felt the slide began before March, the official timeline doesn't explain it.

The end date has a wrinkle too. The postmortem says the effort change was reverted on April 7. The [public changelog](https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md) for that day's version lists API, Team and Enterprise users. The line about Pro and Max subscribers on the 4.6 models appears in 2.1.117, [released on April 22](https://github.com/anthropics/claude-code/releases/tag/v2.1.117). I couldn't find an explanation for the gap.

## If your AI feels worse this week

Before you blame the model, or yourself:

1. **Check the effort level.** Run `/effort`. Defaults move, and they still do: when Opus 5.6 arrived in version 2.1.354, [released December 21, 2026](https://github.com/anthropics/claude-code/releases/tag/v2.1.354), it started at medium, and a level you'd saved for 5.5 didn't carry over. Medium on a newer model isn't the same as medium on 4.6, but you should know which one you're on.
2. **Start a fresh session.** If the problem vanishes, the trouble was in the history and not the model.
3. **Keep three old tasks around.** Real ones, from your own repo, with a known good result. Run them when something feels off.
4. **Send the bad session with `/feedback`.** Anthropic credits those reports, and specific examples posted online, with finally letting it find these bugs.

So who was wrong? The users were right that something had changed, and many were wrong about what. The company was right that the model hadn't, and its own tests were slow to show the rest.

"The model is the same" and "it got worse" were both true the whole time. You don't use a model. You use the pile of settings, notes and instructions somebody has stacked on top of it, and that can change on a Tuesday.
