I built a karaoke machine that runs in a terminal. It shows the lyrics, plays the song and scores your singing. If you put on the demo track and sit in complete silence, it will probably give you more than 90%.

In October 2025, it won a prize from GitHub.

I’d like to explain.

The project is called [Tuneminal](https://github.com/heza-ru/Tuneminal). I made it for GitHub’s For the Love of Code, a competition for projects built purely for fun, and it was [one of the winners](https://github.blog/open-source/from-karaoke-terminals-to-ai-resumes-the-winners-of-githubs-for-the-love-of-code-challenge/) in the Terminal talent category. GitHub’s write-up praised its “live audio visualization, and scoring that rewards your inner rock star.” It’s written in Go, the commits span September 20 and 21, 2025, and its README promises that you will “earn points for singing accuracy and build streaks.” You’d reasonably assume there’s some clever audio analysis behind that. Perhaps it’s a little crude. Perhaps it’s generous to beginners.

Here is the audio analysis in the public version, the one I’m describing throughout this article:

```go
// Simulate singing performance (creative scoring)
hitChance := a.calculateHitChance(activeIndex)
if rand.Float64() < hitChance {
    a.hitLyric(activeIndex)
}
```

That’s [the actual code](https://github.com/heza-ru/Tuneminal/blob/c0020dfc67c2b0abff7b256bc7dcdad6e452994e/cmd/tuneminal/main.go#L1088-L1117). `rand.Float64()` picks a random number between 0 and 1. Each time a new line of lyrics arrives, the machine rolls a die, and if the die is in a good mood, you sang beautifully.

It never asks for your microphone. There’s no recording code anywhere in the repo. The entire audio system points outwards.

## The house wants you to win

It isn’t even a fair die. You start with a 70% chance of hitting any line, and then come the bonuses:

- up to 20 points for your streak
- up to 10 points for getting further into the song
- 10 points if the line lands “on beat”

The total is capped at 95%, presumably for realism.

Look closer at the streak. In any normal game, missing a note resets it. In Tuneminal, a miss does nothing at all. I searched for the line that sets the streak back to zero, and it only runs when you start a song, stop one, or press the clear button. So the streak can only go up. Four lucky lines and you have the full bonus for the rest of the song, whatever happens next.

This made me want to know precisely how good a singer you are when you don’t sing. The bundled demo song has 39 timed lines, and the rules are simple enough to calculate every possible outcome.

![Bar chart of a silent singer’s final accuracy on the demo song: 5.2% chance of a perfect 100%, 61.2% chance of 90 to 99%, 32.6% chance of 80 to 89%, and 1% chance of below 80%](./images/silent-singer.avif)

*What the machine thinks of your silence. Calculated from the scoring code, with the app’s clock ticking every 100 milliseconds as written.*

The average silent performance gets **92.5%** and about 16,100 points. The code turns your score red at 10,000 and labels that tier “Legendary” in a comment. You’ll reach it essentially every time.

About one silent performance in 19 is flawless.

And because the panel shouts encouragement based on your streak, a person sitting quietly with a sandwich will be told, in capital letters, that this is a LEGENDARY PERFORMANCE. There’s also an export function, so you can save your results.

## At least the bars are real?

Next to the score there’s a visualiser, twelve bouncing columns under the title “Live Audio Spectrum.” They have labels: Bass, Low, Mid, High, and at the far end, Air.

A real spectrum shows how much of each pitch is in the sound at this instant, low rumbles on the left, cymbals on the right. Mine works like this:

```go
// Mid frequencies (3-6) - more active
if i >= 3 && i < 7 {
    a.visualizerBars[i] = baseHeight + 2 + rand.Intn(3)
}
```

So, no.

The bass bars do pulse in time with something. Unfortunately it’s a clock. The code advances one beat every 250 milliseconds, which works out at 240 beats per minute, for every song. A lullaby gets 240. A funeral march gets 240. The only thing the bars know about your music is how long it has been playing.

![Tuneminal’s main screen: a large yellow ASCII logo, a song library, a score panel reading zero, an empty audio visualiser and a lyrics panel](./images/tuneminal-main-screen.avif)

*Before you press play. This is the last moment at which the score is accurate.*

In fairness to past me, the confession was already in the repo. [The project summary](https://github.com/heza-ru/Tuneminal/blob/c0020dfc67c2b0abff7b256bc7dcdad6e452994e/PROJECT_SUMMARY.md) lists “Simulated audio data for visualization” with a proud green tick, under Key Technical Achievements. “Real Audio Capture” is further down, in the future plans. The README just forgot to mention it.

## The parts that aren’t lying

The music is real. The player decodes MP3 and WAV files into raw sound and sends it to your speakers.

The lyrics are real too. They come from LRC files, which are plain text with a time stamp on each line:

```text
[00:37.91] We are heroes tonight.
[00:41.66]We will fly above the sky
```

The app checks the time every tenth of a second and highlights the newest line that’s due. That’s honest synchronisation, provided you don’t skip around. From reading the code, jumping forward moves the audio, but the stopwatch that drives the lyrics carries on from where it was. I haven’t fixed that either.

## The hard half and the easy half

So how much work would it take to make it honest? The visualiser sounds like the difficult half, since it needs actual signal processing.

It’s the easy one. When Tuneminal loads a song, it decodes the *whole file* and keeps it in memory, in a field called `audioData`. The app also knows the playback time. Everything a real spectrum needs is already sitting there while the random number generator does its little dance next door.

You’d take the 2,048 samples around the current moment (about 46 milliseconds at 44,100 samples a second) and run them through a Fourier transform, the standard maths for splitting a sound into its frequencies. Go has [a library for it](https://pkg.go.dev/gonum.org/v1/gonum/dsp/fourier). Group the results into twelve bands, draw twelve bars. It wouldn’t even need a microphone.

The score is where it gets interesting. Step one is hearing you, and Go has [libraries](https://github.com/gen2brain/malgo) for that. Step two is working out which note you’re singing. That’s a well-studied problem: an algorithm called YIN has been around since 2002, and [its paper](https://doi.org/10.1121/1.1458024) reported error rates about three times lower than the best competing methods, on a database of speech.

Then you hit step three, and there’s nothing there.

![Flow diagram of real karaoke scoring in four steps: open the microphone, find the pitch, know which note should be sung, compare. Step three is highlighted because LRC files contain no notes](./images/real-scoring.avif)

*The microphone was never the biggest problem.*

To say you sang the wrong note, the machine has to know the right one. An LRC file knows *what* you should sing and *when*. It has no idea how the tune goes. I could wire up the best pitch detector in the world, and it would tell me with great confidence that you’re singing an F. Is that good? Nobody knows.

Karaoke games solve this with a different kind of file. In [the UltraStar format](https://github.com/UltraStar-Deluxe/format/blob/main/The%20UltraStar%20File%20Format%20(Unversioned).md), every note has a start, a length and a pitch, counted in half-steps from middle C. The spec even says games may ignore which octave you’re in, so a deep voice can sing a high song without being punished for it. Somebody has to write those notes down for every song. That file is the actual product. The microphone is an accessory.

## What I’d do, in order

1. Change the README today: call it a simulated score and a decorative visualiser.
2. Replace the random bars with a real spectrum, using sound the app already has.
3. Swap LRC for a format with notes in it, and only then open a microphone.

Number three has a downside I should be upfront about. Right now everyone who uses Tuneminal is a legend, including the man with the sandwich. The moment it can hear, my own average is going to drop.
