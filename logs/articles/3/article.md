On August 15, 2025, I finished a loading screen that made people wait up to 29 seconds for no reason. The next evening I cut it by two thirds. The code comment says why: “faster for better UX.”

This was on a website whose whole purpose is bad UX. It later [won an award](https://github.blog/open-source/from-karaoke-terminals-to-ai-resumes-the-winners-of-githubs-for-the-love-of-code-challenge/).

[Netstalgia](https://netstalgia.netlify.app) is a recreation of the late-nineties web, built with Next.js, React and TypeScript. I made it for For the Love of Code, GitHub’s competition for projects built purely for fun, where it was one of the winners in the World wide wonders category. It has pop-up ads, a visitor counter, a guestbook, a dancing baby and a blue screen of death. The [first commit](https://github.com/heza-ru/Netstalgia) is from late July 2025 and the last is from September 21. That’s two months on the calendar, though the log shows commits on only six days of it, which is its own kind of nineties authenticity.

You’d think bad would be easy. Leave out the good parts, use Comic Sans, go home. Instead I ended up with around 16,000 lines of components, and several of them exist because modern browsers are determined to stop you from being annoying.

## You have to fake the pain

Take the dial-up screen. In 1997, a slow loading screen was free. You got it by having a slow connection.

In 2025 the page arrives almost at once, so [the slowness has to be written](https://github.com/heza-ru/Netstalgia/blob/95d652c5887f623a305664939143cd6e9f94d8da/components/LoadingScreen.tsx). Mine “dials”, “shakes hands with the modem” and “verifies username and password”, all on timers. It even draws a random modem from a table, because in those days your friend always had a better one:

```tsx
const CONNECTION_SPEEDS = [
  { speed: '14.4 Kbps', probability: 0.15, multiplier: 2.5 },
  { speed: '28.8 Kbps', probability: 0.25, multiplier: 2.0 },
  { speed: '33.6 Kbps', probability: 0.35, multiplier: 1.5 },
  { speed: '56K V.90',  probability: 0.20, multiplier: 1.0 },
  { speed: '56K V.92',  probability: 0.05, multiplier: 0.8 }
]
```

The first version waited a flat 14 seconds. The August 15 version waited between 9 and 29, depending on your luck. [One day later](https://github.com/heza-ru/Netstalgia/commit/4b9ffbf) it was between 3 and 9, where it remains.

And there’s a bug in the lottery. The effect that picks your modem re-runs whenever the modem changes. So it picks one, notices that the modem has changed, and picks again. It only stops when it draws the same speed twice in a row. This happens too quickly to see, but it bends the odds:

![Bar chart comparing the odds written in the code with the odds visitors get: 33.6 Kbps is listed at 35% but comes up 60.2% of the time, while 56K V.92 is listed at 5% and comes up 0.9%](./images/modem-lottery.avif)

*Drawing until you get a match favours whatever was already common, and 33.6 also gets a head start as the default. My calculation from the code.*

The fancy 56K V.92 modem was meant to be a 1-in-20 treat. You have less than a 1% chance of seeing it. The code set out to simulate unfairness and accidentally made it more unfair, which is at least on theme.

![The Netstalgia dial-up window: a globe, a phone and a computer, a full progress bar, and the status “Verifying username and password” at 33.6 Kbps](./images/loading.avif)

*From the repo’s own screenshots. Yes, it’s on 33.6. Note that the bar has reached 100% before the login has.*

## Your browser is on your side

Next, the noise. The modem screech is the best part of the memory, and the browser won’t play it. Chrome [blocks sound](https://developer.chrome.com/blog/autoplay) until you’ve interacted with the page or the site has earned enough trust, and it does this because of what sites used to do with sound.

The first version of Netstalgia responds like a true nineties webmaster. It tries to play the audio immediately, then after 100 milliseconds, then 500, then one second, then two. When that fails, it lies in wait for your first click, key press or tap.

The pop-ups have the same problem. A real pop-up is a new window, and [modern browsers](https://developer.mozilla.org/en-US/docs/Web/API/Window/open) only allow one in direct response to something you did. So Netstalgia’s ads aren’t windows. They’re boxes drawn inside the page, wearing a title bar and a little X. (The README’s troubleshooting section still suggests checking your pop-up blocker. It has nothing to block.)

Fake pop-ups turn out to have one advantage, which is that you can make them worse than the originals. Closing one gives it a 25% chance of coming back within five seconds as “POPUP RESURRECTION”. And the rest is another accident. The ad timer restarts every time the *number* of open ads changes, with a first delay marked in the code as “5 seconds for testing”. That test value shipped. So if you close an ad, the count changes, the timer restarts, and five seconds later you have a new ad.

The README says a pop-up every 15 seconds. The code says you will be punished for tidying.

## Everything on the page is lying to you

There’s a visitor counter, as the law required. Here’s how it knows how many people have come before you:

```tsx
const currentCount = stored
  ? parseInt(stored, 10)
  : Math.floor(Math.random() * 5000) + 1337
```

It makes a number up, starting at 1337, and remembers it in your browser. Every 45 seconds it flips a coin and maybe adds one, “to simulate other visitors.” There are no other visitors. There’s no server to count them. You’re the only person who will ever see that number.

(I have [form](/logs/2/) in this area.) The guestbook works the same way. You sign it, and it saves your message on your own computer, with an IP address chosen from a list of eight. Three of the eight, starting with `192.168.1.100`, are private addresses, the sort your home router hands out. Those guests were apparently already in the house.

Then there’s the ransomware. Five seconds after the page appears, a polite window asks if you’d consider starring the project on GitHub. It has a “Maybe Later” button. The button closes the window and changes nothing, because of this:

```tsx
// Auto-trigger ransomware screen after 10 seconds
// regardless of user interaction
```

![A blue screen reading “System locked by GitHub-Star Ransomware”, with a five minute countdown, a green Star Repository button and a grey Escape (Cheat) button](./images/ransomware.avif)

*The small print at the bottom admits it’s fake. It then asks for the star again.*

No files are touched, obviously. The countdown runs to zero and nothing happens. And the button that “decrypts” your computer only opens the GitHub page, without checking whether you starred anything. It’s ransomware on the honour system. (GitHub’s announcement called it a “clever (and harmless) new twist on the eternal quest for GitHub stars.”)

## When everything looks broken

There’s a trap in building a convincing mess, and it lives in the oddest file in the project.

Netstalgia crashes on purpose. Say yes to an ad and you get more ads, then a blue screen with an address in memory, a list of drivers and a virus scan that finds Bonzi Buddy. But it’s a React app with a lot of moving parts, so it can also crash by *accident*. What should a visitor see when it genuinely breaks?

This is [the real error handler](https://github.com/heza-ru/Netstalgia/blob/95d652c5887f623a305664939143cd6e9f94d8da/components/ErrorBoundary.tsx), the one that only appears if the code has failed:

> An unexpected error occurred. This is authentic 90s behavior!

It’s white text on `#000080`, the same navy as the loading screen. I can’t think of another project where an actual bug report would be indistinguishable from praise.

That’s also the answer to why bad is hard. The old web’s flaws were side effects. Pages were slow because the wires were slow, and ads multiplied because nothing stopped them. Take away the causes and each flaw becomes a feature. Somebody has to design it, time it, test it on a phone, and make sure it stops. A site that recommends an 800 by 600 monitor has 26 media queries in its stylesheet, many of them so it behaves on a phone.

## One last calculation

I had one thing left to check. The loader pretends to be a 33.6 Kbps modem. What if you really had one?

The animated picture in the dial-up window is 2.87 megabytes. The modem noise is another 691 kilobytes. At a perfect 33.6 kilobits per second, the sound of connecting would take about 2 minutes and 45 seconds to download. The picture would need more than 11 minutes.

So the fake wait is about six seconds, and the real one would have been about 14 minutes, just to load the loading screen. I set out to make the internet worse, and I built it out of parts that the bad old internet couldn’t have opened.
