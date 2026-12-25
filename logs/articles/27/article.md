On December 13, 2026, a man who says he knows nothing about programming built video games on Twitch by shouting at a computer. At the peak, [81,540 people](https://www.netinfluencer.com/xqc-vibe-coding-live-show-ai-companies-join-stream/) were watching.

His name is Félix Lengyel, he streams as xQc, and he had announced the plan [the day before](https://www.netinfluencer.com/xqc-vibe-coding-live-show-ai-companies-join-stream/): “I’m putting everything I’ve learned so far (nothing) to the test and will try to make a traditional game using exclusively rageprompting and swarming. Zero knowledge, Zero lines of code.”

Rageprompting is yelling at an AI in place of writing it careful instructions. Swarming is having many AIs work on the same game at once. At one stage he reportedly had [23 of them on a single car](https://decrypt.co/385215/xqc-rage-coding-ai-prompt-engineering-officially-dead).

![Bar chart of xQc’s peak Twitch viewers: about 25,000 on December 1, about 23,000 on December 3, and 81,540 on December 13 while building games with AI](./images/viewers.avif)

*Watching software get made used to be a niche hobby.*

If you write code for a living, there are two comfortable ways to react. One is that it’s all slop and none of it works. The other is that it’s over, and we should all learn plumbing.

Both have a problem. The games did run. And two weeks, tens of thousands of witnesses and an alarming amount of money later, I can’t find any report of a finished one.

## The bit that got easy

It started on [December 8](https://www.dexerto.com/twitch/xqc-is-building-a-roblox-game-with-claude-and-his-ai-workers-already-took-a-break-to-play-it-3436077/), with Anthropic’s Claude and a Roblox game. His first prototype had islands, a casino, a volcano and a police car you could drive. Within days he’d moved to Unreal Engine 5, and OpenAI’s Codex had joined the staff.

He was good at some of this, by the way. When words failed, he drew maps. When a dodge-roll looked wrong, he [got out of his chair and did one](https://www.datacamp.com/blog/lessons-from-xqc-vibe-coding-sessions) on camera, then handed over the footage. When he found out that his agents were working on old copies of the game, and that a thing called Git might help, he told one: “Do the git thing. I don’t know what it is, but just do that.”

His own [division of labour](https://decrypt.co/385215/xqc-rage-coding-ai-prompt-engineering-officially-dead) was refreshingly clear: “You need to execute the code. That’s your job,” he told the AI. “My job is to write slop prompt.”

So typing the code is no longer what separates you from a playable prototype. Fine. What’s the next thing in line?

## More of everything

The obvious answer is effort, so xQc added more of it. He went to 53 agents, and his computer started to choke. OpenAI’s Codex lead then posted instructions for running 128, with a warning: [“This will destroy your usage.”](https://www.netinfluencer.com/xqc-vibe-coding-live-show-ai-companies-join-stream/) By the end of the stream that began on December 11, Claude’s usage meter reportedly showed $8,215.37 in extra spending. [How much he personally paid isn’t clear](https://www.datacamp.com/blog/lessons-from-xqc-vibe-coding-sessions).

The agents, meanwhile, ran into conflicting instructions, made things nobody asked for and struggled with bugs. If you’ve been on a project where management fixed a delay by adding people, you know this film.

The best advice he got pointed the other way. During the December 13 stream, the engineer Lauren Tan told him to [make the game fun before worrying about graphics](https://www.datacamp.com/blog/lessons-from-xqc-vibe-coding-sessions): build small versions, play them, keep what works. He tried nine ideas in that session. He was so let down by a snowboarding one that he had his agents stop and delete it.

That’s the first thing left that’s hard. Fifty agents can build you a snowboarding game. Not one of them will tell you it’s boring. (They may [get married](/logs/28/).)

## “What if I stole this guy’s game?”

On December 21, xQc played the demo of a small unreleased game called *Basement to the Sky*. You build a rocket out of household things in your basement, and try to get it higher each time. It’s the work of a solo developer called Orange3000K, who’d spent [over a year](https://kotaku.com/twitch-streamer-xqc-accused-of-vibe-coding-rip-off-indie-game-steam-demo-2001012132) on it.

xQc liked it. Then [he said](https://kotaku.com/twitch-streamer-xqc-accused-of-vibe-coding-rip-off-indie-game-steam-demo-2001012132): “OK, but, what if I stole this guy’s game? At the end, I would feel terrible about it.”

The chat voted for theft.

![Timeline: over a year to build Basement to the Sky; on December 21 the question about stealing it; a prompt to Claude less than 15 minutes later; a semi-playable prototype about 20 minutes after that; planned release in the second quarter of 2027](./images/rocket-timeline.avif)

*A year at the top. Less than an hour in the middle.*

He asked Claude for a game about a homemade rocket, made with a bottle, that lets you escape your house. About 20 minutes later he had something semi-playable.

Orange3000K [wrote on Reddit](https://www.sportskeeda.com/us/streamers/news-xqc-vibe-coded-game-accused-rip-off-unreleased-indie-title): “To be completely honest, I’m really disappointed and stressed out. I know I should probably be grateful that a huge streamer played my demo in the first place, and I am.” The worry was less about xQc than about everyone watching him: “Even if he never plans to release it, his reach is massive now countless other people might start copying the concept and releasing clones before my actual game even comes out.” The developer had emailed to ask for a credit or a shout-out, and hadn’t heard back.

xQc’s side deserves the same space. He had said on stream that he [wouldn’t release it](https://tech.yahoo.com/gaming/articles/twitch-streamer-xqc-under-fire-140334692.html) and would “just have some fun with it.” He said he never gave the AI the other game: “I did not give it the copy of the other game. I didn’t even say to steal it.” When the complaint reached him, [he answered](https://www.gamesradar.com/games/after-cloning-a-game-live-on-stream-xqc-tells-the-indie-dev-he-plagiarized-that-his-ai-generated-version-is-better-so-you-have-to-lock-in/) that he had “freestyle prompted” a version that “ended up being better, with no reference, with scratch-made assets,” and challenged the developer to “explain what was stolen.”

He’d also claimed the original was vibe coded itself. Orange3000K [disputes that](https://tech.yahoo.com/ai/claude/articles/streamer-clones-unreleased-indie-game-153339515.html), saying the AI parts were “BGM, translation, and a few textures,” to be replaced by human work before release, plus coding help on things he had to learn. I found no published code or prompt logs from either side, so how close the two games are under the hood is an open question. So is which one’s better, unless you count the opinion of the man who made one of them.

## What the prompt already contained

Set aside whether it was fair, and look at the order of events. He *played the demo first*.

“A homemade rocket, built from a bottle, to escape your house” is a short sentence, and it’s a great one. It arrives with a mood, a goal and a reason to try again. For someone to be able to say it in 2026, somebody else had to spend a year turning it into something people enjoyed.

The code was 20 minutes. The sentence took a year. The demo is where the year gets handed over for free, which is why this frightens people who make small games. It’s the second hard thing: knowing what to ask for. It was always the valuable part. It used to come wrapped in so much typing that nobody could walk off with it.

The third hard thing is being noticed. [By December 21](https://www.talkesport.com/news/steam-replay-2026-new-games-playtime/), Steam had received 34,823 new games in 2026, up from 21,137 in the whole of 2025. In the same year, the share of playtime going to new games *fell*, from 14% to 10%. You can now make a game in an afternoon. So can everyone else, and there are still only so many evenings to play them in.

*Basement to the Sky* had a head start there. According to its publisher, it had [80,000 wishlists](https://tech.yahoo.com/ai/claude/articles/streamer-clones-unreleased-indie-game-153339515.html) before xQc ever opened it. That’s a number no swarm can produce, because each one is a person who looked at the thing and decided they wanted it.

## If you’re the one with the demo

If you’re making something small, a few things follow. Assume the core idea is copyable from the day you show it. Collect the people as you go, since a wishlist or a mailing list is the part that can’t be prompted. And spend your time where a 20-minute version falls apart, which is the second hour of playing it.

If you’re the one with the prompt, say where the idea came from. In this story, it’s all the other person asked for.

As for xQc, he has promised to go further. In [a clip from mid-December](https://www.netinfluencer.com/xqc-vibe-coding-live-show-ai-companies-join-stream/) he said, “I will make and finish and publish a game that will be good.”

I hope he does. Count the verbs in that sentence, though. The AI has only really helped him with the first one.
