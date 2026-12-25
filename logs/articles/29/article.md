Here’s a play written by something that doesn’t know what a word is:

```text
LUCIO:
O, and thoughness not.

DERBYBALT:
Ho is no execution at not hence
He that hear a wronger rest but my dead;
```

There’s no Derbybalt anywhere in the Shakespeare it was trained on. The program made him up, gave him a line and put his name in capitals with a colon after it. Five minutes earlier, it was writing this:

```text
UoasU3;KdYMj-iEcqkPwQtRe.
OOuUfZE&ewKy:r$c-jkcECOIiHeg 3jgqu
```

Nobody gave it a dictionary, a grammar or a list of characters. It’s 225 lines of Python, and its author wrote nearly all of them on camera.

The author is Andrej Karpathy, and the video is [“Let’s build GPT: from scratch, in code, spelled out.”](https://karpathy.ai/zero-to-hero.html) It’s part of a free course called *Neural Networks: Zero to Hero*. I watched the series in October 2026, a few years late, and learned a lot from it. This article is about the one idea I’d want somebody to take from it, and an experiment that shows it.

## The entire job is guessing the next letter

The training data is a [1.1 megabyte text file](https://github.com/karpathy/char-rnn/blob/master/data/tinyshakespeare/input.txt) of Shakespeare. To the program, it’s a string of 1,115,394 symbols, and there are only 65 different ones: the capitals, the small letters, some punctuation, the space, the line break, and exactly one digit, a `3`, because of *Henry VI, Part 3*.

There’s one task. See some symbols, guess the next one. `First Citize` is probably followed by `n`. That’s the whole exam.

It’s graded with a number called the loss. It’s easier to understand if you turn it into a question: *how many equally likely options is it as unsure as?* Know nothing, and you’re choosing between all 65. Lower is better.

The video starts with the simplest thing that could work, which is a lookup table. For every symbol, store how likely each of the 65 is to come next. After `q`, bet on `u`. That’s 65 × 65, or 4,225 numbers, and after training it’s as unsure as if it had 12 options. It writes like this:

```text
MARI he avayokis erceller thour d, myono thishe me tord se by he me
```

That’s somebody talking in another room. The rhythm’s about right and nothing is a sentence.

The table has an obvious handicap. It looks at one letter and forgets everything before it. So the obvious fix is a bigger brain.

## So give it a bigger brain

This is the usual picture of how AI improves: more numbers, more smart.

You can test it, because Karpathy’s [finished code](https://github.com/karpathy/ng-video-lecture/blob/master/gpt.py) is short enough to vandalise. A GPT is a stack of identical blocks, and each block does two things. The comment in his code sums it up in four words: “communication followed by computation.”

- **Communication** is attention. Each letter looks back at the letters before it and collects what’s useful.
- **Computation** is an ordinary small neural network. Each letter sits by itself and thinks about what it has.

For this article, that code was run twice on an M1 Pro laptop, in December 2026, at the small settings Karpathy [suggests for modest machines](https://github.com/karpathy/nanoGPT): four blocks, 64 letters of memory. The second run had a single change. The communication line was switched off. Every letter kept its thinking machinery, more than half a million numbers of it, and lost the ability to look at its neighbours.

How much better than the 4,225-number table do you think it did?

![Bar chart of how many equally likely options each model is choosing between: 65 for a blind guess, 12 for the lookup table, 12 for the network without attention, and 5 for the full GPT](./images/options.avif)

*Same text, same exam. Measured on the part of Shakespeare the models never trained on.*

It didn’t do better at all. The table’s final loss was 2.49. The network’s was 2.49.

It had over a hundred times more numbers, and they bought precisely nothing.

## Thinking harder about nothing

Once you see why, you can’t unsee it. Without communication, each letter knows which letter it is and where it’s sitting. That’s all. You can put as much brain behind `q` as you like, and the best answer available is still “probably `u`.” The table already had that answer.

It wasn’t short of intelligence. It was short of *information*.

Now switch the communication line back on. Same blocks, same text, and it ends up as unsure as if it had about five options:

![Line chart of loss during training: without attention the loss flattens at about 2.49 from step 500 onwards, with attention it falls to 1.58](./images/attention.avif)

*The orange line has settled on “u follows q” and sees no reason to go on.*

At step 500, the mute version had already learned everything it was ever going to. The other one was just getting started. By step 1,000 it was writing speeches for Warwick, who is in the text. Derbybalt arrived at step 5,000.

## How a letter asks a question

So what does “looks back” mean, mechanically? It’s three small moves, and they’re the part of the video worth rewinding.

Every letter puts out three lists of numbers. One is a **query**: what I’m looking for. One is a **key**: what I am. One is a **value**: what I’ll tell you if you pick me.

```python
wei = q @ k.transpose(-2,-1) * k.shape[-1]**-0.5   # how well does each key match my query?
wei = wei.masked_fill(self.tril[:T, :T] == 0, float('-inf'))   # no looking at the future
wei = F.softmax(wei, dim=-1)   # turn matches into shares that add up to 1
out = wei @ v   # collect the values, in those shares
```

That’s [from his file](https://github.com/karpathy/ng-video-lecture/blob/master/gpt.py), with new comments and one line of dropout left out. Imagine a vowel whose query amounts to “any consonants back there?” The consonants have keys that match, so their values count for more. Nobody writes those questions. They start as random numbers and training finds the ones that help.

The second line is the sneaky one. Every letter in the training text is a small exam, and the answer is sitting right next to it. So each letter gets a blindfold on one side. Remove that line and the loss would look wonderful, because the model would be reading the answers.

## Then where does ChatGPT come from?

It’s tempting to think the rest is secret. A lot of it is on the same course and in the same person’s repositories, and the differences are easy to list:

- **Pieces, not letters.** Real models read chunks of words called tokens. There’s [a two-hour video](https://karpathy.ai/zero-to-hero.html) on that alone, and Karpathy blames tokens for “a lot of weird behaviors.”
- **More of everything.** Our network has 0.8 million numbers. The full-size one in the video has 10.8 million, and still trains only on Shakespeare.
- **Manners.** A model that continues text will happily answer your question with three more questions. Turning it into an assistant takes further training, which can [go wrong in funny ways](/logs/8/).

His project [nanochat](https://github.com/karpathy/nanochat) does all of these. Its README says a model of GPT-2’s ability, which cost about $43,000 to train in 2019, now takes about two hours and $48 on rented hardware.

But the block in the middle would still be recognisable: communication, then computation, over and over.

## If you want to try it

1. **Watch it with the code open.** It’s just under two hours. The page recommends the earlier videos first, and it’s right.
2. **Shrink it before you run it.** On a laptop, use 4 layers, 4 heads, 128 for the embedding size and 64 for the block size. On an Apple Silicon Mac, set `device = 'mps'`.
3. **Then break something.** In `Block.forward`, delete the line `x = x + self.sa(self.ln1(x))` and train it again. Watching a number refuse to move below 2.49 teaches you more than watching it go down.

There’s a nice detail in Karpathy’s own description of the video. While he’s building a GPT, he has GitHub Copilot switched on, “itself a GPT,” to “help us write a GPT.”

It’s guessing the next bit of the thing that guesses the next bit.
