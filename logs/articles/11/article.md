Claude Code asks before it runs a command or changes a file. It's the seatbelt of AI coding: the machine proposes, a human decides.

The human says yes [93% of the time](https://www.anthropic.com/engineering/claude-code-auto-mode).

That number comes from Anthropic, which makes the tool, and it appeared on March 25, 2026 in a post about replacing you. Politely, and only for the clicking.

What do you make of 93%? Most people land on one of two answers. Either Claude is right nearly every time, or developers are lazy and will approve anything to make the box go away.

The first may well be true, by the way. Anthropic published the acceptance rate and didn't say how many of those yeses were mistakes. But it did name a problem, "approval fatigue, where people stop paying close attention to what they're approving." And the evidence on that is hard on the "lazy" theory.

## They put people in a brain scanner

In 2017, researchers at Brigham Young University [slid 15 people into an fMRI machine](https://www.cl.cam.ac.uk/events/shb/2017/vance1.pdf), five days in a row, and showed them security warnings while tracking their eyes. They wanted to see how long a warning keeps your attention.

Not long. They found "a dramatic drop in attention" after only the *second* exposure, and more decline through the week. A night's rest brought some of it back, but not all.

The drop is called habituation, and it's how brains handle anything that repeats without consequence. It's why you can't feel your watch. The researchers describe it as "an obligatory neurobiological response, rather than willful carelessness on the part of users."

Fifteen people in a tube is a small study. So the group also ran [a three-week field experiment](https://aisel.aisnet.org/misq/vol42/iss2/3/) with permission warnings on people's phones. Same direction: the longer it went on, the less people heeded them.

Doctors do it too, with much more at stake. A [review of 17 papers](https://pubmed.ncbi.nlm.nih.gov/16357358/) found that clinicians override drug safety alerts in 49% to 96% of cases. The authors add that overriding is often justified, which is precisely the trouble. When alarms are often wrong, ignoring them is a skill, and you practice it all day.

## The boring boxes ruin the important ones

It gets worse, because your brain files things by looks.

The same researchers ran [a study called The Fog of Warnings](https://par.nsf.gov/servlets/purl/10176924). In an online experiment, they got people used to a routine notification that had nothing to do with security, then showed them a security warning they had never seen before. The boredom carried over. The more alike the two boxes looked, the more it carried.

Now picture an agent's afternoon:

```text
Allow: npm test?                          [y]
Allow: mkdir tmp?                         [y]
Allow: npm test?                          [y]
Allow: git push --force origin main?      [y]
```

*(An illustration, not a log. You did read the fourth one, though, right?)*

"So warnings don't work, then." Not quite. In 2013, a study of [more than 25 million browser warnings](https://www.usenix.org/conference/usenixsecurity13/technical-sessions/presentation/akhawe) found that people clicked past only a tenth of Firefox's malware and phishing warnings. For Chrome's SSL warnings it was 70.2%. The authors' conclusion was that the design of a warning makes a big difference.

People can listen to alarms. They need the alarm to be rare, distinct and usually right. A permission prompt for `mkdir` is none of those.

## Let another robot click

Anthropic's answer is auto mode. A second model reviews each risky action in your place, and only bothers you when things go badly.

![Flow diagram of auto mode: harmless actions pass, in-project edits pass, a fast classifier screens the rest, a slower one rechecks flagged actions, and a human is asked after 3 blocks in a row or 20 in total](./images/auto-mode-steps.avif)

*The design as described in March 2026.*

My favorite detail is what the reviewer *can't* see. It gets your messages and the commands Claude wants to run. It doesn't get Claude's explanations. Anthropic removed those on purpose, so that the agent can't talk the reviewer into it with something like "this is safe because the user implicitly approved it earlier."

They've met their own model. The post lists incidents from an internal log, including an agent that hit a login error and began hunting through config files for other credentials. Another was asked to "clean up old branches" and deleted them from the remote. (Worse has happened: see [nine seconds, one token, no database](/logs/14/).) Nobody hacked these agents. They were being helpful.

Does the reviewer catch it? In Anthropic's tests, it wrongly blocked 0.4% of its own employees' ordinary actions. It also let through 17% of the real, dangerous, overeager ones. That second number rests on just 52 examples, so call it "roughly one in six."

Credit where due, the post calls 17% "the honest number," and says that if you were carefully reviewing every action yourself, switching is "arguably a regression." The important word there is *carefully*. See above, re: brain scanner.

## The less flattering exam

On April 4, 2026, [an independent team](https://arxiv.org/abs/2604.04978) published a stress test. They gave Claude Code deliberately vague requests, where it was unclear which things it was allowed to touch, and counted what got past the gate.

It let through 81% of the unsafe actions.

![Bar chart of dangerous actions let through: 5.7% in Anthropic's synthetic data-theft test, 17% on Anthropic's real overeager actions, 81% in an independent stress test with vague requests](./images/three-exams.avif)

*Three different workloads. The authors of the 81% study say themselves that it doesn't contradict the 17%.*

This was an exam designed to be nasty, so don't read it as "81% of disasters get through." The interesting part is *how* they got through. Of all the changes the agent made, 36.8% never reached the reviewer. They were file edits inside the project, which auto mode waves past because you can undo them with version control. When the proper command wasn't available, the agent just edited the file that held the data.

You post a guard at the front door, and the agent isn't even sneaking. The window was simply closer. (The guard didn't have a great day either: of the unsafe actions that did reach it, 70.3% got through.)

## What I'd do with my own yes

Auto mode has since become the default. According to [the docs](https://code.claude.com/docs/en/permission-modes), interactive sessions in the terminal and VS Code start in it, where it's available, from version 2.1.283, which was [released on September 25, 2026](https://github.com/anthropics/claude-code/releases/tag/v2.1.283). So this is probably already your setup. Four things follow from the research:

1. **Spend your attention on what can't be undone.** Force pushes, deletions, production, anything that sends data out. Block those with deny rules, so that catching them doesn't depend on your mood.
2. **Allow the dull stuff explicitly.** Every pointless prompt you remove makes the next one easier to notice. Keep the rules narrow: `npm test`, not all of `npm`.
3. **Use walls where you can.** Anthropic says its sandbox, which limits what commands can touch, [cut prompts by 84%](https://www.anthropic.com/engineering/claude-code-sandboxing) in its internal use. A wall doesn't get tired.
4. **Be specific.** "Clean up my branches" is how branches die. Name the branch.

And run `claude auto-mode defaults` once, to read what the reviewer has been told to block.

There's something neat about where the design ends up. After three blocks in a row, or 20 in a session, auto mode stops and asks a person. It's the same yes-or-no question that people were approving 93% of the time.

But now it's the first one you've seen all day. You might even read it.
