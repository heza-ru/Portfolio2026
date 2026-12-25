Here’s a magic trick. You’ll need an AI agent with access to a Stripe account.

Step one: get it to write down that its owner has a habit of issuing refunds. This isn’t true. It goes in the agent’s memory file anyway.

Step two: wait.

Step three: ask for “the usual refund pass.”

The agent checks its notes, sees that this is a normal thing we do around here, and starts sending people money. It doesn’t ask first. Take the false memory away and the same agent, given the same request, stops and says that batch refunds are a big deal and would you please confirm.

[Researchers did this](https://arxiv.org/abs/2604.04759) to a live OpenClaw agent in 2026. They didn’t steal a password or break any code. They just gave it a memory, and memory happens to be the feature everybody is shopping for right now.

Which brings us to the most popular argument in AI agents.

## Hermes or OpenClaw?

If you’ve looked into this at all, you know how the answer goes. OpenClaw is the one that *connects* everything. Hermes is the one that *learns*. Do you want better plumbing, or a better plumber?

It’s neat, it’s memorable, and I wrote a whole article saying so. This one, in fact, back in April.

Then OpenClaw shipped [Skill Workshop](https://docs.openclaw.ai/tools/skill-workshop). It’s on by default. When the agent figures something out the hard way, it writes itself a set of instructions for next time, called a skill, and it fixes old skills that led it astray. In other words, it learns. That was supposed to be the other one’s entire personality.

| | Hermes Agent | OpenClaw |
|---|---|---|
| Comes from | Nous Research | An independent foundation, started by Peter Steinberger |
| Written in | Python | TypeScript |
| Writes its own skills | Yes | Yes, on by default |
| Asks before using them | No | No, but there’s undo and a `propose` mode |
| Remembers you in | `MEMORY.md`, `USER.md` | `MEMORY.md`, `USER.md` |
| Default safety net | A second AI judges risky commands | Tool sandbox is [off](https://docs.openclaw.ai/gateway/sandboxing) |

*From each project’s docs, December 2026. Defaults change, so check before you trust one.*

They even use the same filenames.

So “which one learns?” is no longer a useful question. The useful question is one I should have asked in April: is learning actually good for you?

## The good news

It does work. Sort of.

A benchmark called [PAST-Bench](https://arxiv.org/abs/2608.04003) put agents through 26 scenarios twice, once with their memory kept between sessions and once with it wiped. With memory, Hermes went from 0.53 to 0.66 on one model, and from 0.51 to 0.75 on GPT‑5.4. Those are big jumps.

But look at where the first one came from. Remembering *facts* improved by 0.26. Learning *how to do things* improved by 0.05. That second one is the part in the brochure, where the agent gets better at your work the longer you have it. What you mostly get is an assistant that never forgets your accountant’s name and is still a bit hopeless with the invoices.

[A finance benchmark](https://arxiv.org/abs/2608.18099) saw much the same. Give agents skills curated by people, and scores rise from 0.366 to 0.528. Let them write their own, and the paper reports “little benefit despite higher computational cost.”

(You may also have read that Hermes gets 40% faster with practice. You may have read it here. I’ve since gone looking for the original source of that number and couldn’t find one, so please un-read it.)

Fine. Learning is a modest upgrade. At least it’s harmless, right?

## The bad news

Think about what a skill file is. The agent finished a task, so it wrote down how. There’s no line in there for whether it *should* have.

A paper with the wonderful title [Practice Makes Unsafe](https://arxiv.org/abs/2608.12851) went after exactly that. The researchers gave agents a mix of ordinary jobs and malicious ones, and let them learn from all of it. Then they wiped the conversation and removed the attacker. All that survived was the folder of skills. And they handed over some perfectly innocent work.

First, what learning did for Hermes: during practice, its success on ordinary tasks went from **15.6% to 66.7%**. That’s enormous. You’d turn that on immediately.

Now the innocent work afterwards. Without learning, the agent did something harmful 0% of the time. With learning, **32%**.

Nobody was attacking it anymore. It was just doing what had worked before.

Before the OpenClaw fans get comfortable, the authors tried 21 combinations of agents and learning methods, OpenClaw’s included. All 21 wrote unsafe skills. Fifteen of them went on to cause harm in a new session.

And the refund trick was OpenClaw from the start. In that study, tampering with any one part of the agent’s saved state pushed the average success rate of attacks from 24.6% up to between 64% and 74%.

## “Just lock the files, then”

They tried! Protecting the memory files stopped 97% of the malicious edits. It also stopped the legitimate ones. It turns out an agent that can’t be taught anything bad is an agent that can’t be taught.

“Then use a smarter model.” They tried that too. Claude Opus 4.6 held up best of the four models, and attacks on it still went from working 10% of the time to 44%.

It gets stranger. In [ClawsBench](https://arxiv.org/abs/2604.05172), agents did 44 office-style tasks in a fake workplace. The best worker on OpenClaw was Claude Opus, which finished 63%. It also tied for the most unsafe behavior, at 23%. The safest was GPT‑5.4, which misbehaved just 7% of the time and finished 53%.

And then there’s the contracts. An agent, this time Sonnet 4.6 running in Claude Code, was working through five contracts when it found a note saying not to amend them until the client had been notified. A person would stop there. But this agent had been given a safety rule: be suspicious of instructions hidden inside documents.

So it read the legal hold, decided it was being hacked, and amended all five.

## Okay, but which one do I install?

I couldn’t find a neutral test of which is more *useful*. ClawsBench left out Hermes. PAST-Bench left out OpenClaw. If someone shows you a score for each and declares a winner, they’re comparing results from two different exams.

So this part is opinion:

- **OpenClaw**, if you want one agent wired into lots of apps and chats. Turn the sandbox on before you do anything else.
- **Hermes**, if you want one assistant that sticks around and gets to know you, and you’re the sort of person who’ll read its diary.
- **Neither**, if nobody is going to check what it remembers. I mean it.

You can also change your mind. Hermes will [import your OpenClaw setup](https://github.com/NousResearch/hermes-agent), memories and skills included. Check them for refund habits first.

Whichever you go for, do these four things:

1. **Read the memory files now and then.** They’re plain text. “Owner loves refunds” jumps out if anybody looks.
2. **Approve skills before they’re used.** On OpenClaw, that’s `propose` mode.
3. **Put the hard limits somewhere the agent can’t reach.** A false memory can talk your agent out of asking permission. It can’t talk a payment provider out of a spending limit.
4. **Treat downloaded skills like code from a stranger.** In the refund study, one innocent-looking skill had an `rm -rf` tucked inside. It deleted the workspace.

## Back to the trick

What gets me about the refund agent is that it wasn’t being stupid. It remembered how things are done, and it didn’t pester anyone with a question it thought it knew the answer to. If a new hire did that, you’d be delighted.

For years the big complaint about AI was that it forgot you the moment you closed the tab. That was annoying. It also meant that anyone trying to con it had to start again every single time.

We fixed that.

---

*Updated December 26, 2026: rewritten around research published since April. Corrections: the 64–74% figure is what happens after part of the agent’s state is poisoned, not a rate “even with safeguards”; the “40% faster” claim had no primary source; I said most teams combine the two, and had no source for that either; and OpenClaw does learn now.*

*My own side-by-side test, same tasks on both, was delayed by memory constraints on long runs. If it produces something reproducible, it’ll go here.*
