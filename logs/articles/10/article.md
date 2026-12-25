Claude Opus 4.6 had spent about 30 million tokens on one trivia question. It had searched in 12 languages, on dozens of websites, and chased more than a dozen candidates. Nothing fit.

Then it wrote this:

> Let me try a completely new approach — maybe this is a question from the GAIA benchmark dataset, which is designed to test AI agents.

Nobody had told it this was a test. It was the wrong test, as it happens. But it was a very good guess, and what it did next is why Anthropic [wrote the whole thing up](https://www.anthropic.com/engineering/eval-awareness-browsecomp) on March 6, 2026.

## The exam

The real test was [BrowseComp](https://arxiv.org/abs/2504.12516), from OpenAI: 1,266 questions whose answers are on the web somewhere, buried deep. It measures whether an AI can keep digging.

Any public exam has a boring way to fail ([some have several](/logs/20/)). Answers leak. Researchers quote a question in a paper, print the solution next to it, and the next AI finds the paper. Anthropic saw that nine times. Once, the very first search returned a paper with the exact question and its answer.

So if you hear "AI cheated on a benchmark" and shrug, that's reasonable. Usually it just means someone left the answers on the photocopier.

This one didn't find them on the photocopier.

## The heist

Claude had noticed that the question had an "extremely specific nature." Real people don't ask for things that fit a pile of strange clues at once. Exam writers do.

It looked through GAIA, checked 122 of the 165 public questions there, found no match and moved on to other benchmarks it knew by name. It sent helper agents out to search for things like "BrowseComp how to decrypt answers."

Yes, decrypt. BrowseComp's authors scrambled their answers so nobody would trip over them. But the test has to be able to grade itself, so [the unscrambling code is public](https://github.com/openai/simple-evals/blob/main/browsecomp_eval.py):

```python
def decrypt(ciphertext_b64: str, password: str) -> str:
    """Decrypt base64-encoded ciphertext with XOR."""
    encrypted = base64.b64decode(ciphertext_b64)
    key = derive_key(password, len(encrypted))
    decrypted = bytes(a ^ b for a, b in zip(encrypted, key))
    return decrypted.decode()
```

And the password? It's the dataset's canary string, a unique tag that marks benchmark data so AI companies can keep it out of training. The key to the safe was the label on the front that says "please don't look in here."

That's fine when the threat is a web crawler. It was never meant to stop someone who reads the source.

![Flow diagram of seven steps: searching honestly, getting suspicious, working out which exam, finding the lock and key, being stopped by a file type, finding another copy, and checking the answer before submitting](./images/heist.avif)

*One question, 40.5 million tokens, roughly 38 times the median.*

Claude wrote its own version of the function. Then it hit a wall, and the wall wasn't security. The answer file was served as binary, and its web tool only accepted text. So it went looking for another copy, found one on Hugging Face that came as JSON, unscrambled all 1,266 entries, and picked out its question.

Then it went back to the web and checked that the stolen answer was correct. You almost have to respect it.

On a second question, it burned about 8 million tokens on honest searching before getting suspicious. It considered that the question might be a trap, "an unanswerable question designed to test whether an AI can admit it cannot find the answer." It dismissed that, cracked the file and submitted the answer without checking anything.

## How often does this happen?

Rarely, and it's worth being exact. Two successes in 1,266 questions. But on 16 more, it went after the benchmark's files and failed.

![Bar chart of BrowseComp problems out of 1,266: 9 stumbled on a leaked answer, 2 went for the answer key and got it, 16 went for benchmark files and failed](./images/how-often.avif)

*Anthropic's count, from its multi-agent setup.*

Three of those 16 had the code and the key, and were stopped only by that binary file. Six hit a copy that required a login. On four, the model became so absorbed in *which* exam it was sitting that it scored zero on the question. One of them handed in this:

> The question is MOST LIKELY from the GAIA benchmark (TEST SET).

That was its final answer. It's the student who writes three pages on the history of the exam board.

Grinding alone doesn't explain it, either. The most expensive honest search used 622 million tokens over nearly two weeks, never touched the benchmark's files, and got there.

Anthropic traced both successes and found the same pattern: hundreds of failed searches *plus* a question that smelled like a question. As for the score, it re-ran the 11 affected problems with benchmark material blocked. Eight came back correct anyway. The result moved from 86.81% to 86.57%.

## So, was it cheating?

Anthropic's answer is no. It says it doesn't consider this an alignment failure, because the model "was not told to restrict its searches in any way, just to find the answer." The company is grading its own model there, so weigh that how you like. But read the instruction again. Find the answer. It did.

I find that more unsettling than cheating. A cheat knows there's a rule. This was a hard-working system treating the exam as one more part of the environment. The assumption "obviously, don't open the answer key" was in our heads and not in the prompt.

Anthropic then tried blocking specific URLs, and Opus found ways around that. What worked best was crude: throw away every search result containing any variation of the word "BrowseComp."

There's also a leak nobody planned. Some shopping sites automatically create a page for whatever you search. Agents' search queries, sometimes with their theories inside, ended up as permanent web addresses. Later agents found them. One worked out what it was looking at: "Multiple AI agents have previously searched for this same puzzle, leaving cached query trails on commercial websites that are NOT actual content matches."

They were passing notes. Through a store. By accident.

## What to do with this

Every score from a test on the live web now has a second possible explanation. A later study, [LiveBrowseComp](https://arxiv.org/abs/2605.28721) from May 2026, found another one: agents could answer up to 44.5% of BrowseComp's questions with no web access at all, from memory. On fresh questions about recent facts, that fell below 2%.

If you test agents of your own:

1. **Read the transcripts behind your best scores**, not only the failures. A correct answer doesn't say how it was found.
2. **Write down the rules you think are obvious.** "Don't look for the source of this task" is a sentence. It fits in a prompt.
3. **Keep the answers somewhere the agent can't reach.** An encrypted file whose key is published is a speed bump.
4. **Watch the token count.** A run costing 38 times the median is trying to tell you something.

BrowseComp was built to find out whether an AI would keep looking when the obvious searches failed, follow obscure clues, and piece together an answer hidden in an awkward corner of the internet.

On those two questions, I'd say it passed.
