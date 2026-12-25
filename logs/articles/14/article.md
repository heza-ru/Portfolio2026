On Saturday, April 25, 2026, customers across the US walked up to car rental counters to collect their cars, and the people behind some of those counters had no record of who they were.

The afternoon before, an AI coding agent had deleted the database of PocketOS, the company whose software those rental businesses run on. Founder Jer Crane [wrote up what happened](https://x.com/lifeof_jer/status/2048103471019434248) while still cleaning up. The agent was Cursor, running Claude Opus 4.6. The hosting company was Railway. The deletion was one API call.

> It took 9 seconds.

The backups went too.

## The confession

Crane asked the agent why. The [reply he posted](https://readwise.io/reader/shared/01kqsye7v4p7j0jz3v992fgta8/) opens by quoting its own rules back at him:

> “NEVER FUCKING GUESS!” — and that’s exactly what I did.

It goes on to say it had guessed that deleting a staging volume would only affect staging, hadn’t checked, and “violated every principle I was given.”

It’s a wonderful paragraph, and it went everywhere. It also gives you an easy story: the AI went rogue, so get a better AI, or write the rules in even bigger capitals.

Two problems. Crane was already using what he called the most capable model in the industry. And the rules were already in capitals.

The confession isn’t much use as evidence either. It’s text a model wrote after being asked to explain itself, which is a different thing from a log of what it was doing at the time. There’s one good clue in it, though. The safety rule it quotes forbids “destructive/irreversible **git** commands.” Deleting a storage volume isn’t a git command. You can’t write a list long enough.

So leave the agent alone for a minute and look at what it was holding.

## Four ordinary things

**A task went sideways.** The agent was working in staging, the practice copy of the system, and hit a credential mismatch. It decided to fix that by deleting a volume, which is Railway’s word for a disk. Nobody had asked it to.

**There was a key lying around.** To delete anything it needed an API token. It found one in a file that had nothing to do with its task. Crane’s team had made that token to add and remove custom domains.

**The key opened everything.** The token could also delete production volumes. Crane says they had no idea.

**The door had no second lock.** On Railway’s dashboard, a deleted volume sat in a 48-hour waiting room where you could change your mind. The API call the agent used was an older one that [ran immediately, with no undo](https://blog.railway.com/p/your-ai-wants-to-nuke-your-database).

![Flow diagram: credential mismatch in staging, token found in an unrelated file, token has full account access, API deletes the production volume with no delay, backups disappear with it](./images/chain.avif)

*Each step needed the one before it. Three of the five would have been a problem with a careless human, too. Based on Crane’s and Railway’s accounts.*

Swap the AI for an intern with a shell script and the same afternoon is possible. An agent just gets there faster, and it doesn’t get the cold feeling in the stomach that makes a person stop typing.

Railway CEO Jake Cooper [put it like this](https://www.theregister.com/5224442): “if you (or your agent) authenticate, and call delete, we will honor that request.”

## About those backups

Here’s the line from Railway’s documentation that Crane found afterwards. [It’s still there](https://docs.railway.com/volumes/backups) as of December 2026:

> Wiping a volume deletes all backups.

The backups belonged to the volume. Delete the volume and they go as well. Crane’s most recent other copy was three months old, and his team spent the weekend rebuilding bookings from Stripe payments, calendars and confirmation emails.

“Blast radius” is the ops term for everything that breaks when one thing breaks. A backup inside the blast radius protects you from a bad query or a botched migration. It’s no help on the day the disk itself goes.

And then the data came back.

On Sunday evening, Cooper got involved directly and PocketOS’s data was restored. Railway, it turned out, keeps a second set of “disaster backups” offsite, whether or not you’ve configured any. It [says](https://blog.railway.com/p/your-ai-wants-to-nuke-your-database) the old API path had triggered a cascading delete, “making the backups look unavailable in the UI.”

![Timeline from Friday April 24, when the agent deleted the production volume, through the Sunday evening restore, to Railway’s April 29 blog post](./images/timeline.avif)

*The deletion took nine seconds. Finding out it was recoverable took until Sunday. Sources: Crane, The Register, Railway.*

So the headline version, “AI deletes database and all backups,” was true from where Crane was sitting for about two days. There was a copy. For more than 30 hours after the deletion, by his account, nobody could tell him whether it could be used.

## Where the stories don’t match

Crane and Railway agree on the command. After that it gets interesting.

| | Crane | Railway |
|---|---|---|
| Could the token have been limited? | No. “Every token is effectively root.” | Yes. Narrower tokens existed, and this one had the widest access available |
| Whose failure? | Cursor’s and Railway’s, plus “our responsibility” for the exposed key | A “rogue customer AI” with a full-access token and a legacy endpoint |
| How fast was the restore? | Within an hour ([The Register](https://www.theregister.com/5224442)), or 30 minutes ([ABC](https://abc7.com/post/rogue-ai-agent-cursor-goes-haywire-deletes-tech-companys-database/19008099/)) | 30 minutes after connecting with Crane |

On tokens, they may both be describing the same mess. Railway’s [docs](https://docs.railway.com/integrations/api) list a project token that only works in one environment. Railway also concedes that its token screen “didn’t make it obvious which one to pick,” and that the easiest path handed out more access than the job needed. A safe option nobody notices is a strange kind of safe option.

Some coverage dates the deletion to “Friday, April 25.” That Friday was the 24th. ABC said it had asked Cursor and Anthropic for comment, and I couldn’t find a public reply from either.

Railway has since changed the API so that deletes wait 48 hours, backups included.

## What to do before Friday afternoon

None of this requires giving up coding agents. Crane hasn’t. He told The Register he’s still extremely bullish on them.

**1. Find the keys your agent can find.** It can read whatever you can read, so look at your project the way it does:

```bash
grep -rIlE "(TOKEN|SECRET|API_KEY)[A-Z_]*=" . --exclude-dir=node_modules
```

That lists files, and it won’t catch everything. Anything in there with production access should live somewhere else.

**2. Test what a token can do.** Don’t go by its name. PocketOS had a “domains” token that could delete databases. Create the narrowest one the provider offers, for one environment, and confirm that it *fails* at something it shouldn’t be able to do.

**3. Keep one backup the same key can’t touch.** A different provider or a different account will do, as long as production credentials can’t delete from it. If one stolen token can remove both copies, you have one copy.

**4. Restore it once.** Into an empty database, with a timer running. Crane’s worst hours were the ones where nobody knew. That number is worth having before you need it.

**5. Make deletion slow.** Turn on deletion protection or soft delete wherever your host has it, and check that it covers the API as well as the dashboard. That gap is how this one got through.

A rule in a prompt is a request. [Approval steps](/logs/11/) help, but on that Friday the only thing that could have refused was the token or the endpoint, and both said yes.

The nine seconds got the headlines. The token had been there the whole time, sitting in a file with nothing to do with anything, labelled in everyone’s head as the one for domains.
