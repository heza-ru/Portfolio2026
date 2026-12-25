On December 9, 2026, a person pressed a button on their TV remote. About ten minutes later, it worked. “Commands I sent about 10 minutes ago are coming through,” [they wrote](https://consumerrights.wiki/w/Logitech_Harmony_cloud_outage) on Reddit.

Nothing had happened to the remote. A server had gone offline somewhere, and it turned out the remote wanted a word with it first. Repair advocate Louis Rossmann, last seen here [arguing with Samsung](/logs/18/), got the whole story into [a video title](https://www.youtube.com/watch?v=yNiuRrf3qGY): “In 2026, TV remotes stop working when a server goes down.”

The product is Logitech’s Harmony, a universal remote that replaces the five on your sofa. You press “Watch TV” and it turns on the television, the speakers and the cable box, and sets all the inputs. People loved these things. Logitech [stopped making them in 2021](https://support.myharmony.com/en-us/harmony-remote-manufacturing-update).

## Of course a *cloud* remote needs the cloud

That’s the obvious response, and some features really do. If you say “Alexa, turn on the TV”, your voice goes on a trip around the internet by design. Setting up a new device needs Logitech’s database. Nobody is shocked when those stop.

And when the servers went off, that’s what Logitech’s [status page](https://status.logitech.com/incidents/fl531xycv6v2) listed: remote setup, the mobile app, voice and smart home integrations. “Temporarily unavailable.”

It didn’t mention the buttons.

But owners were reporting [physical remotes that couldn’t start or stop an activity](https://consumerrights.wiki/w/Logitech_Harmony_cloud_outage). One said switching the system on or off took “1-2 min”. Another said that every time an activity changed, “it queries the server, which is just completely timing out.”

So a person on a sofa, with a remote in their hand and a TV across the room, was waiting for a computer in another building.

## Even the experts thought it was local

What I like about this case is that a professional had looked at precisely this question, three months earlier.

An installer who writes a newsletter called Pull Schedule [suggested in August](https://buttondown.com/pullschedule/archive/what-happens-to-your-smart-home-when-the-company/) that before buying any gadget you should imagine its maker turning off the servers tonight, and ask what’s left. It’s a great test. His own answer for the Harmony hub was: “most of it.” He has a house full of them. As far as he could see, the logic ran on the little box under the TV.

He was reasoning from good evidence. The remotes worked every day. The trouble is that a dependency on a server is invisible for as long as the server answers.

Logitech had thought about this too. Its [release notes](https://support.myharmony.com/en-us/release-notes) for May 29, 2018 say a firmware update changed how hubs retry a failed connection, “to make hubs more resilient to server outages.” Eight years later they met a real one.

## The fix was to unplug the internet

Now for the strange part. [Some owners got their remotes back](https://www.scworld.com/brief/logitech-harmony-cloud-service-outage-disrupts-global-device-connectivity) while the servers were still down, by cutting the hub off from the internet. The usual recipe was to block it and restart it.

A remote that wouldn’t work because it couldn’t reach a server started working once it had no chance of reaching the server at all. (Not for everybody. One owner [blocked it at the router](https://consumerrights.wiki/w/Logitech_Harmony_cloud_outage), and switching activities still took “forever.”)

If you write software, you might already see it. There are two ways for a connection to fail.

*No network* is a fast no. The device asks, gets told immediately that there’s nowhere to go, and moves on to plan B.

*A server that doesn’t answer* is a slow maybe. The device asks, and waits. Nothing says no. So it keeps waiting until a timer runs out, and then perhaps it tries again. Your button press is in the queue behind that.

![Flow diagram: button press, hub contacts the cloud, server does not answer, hub waits for a timeout, and only then does the TV turn on](./images/waiting.avif)

*What owners described, and the likely reason. Logitech hasn’t published a technical explanation.*

I should be careful here. BleepingComputer [reported](https://consumerrights.wiki/w/Logitech_Harmony_cloud_outage) that the problem *appeared* to come from hubs trying to reach the missing servers. That fits the symptoms and the cure. It’s still an inference, because Logitech hasn’t explained the mechanism.

The general bug, though, is one of the most common in software, and it looks innocent:

```js
// The TV waits for the cloud
await syncWithCloud()
await sendInfrared('tv-power')

// The TV doesn't care about the cloud
await sendInfrared('tv-power')
syncWithCloud({ signal: AbortSignal.timeout(2000) }).catch(saveForLater)
```

Those are the same two jobs. In the first version, somebody else’s outage is your outage. In the second it’s a line in a log. If you’ve ever put an analytics call or a license check ahead of the thing your user asked for, you’ve built a small Harmony.

## Fifty-six hours

![Timeline of the Logitech Harmony outage: December 9, 11:00 investigating; 14:00 urgent maintenance; December 11, 12:07 fix identified; 19:19 restored](./images/outage.avif)

*From Logitech’s status page. Times are Pacific.*

From the first notice to “All service has been restored” took 56 hours and 19 minutes. For nearly two days in the middle, the page didn’t change.

Why did it happen? Logitech said it took the services offline [“to perform security maintenance”](https://consumerrights.wiki/w/Logitech_Harmony_cloud_outage). The outage started the day after Microsoft patched a serious flaw in web server software that parts of Harmony’s service reportedly used. When BleepingComputer asked if they were connected, Logitech didn’t respond. So nobody outside knows, and anyone telling you it was a hack is guessing. Some owners were [still complaining on December 15](https://techradar.com/televisions/home-theater/logitech-outage-continues-to-brick-harmony-tv-remotes-as-owners-resort-to-software-hacks-to-take-them-offline), after the all-clear.

In fairness to Logitech, taking a server down to secure it may well have been the right call. And it has kept a service alive for five years for a product it no longer sells, having said its goal was [“to keep service running as long as customers are using it.”](https://support.myharmony.com/en-us/harmony-remote-manufacturing-update) Plenty of companies wouldn’t.

That’s sort of the point. This is what it looks like when the maker *is* still trying. One day there’ll be a December 9 without a December 11.

## Find out before the server does

You can run the test on your own gadgets tonight. It takes five minutes and no tools.

1. **Unplug your router’s internet cable**, and leave the Wi-Fi on. Now use the thing: the light, the lock, the thermostat, the remote.
2. **Write down what died.** Voice control is expected. A physical button is not.
3. **Don’t trust a pass completely.** As Harmony showed, “no internet” and “internet, but their server is broken” are different tests. The second is harder to stage: block just that device’s maker in your router or ad blocker, if yours can do it.
4. **Before buying, look for the words “local control”** in the documentation. “Works with” tells you nothing about where the work happens.

If you own a Harmony, there are two community projects that cut the cord: [Harmony-NG](https://github.com/Harmony-NG/harmony-ng), which replaces the hub’s software, and [Melodious](https://github.com/schlambos/harmony-hub-control), which runs beside it. Both involve modifying the hub, so read their warnings and make the backup.

Melodious describes itself in one line: “Keep your Harmony remote, as you know it today, forever.” It takes a community project and a modified hub to promise what the remote on your grandparents’ coffee table did with two batteries.
