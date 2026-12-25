There’s a 3D head on my home page. It follows your cursor. It pulses with the music. Scroll, and the camera swings in on its face while the text slides over it, and if you make it all the way down there’s a pile of blocks you can pick up and throw.

For months, if you asked that page what it said, without running its JavaScript, you got this:

> Mohammad Haider — Portfolio

Three words and a dash. And that was the *good* page. The articles had zero.

Nothing looked wrong. No errors, no warnings. And when I went back through the project’s history to see what else had gone wrong, it kept being the same story. You’d think the hard part of a site like this is the 3D. It was almost never the 3D.

## Where did the words go?

A React site usually ships an empty box and a lot of JavaScript, and the JavaScript fills the box when it arrives. You never notice, because your browser does it in a moment.

But plenty of things that visit a website aren’t browsers. Link previews and a lot of crawlers grab the HTML and leave. They got the box.

Try it on your own site. I’ll wait:

```bash
curl -s https://example.com | sed 's/<[^>]*>//g'
```

If your writing doesn’t show up, there are readers who’ve never seen it.

The fix is about as modern as a fax machine. When the site builds, a script now renders every page once and saves the words into the file:

```json
"build": "vite build && node scripts/prerender.mjs"
```

So that’s the page that said nothing. Next, the head that weighed too much.

## The 12 MB head

| Date | Size of the head |
|---|---|
| March 1 | 4.6 MB |
| March 15 | 12.0 MB |
| March 16 | 9.9 MB |
| March 22 | 1.14 MB |

Yes, it went up first. We don’t need to talk about March 15.

When 3D feels slow, you go straight for the fun stuff: cheaper shaders, fewer draw calls. But a shader can’t be slow if it hasn’t arrived, and a visitor staring at a loading screen doesn’t care about your frame rate. What fixed the head was squashing the file, with a compression format called meshopt. The code to read it is one line:

```js
loader.setMeshoptDecoder(MeshoptDecoder)
```

After that it was mostly a matter of being lazy on purpose. The head stops rendering when you scroll past it or switch tabs. The footer doesn’t download its physics engine until you’re 600 pixels away, because not everyone makes it down there to throw a block, and that’s their loss.

## The mute button that restarted the movie

This one is my kind of horrible.

On phones, mostly inside in-app browsers, the intro would break and drop people halfway down the page. It looked like a scrolling bug, so that’s where you’d look. Here’s the actual culprit:

```jsx
<Preloader onComplete={() => setLoaded(true)} />
```

See it? Neither would I. It’s a completely normal line of React.

The catch is that `() => setLoaded(true)` creates a *new* function every time the page re-renders. The intro was watching that function, and whenever it changed, the intro concluded that this must be a fresh start and ran again from the top. And one of the things that re-rendered the page was the sound button.

So muting the music could restart the opening credits.

The fix is to hand it the same function every time:

```jsx
const handlePreloaderComplete = useCallback(() => {
    window.scrollTo(0, 0)
    setLoaded(true)
}, [])
```

## Two solid objects, one place

Now for the blocks. They drop into the footer one after another, and every so often two would land *inside* each other, which solid objects are not supposed to do.

Obviously the physics engine was broken. Except it wasn’t. It was doing its best with what it was given.

The blocks were dropped by a timer, roughly one every 120 milliseconds. But the physics doesn’t run on that timer. It moves forward a step at a time, as fast as your device can draw. So if your phone hiccupped, the falling block paused in mid-air, the timer didn’t, and the next block was born right on top of it.

Two clocks. Now there’s one:

```js
const DROP_EVERY_STEPS = 7        // ≈120 ms at 60 fps
```

The drops count physics steps, so if the world slows down, they slow down too.

## The two that never said a word

I saved these for last because there’s nothing to see. That’s the problem with them.

**Git ignored my blog.** Nearly every project has a line in `.gitignore` that says `logs`, so you don’t commit junk log files. My blog lives in a folder called `logs`. You’re reading it. Until March 23, Git had been politely pretending it didn’t exist.

**The redirect that never ran.** The site sits behind a small Cloudflare Worker, and the Worker had one job: send people who type `www` to the main address. I wrote that it worked, in this very article. The code was right, too. But when a visitor asks for a page that exists, Cloudflare hands over the file and doesn’t bother the Worker. So the redirect only worked on pages that didn’t exist.

One line of config makes the Worker go first:

```toml
run_worker_first = ["/*", "!/assets/*", "!/fonts/*"]
```

## If you’re about to build one of these

Please do. They’re a joy. But steal these on the way in:

- Run that `curl` line before you touch a shader.
- Shrink the download before you chase frames.
- Check your config from the outside. Open the `www` address and see where you land.
- Profile on hardware you’re embarrassed to admit you still own.

I’m not finished either. If your device is set to reduce motion, the CSS animations here respect that and the scroll-driven ones don’t yet.

But the page has words on it now. You’ve just read about a thousand of them.

---

*Updated December 26, 2026: rewritten around what actually broke, using the git history. Corrections: an earlier version said the scenes used instancing, that the footer physics had a user toggle, and that the `www` redirect worked. None of that was true.*
