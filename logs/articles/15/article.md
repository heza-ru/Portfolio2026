In the spring of 2026, a 3D printer company told a Polish developer that his software was impersonating theirs. In his defense, he published the code they were objecting to. All six lines of it:

```cpp
std::string pjarczak_user_agent = SLIC3R_APP_NAME "/" SoftFever_VERSION;
#if defined(__WINDOWS__)
    if (Slic3r::PJarczakLinuxBridge::enabled())
        pjarczak_user_agent = std::string("BambuStudio/") + Slic3r::PJarczakLinuxBridge::forced_client_version();
#endif
::curl_easy_setopt(curl, CURLOPT_USERAGENT, pjarczak_user_agent.c_str());
```

Read it once and you’ll probably side with somebody. Hold that thought, because the same six lines are the best evidence for both of them.

## How a printer gets a login screen

You design a shape on your computer. A program called a slicer cuts it into layers and tells the printer where to move. Bambu Lab makes popular printers and a slicer called Bambu Studio. Lots of owners prefer OrcaSlicer, a community version built from the same open source code.

For a while OrcaSlicer could drive the printers directly. Then in January 2025 Bambu Lab [announced firmware](https://blog.bambulab.com/firmware-update-introducing-new-authorization-control-system-2/) that requires official authorization for “critical printer operations”, including starting a print. OrcaSlicer users would send jobs through a separate app, Bambu Connect.

The company gave reasons. It cited security, and said unofficial traffic to its cloud had peaked at “up to 30 million unauthorized requests per day.” You could stay on the old firmware and keep the old behavior. You could also, as people pointed out loudly, have bought the printer before any of this existed.

In April 2026 Paweł Jarczak [published a fork](https://consumerrights.wiki/w/Bambu_Lab_cease_and_desist_against_OrcaSlicer_fork_developer), meaning his own modified copy, of OrcaSlicer. It printed straight to Bambu machines again, no extra app.

Bambu Lab noticed.

## Two days in a Reddit chat

It started politely, on Reddit of all places. The [full conversation](https://consumerrights.wiki/w/File:Bambu_communications_with_developer.pdf) was later posted to the Consumer Rights Wiki, and it’s worth reading because nobody in it sounds like a villain.

On April 22, Bambu Lab’s support account asked him to “consider removing the current connection approach, as it mimics official Bambu Lab software.” He replied warmly, offered to close the repository, and asked if his work might be recognized, perhaps with a printer. They said the trick only still worked “because we haven’t disabled it yet.”

He asked which files and which rules. The next day’s answer named sections 3.4 and 3.5 of the Terms of Use and a US law about bypassing digital locks, and ended: “our legal team has prepared a cease and desist letter and would want send it officially.”

About an hour later he said he’d take it down. He [wrote publicly](https://github.com/jarczakpawel/OrcaSlicer-bambulab) that this “should not be interpreted as an admission that all legal or technical allegations made against the project were correct”, and that he never got the precise technical explanation he’d asked for.

On May 9, repair advocate Louis Rossmann posted a video. “If Bambu Labs goes after you for keeping up your code, I am so confident in your case that I will pay the first $10,000,” [he said](https://www.tomshardware.com/3d-printing/louis-rossmann-tells-3d-printer-maker-bambu-lab-to-go-bleep-yourself-over-its-lawsuit-against-enthusiast-right-to-repair-advocate-offers-to-pay-the-legal-fees-for-a-threatened-orcaslicer-developer), along with several things I won’t be quoting. Within days he was [hosting the code himself](https://www.tomshardware.com/3d-printing/louis-rossmann-taunts-bambu-lab-by-hosting-banned-3d-printer-firmware-fork-dares-usd1-billion-company-to-sue-him-more-creators-pledge-support-and-boycotts-snapmaker-donates-equipment-to-embattled-developer), and the channel Gamers Nexus had pledged another $10,000.

![Timeline from January 2025 to May 2026: authorization firmware announced, removal request, legal threat and code deleted, Bambu Lab blog post, Rossmann pledge, code rehosted, Software Freedom Conservancy statement](./images/timeline.avif)

*Sixteen months, from firmware update to legal fund.*

## Back to the six lines

When a program talks to a server it introduces itself with a line of text called a User-Agent. It’s a name badge you write yourself.

Bambu Lab’s [public reply](https://blog.bambulab.com/setting-the-record-straight-on-cloud-access-and-community/) is about that badge. The fork, it says, “quietly introduces itself as official Bambu Studio - with a hardcoded version number and all.” If thousands of copies did that and misbehaved, the servers couldn’t tell them from the real thing. The company says modifying its open source code is fine, and draws the line here: “a license for code is not a pass to our cloud infrastructure.”

Now look at the code again. Line 1 writes an honest badge, the app’s own name. Line 4 replaces it with `BambuStudio/` plus a forced version, on Windows, when Jarczak’s bridge is on. So the description is accurate. By default, [OrcaSlicer’s own source](https://github.com/SoftFever/OrcaSlicer/blob/main/src/slic3r/Utils/Http.cpp) says OrcaSlicer. This fork, in that mode, says something else.

Case closed? Jarczak’s answer is one sentence: “User-Agent is not authentication.” Anyone can write anything there. And the text he used wasn’t stolen from a secret file. Bambu Studio’s [public code](https://github.com/bambulab/BambuStudio/blob/master/src/slic3r/Utils/Http.cpp) builds the same badge, under a license (the AGPL) that lets anyone copy and change it. If a self-written badge is all that separates friends from strangers at your server, the badge was never security.

Both of those can be true. He wrote a false name on a badge, and the badge was never a lock.

## The question the code can’t answer

A User-Agent string can’t tell you whether he was *allowed* in. That depends on what you think an owner is owed.

Bambu Lab’s position has a clean logic. The printer is yours. The slicer code is everyone’s. The servers are theirs, and a private service gets to set rules for visitors. Nobody would argue that buying a phone entitles you to the manufacturer’s data center.

The owner’s position has a clean logic too. For anyone who bought before 2025, starting a print from the software they liked was something the machine did. An update moved that ability behind somebody’s front door, and then the somebody pointed at the door and said it was private property.

There’s a license argument on top. On May 18 the Software Freedom Conservancy, a nonprofit that enforces open source licenses, [said it had confirmed two AGPL violations](https://sfconservancy.org/news/2026/may/18/bambu-studio-3d-printer-agpl-violation-response/) by Bambu Lab: shipping a closed networking library with Bambu Studio, and the pressure on Jarczak itself. That’s the Conservancy’s legal conclusion. No court has ruled on it that I could find.

Bambu Lab’s tone shifted as well. In a statement [reported on May 21](https://www.tomshardware.com/3d-printing/open-source-non-profit-claims-bambu-lab-violated-license-move-follows-cease-and-desist-demand-on-orcaslicer-fork-that-restored-cloud-printing-features-without-using-bambu-connect) it regretted that its mention of “a potential C&D understandably came across as a legal threat.” It didn’t change its view that its terms and the law forbid getting around its protections. I found no record of a lawsuit by anyone, as of December 2026.

## So what did you buy?

You bought up to three things, and the box only shows one of them:

1. **The machine.** Motors, heater, frame. Yours.
2. **The firmware.** It runs on your machine and changes when the maker ships an update.
3. **The service.** Remote printing, the phone app, notifications. It’s a relationship, and the other side can edit the terms.

Arguments like this one happen when a feature quietly moves from the first line to the third.

If you already own one of these printers, there is a middle path. [LAN mode](https://wiki.bambulab.com/en/knowledge-sharing/enable-lan-mode) works without the internet, and [Developer Mode](https://wiki.bambulab.com/en/knowledge-sharing/enable-developer-mode) on top of it opens the printer to other software, “giving you full control over your printer and its network security.” You lose the phone app and printing from outside your home. It exists, it’s documented, and Bambu Lab pointed to it in its own reply.

And before buying any connected thing, try this on the salesperson or the spec sheet:

- Turn off the Wi-Fi. What still works?
- Refuse the update. What stops working later?
- Use different software. Does the maker document how, or just tolerate it?

If the answers are written down, good. If they’re only true today, assume a firmware update can change them.

As for the six lines, they were never going to settle it. They only say what the software called itself. The argument is over who gets to ask.
