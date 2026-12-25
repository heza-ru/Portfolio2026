A function finished its work, went to return to whoever had called it, and jumped to address zero.

There’s nothing at address zero. The program died. This kept happening inside Rockset, the C++ database that ChatGPT uses to search your conversations and connected files, [more than a dozen times a day](https://openai.com/index/core-dump-epidemiology-data-infrastructure-bug/).

Other times the crash was stranger. The processor’s own record of where it was up to had shifted by eight bytes, in the middle of code that never touches it.

OpenAI’s engineers wrote down every explanation they could think of. So did ChatGPT. All of them had strong evidence against them. As engineer Nathan Bronson put it in the write-up on June 30, 2026, “the bug seemed impossible.”

For one culprit, it was.

## Sixty seconds of how a computer keeps its place

You need three ideas for this.

**Registers** are a handful of tiny named slots inside the processor. Two matter here. `%rip` holds the address of the next instruction. `%rsp` holds the address of the top of the *stack*.

**The stack** is the program’s pile of unfinished business. Call a function and you put a note on the pile saying where to come back to. When the function ends, it takes the note and jumps there. If the note says zero, so do you.

**A signal** is the operating system tapping your program on the shoulder. The program freezes mid-thought, runs a small piece of code called a handler, and then carries on as if nothing happened. The handler needs somewhere to scribble, so it uses the free space just past the top of your stack.

How does it know what’s free? It looks at `%rsp`. Everything on one side is yours, plus a 128-byte strip the system has promised not to touch. Everything beyond is up for grabs.

Hold on to that rule. It’s the murder weapon.

## Playing doctor

The team did what good engineers do. They opened a few core dumps, which are snapshots of a program’s memory at the moment it died, and examined them very, very closely.

Was it bad hardware? No: the crashes came from several regions and several types of machine. Was it C++ exceptions, the mechanism for bailing out of a function when something goes wrong? No: some of the crashes were in code that definitely didn’t use them. They read kernel source code. They spent a few days on a single corpse.

Both of those “no”s were good deductions from real evidence. Both were wrong.

What got them moving was a change of job. A doctor studies one patient in depth. An epidemiologist looks at the whole city and asks who got sick, where, and since when. So they had ChatGPT write a script to pull the registers out of every production Rockset core dump from the past year, and label each one.

The mystery fell into two piles.

| | Returned to zero | Stack pointer off by 8 |
|---|---|---|
| Where | Many clusters and regions | One region |
| Since when | No crisp start | A clear start date |
| Which machines | No pattern | Never on ones that had been up for a long time |

*The two populations, as OpenAI describes them.*

There had never been one bug. There were two, unrelated, that happened to turn up at the same time. Each had been providing the other with an alibi.

## Culprit one: a computer that couldn’t count

The right-hand pile traced back to a single physical machine in Azure. Virtual machines came and went, and whichever one landed on that host inherited a processor that, in Bronson’s words, “just didn’t do math correctly.”

They took it out of service and those crashes stopped. They never caught it in the act: several weeks of stress tests on that host failed to reproduce the fault. The case is circumstantial, and very good.

With that pile gone, look at the other one again. Remember the crashes that proved exceptions weren’t involved? Every one belonged to the broken machine. In the crashes that were left, exceptions were involved *every time*.

## Culprit two: one instruction

When C++ throws an exception, a library has to abandon a stack of half-finished functions and land safely in the code that handles the problem. OpenAI’s program was using GNU libunwind for this, somewhat to the team’s surprise.

Libunwind writes all the register values it wants onto a note, leaves the note on the stack, and then loads them one by one. Near the end came these two lines (comments added):

```asm
mov  UC_MCONTEXT_GREGS_RSP(%rdi),%rsp   # move the top of the stack
mov  UC_MCONTEXT_GREGS_RIP(%rdi),%rcx   # read where to go next, from the note
```

Read them with the rule in mind. The first line moves the top of the stack. The note is now on the wrong side of it, in the free space. The second line reads the note.

![Flow diagram in four steps: the note is safe, the stack pointer moves, a signal arrives and may overwrite the note, and the return address is read back as zero](./images/race-window.avif)

*For one instruction, the program is reading a note it has already thrown away.*

Nearly always, that’s fine. Nobody has emptied the bin yet. But if a signal arrives between those two lines, the handler can scribble over the note, and the program reads its next destination out of somebody else’s scribbles.

## Surely not a dozen times a day

The team’s first reaction was that this must be too rare. So do the sum with them. You only need powers of ten.

1. A modern processor gets through several simple instructions per cycle. Call the gap 100 trillionths of a second: **10⁻¹⁰ s**.
2. Rockset uses a signal as a cheap stopwatch, so it gets tapped on the shoulder about every **10⁻² s** of processor time.
3. Divide. Any one exception has about a **1 in 100 million** chance of being hit.

That sounds like never. Now the question people forget to ask: how many times do you roll the dice?

4. Rockset throws exceptions on purpose, as a way of saying “slow down, I’m full.” One overloaded host can throw about **10,000 a second**.
5. 100 million divided by 10,000 is 10,000 seconds. **One crash every three hours or so, per overloaded host.**

Two busy machines would give you more than a dozen a day.

The bug had been in libunwind for more than 18 years. Rockset had unusually many exceptions and unusually many signals, and then came the last ingredient: a change that made the signal handler use a little more stack, probably enough to reach the note. Before that change, OpenAI saw no such crashes at all.

## The fix, and whether you have it

The [patch](https://github.com/libunwind/libunwind/pull/928) is lovely. It copies the last values over to the *destination* stack first, and moves the pointer only once there’s nothing left to read from the note.

![Timeline: the bug is over 18 years old, was reported on November 20, 2025, fixed on November 21, 2025, written up on June 30, 2026, and hit by another project on December 16, 2026](./images/timeline.avif)

*Reported one day, fixed the next. Getting the fix to everyone is the slow part.*

It was merged on November 21, 2025, a day after [the report](https://github.com/libunwind/libunwind/issues/927). But a fix in a repository isn’t a fix on your server. On December 16, 2026, a developer on another project wrote that they’d hit the same crash independently, and that Ubuntu 26.04 and Debian were still shipping 1.8.x versions without the fix. A maintainer tagged it for backporting the next day.

If you run C++ on 64-bit x86 Linux, you can ask the dynamic linker which library handles your exceptions:

```bash
LD_BIND_NOW=1 LD_DEBUG=bindings ./your-app 2>&1 | grep _Unwind_
```

If it says `libgcc_s`, you’re not using the library with this bug. OpenAI switched to that one, and reports that the other unwinders it checked don’t have the problem.

## Count the bodies first

The write-up says the most important step was the boring one: the clean list of every crash, rather than the clever assembly reading.

There’s a sharper lesson in there than “get more data.” The team had plenty of evidence at the start, and it was accurate. It just came from two different crimes. Any time you’ve ruled everything out, there’s one assumption left that nobody wrote down: that you’re looking at *a* bug.

Jumping to address zero was never impossible. It only looked that way when you asked one suspect to explain both bodies.
