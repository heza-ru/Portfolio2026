On April 16, 2026, the mathematician Thomas Bloom posted a list on his website called “Top 10 Erdős Problems.” He was making a point. AI had been knocking over some of the easier problems Paul Erdős left behind, and some people had started to assume they were all easy. These ten were the counterargument.

One of them lasted [about a month](https://arxiv.org/abs/2605.20695).

You can understand the problem with a pen. Put some dots on a sheet of paper. Count the pairs that are exactly one unit apart. If you have *n* dots, what’s the most pairs you can get?

That’s it. Erdős asked it in 1946, and eventually offered $500 for the answer.

## Your first idea is a grid

Graph paper, a dot on every corner, every dot one unit from its neighbours. A 100 × 100 grid has 10,000 dots and 19,800 pairs.

You can do almost five times better without moving a single dot. Change the ruler.

Neighbours are one square apart, and there are only four directions to find them in. Look for dots *five* squares apart instead. You still have straight across and straight up, but now 3 across and 4 up works too, because 3² + 4² = 5². So does 4 across and 3 up. That’s 12 directions. Pick a distance whose square is 1105 and there are 32 of them, since 1105 is 4² + 33², and 9² + 32², and 12² + 31², and 23² + 24².

![Bar chart of pairs at a fixed distance in a 100 by 100 grid: 19,800 at distance 1, 56,248 at distance 5, 72,144 at root 65, 94,280 at root 325 and 98,176 at root 1105](./images/rulers.avif)

*One grid, five rulers. Afterwards you shrink the whole picture until your chosen distance is the new “one unit.”*

You can check it:

```python
def pairs(n, d2):   # n x n grid, squared distance d2
    return sum((n - a) * (n - abs(b))
               for a in range(n) for b in range(1 - n, n)
               if a * a + b * b == d2 and (a > 0 or b > 0))

print(pairs(100, 1), pairs(100, 1105))   # 19800 98176
```

That was Erdős’s trick. As the grid grows, you pick rulers with more and more directions, and the number of partners per dot creeps up forever. It creeps *very* slowly, though. Slower than *n* to the power 0.01, or 0.0001, or any fixed power you like.

Erdős conjectured that this is a law of nature: no arrangement of dots, however clever, gets a fixed power of *n* partners per dot. For almost 80 years, Bloom reckons, most of the effort went into proving him right. Fields medalist Tim Gowers, who’d thought about it a little, [wrote](https://arxiv.org/abs/2605.20695) that “it never occurred to me to try to disprove it.”

On May 20, 2026, OpenAI [announced](https://openai.com/index/model-disproves-discrete-geometry-conjecture/) that one of its internal models had disproved it. (Bigger claims followed, about [water](/logs/23/) and [prime numbers](/logs/25/).)

## The shadow trick

The real construction needs heavy number theory. The idea underneath fits on the same sheet of paper.

Start with one dot. Copy it, and move the copy one unit in some direction. Two dots, one pair. Now copy *that whole picture* and move it one unit in a different direction. Four dots, four pairs. Keep going. Each round doubles the dots and hands every dot one new partner.

![Sixteen dots arranged as a 4 by 4 grid with 24 unit pairs, next to sixteen dots made by four copy-and-shift steps with 32 unit pairs](./images/sixteen-dots.avif)

*Same number of dots. The tangle on the right is the shadow of a four-dimensional cube.*

After four rounds you’ve flattened a four-dimensional cube onto paper, with every edge still one unit long. That’s the hint: **a shape from a higher dimension can cast a very crowded shadow.**

This cube isn’t good enough on its own. Its dots multiply each round while its partners only go up by one, so in the long run even Erdős’s creeping grid overtakes it. To break the conjecture, you need partners to *multiply* too. If every round multiplies the dots by some fixed amount and the partners by some other fixed amount bigger than 1, then partners grow like a fixed power of *n*, and Erdős was wrong.

So you need a better crystal than a cube, one that exists in higher and higher dimensions and doesn’t get worse as it goes. The model built it out of number systems. Erdős’s grid secretly is one: treat each dot as a number *a* + *bi*, and “1105 has many directions” becomes a fact about how 1105 factors. Swap in bigger number systems, one per dimension step, and flatten each onto the page.

The catch is that bigger number systems are usually messier, and the mess eats your profits. What saves the argument is a result by Golod and Shafarevich from 1964, which gives an infinite tower of number systems where the mess per dimension stays capped. Number theorists knew about these towers. They just hadn’t been pointed at dots on paper.

## Why did everyone miss it?

Because the obvious version of the idea fails, and fails in a misleading way.

Will Sawin of Princeton explains it in the [companion paper](https://arxiv.org/abs/2605.20695). The natural move is to fix one fancier number system and let the picture grow, just as Erdős did. Do that and you get Erdős’s old answer back, whichever system you choose. “Thus, there is no indication that the choice of field matters,” he writes. Every experiment tells you to stop looking.

The model did it the other way round. It kept the window a fixed size and let the *dimension* grow. Jacob Tsimerman, who had once briefly hunted for a counterexample himself, says that had occurred to him, “but is a very scary dynamic and often doesn’t work out.”

It also helps to not believe the famous person. Arul Shankar noticed that most of the model’s visible reasoning went into breaking the conjecture rather than proving it.

## What was proved, and by whom

**The maths is solid.** Nine mathematicians, including Gowers, Noga Alon and Melanie Matchett Wood, checked it and published their own shorter, human-written proof. One of them, Daniel Litt, was asked by OpenAI to check it, and says it “did not take long” to convince himself. Gowers wrote that he’d have recommended it to the *Annals of Mathematics* “without any hesitation.”

**The improvement is tiny, and that’s fine.** The original proof didn’t say how big the power was. The simplest version in the companion paper gives 0.0000…000624, with 37 zeros after the decimal point. The conjecture said *no* fixed power, so any will do. Sawin [pushed it to 0.014](https://arxiv.org/abs/2605.20579) the same day. By December 2026, [a public scoreboard](https://teorth.github.io/optimizationproblems/constants/84a.html) had it at about 0.032, with a claimed 0.048 still marked as barely verified.

**Don’t expect a poster.** The proof says such pictures exist for endlessly many sizes. It doesn’t draw one, and with a power that small, you’d need a ridiculous number of dots before the win showed.

**The problem isn’t finished.** The true power is unknown. It sits somewhere between those numbers and roughly one third, a ceiling from 1984 that has since been shaved by an absurdly small amount.

**“Autonomous” deserves a footnote.** The mathematicians say the proof was generated “in one shot,” then its write-up was polished by people working with Codex. OpenAI ran the model on a collection of Erdős problems, and its announcement doesn’t say how many it failed. It did rerun this one: in the data behind its chart, success goes from 0% at the lowest compute setting to 48% at 16 times that. The model wasn’t public, so outsiders couldn’t repeat it.

## The best reaction

Gowers first heard the news on a Zoom call, and misheard it. He thought the AI had *proved* Erdős right. He spent the evening “adjusting my world view,” because a proof like that would have needed a big new idea, and then “maybe it would be all over for mathematicians very soon.”

The next morning he learned it was a counterexample, “which came as a big relief.” A counterexample can come from patience, wide reading and a willingness to try what everyone says won’t work. He was careful to add that he wasn’t claiming that’s what had happened.

Bloom, whose list had aged so quickly, asked whether we understand dots on paper any better now. His answer was “a moderated yes.” There’s no new geometry in it. There’s a door between two subjects that had been sitting there unlocked, under a sign from Erdős saying not to bother.
