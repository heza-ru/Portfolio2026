In June 2026, Samsung told a customer it had no 4TB 990 Pro drives to replace his broken one. The same drive was [listed on Amazon, at Samsung’s own store, for $949](https://www.tomshardware.com/pc-components/ssds/louis-rossman-threatens-to-take-samsung-to-court-over-dead-4tb-990-pro-ssd-after-ssd-maker-failed-to-replace-the-drive-under-warranty), with plenty in stock.

The customer was Louis Rossmann, the repair advocate who also stepped into [a 3D printer fight](/logs/15/). He has about 2.5 million YouTube subscribers and a data recovery business. You could not design a worse person to say this to.

## A drive that passed its exam

The version below comes from Rossmann’s video, as reported by outlets that watched it. The only public comment I found from Samsung is about its refund policy.

He bought the drive [from Best Buy for around $330](https://techspot.com/news/112717-youtuber-sue-samsung-dodging-990-pro-ssd-warranty.html), less than two years earlier. It had a heatsink and two fans on it, and sat in a RAID 1 array, which means two drives holding identical copies. It started dropping out of the array, then became unusable. No data was lost, because that’s what the second copy is for.

Samsung’s first support desk agreed the logs looked like a dead controller, the chip that runs the drive. So he mailed it in. It came back with a note saying it had been “verified as good.”

He plugged it into his lab’s test rig. Writes ran at 40 to 60 MB/s before the drive stopped behaving again. This is a model [rated for 6,900 MB/s](https://www.pcgamer.com/hardware/ssds/consumer-rights-champion-and-tech-whizz-louis-rossman-is-taking-samsung-to-court-over-a-failed-990-pro-ssd-it-says-it-cant-replace-even-though-amazon-has-plenty-of-them-in-stock/).

Samsung then said it had reset the controller, reloaded the firmware and passed a stress test. It could reopen the ticket, but there was a “very big shortage of memory products”, so no replacement. He’d get a refund.

And you’re thinking: great, a refund. What’s the problem?

## The problem is what year it is

For most of computing history, a refund on old storage was a small gift. Prices fell, so your money bought a bigger drive.

2026 broke that. The drive that cost him about $330 now cost about $950. A refund of the original price would buy roughly a third of the thing that broke.

![Bar chart: about $330 paid, $949 on Amazon in June 2026, $1,234.04 refunded in July 2026](./images/price.avif)

*Same drive, three prices. The last one is how the story ends.*

This is where you go and read the warranty. Samsung’s [says](https://semiconductor.samsung.com/consumer-storage/support/warranty/) it will, at its option, repair or replace the product, or “refund the then current market value of the Product at the time the warranty claim is made to Samsung if Samsung is unable to repair or replace the Product.”

Two phrases are doing the work. *Then current market value* means today’s price, whatever you paid. And *if Samsung is unable* is what Rossmann was arguing about: how unable are you, exactly, with a shop full of them?

He gave Samsung 60 days’ notice and said that after that he’d sue in Texas.

## What the headlines got wrong

A lot of them said he **was suing**. He wasn’t yet. Notice had been given and no case filed.

Several outlets also reported that Samsung had offered him $330. Tom’s Hardware later [corrected its story](https://www.tomshardware.com/pc-components/ssds/louis-rossman-threatens-to-take-samsung-to-court-over-dead-4tb-990-pro-ssd-after-ssd-maker-failed-to-replace-the-drive-under-warranty), noting that he “did not directly state the refund value of the SSD in his video.” Samsung [told Neowin](https://www.neowin.net/amp/louis-rossmann-suing-samsung-over-990-pro-ssd-warranty-scam/) and others that customers in this position “receive a refund at the device’s current market value, as determined by the current sale price at Samsung.com/US”, and that this is its policy for everyone.

So what was he first offered, and when did he hear about market value? The published sources don’t agree, and I can’t settle it from here.

The ending is clearer. In late July, Samsung [refunded him $1,234.04](https://www.bgr.com/2193811/youtuber-louis-rossmann-samsung-ssd-warranty-lawsuit-explained/). He said in a follow-up that [he never actually sued](https://www.notebookcheck.net/Crucial-128-GB-RAM-warranty-claim-ends-with-260-refund-offer-instead-of-replacement.1372016.0.html), because it was resolved before the waiting period ran out.

Which leaves the bit that should bother anyone with a computer. How does a drive that writes at 40 MB/s get verified as good?

## Your drive keeps a diary. It’s not very honest

Every modern SSD tracks its own condition, in a report called SMART. Install [smartmontools](https://www.smartmontools.org/) and ask for it:

```bash
# Linux: list drives, then read one
sudo smartctl --scan
sudo smartctl -a /dev/nvme0
```

On Windows it’s the same tool in an administrator terminal. Samsung owners can also use the company’s own app, Samsung Magician.

The first thing you’ll look at is the line that says `PASSED`. On NVMe drives, the fast stick-shaped kind, that verdict comes from [a single byte](https://man.archlinux.org/man/smartctl.8.en) called Critical Warning, which the drive sets about itself. It’s the drive grading its own homework. A pass means the drive hasn’t noticed anything catastrophic. Read these instead:

| Line | What it’s telling you | Worry when |
|---|---|---|
| `Critical Warning` | Self-reported emergency | It isn’t `0x00` |
| `Available Spare` | Reserve blocks left for replacing bad ones | It’s falling towards the `Threshold` line below it |
| `Percentage Used` | Estimated wear against rated life | It climbs fast for its age |
| `Media and Data Integrity Errors` | Data that failed its own check | It’s above zero, or growing |
| `Data Units Written` | Everything ever written | It nears the warranty limit |

`Percentage Used` has a trap in it. It estimates rated life, so it [can go past 100%](https://eclecticlight.co/2022/12/13/estimating-the-remaining-life-of-a-macs-internal-ssd/) on a drive that works fine. Here’s [someone’s server at 133%](https://github.com/netdata/netdata/discussions/17311), still going.

For the warranty limit: a 4TB 990 Pro is covered for [5 years or 2,400 TB written](https://semiconductor.samsung.com/consumer-storage/support/warranty/), whichever comes first. That’s about 1.3 TB a day, every day, for five years. You’re not going to hit it by accident. The calendar will get you.

Then do the test that a health report can’t. Copy one big file, 50 GB or so, and watch the speed. Some slowdown partway is normal, since drives have a fast cache that fills up. Falling to hard-disk speed and staying there isn’t. Neither is a drive that disappears until you reboot. By the reports, Rossmann’s drive passed Samsung’s checks and then fell over under real writes.

## If yours dies under warranty

1. **Save the evidence before you ship it.** `sudo smartctl -a /dev/nvme0 > ssd-report.txt`, a screenshot of the slow copy, the receipt, a photo of the label. His first ticket was closed while they waited for a photo.
2. **Get the serial number and dates in writing**, in the same email thread.
3. **Read the refund clause before you accept one.** “Market value” and “purchase price” are different promises. Samsung’s own warranty page contains both, for different products.
4. **If the offer is low, quote the clause back** with a link to today’s price. It costs nothing and it’s the argument that mattered here.
5. **Have the second copy already.** Rossmann could afford to argue for weeks because a dead drive cost him no files. A warranty replaces the drive. It has never once replaced a photo.

The last number still makes me smile. He paid about $330, the drive died, and he ended up with $1,234.04. It may be the best-performing SSD of 2026.
