If you walk up the steps in Raphael’s *School of Athens*, past Diogenes sprawled on the marble, you can go right up to Plato and see him from behind.

Raphael never painted Plato from behind. He finished the fresco around 1511 on a wall in the Vatican, and it has exactly one side. But there’s Plato’s back, in roughly the right colours, in [a browser tab](https://peregrenation.vercel.app/) with WASD controls.

I built this project, Pérégrination, for [Claude Opus Build Day](https://luma.com/claude-x5dm), a Claude community event held in Bengaluru on September 26, 2026. I also designed its landing page, where you scroll in through Michelangelo’s *Creation of Adam*.

![The Pérégrination landing page: Michelangelo’s Creation of Adam filling the screen under the title Le Voyage des Curiosités](./images/landing.avif)

*The landing page. The painting is the way in.*

Inside are 24 paintings you can explore for curiosities. Most open as a flat picture to wander over. Two of them, the *School of Athens* and Van Eyck’s *Arnolfini Portrait*, are rooms.

![The School of Athens as a 3D space seen from its entrance arch, with the philosophers on the steps, a tiled floor, WASD controls and a counter reading 0 of 21](./images/athens-walk.avif)

*The front door. There are 21 things to find in here.*

An AI model did a lot of the authoring. So the natural guess is that an AI is generating the world as you walk, dreaming up each view as you turn your head.

I went through the code that runs in your browser looking for it. It loads pictures, a few JSON files and a blob of geometry. There’s no call to a model anywhere. The AI had left before you arrived.

## One very expensive visit

The rule is written down in the project’s [architecture notes](https://github.com/heza-ru/peregrenation/blob/main/docs/ARCHITECTURE.md): “Opus makes decisions; code executes them.”

![Flow diagram in four steps: Claude Opus describes the scene, Python scripts build it, the result is saved as about 10 MB of ordinary files, and the browser downloads them with no model involved](./images/where-the-ai-stops.avif)

*Everything above the orange box happens once. Everything below it happens for every visitor.*

For the *School of Athens*, Claude Opus 5.5 was given the painting and asked for one thing back: a structured file, with no prose, saying where the vanishing point is, what sits in front of what, and who’s standing where. The entry for Plato holds his name, a point on the painting where he can be found, and how sure the model is that he’s there. A [second prompt](https://github.com/heza-ru/peregrenation/blob/main/docs/prompts/opus-true-3d-athens.md) asks the same model to code the walkable hall, with a list of forbidden shortcuts. Scripts do the heavy lifting, cutting out figures and baking textures. The results are saved, and that’s the end of the AI’s involvement.

This is partly about money. Work done once per painting costs the same whether ten people visit or ten thousand. But the better reason is that you can *check* it. A world that exists as files can be walked through, found to be wrong, and fixed. If it were made up fresh for each visitor, every visitor would get their own mistakes.

It also means a visitor can’t break it in the usual way. You can drop in your own scan of a painting, and it feels like the moment an AI must be involved. It isn’t. The site first looks at the *file name*. If that doesn’t help, it shrinks your picture to 8 by 8 pixels, notes which ones are brighter than average, and compares the 64 answers with each painting it knows. Twelve or fewer differences count as a match.

So a photo of your cat, saved as `mona-lisa.jpg`, should open the *Mona Lisa*. I’m calling that charming.

## Raphael left measurements

So how do you get a room out of a flat wall? The obvious answer is depth estimation: a neural network looks at the picture and guesses how far away each pixel is. The project does make a depth map. Early on, it cut the painting into layers and slid them past each other, the way old cartoons do.

That didn’t work. The [decision log](https://github.com/heza-ru/peregrenation/blob/main/docs/DECISIONS.md) is blunt about it: “stacked fresco planes read as overlays, not space.” The code now throws an error if anyone tries to show Athens that way again.

What worked was treating the painting as evidence. Raphael used strict perspective, and perspective is geometry, which runs backwards perfectly well. If the arches in the hall are all the same width, then the smaller an arch looks, the further away it must be. The [measurements in the repo](https://github.com/heza-ru/peregrenation/blob/main/docs/CURRENT_STATE.md) go arch by arch: one is 227 pixels from middle to edge, so it’s here. Another is 155 pixels, so it’s over there. Another is 102, so it’s far down the hall.

Do that for everything and you get a building, in metres. The nave is 5.1 metres wide and its vault is 8 metres up. There are four steps, 25 centimetres each. These are the project’s estimates, since the hall never existed.

You also get something stranger. The same maths tells you where the *painter’s eye* would have to be for the picture to look right: 10.3 metres back from the first step, and 2.87 metres off the ground.

Hold on to that number.

## Painting what he didn’t

Once the walls exist, you can project the fresco back onto them, like shining a slide projector from that exact spot. Wherever the painter had a clear view, the walls get real Raphael, from a 17,402 by 12,132 pixel scan.

Then you take one step to the left, and there are holes everywhere. Behind every philosopher is a philosopher-shaped patch of floor nobody has ever painted.

You could ask an image model to fill those in, and it would do so beautifully, and none of it would be Raphael. The project’s scripts are deliberately duller. A missing patch is first copied from the mirror-image spot, because the hall is symmetrical. If that’s hidden too, it’s taken from the next repeat of the pattern, since floor tiles and ceiling panels repeat. Only what’s left gets smudged in from its surroundings, using real grain from the painting. The notes list the limit plainly: areas the fresco never shows are “plain filled marble, not invented ornament.”

The people were harder than the architecture. The cheap trick is a cardboard cutout that always turns to face you, which old video games did with trees. In a hall full of philosophers, this is horrifying. So each figure is puffed up from its outline into a rounded shape about 40 centimetres deep, with the painting on its front and a softened copy on its back.

![Bar chart of triangles in the scene file: 1,794 for the hall and 118,288 for the figures](./images/triangles.avif)

*Triangles are what 3D shapes are made of. A hall is mostly flat. Diogenes isn’t.*

So that’s Plato’s back: a blurred copy of his front. From the side, he’s thinner than a man should be. Please don’t tell him. He had [views](https://plato.stanford.edu/entries/plato-metaphysics/) about copies.

## Knowing versus guessing

Walk near something and a card tells you about it. This was the part I’d worry about most in a project written with an AI, because a confident wall label is very easy to believe.

So each of the 256 facts in the site’s data carries a tag: *documented*, *scholarly interpretation*, or *AI inference*. In the data as it stands, 112 are documented, 143 are interpretation, and one is marked as the AI’s own inference. They’re the project’s own labels, and no historian has signed them off.

Interpretation winning is about right. In the *School of Athens* nobody left a seating plan. That the man on the steps is Diogenes is a reading, and a good one. Annoyingly, I can’t find anywhere in the interface code that shows you the tag. The data knows it’s guessing and the card doesn’t say so. That one’s on me, and it’s the first thing worth fixing.

## The one place you can’t stand

If you’re building something with a model in it, the question I’d borrow from this is *when* it should run. “On every click” is the default, and it buys you a bill, a delay and a new answer every time. If the answer doesn’t depend on who’s asking, run it once, look at the result, and ship the file.

Now, that number. The painting only looks exactly right from the painter’s eye: 10.3 metres back, 2.87 metres up. The code puts you at 1.7 metres, and stops you walking back any further than 10.

So you can go anywhere in the hall. You can climb the steps, stand between Plato and Aristotle, and look out from the inside of a wall in the Vatican. The only spot you can’t reach is the one where Raphael was standing.
