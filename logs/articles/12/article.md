Claude Code has a feature called [Undercover Mode](https://infoq.com/news/2026/04/claude-code-source-leak). When Anthropic’s coding agent works in a public repository, the feature tells it not to mention internal codenames, unreleased version numbers or internal Slack channels.

We know this because on March 31, 2026, Anthropic published the source code of Claude Code to the entire internet by accident.

Security researcher Chaofan Shou [spotted it](https://thehackernews.com/2026/04/claude-code-tleaked-via-npm-packaging.html) in version 2.1.88 of the npm package. People who went through the copy counted roughly 1,900 TypeScript files and more than 512,000 lines. Among them, per [one roundup](https://blog.kilo.ai/p/claude-code-source-leak-a-timeline), were 187 verbs for the loading spinner, including “hullaballooing.”

So who broke in?

## Nobody broke in

Anthropic’s statement, [given to CNBC](https://www.cnbc.com/2026/03/31/anthropic-leak-claude-code-internal-source.html), was short:

> No sensitive customer data or credentials were involved or exposed. This was a release packaging issue caused by human error, not a security breach.

The company did what every npm author does. It ran a release, npm put the package on a public shelf, and anyone could download it. (That openness has [a darker side](/logs/17/).) One of the files on the shelf was a source map.

That’s a file whose entire purpose is to turn shipped code back into the code you wrote. It worked perfectly.

## The un-minifier

Before JavaScript ships, it usually goes through a bundler. Hundreds of files become one, comments vanish, and `calculateInvoiceTotal` becomes `q`. It’s smaller and it’s miserable to read, which some companies treat as a bonus.

Then it crashes, and the error says something went wrong at line 1, column 48,211. Thanks.

A source map fixes that. It’s a JSON file that says “column 48,211 is really line 12 of `invoice.ts`.” Here’s a toy one:

```json
{
  "version": 3,
  "file": "cli.js",
  "sources": ["../src/invoice.ts"],
  "sourcesContent": ["// TODO: ask Priya why this works\nexport function calculateInvoiceTotal..."],
  "mappings": "AAAA,SAASA"
}
```

Look at `sourcesContent`. The [source map standard](https://tc39.es/ecma426/) lets a map carry the complete original text of every file, comments included. It’s optional. If it’s missing, the `sources` list says where to find the originals instead.

So a map can leak your code in two ways: by containing it, or by giving directions to it.

Accounts differ on which one happened here. [InfoQ](https://infoq.com/news/2026/04/claude-code-source-leak) and [Heise](https://heise.de/-11242079) report that the map pointed to the original TypeScript, and InfoQ says it was sitting in Anthropic’s own cloud storage as a downloadable ZIP. Others, including a commenter on Bun’s bug tracker, say the code was inside the map. I couldn’t check, because 2.1.88 has been pulled from npm. Anthropic hasn’t published a technical breakdown that I could find.

If the ZIP version is right, two doors were open. The map shouldn’t have shipped, and the address inside it shouldn’t have answered to strangers.

![Flow diagram of the reported leak: a build creates a source map, the map is packed into the npm release, the release goes public, the map leads to the original TypeScript](./images/leak-path.avif)

*The reported path from build to leak. The only unusual step is the second one. Diagram based on Anthropic’s statement and InfoQ’s account.*

## The bug that got blamed

The internet had a suspect the same day. Claude Code is built with Bun, a JavaScript runtime Anthropic had bought a few months earlier, and Bun had an open bug about source maps showing up in production. It had been [filed on March 11](https://github.com/oven-sh/bun/issues/28001), 20 days before the leak. Several articles named it as the likely cause.

It’s a lovely theory. Anthropic trips over a bug in the thing it just bought.

Then you read the title of the bug: “Bun’s **frontend development server** - Source map incorrectly served when in production.” It’s about a web server handing maps to browsers. Claude Code is a command-line tool that arrives as an npm package. There’s no browser asking for anything.

A second version of the story says Bun makes source maps by default. [Bun’s documentation](https://bun.com/docs/bundler), as of December 2026, lists the bundler’s default as `none`.

And Boris Cherny, who created Claude Code, [said the leak was unrelated to Bun](https://analyticsindiamag.com/ai-news/claude-code-leak-was-a-manual-error-and-no-one-was-fired/). His explanation was duller: there was a “[manual deploy step that should have been better automated](https://itpro.com/security/data-breaches/there-was-a-manual-deploy-step-that-should-have-been-better-automated-claude-code-creator-confirms-cause-of-massive-source-code-leak).” He didn’t say publicly, as far as I can tell, which step. He did say nobody was fired, because “it’s the process, culture or the infrastructure.”

Which is a decent answer. If one tired person can publish your source code by skipping a step, the step is the problem.

## Then they took down 8,100 repositories

Copies were all over GitHub within hours, so Anthropic sent a copyright notice. It named one repository and 96 forks of it.

GitHub’s published note on that notice explains what happened next. The repository belonged to a family of more than 100 connected forks, and Anthropic had stated that most of the forks were infringing too. So GitHub processed the notice against the whole family, about 8,100 repositories.

That family was connected to Anthropic’s own public Claude Code repository, which plenty of people had [forked perfectly legitimately](https://ipkitten.blogspot.com/2026/04/the-claude-code-leak-that-spurred-8100.html).

![Bar chart: about 8,100 repositories were disabled, 97 were still covered after Anthropic’s retraction](./images/takedown.avif)

*Repositories covered by the takedown, before and after Anthropic narrowed it. Source: GitHub’s DMCA records and IPKat.*

A partial retraction dated April 1 cut the list back to the original repository and the 96 forks, and asked GitHub to restore the rest. An Anthropic spokesperson said the takedown “[reached more repositories than intended](https://thenewstack.io/anthropic-claude-code-leak/).”

So in about a day the company published something it meant to keep and removed thousands of things it meant to leave alone. (I’m not linking the notice itself, since it’s a list of the copies.)

## Check yours, it takes ten seconds

You might be doing this right now. If your `package.json` has no `files` field, npm’s default is `["*"]`, which [the docs](https://docs.npmjs.com/cli/v12/configuring-npm/package-json) translate as “it will include all files,” minus a short list of exceptions and whatever your ignore files catch.

In your package folder, run:

```bash
npm pack --dry-run
```

It publishes nothing. It just lists what *would* go out. For a toy package with a forgotten map, the useful part looks like this:

```text
npm notice Tarball Contents
npm notice 2B dist/cli.js
npm notice 3B dist/cli.js.map
npm notice 59B package.json
```

There it is, third line. If you see a `.map`, or a `.env`, or a folder called `old-stuff-DO-NOT-SHIP`, fix the list of what’s allowed:

```json
"files": ["dist", "!**/*.map"]
```

Then make a machine check it, because you’ll forget by the third release. Put this in CI before the publish step:

```bash
if npm pack --dry-run --json | grep -q '\.map"'; then
  echo "Source map in the package. Not publishing."
  exit 1
fi
```

One gap: some bundlers can paste the map into the end of the JavaScript file itself, where a filename check won’t see it. This finds those:

```bash
grep -rl "sourceMappingURL=data:" dist
```

You don’t have to give up source maps. Build them, send them to your error tracker, and keep them out of the package. If your project is open source, ship them and relax.

## The part I’d copy

“Be careful when you publish” is true and useless. A better question for your own release is which step only works if somebody remembers it. Undercover Mode was a real safeguard, written by people who had thought hard about leaks. It covered the agent. The release still had steps done by hand.
