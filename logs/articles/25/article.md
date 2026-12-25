On November 20, 2026, a mathematician at Anthropic put an archive on his website, in 14 pieces. Inside were 175,187 files and 17,374,215 lines of code, and he said they proved the Riemann hypothesis, the most famous unsolved problem in mathematics, open since 1859.

He also said he was presenting it “before having mastered a massive neighbourhood around its mathematics.” Posting it as English prose, Levent Alpöge wrote in a [four-page note](https://alpo.ge/remark.pdf), would have meant “some massive unreadable travesty of ‘slop’.” So he “decided to only present Lean,” a language for proofs that computers can check.

Five days later Fireship [had the headline](https://www.youtube.com/watch?v=Jatwf_XOncE): “17 million lines of AI slop just cracked a 167-year-old math problem...”

You’d be forgiven for filing this under nonsense. A company’s employee, using that company’s unreleased AI, posts an unreadable proof of the hardest thing there is, [one day after](https://www.scientificamerican.com/article/anthropic-mathematician-claims-to-prove-riemann-hypothesis-most-famous-problem-in-all-of-math/) the company’s stock market debut. An unreadable proof sounds like no proof at all.

On November 21, the people who maintain Lean and its maths library [announced](https://leanprover-community.github.io/blog/posts/riemann-hypothesis/) that they had “full confidence” it was correct. They didn’t claim to have read it.

## What it says

Primes are numbers like 2, 3, 5 and 7 that only divide by themselves and one. They turn up without any obvious pattern, but in bulk they’re oddly well behaved. A smooth formula from the 1800s predicts how many there are below a million: about 78,628. The real count is 78,498. It’s off by 130.

How far off can it ever get, out to infinity? The Riemann hypothesis, in effect, answers: about as little as you could hope for. The error stays near the *square root* of the number you’ve counted to, give or take a slowly growing factor. For a million, [that limit](https://en.wikipedia.org/wiki/Riemann_hypothesis) comes to about 550.

The official wording is about where a certain function equals zero, and says that every zero that matters sits on one vertical line. It’s the same fact in formal dress.

Alpöge’s files claim this and a broader version, the generalized Riemann hypothesis for what are called Dirichlet L-functions.

## The referee who doesn’t understand chess

How can you certify something you don’t understand? You’ve seen it done. Give a referee the rules of chess and a list of moves. They can confirm that every move was legal and the last one was checkmate, with no idea why White gave up a bishop on move 19. A game 17 million moves long would take a while, but it wouldn’t be any *harder*.

Lean is that referee. It’s a programming language where a theorem is a sort of specification and a proof is code that meets it:

```lean
theorem swap (a b : Nat) : a + b = b + a := Nat.add_comm a b
```

Everything after `:=` is the proof. A small program called the kernel checks that each step follows from the rules. If it doesn’t, you get an error. There’s no partial credit and no way to charm it. The AI can be as sloppy as it likes, because the AI isn’t the one being trusted.

So you don’t need to read 17 million lines. You need to read very few, extremely carefully.

## Where the bodies could be buried

If it compiles, is it true? Not necessarily. Eight days *before* the announcement, Kevin Buzzard of Imperial College London happened to [publish a guide](https://xenaproject.wordpress.com/2026/11/12/and-the-proof-is-checked-in-lean/) to exactly this. He included a trap. Here is Fermat’s Last Theorem in Lean:

```lean
def FermatsLastTheorem : Prop :=
  ∀ a b c n : ℕ, n ≥ 3 → a^n + b^n ≠ c^n
```

It looks right and it’s false. In Lean, `ℕ` includes zero, and 0³ + 0³ = 0³. The referee will never complain, because the referee checks the game you gave it. Whether it’s the game you *meant* is your problem.

![Flow diagram of four questions: does the statement say what you think, does the code compile, does it prove that exact statement, and could it exploit a bug in the checker](./images/four-questions.avif)

*Buzzard’s four questions. Only the first needs a human who knows the maths, and it’s by far the shortest to answer.*

For Riemann, the first answer was unusually good. The statement wasn’t written by Alpöge or Claude. It was already sitting in Lean’s shared library, vetted by experts. This is all of it:

```lean
def RiemannHypothesis : Prop :=
  ∀ (s : ℂ) (_ : riemannZeta s = 0) (_ : ¬∃ n : ℕ, s = -2 * (n + 1))
    (_ : s ≠ 1), s.re = 1 / 2
```

Then the crowd got to work. Dozens of people compiled the whole thing. Michael Rubinstein at Waterloo [scanned all 175,187 files](https://mrubinst.github.io/grh-lean-verification/) for smuggled assumptions, such as `sorry`, which is Lean’s actual keyword for “I’ll prove this later.” He found none. Andrew Sutherland at MIT [ran a stack of checkers](https://math.mit.edu/~drew/grh/), and one configuration took more than 72 hours.

## Who checks the checker?

The kernel is software. It has bugs. In what’s now called the [“Summer of Soundness Bugs”](https://terrytao.wordpress.com/2026/10/09/what-mathematicians-should-know-about-the-lean-theorem-proverquestions-of-reliability-and-ai/), several were found in Lean in 2026, and one let somebody “disprove” the Collatz conjecture, another famous open problem.

“Use two checkers, then.” That was tried. An out-of-date version of the second one accepted the bogus proof as well, because of a completely different bug.

So the Riemann proof went through several checkers, written by different people in different languages. Two of them, named con-leche and con-ron, come with a proof of their own that they can’t accept a false one, assuming ordinary set theory is sound. At some point you hit the floor. But this floor is a good deal lower than the usual one, which is two tired referees and a deadline.

## So is it proved?

It depends who you ask, and they aren’t really disagreeing about the facts. [*IEEE Spectrum*](https://spectrum.ieee.org/riemann-ai-proof) asked several of them.

- **Buzzard:** “Yes, the Riemann Hypothesis is proven.”
- **Sutherland**, who did much of the checking: “We know now that the Riemann hypothesis is true.” But a proof is also meant to be something other mathematicians can understand, “and by that standard we do not yet have one.”
- **Maksym Radziwill** of NYU, [to *Quanta*](https://www.quantamagazine.org/update/169569/): the object of mathematics is “the question ‘why?’ and this doesn’t answer it at all.”

The Clay Mathematics Institute, which has a million dollars riding on it, [said on December 23](https://www.claymath.org/news/millennium-prize-problems-update-2/) that the announcement was “a moment of enormous historic significance,” and that the journey to “rigorous human understanding will undoubtedly be arduous.” The problem is listed as “Active.” Its rules require publication, two years and general acceptance.

That gap was the real story that week. Two Minute Papers [called its video](https://www.youtube.com/watch?v=hwWlEuI359w) “Claude AI’s Biggest Math Breakthrough Has A Problem.” The problem mathematicians kept raising was that nobody knew *why* it worked.

## The slop melts

Alpöge predicted that his argument would be “massively simplified, likely immediately.” It took five days. On November 25 his colleague Luke Sernau, also using Claude, released [shorter versions](https://github.com/lsernau/grh-lean) of it. Sutherland [checked those too](https://math.mit.edu/~drew/shortgrh/).

![Bar chart of lines of code: 15,531,759 in the original proof, 299,902 in the readable edition and 76,149 in the compact edition](./images/proof-size.avif)

*Same five theorems. The bottom bar is there, honestly.*

So the shortest version does without 99.5% of the code. The README is still admirably blunt about what’s left: “No mathematician has read it through, and no paper comes with it.”

That’s changing. Rubinstein has a [61-page outline](https://www.math.uwaterloo.ca/~mrubinst/alpoge_claude_grh/), written with Claude, Codex and Gemini, that puts the argument in ordinary mathematical language wherever it can.

Some things are still in the dark. The model that found the proof isn’t public. And the next batch went the wrong way: the code for 41 further results Alpöge announced on December 7 arrived with its names scrambled. Sutherland understood this was to avoid leaking details of the model. The Advisory Group on Mathematics and Artificial Intelligence [said](https://www.quantamagazine.org/updates/transformation/among-a-new-set-of-huge-ai-generated-proofs-evidence-of-intentional-obfuscation/) it made the results “unnecessarily difficult” to understand. The checker doesn’t mind what things are called. People do, and Sutherland had more readable versions out by December 16.

## What the tick means

Next time something arrives with “formally verified” on it, whether it’s a theorem or the code in your phone, ask to see the statement. A checker can tell you that the answer is right. It can’t tell you that you asked the right question, that the PDF next to it says the same thing ([sometimes it doesn’t](/logs/23/)), or why any of it is so.

Those 14 pieces settled whether, as nearly as a machine can, in a matter of days. For 167 years everyone assumed that whether and why would turn up together.
