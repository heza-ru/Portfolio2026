Suppose you find out that malware has stolen your GitHub token. You know what to do. You’ve read the advice a hundred times: revoke it, right now, before you do anything else.

On May 11, 2026, a piece of malware started spreading that was waiting for exactly that. It checked your stolen token every 60 seconds. If the token stopped working, it [ran `rm -rf ~/`](https://unit42.paloaltonetworks.com/monitoring-npm-supply-chain-attacks/) and deleted your home folder.

It’s called Mini Shai-Hulud, after the giant sandworms in *Dune*. It lives in npm, the registry that nearly every JavaScript project installs from. And it got into some of those packages without stealing anyone’s password.

## How a package catches a worm

Most malware needs you to click on something. This needed you to type `npm install`, which is a developer’s way of breathing.

npm packages can carry **install scripts**, commands that run on your machine the moment the package arrives. There are good reasons for them, like compiling a native module. The worm used that moment to look around for keys: npm tokens, GitHub tokens, cloud credentials, SSH keys.

Then it did the thing that makes it a worm. If it found an npm token, it asked npm which other packages that person can publish. It downloaded them, added itself, bumped the version number and published them again. Every new victim who maintained a package became a new distributor.

![Flow diagram of the worm’s cycle: a developer installs an infected package, the payload runs, it steals publishing credentials, it republishes the developer’s own packages with itself inside, and the cycle repeats](./images/worm-loop.avif)

*Why it spreads by itself. Based on descriptions by Unit 42 and Socket.*

Version ranges finished the job. A dependency written as `^2.2.0` means “2.2.0 or anything newer in version 2.” The attackers published higher numbers, so projects without a lockfile picked them up on the next install, automatically, as a courtesy.

## Two bad days

The malware had been around since [April 29](https://socket.dev/supply-chain-attacks/mini-shai-hulud), when it hit four SAP-related packages. May is when it got big.

![Bar chart of npm packages compromised in each wave: 4 on April 29, 169 on May 11, 323 on May 19](./images/waves.avif)

*Unique npm packages per wave. The number of malicious versions is higher, because many packages were hit more than once. Source: Unit 42.*

**May 11.** It began with TanStack, a popular family of React libraries. [In six minutes](https://tanstack.com/blog/npm-supply-chain-compromise-postmortem), 84 malicious versions of 42 packages went out. By the end of the day Unit 42 had counted 373 malicious versions across 169 packages, including Mistral AI’s official client.

**May 19.** One compromised maintainer account, `atool`, led to 639 malicious versions across 323 packages, most of them in the @antv charting family. [Socket](https://socket.dev/blog/antv-packages-compromised) and Unit 42 both put the burst at about an hour. [Snyk](https://snyk.io/blog/mini-shai-hulud-antv-npm-supply-chain-attack/) describes a 22-minute burst of “more than 300” versions across the same 323 packages, so if you see a smaller number quoted, that’s probably where it came from.

Unit 42 attributes both waves to a group called TeamPCP. That’s getting harder to say about anything newer, because on May 12 the worm’s full source code was posted publicly. Now anyone can have a go.

## “They should have protected their tokens”

That’s the obvious lesson. Use two-factor. Don’t leave tokens around. Better still, use trusted publishing, where there’s no long-lived token to steal because the build server gets a fresh one for each release.

TanStack did that. Its [postmortem](https://tanstack.com/blog/npm-supply-chain-compromise-postmortem) says it plainly: “No npm tokens were stolen.”

What the attacker did was open a pull request. An automated job built the code to measure bundle size, and that job was allowed to write to a cache shared with the release process. The attacker left a poisoned cache behind, closed the pull request, and waited about eight hours. When a maintainer merged something unrelated, TanStack’s real release job picked up the cache, and the malware inside took the freshly minted publishing token straight from memory.

So the packages were published by TanStack’s own pipeline. They even carried valid **provenance**, a signed statement of where a package was built. The signature was correct. The packages really were built there, and so was the malware.

If you’ve been treating the provenance badge as “safe,” Unit 42’s phrasing is worth remembering: it’s “necessary but no longer sufficient.” It tells you which kitchen the food came from. It doesn’t tell you who was in the kitchen.

## The worm is fast, so be slow

The most useful number in this whole story is a boring one. An outside researcher flagged the TanStack packages within 26 minutes of the first one appearing, and npm had removed the last of them roughly four and a half hours after the first was published. On May 19, Socket’s median detection time was 6.7 minutes.

These attacks burn very bright for a few hours. If your computer refuses to install anything published in the last three days, you were never in the audience.

That’s a one-line setting now. In your project’s `.npmrc`, with a current version of npm:

```ini
min-release-age=3
```

The [number is in days](https://docs.npmjs.com/cli/v12/using-npm/config). In pnpm the same setting is in minutes, and [since pnpm 11](https://pnpm.io/blog/releases/11.0) it’s on by default, at 1440. In Bun a plain number means seconds. Please don’t copy a value from one to another.

The cost is that urgent security fixes wait too. npm has `min-release-age-exclude` for the packages where you can’t.

## The rest of the list

**Commit your lockfile, and use `npm ci` on build servers.** A lockfile records the exact versions you tested. [`npm ci`](https://docs.npmjs.com/cli/v12/commands/npm-ci) installs those and errors out if anything disagrees, where `npm install` may update the list.

**Turn off install scripts.** Since [npm 12](https://github.blog/changelog/2026-07-08-npm-install-time-security-and-gat-bypass2fa-deprecation/), released in July 2026, dependencies can’t run them unless you’ve approved them. It also refuses dependencies fetched straight from Git by default, which was the exact trick used in the TanStack packages. To see who’s asking:

```bash
npm install-scripts ls
```

On older versions, put `ignore-scripts=true` in `.npmrc`. Just don’t stop there. Unit 42 describes a related attack on July 14 where the malware sat in the package’s normal code and ran when the package was *used*. Script blocking does nothing about that. The waiting period still helps, provided somebody spots the malware in time.

**If you publish packages,** check any GitHub workflow that uses `pull_request_target`, because that’s how TanStack’s attacker got in. Then look at [staged publishing](https://github.blog/changelog/2026-05-22-staged-publishing-and-new-install-time-controls-for-npm/), which holds a release until a human approves it with two-factor. npm plans to [end direct publishing with tokens that skip two-factor](https://github.blog/changelog/2026-12-14-npm-ending-bypass-2fa-direct-publishing-feb-28-2027-whats-next-ga/) on February 28, 2027.

## If you were hit

Back to that token.

The order matters. Disconnect the machine and **remove the malware’s background services first**. Revoke tokens second. Uninstalling the package isn’t enough, since the worm also leaves copies in places that run by themselves. [Snyk’s guide](https://snyk.io/blog/mini-shai-hulud-antv-npm-supply-chain-attack/) for the May 19 wave lists the files to look for, including two that are easy to miss:

- `.vscode/tasks.json`, so it runs when you open the folder
- `.claude/settings.json`, so it runs when your [AI coding agent](/logs/11/) starts a session

Then rotate everything the machine could reach, from a different, clean machine. If it’s a work laptop, call your security team before you touch anything, and send them this paragraph.

Unit 42 says the self-destruct watcher gives up after 24 hours. Leaving a stolen token live for a day is a bad plan as well, so clean first and then revoke promptly.

That’s the nasty part of the design. The trap sits on the first step of the standard advice. It’s a good reason to do the boring things in advance, on an ordinary day, when nothing is counting to 60.
