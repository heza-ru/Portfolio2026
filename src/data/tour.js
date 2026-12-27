/* The guided tour: what I say, and what the page does while I say it.

   Edit the lines freely. Each string is one caption; a cue's lines are read as
   one take. After changing any wording, run `npm run voice` to re-record just
   the cues that changed (see scripts/tour-voice.mjs).

     at    [section, step?]  where the page should be
     say   the lines
     voice the same words as a performance, for Eleven v4: [tags] direct the
           delivery of what follows and are never spoken or shown, … is a
           pause, CAPITALS lean on a word. Respell here if it mispronounces
           something, but keep the number of words the same as in say
     show  what moves: 'lens' = the light over the portrait, 'rows' = one
           recognition row per line, 'claim' = waits for the visitor to get the form through */
export const CUES = {
    'hello-morning':   { say: ['Good morning.'],
        voice: '[warmly] Good morning.' },
    'hello-afternoon': { say: ['Good afternoon.'],
        voice: '[warmly] Good afternoon.' },
    'hello-evening':   { say: ['Good evening.'],
        voice: '[warmly] Good evening.' },
    'hello-late':      { say: ['You’re up late. Me too.'],
        voice: '[softly] You’re up late… [chuckles] Me too.' },
    'ask':             { say: ['I’m Mohammad. Let me show you around.', 'What brings you here?'],
        voice: '[friendly] I’m Mohammad. Let me show you around. [curious] What brings you here?' },

    'portrait': { at: ['hero'], show: 'lens', say: ['So, this is me. Made of letters.', 'But look underneath, and there’s a real face.'],
        voice: '[casual] So, this is me. Made of letters. [intrigued] But look underneath… and there’s a real face.' },
    'about':    { at: ['about'], say: ['I’m part engineer, part designer, part consultant.', 'Often all three in the same meeting.'],
        voice: '[conversational] I’m part engineer, part designer, part consultant. [amused] Often all three in the same meeting.' },
    'title':    { at: ['about', 1], say: ['Put them together, and you get a Sales Engineer.', 'That’s my job, at Whatfix, in Bengaluru.'],
        voice: '[conversational] Put them together, and you get a Sales Engineer. [proudly] That’s my job, at Whatfix, in Bengaluru.' },

    'listen': { at: ['process', 0], say: ['Here’s how I work. First, I listen.', 'Usually the real question isn’t the first one.'],
        voice: '[calm] Here’s how I work. First, I listen. [thoughtful] Usually the real question isn’t the first one.' },
    'map':    { at: ['process', 1], say: ['Then I map it. What connects to what,', 'and what can stay exactly as it is.'],
        voice: '[thoughtful] Then I map it. What connects to what, [calm, settled] and what can stay EXACTLY as it is.' },
    'demo':   { at: ['process', 2], say: ['Then I build you a demo.', 'Your work on the screen, not a generic one.'],
        voice: '[upbeat] Then I build you a demo. YOUR work on the screen, not a generic one.' },
    'prove':  { at: ['process', 3], say: ['And then I prove it, in your own environment,', 'against what you asked for.'],
        voice: '[confident] And then I prove it, in your own environment, against what you asked for.' },

    'peregrination': { at: ['works', 0], say: ['I make things too. This is a Renaissance painting', 'you can walk around inside.'],
        voice: '[enthusiastic] I make things too. [in awe] This is a Renaissance painting you can walk around inside.' },
    'privasea':      { at: ['works', 1], say: ['This one finds your personal data on broker sites,', 'and works on getting it removed.'],
        voice: '[serious] This one finds your personal data on broker sites, [reassuring] and works on getting it removed.' },
    'gitgrill':      { at: ['works', 3], say: ['This is a duck that roasts your GitHub profile.', 'Commit by commit.'],
        voice: '[amused] This is a duck that roasts your GitHub profile. [mischievously] Commit… by commit.' },
    'netstalgia':    { at: ['works', 4], say: ['This one loads like dial-up. On purpose.'],
        voice: '[nostalgic] This one loads like dial-up. [deadpan] On purpose.' },
    'tuneminal':     { at: ['works', 5], say: ['And this is karaoke, in a terminal.', 'The scoring is very forgiving.'],
        voice: '[excited] And this is karaoke, in a terminal. [playfully] The scoring is VERY forgiving.' },

    'recognition': { at: ['recognition'], show: 'rows', say: ['GitHub gave two of my projects a prize.', 'And at Whatfix, I’ve been Best Sales Engineer for North America.'],
        voice: '[pleased] GitHub gave two of my projects a prize. [proudly] And at Whatfix, I’ve been Best Sales Engineer for North America.' },

    'claim':        { at: ['play'], show: 'claim', say: ['Right, your turn. Try to claim a taxi on this form.', 'When it gets annoying, press the button.'],
        voice: '[playfully] Right, your turn. Try to claim a taxi on this form. [knowingly] When it gets annoying, press the button.' },
    'claim-helped': { say: ['See? Same form. That’s what I do all day.'],
        voice: '[delighted] See? Same form. [warmly] That’s what I do all day.' },
    'claim-alone':  { say: ['You did that without help? I’m impressed.'],
        voice: '[surprised] You did that without help? [impressed] I’m impressed.' },
    'claim-skip':   { say: ['No? Fair enough. Nobody likes forms.'],
        voice: '[amused] No? Fair enough. [chuckles] Nobody likes forms.' },

    'logs': { at: ['logs'], say: ['I also write. Mostly about AI,', 'and the odd ways things break.'],
        voice: '[conversational] I also write. Mostly about AI, [amused] and the odd ways things break.' },
    'end':  { at: ['contact'], say: ['And that’s the tour. Thanks for walking with me.', 'My email’s right here, if you want to talk.'],
        voice: '[warmly] And that’s the tour. Thanks for walking with me. [inviting] My email’s right here, if you want to talk.' },
}

/* What the taxi form says when it is pressed (components/ClaimForm.jsx). Same
   format, one line each. The form at its worst is flat; the help is me. */
Object.assign(CUES, {
    'form-error-0': { say: ['Error F5 702: entry invalid.'], voice: '[flat, bored voice] Error F5 seven-oh-two: entry invalid.' },
    'form-error-1': { say: ['Error F5 702: still invalid. See error F5 702.'], voice: '[flat, bored voice] Error F5 seven-oh-two: STILL invalid. See error… F5 seven-oh-two.' },
    'form-error-2': { say: ['Error F5 703: too many F5 702 errors.'], voice: '[flat, irritated voice] Error F5 seven-oh-three: too many F5 seven-oh-two errors.' },
    'form-error-3': { say: ['Contact your administrator. They are on leave.'], voice: '[flat, bored voice] Contact your administrator. [deadpan] They are on leave.' },
    'form-held':    { say: ['Held. Nobody knows where.'], voice: '[deadpan] Held. [sighs] Nobody knows where.' },
    'form-parked':  { say: ['Parked, next to the others from 2011.'], voice: '[deadpan] Parked, next to the others from 2011.' },
    'form-help':    { say: ['I’m here now. One thing at a time.'], voice: '[reassuring] I’m here now. [calm] One thing at a time.' },
    'form-nudge-0': { say: ['You took a taxi, remember?'], voice: '[teasing] You took a taxi, remember?' },
    'form-nudge-1': { say: ['You went to see a customer.'], voice: '[gently] You went to see a customer.' },
    'form-nudge-2': { say: ['You do. It’s in your pocket.'], voice: '[amused] You do. It’s in your pocket.' },
    'form-nudge-3': { say: ['So close. Send it.'], voice: '[encouraging] So close! Send it.' },
    'form-yes-0':   { say: ['Good.'], voice: '[warmly] Good.' },
    'form-yes-1':   { say: ['Lovely.'], voice: '[pleased] Lovely.' },
    'form-yes-2':   { say: ['Nearly there.'], voice: '[encouraging] Nearly there.' },
})

/* Asides: said once a visit when something is pressed, thrown or come back to
   (utils/asides.js). Keep them short; the block shows the words meanwhile. */
Object.assign(CUES, {
    'work-peregrination': { say: ['Go on, walk in.'], voice: '[inviting] Go on… walk in.' },
    'work-privasea':      { say: ['Your data. Not theirs.'], voice: '[firm] YOUR data. Not theirs.' },
    'work-disactivity':   { say: ['Playing everything. Installed nothing.'], voice: '[smug] Playing everything. [deadpan] Installed nothing.' },
    'work-gitgrill':      { say: ['Careful. The duck bites.'], voice: '[mock serious] Careful. The duck bites.' },
    'work-netstalgia':    { say: ['Give the modem a minute.'], voice: '[nostalgic] Give the modem a minute.' },
    'work-tuneminal':     { say: ['Sing. Nobody’s listening.'], voice: '[playfully] Sing! [whispers] Nobody’s listening.' },

    'step-0': { say: ['Go on, I’m listening.'], voice: '[attentive] Go on, I’m listening.' },
    'step-1': { say: ['Let me draw that.'], voice: '[thoughtful] Let me draw that.' },
    'step-2': { say: ['Okay, watch this.'], voice: '[excited] Okay, watch THIS.' },
    'step-3': { say: ['Don’t take my word for it.'], voice: '[confident] Don’t take my word for it.' },

    'poke-0': { say: ['Hey. That’s my face.'], voice: '[surprised] Hey! That’s my face.' },
    'poke-1': { say: ['Still my face.'], voice: '[deadpan] Still my face.' },
    'poke-2': { say: ['Okay, now it’s weird.'], voice: '[laughs] Okay, now it’s weird.' },

    'throw-0': { say: ['Good arm.'], voice: '[impressed] Good arm!' },
    'throw-1': { say: ['I had just tidied those.'], voice: '[sighs] I had JUST tidied those.' },
    'throw-2': { say: ['Fine. Keep them.'], voice: '[mock defeated] Fine. Keep them.' },

    'menu':        { say: ['Where to?'], voice: '[friendly] Where to?' },
    'sound-on':    { say: ['Ah, you can hear me.'], voice: '[delighted] Ah, you can hear me!' },
    'back':        { say: ['Oh, you came back.'], voice: '[pleasantly surprised] Oh, you came back!' },
    'email':       { say: ['Copied. Talk soon.'], voice: '[warmly] Copied. Talk soon!' },
    'claim-again': { say: ['Again? Brave.'], voice: '[amused] Again? [impressed] Brave.' },
    'ask-again':   { say: ['Where to next?'], voice: '[friendly] Where to next?' },
    'tour-leave':  { say: ['Sure. I’ll be around.'], voice: '[relaxed] Sure. I’ll be around.' },
})

export const ROUTES = [
    { label: 'I’m hiring', cues: ['portrait', 'about', 'title', 'peregrination', 'tuneminal', 'recognition', 'listen', 'map', 'demo', 'prove', 'end'] },
    { label: 'I have a problem to solve', cues: ['portrait', 'listen', 'map', 'demo', 'prove', 'privasea', 'recognition', 'end'] },
    { label: 'Just curious', cues: ['portrait', 'about', 'title', 'peregrination', 'gitgrill', 'netstalgia', 'tuneminal', 'claim', 'logs', 'end'] },
]

export const greeting = (hour) =>
    hour < 5 ? 'hello-late' : hour < 12 ? 'hello-morning' : hour < 17 ? 'hello-afternoon' : hour < 23 ? 'hello-evening' : 'hello-late'

/** What the speech model is given, and the same without its directions. */
export const spoken = (cue) => cue.voice ?? cue.say.join(' ')
export const plain = (cue) => spoken(cue).replace(/\[[^\]]*\]/g, ' ').trim().replace(/\s+/g, ' ')
