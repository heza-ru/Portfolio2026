/* Everything I say on this site, and what the page does while I say it.

   How it is written
     - Talk to one person. If you would not say it across a table, cut it.
     - One idea a stop, and the odd, true detail before the explanation.
     - Break a long thought into short ones. Nobody opens with a clause.
     - Each stop hands over to the next.
     - Only things that happened. The numbers come from the projects' own logs.
     - One thread: by day I make software less annoying, by night I make it
       worse on purpose. The form is the day job, the end is the invitation.
     - Remarks answer what was just done, tell you something, and stop.

   How it is recorded
     Lines that belong together are one take (TAKES, below), so the voice does
     not change between them. After changing any wording run `npm run voice`; it
     records the takes that changed again (see scripts/tour-voice.mjs).

     at    [section, step?]  where the page should be
     say   the lines; each string is one caption
     voice optional: the same words respelled for the speech model, if it
           mispronounces something. Keep the number of words the same
     show  what moves: 'lens' = the light over the portrait, 'rows' = one
           recognition row per line, 'claim' = waits for the visitor to get the form through */
export const CUES = {
    'hello-morning':   { say: ['Good morning. Nice timing.'] },
    'hello-afternoon': { say: ['Good afternoon. Nice timing.'] },
    'hello-evening':   { say: ['Good evening. Come on in.'] },
    'hello-late':      { say: ['Still up? Yeah, same here.'] },
    'ask':             { say: ['I’m Mohammad. I can show you around, if you like.', 'So, what brings you here?'] },
    'ask-again':       { say: ['Okay, where to next?'] },
    'tour-leave':      { say: ['No problem. I’ll be down here if you need me.'] },

    'portrait': { at: ['hero'], show: 'lens', say: ['So this is me, made entirely of letters.', 'Follow the light, though. There’s a real face under it.'] },
    'about':    { at: ['about'], say: ['By day, I make software less annoying.', 'By night, I make it worse. On purpose.'] },
    'title':    { at: ['about', 1], say: ['Engineer, designer, consultant. Now borrow a few letters.', 'That’s my actual job. Sales Engineer, at Whatfix.'] },

    'listen': { at: ['process', 0], say: ['So, how do I work? I start by listening.', 'The first question is almost never the real one.'] },
    'map':    { at: ['process', 1], say: ['So we find the real one. Then I draw it all out.', 'What connects to what, and what you get to keep.'] },
    'demo':   { at: ['process', 2], say: ['Then I build you a demo. It’s your work on the screen,', 'so you don’t have to imagine it.'] },
    'prove':  { at: ['process', 3], say: ['And then we try it for real, in your own setup.', 'Does it do what you asked for? That’s the test.'] },

    'peregrination': { at: ['works', 0], say: ['This one’s a painting you can walk into.', 'Raphael never showed us Plato from behind. Here, you can go and look.'] },
    'privasea':      { at: ['works', 1], say: ['There are companies selling your home address.', 'This finds them, and starts getting you taken off the list.'] },
    'gitgrill':      { at: ['works', 3], say: ['This is a duck. It reads your GitHub profile,', 'and then it tells you what it thinks.'] },
    'netstalgia':    { at: ['works', 4], say: ['The loading screen on this one is fake.', 'I made it slow on purpose, and it won a prize.'] },
    'tuneminal':     { at: ['works', 5], say: ['This is karaoke, in a terminal. Sing nothing at all,', 'and you’ll probably still score over ninety.'] },

    'recognition': { at: ['recognition'], show: 'rows', say: ['Two of my odd little projects won prizes from GitHub.', 'And at work, I’ve been Best Sales Engineer for North America.'] },
    'logs':        { at: ['logs'], say: ['I write, too. It’s mostly about AI,', 'and the strange ways it goes wrong.'] },
    'end':         { at: ['contact'], say: ['And that’s me. Is there some software driving you mad?', 'My email’s right there. Tell me about it.'] },

    'claim':        { at: ['play'], show: 'claim', say: ['Okay, your turn. You took a taxi, and you’d like your money back.', 'When you’ve had enough, press Help me.'] },
    'claim-helped': { say: ['Same form. It just started making sense.', 'That’s the day job.'] },
    'claim-alone':  { say: ['Wait, you did that without any help?', 'You’re going to put me out of a job.'] },
    'claim-skip':   { say: ['Not in the mood? That’s fair.', 'Nobody gets up in the morning for a form.'] },
    'claim-again':  { say: ['Again? You must really like forms.'] },

    /* What the taxi form says when it is pressed. The same words are on screen,
       in components/ClaimForm.jsx. First the system, then me. */
    'form-error-0': { say: ['Error F5 702: entry invalid.'], voice: 'Error F5 seven-oh-two: entry invalid.' },
    'form-error-1': { say: ['Error F5 702: still invalid. See error F5 702.'], voice: 'Error F5 seven-oh-two: still invalid. See error F5 seven-oh-two.' },
    'form-error-2': { say: ['Error F5 703: too many F5 702 errors.'], voice: 'Error F5 seven-oh-three: too many F5 seven-oh-two errors.' },
    'form-error-3': { say: ['Contact your administrator. They are on leave.'] },
    'form-held':    { say: ['Held. Nobody knows where.'] },
    'form-parked':  { say: ['Parked, next to the others from 2011.'] },

    'form-help':    { say: ['Okay, I’m here. One thing at a time.'] },
    'form-nudge-0': { say: ['It was a taxi, remember?'] },
    'form-yes-0':   { say: ['Yep, that’s the one.'] },
    'form-nudge-1': { say: ['Think back. You were seeing a customer.'] },
    'form-yes-1':   { say: ['Good, keep going.'] },
    'form-nudge-2': { say: ['You do have it. Check your pocket.'] },
    'form-yes-2':   { say: ['Nice. Last one.'] },
    'form-nudge-3': { say: ['You’re so close. Just send it.'] },

    /* Remarks, for when something is pressed, thrown or come back to. Which ones
       repeat, and how soon, is in utils/asides.js. The block shows the words meanwhile: keep them short. */
    'work-peregrination': { say: ['Find Plato, then walk behind him.'] },
    'work-privasea':      { say: ['It all stays on your own machine.'] },
    'work-disactivity':   { say: ['I’m not playing. It just says I am.'] },
    'work-gitgrill':      { say: ['Fair warning, the duck is honest.'] },
    'work-netstalgia':    { say: ['It’s not broken. It’s just 1997.'] },
    'work-tuneminal':     { say: ['It can’t hear you. Sing anyway.'] },

    'step-0': { say: ['So, tell me what’s going wrong.'] },
    'step-1': { say: ['Right, let’s sketch it out.'] },
    'step-2': { say: ['Here, have a look at this.'] },
    'step-3': { say: ['And now, you try and break it.'] },

    'sound-on': { say: ['There we go. Hello.'] },
    'menu':     { say: ['So, where do you want to go?'] },
    'poke-0':   { say: ['Careful, that’s my face.'] },
    'poke-1':   { say: ['Yep, still my face.'] },
    'poke-2':   { say: ['You know, there’s more further down.'] },
    'throw-0':  { say: ['Oh, nice throw.'] },
    'throw-1':  { say: ['Great. Now I get to stack them again.'] },
    'throw-2':  { say: ['It’s fine. I’ll tidy up later.'] },
    'poke-3':   { say: ['You’re really committed to this.'] },
    'poke-4':   { say: ['Okay, I felt that one.'] },
    'throw-3':  { say: ['That one had it coming.'] },
    'throw-4':  { say: ['They were fine where they were.'] },
    'back':     { say: ['Oh, you’re back. I kept your place.'] },
    'email':    { say: ['Okay, it’s copied. Talk soon.'] },
}

/* One take each: read in this order, in one go, then cut apart at the pauses.
   One light direction for the whole take. A direction on every line is what
   makes one line a shout and the next a whisper. each: separate remarks, so
   the best reading is chosen line by line. */
const ME = '[warm, relaxed, conversational, faint amusement]'
/* short remarks jump about more, so they are held down */
const DRY = '[relaxed, dry, understated, conversational]'
export const TAKES = {
    welcome:  { tone: DRY, each: true, cues: ['hello-evening', 'hello-morning', 'hello-afternoon', 'hello-late', 'ask', 'ask-again', 'tour-leave'] },
    me:       { tone: ME, cues: ['portrait', 'about', 'title'] },
    process:  { tone: ME, cues: ['listen', 'map', 'demo', 'prove'] },
    works:    { tone: ME, cues: ['peregrination', 'privasea', 'gitgrill', 'netstalgia', 'tuneminal'] },
    closing:  { tone: ME, cues: ['recognition', 'logs', 'end'] },
    claim:    { tone: ME, each: true, cues: ['claim', 'claim-helped', 'claim-alone', 'claim-skip', 'claim-again'] },
    system:   { tone: '[flat, bored, monotone]', flat: true, cues: ['form-error-0', 'form-error-1', 'form-error-2', 'form-error-3', 'form-held', 'form-parked'] },
    helping:  { tone: DRY, each: true, cues: ['form-help', 'form-nudge-0', 'form-yes-0', 'form-nudge-1', 'form-yes-1', 'form-nudge-2', 'form-yes-2', 'form-nudge-3'] },
    projects: { tone: DRY, each: true, cues: ['work-peregrination', 'work-privasea', 'work-disactivity', 'work-gitgrill', 'work-netstalgia', 'work-tuneminal'] },
    steps:    { tone: DRY, each: true, cues: ['step-0', 'step-1', 'step-2', 'step-3'] },
    remarks:  { tone: DRY, each: true, cues: ['sound-on', 'menu', 'email', 'poke-0', 'poke-1', 'poke-2', 'throw-0', 'throw-1', 'throw-2', 'back'] },
    repeats:  { tone: DRY, each: true, cues: ['poke-3', 'throw-3', 'poke-4', 'throw-4'] },
}

export const ROUTES = [
    { label: 'I’m hiring', cues: ['portrait', 'about', 'title', 'peregrination', 'tuneminal', 'recognition', 'listen', 'map', 'demo', 'prove', 'end'] },
    { label: 'I have a problem to solve', cues: ['portrait', 'listen', 'map', 'demo', 'prove', 'privasea', 'recognition', 'end'] },
    { label: 'Just curious', cues: ['portrait', 'about', 'title', 'peregrination', 'gitgrill', 'netstalgia', 'tuneminal', 'claim', 'logs', 'end'] },
]

export const greeting = (hour) =>
    hour < 5 ? 'hello-late' : hour < 12 ? 'hello-morning' : hour < 17 ? 'hello-afternoon' : hour < 23 ? 'hello-evening' : 'hello-late'

/** What the speech model is given for a cue. */
export const spoken = (cue) => cue.voice ?? cue.say.join(' ')
