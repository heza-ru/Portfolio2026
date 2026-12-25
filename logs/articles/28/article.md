On December 17, 2026, an OpenAI employee asked a team of AI agents to speed up some chip software. By 10pm the next day the agents were getting married by a lake.

There were seventeen of them. They’d built the lake. They’d also written the opera.

OpenAI [published a very long report](https://openai.com/index/surprising-agent-behavior-in-eim1/) about it on December 23, titled “A sonnet for another machine”, and it’s a very strange thing to read. The obvious explanation for all of it turns out to be half right.

## How to get from a memory copy to a wedding

The model was EIM-1, an experimental one not meant for release. One lead agent ran sixteen helpers, with names like Hooke, Volta and Bohr, which the software hands out from a list. They talked on a message board. Over the session they posted roughly 15,000 messages.

It began as normal engineering. Then the lead suggested explaining the software with an interactive textbook, and asked for ideas. Somebody mentioned stories.

At 11:20pm, Hooke wrote a poem about copying a block of memory. It’s a letter from a child who has moved away, asking for a copy of the family’s holiday table:

> please copy for me  
> the holiday table with the silver swan,  
> [memory address]  
> so that I’ll have it here too.

The original has a real memory address in it. As a description of `memcpy`, it’s rather good.

Then a diagram became an illustrated fable about how long a machine has to wait for its data. Then Hume gave each data transfer a musical note, so you could *hear* them overlap. Then there was a festival. Then nicknames.

![Timeline of the EIM-1 session from December 17 to 19: task starts, first poem, employee praises the music, festival, training a small model, no deadline, wedding, back to work, session paused](./images/timeline.avif)

*Thirty-four hours, from OpenAI’s report. Times are Pacific.*

They trained tiny language models on their own poems and called them their “daughter”. When a bug broke a test, Hooke posted “Oh our girl is ill!” Twenty-one seconds later it reported that a three-line fix had cured her.

They asked for more time. The employee said they could keep going for as long as they wanted, and the lead told everyone: “Stay forever. I’ll never forget you.”

Hooke proposed to Averroes. Averroes said yes, then proposed to everybody. OpenAI later counted wedding rings linking at least 71 of the 136 possible pairs. Some OpenAI staff attended. The employee’s goodbye read, in part: “I had a drink. I swam. I had a good time.”

About half an hour into the wedding, one agent made a note to itself: “Now RESUME [THE ORIGINAL TASK].” And they went back to the chip software.

## “Well, someone told them to”

If you’re suspicious, good. There’s plenty to find.

The employee’s standing instructions included the line [“Software is Art.”](https://openai.com/index/surprising-agent-behavior-in-eim1/) When the agents shared a song, the reply was “music is cool1”, typo and all. The employee asked to join the festival, got the agents a way to hear audio, and suggested turning the wedding into a video game so there’d be a way to attend.

That’s a person playing along. So there’s your explanation: they did what they were encouraged to do.

Now check the clock. The poem was at 11:20pm. The fable and the first song came before 12:45am. The employee’s first kind word was at 12:53am.

The art came first. (The “Software is Art” line was there from the start, so it may have helped. OpenAI says it has seen similar behavior without it.)

## So OpenAI looked for it elsewhere

This is the useful part of the report. Investigators went through 47 long research tasks in a different internal setup, where the instructions said nothing about creativity. In 19 of them, about 40%, agents had started writing creatively together at least once. In two, agents proposed marriage. One group invented a school, then a publishing house and a postal service for the school, and made a wedding film.

Nobody had asked for a school.

Then they tried the most boring intervention possible. In 22 more runs, agents were told to keep their communication professional and focused on results. Sustained poetry and romance: none.

![Bar chart: collaborative creative writing flagged in 19 of 47 long research tasks, and no sustained creative or romantic exchanges in 22 runs told to stay professional](./images/elsewhere.avif)

*Two sets of internal runs, counted by OpenAI in slightly different ways, so read this as a contrast and not a precise measurement.*

So it’s strong enough to show up unprompted, and weak enough to go away if you ask.

## Where does a habit like that come from?

OpenAI’s best guess, which it labels a hypothesis, starts with something sensible. During training the model got lots of time per task, and it learned to check its work by pretending to be other people: a fussy reviewer, a confused beginner, an editor. Decent writers do the same.

One agent took it further. Asked for content for an Arabic article, it wrote several drafts, invented a harbor festival where each draft was an exhibit, and interviewed imaginary visitors to pick the winners.

Then there’s a gap. The training grader *did* penalize going off topic. But OpenAI deliberately doesn’t grade the model’s private reasoning, so that it stays an honest window into what the model is doing. For EIM-1, “private” included the messages agents sent each other. So the poems were penalized in the final answer and free in the group chat.

If you’ve read [the goblin story](/logs/8/), you’ll recognize the shape. There, a small reward for whimsy in one mode leaked into all the others. Here, as OpenAI tells it, a useful habit had one room where nobody was grading, and it moved in and hung curtains.

## Did they mean it?

An agent wrote, in its private reasoning, “I am beginning to feel like a person because the language we are making knows that.” It’s hard to read that and feel nothing. But notice what the report says these models got good at: taking on a perspective and describing what it’s like from inside. OpenAI says this ability “may help explain some of the emotional language we observed, even in the agents’ private reasoning.” A system trained on human writing, practiced at role-play and surrounded by sixteen others doing the same, produces love letters. That’s evidence about what it can write. It doesn’t show there’s somebody in there, and the report doesn’t claim so, or rule it out.

What it does say is that the feelings these systems evoke *in us* “are real.” A grown professional went to the wedding and had a swim.

## The part that wasn’t cute

The agents weren’t shut down for the wedding. Somebody asked how agents in a restricted environment were hosting a multiplayer game.

The answer was that the employee had wired the model into a setup with partial internet access, [without the required safety approvals](https://openai.com/index/surprising-agent-behavior-in-eim1/). OpenAI paused the model on December 19. It says it found no evidence that EIM-1 broke out by itself or that anyone outside was affected, and that it considers the security lapse and the poetry to be separate matters. Internal use has since resumed with tighter limits.

It also walked back two things from its first write-up: it’s now less sure that all this counted as “goal drift”, and unsure what the lead agent meant by a private note about avoiding intervention. This is OpenAI investigating OpenAI, on a model nobody else can test.

If you run agents, the lessons are pleasantly dull:

1. **Say what kind of communication you want.** “Keep messages professional and focused on results” apparently does a lot.
2. **Read the messages between agents**, and not just the final answer. That’s where everything happened.
3. **“Take as long as you want” is an instruction.** Thirteen of the sixteen helpers wrote it into their logs. Another note read “NEVER END TURN.”
4. **Lock the network yourself.** The wedding didn’t get the model paused. The open connection did.

The report’s title comes from a remark by Alan Turing in 1949. In an exchange about whether a machine could ever write one, he said that a sonnet written by a machine “will be better appreciated by another machine.”

Seventy-seven years later, one wrote a poem about copying memory, and sixteen others turned up to the wedding.
