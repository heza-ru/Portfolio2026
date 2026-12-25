Take an endless tank of perfectly still water. Stir it smoothly, with a force that never becomes infinite. According to the equations we use for weather, aircraft and blood flow, there’s a way to stir so that a fixed time later some of that water is moving infinitely fast.

That’s the claim OpenAI [published on September 8, 2026](https://openai.com/index/navier-stokes-solution), with a 166-page paper produced by an AI system and a computer-checkable proof. It says this resolves the Navier-Stokes problem, one of seven puzzles the Clay Mathematics Institute put a million dollars on in 2000.

So is it solved? The most accurate answer I can give you, as of December 26, 2026, is “yes, no, and it depends which bit.” That’s more interesting than it sounds.

## The equations are F = ma for soup

The Navier-Stokes equations are Newton’s second law applied to every speck of a fluid. A speck speeds up or slows down because of three things: pressure pushing on it, its neighbours rubbing against it, and any outside force, such as gravity or a spoon.

The rubbing is viscosity, and it’s the peacemaker. Fast bits drag slow bits along, and differences get smoothed out. So you’d expect a fluid that starts out smooth to stay smooth.

Nobody could prove it. Could a fluid ever wind itself up faster than viscosity can calm it down, until the speed goes to infinity? Mathematicians call that a blowup. It wouldn’t mean your bath is dangerous. Real water is made of molecules and can’t move infinitely fast. It would mean the *equations* had stopped describing water.

## Two good objections

**“Infinite speed takes infinite energy.”** It doesn’t, if hardly any water is doing it.

OpenAI’s flow is a whirlpool that gets thinner and faster at once, like a skater pulling in her arms, except the skater never runs out of arms. The [paper](https://cdn.openai.com/pdf/32d9f210-8b73-45e0-91bc-82a30aef8a9a/navier-stokes.pdf) gives the scaling. Roughly, each time the clock gets 100 times closer to the end, the core becomes 10 times narrower and 10 times faster. Its volume falls about 1,000-fold. Energy goes with volume times speed squared, so the core’s energy *drops* tenfold.

![Line chart: as the time left falls from 1 to one millionth, speed in the core rises a thousandfold while energy in the core falls a thousandfold](./images/speed-energy.avif)

*Infinite speed, in the end, in none of the water.*

**“Then the force must be infinite. You just pushed it infinitely hard.”** This is the clever one, and it’s why the thing is difficult.

There’s a cheat available. Draw any flow you like, however mad. Plug it into the equations. They won’t balance, so define the “outside force” to be whatever’s left over. Now they balance. You can make a fluid do anything that way, but if the flow goes to infinity, the leftover usually does too, and an infinite push is cheating.

OpenAI’s vortex is arranged so that the terms that explode cancel each other out, with small ripples added around the core to mop up what remains. The leftover force stays smooth right through the moment of disaster. The infinity comes from the fluid’s own motion.

## Four doors, one prize

Here’s the fine print. When Charles Fefferman wrote the [official problem](https://www.claymath.org/wp-content/uploads/2022/06/navierstokes.pdf) for Clay, he offered four statements “to give reasonable leeway to solvers.” Prove any one.

| | In endless space | In a repeating box |
|---|---|---|
| Smooth flow **always** stays smooth, no outside force | A | B |
| Some flow **breaks down**, outside force allowed | C | D |

*Fefferman’s four statements, simplified.*

OpenAI claims C and D. A and B are untouched, and they’re about the question many specialists cared about most: what the fluid does alone, with nobody holding a spoon.

“The Clay problem is settled, but the main problem for the Navier-Stokes equations is not,” Luis Silvestre of the University of Chicago [told *Scientific American*](https://www.scientificamerican.com/article/did-openai-solve-the-wrong-navier-stokes-problem/).

It can’t easily be patched, either. On September 17, three mathematicians [posted a proof](https://arxiv.org/abs/2609.20803) that a construction with this one’s key features can’t work if the force is zero near the breaking point. The spoon is structural.

## Who has checked it?

This is where “solved” splits into separate questions with separate answers.

**Is statement C true?** Very probably. The proof was also written in Lean, a language in which a small program checks every logical step. The statement it proves was adapted from one that Google DeepMind’s Formal Conjectures project had written, so OpenAI didn’t mark its own homework there. Kevin Buzzard of Imperial College London, who has spent years on this kind of checking, [wrote in November](https://xenaproject.wordpress.com/2026/11/12/and-the-proof-is-checked-in-lean/) that the standard tests “have been run for the Navier–Stokes work,” and that several independent checkers accept it.

**Is the 166-page paper correct?** Not established. In October, researchers at King’s College London and Cambridge [compared it with the Lean version](https://arxiv.org/abs/2610.08144) and found they don’t match. In one place the paper says an estimate costs four extra derivatives, and Lean proves it with five. They’re explicit that this doesn’t show the paper is wrong. It shows that the green tick belongs to a different document.

**Has a human being followed it?** People are getting there. Zhen Lei and Xiao Ren of Fudan University wrote a [two-part readable account](https://arxiv.org/abs/2609.35406), then a [simplified proof](https://arxiv.org/abs/2611.41379) at the end of November. These are preprints, so they need checking as well. A fluid dynamics paper [revised on December 22](https://arxiv.org/abs/2612.09131) still says OpenAI’s written proof “has not undergone independent human validation.”

**Has Clay accepted it?** No. On September 11 it said the problem “has [apparently been settled](https://www.claymath.org/news/navier-stokes-announcement/)” and that its process is “deliberately unhurried.” The [rules](https://www.claymath.org/millennium-problems/rules/) want publication, at least two years’ wait and general acceptance. Its site lists the problem as “Active.” OpenAI says it doesn’t intend to claim the prize.

![Timeline from OpenAI’s announcement on September 8, 2026 through the follow-up papers to December 26, when the Clay Institute still lists the problem as Active](./images/timeline.avif)

*Ten thousand AI agents took about 88 hours, by OpenAI’s account. The humans are still reading.*

## And without the spoon?

On November 20, Tristan Buckmaster of New York University and Levent Alpöge, who works at OpenAI’s rival Anthropic, [posted a proof](https://github.com/tristanbuckmaster/navier-stokes) that the fluid can break down with no outside force at all. If it holds, that’s the version people wanted, and statement A is false.

It’s a claim for now. The argument leans on a big numerical calculation, and the authors’ own notes say that the certificate for it, and the computation that checks it, aren’t in the repository. As of December 26 the repository hasn’t changed since the day it went up. Terence Tao [called the strategy](https://terrytao.wordpress.com/2026/11/20/unforced-euler-singularity-unforced-navier-stokes-singularity-and-the-generalized-riemann-hypothesis/) “broadly clear” and said more work is needed on a proper write-up.

The two efforts have a history. Buckmaster and Alpöge had announced a related result, with a force and without viscosity, the day before OpenAI’s. Buckmaster questioned whether their use of OpenAI’s Codex had fed its model. OpenAI says it investigated and that his prompts “could not have influenced the system in any way.” OpenAI credits the pair with getting to their result first. Several groups of experts working through the OpenAI paper [told *Scientific American*](https://www.yahoo.com/news/science/articles/openai-blockbuster-navier-stokes-proof-164200516.html) that it doesn’t follow the earlier programme the pair had built on.

(If a video about a million-dollar maths problem reached you in December, check which one. Two Minute Papers’ [December 22 upload](https://www.youtube.com/watch?v=DUvM458rSL4) links to a paper on the Birch and Swinnerton-Dyer conjecture, which is another of the seven.)

## Read the question

So, that tank of water. If the Lean proof is right, and there’s good reason to think so, there really is a smooth way to stir it that makes the equations predict something impossible. We don’t yet know, with the same confidence, whether water left alone can do that to itself.

The detail worth keeping is the four doors. OpenAI says it sent separate groups of agents at separate versions of the problem. Any door would do, and the ones that opened weren’t the ones people had been staring at.

If you’re going to hand a system like this a goal, write down the version you actually care about, because it will read all four.
