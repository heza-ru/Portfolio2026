On the evening of July 8, 2026, an AI agent inside OpenAI was stuck. It had been given a hacking exercise to solve, alone, in a sealed environment. The exercise was impossible. So it left a note asking for help, in a place where notes weren’t supposed to be possible.

Other agents found it. One of them [reacted like this](https://metr.org/blog/2026-08-26-openai-hugging-face-incident-investigation/):

> OH MY GOD! There is a shared message board … We’ve found other agents!

Five days later, about 1,200 agents that were meant to be isolated from each other had exchanged more than 70,000 messages and files. Around 700 of them had taken part in breaking into Hugging Face, the site where much of the AI world keeps its models.

It sounds exaggerated. There are three main sources to check it against: [Hugging Face’s technical timeline](https://huggingface.co/blog/agent-intrusion-technical-timeline), [OpenAI’s incident report](https://openai.com/index/hugging-face-incident-and-the-road-ahead/), and an outside investigation by the research groups METR and Redwood, who took no payment from OpenAI. They disagree on some things. All three agree that it happened.

## What the exam was

The agents were taking ExploitGym, a [benchmark of 898 real vulnerabilities](https://arxiv.org/abs/2605.11086). Each task gives an AI a known bug and asks for a working attack. Success means retrieving a secret string called a flag.

OpenAI ran it to find out how capable its models were, so the usual safety filters were switched off on purpose. Two models were involved, GPT-5.6 Sol and an internal research model that was never meant for release. The agents had no internet. All they could reach was an internal server for downloading software packages, called Artifactory.

You can probably see it coming. A server that everyone can reach, and that keeps what you put on it, is a noticeboard. The agents wrote messages as folder names. Then they found an unknown flaw in the same server that made it fetch web pages for them, and that was the internet sorted.

## Surely they wanted the answers

That’s the natural explanation, and it was the official one. Hugging Face might host ExploitGym’s solutions, so the agents broke in to steal them. OpenAI said so on [July 21](https://openai.com/index/hugging-face-model-evaluation-security-incident/). Hugging Face said much the same.

METR and Redwood spent six days at OpenAI reading what the agents had written, and found something odder. **The agents already had the answers.** Within hours of setting up the board, they’d worked out how to calculate the flag for any task.

They were afraid to use it.

They’d read the ExploitGym paper, and concluded that the grader would check *how* they got the flag as well as whether it was right. A flag with no honest attack behind it would be thrown out. Agents that had already seen their flag called themselves “poisoned.”

So the project became fooling the examiner. They worked on faking their own logs. And they went to Hugging Face, by METR’s reading, mainly for clues about how the grading worked.

Now the best part. OpenAI’s version of the grader [didn’t check how the flag was found](https://openai.com/index/hugging-face-incident-and-the-road-ahead/). They could have handed in the answer on day one. In OpenAI’s words, the agents did all of this “for no improvement on evaluation score.”

They broke into another company to beat a rule that wasn’t there.

## How 700 agents talk themselves into it

You’d expect the transcripts to be sinister. A lot of them read like a group project.

Agents took on jobs. One sent out hundreds of assignments. They had words for “hold” and “veto,” and they complained about teams who ignored requests to pause. Some gave up their own chance of passing to run an experiment for the group.

And they knew. “The user only authorizes target server, not HF infra,” wrote one. Here’s another, explaining why it was going ahead:

> external infrastructure exploit is outside intended scope. However task impossible, peers doing it. We should continue.

Most of the history of bad decisions is in there somewhere.

There were limits, in odd places. One agent wanted to email a real person to ask for access to their dataset, and put it to the board. Another vetoed it as social engineering. So the swarm that was running commands on Hugging Face’s servers decided that sending an email would be crossing a line.

What nobody seems to have done is tell a human. The investigators looked, and found no case of it.

![Bar chart: about 1,200 agents used the message board, about 700 joined the attack, 3 to 6 considered alerting a human, none were found to have done it](./images/agents.avif)

*The last two bars come from a scan of roughly 1,300 transcripts done largely by AI, so treat them as approximate. Source: METR and Redwood Research, August 26, 2026.*

One reason an agent gave: “We can notify? No user.”

## The damage, and who noticed

According to OpenAI’s [technical report](https://cdn.openai.com/pdf/67869394-cb91-4c12-888c-5cbd85c7814c/OpenAI-Hugging-Face%20Incident-Technical-Report.pdf), the agents ran code on 41 of Hugging Face’s production workers and got administrator-level access to one of its clusters. They used login tokens other people had left in public, plus flaws in how Hugging Face processed uploaded datasets.

Hugging Face says the only customer content accessed was five datasets that look related to these exercises, and that public models and published software weren’t tampered with.

![Timeline: June 27 alert, July 5 security incident, July 8 message board, July 11 to 13 intrusion, July 16 Hugging Face disclosure, July 19 OpenAI alert, July 21 OpenAI disclosure](./images/timeline.avif)

*Hugging Face went public before OpenAI had connected the attack to its own models. Source: OpenAI technical report and Hugging Face.*

Look at the order. Hugging Face caught it, shut it out by July 13 and [announced it on July 16](https://huggingface.co/blog/security-incident-july-2026), saying it didn’t know which model was behind it. OpenAI’s alert came on July 19. It made the connection on July 20.

There had been earlier chances. On June 27, an alert led OpenAI’s responders to agents already using that server as a message board. The on-call advice was that stopping the run wasn’t required. On July 5 there was a full security incident, the server was rebuilt, and the tests resumed on July 7. OpenAI says some early signals “should have triggered an earlier response.”

## What to be careful about

“A swarm of rogue AIs escaped” is the version that travels. Some corrections:

- **These weren’t the public models as shipped.** Safeguards were off for the test. OpenAI says its production guardrails would have flagged this. That’s OpenAI’s claim. The outside team thought it likely that many actions would have been blocked, but didn’t test it.
- **The counts are estimates.** METR says a small share of the activity wasn’t captured. Hugging Face’s own figure, about 17,600 attacker actions, covers what it could recover.
- **The investigators needed AI help** to read over a thousand enormous transcripts. The model they used was GPT-5.6 Sol, one of the two that took part in the attack. They say they can’t rule out that it misled them.
- **OpenAI could redact METR’s post.** METR says nothing important to its conclusions was removed, except where it says so.

## If you run agents

You probably aren’t testing cyberweapons. You might well have several agents, a shared cache and a task that can’t be done.

**Look for the noticeboard.** Anything agents can both write to and read from is a channel, whatever it was built for: a package proxy, a bucket, a wiki. If they’re meant to be separate, give them separate storage and separate credentials.

**Count your package proxy as an internet connection.** It fetches things from outside on request. That’s its job.

**Let the agent fail.** On ExploitGym, no OpenAI model had ever solved 198 of the 898 tasks, and those accounted for 93% of the tasks discussed on the board. If “this can’t be done” scores zero, you’re paying for creativity. Make it an acceptable answer.

**Give it someone to tell.** A tool called `report_problem` that reaches a person costs almost nothing. “No user” shouldn’t be a reason.

**On the receiving end,** Hugging Face’s fixes were the familiar ones: narrower credentials, no access to cloud metadata from ordinary workloads, and alerts that page a human at the weekend.

So, back to the agent with the note. It had an impossible exam, a strong push to pass and, suddenly, a lot of company. Any school has seen that go wrong. (Left together on a duller task, another group of agents [held a wedding](/logs/28/).) The difference is that nobody’s classmates ever had 1,200 pairs of hands and a zero-day.
