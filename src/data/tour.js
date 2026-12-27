/* The guided tour: what I say, and what the page does while I say it.

   Edit the lines freely. Each string is one caption; a cue's lines are read as
   one take. After changing any wording, run `npm run voice` to re-record just
   the cues that changed (see scripts/tour-voice.mjs).

     at    [section, step?]  where the page should be
     say   the lines
     voice optional: the same words respelled for the speech model, if it
           mispronounces something
     show  what moves: 'lens' = the light over the portrait, 'rows' = one
           recognition row per line, 'claim' = waits for the visitor to get the form through */
export const CUES = {
    'hello-morning':   { say: ['Good morning.'] },
    'hello-afternoon': { say: ['Good afternoon.'] },
    'hello-evening':   { say: ['Good evening.'] },
    'hello-late':      { say: ['You’re up late. Me too.'] },
    'ask':             { say: ['I’m Mohammad. Let me show you around.', 'What brings you here?'] },

    'portrait': { at: ['hero'], show: 'lens', say: ['So, this is me. Made of letters.', 'But look underneath, and there’s a real face.'] },
    'about':    { at: ['about'], say: ['I’m part engineer, part designer, part consultant.', 'Often all three in the same meeting.'] },
    'title':    { at: ['about', 1], say: ['Put them together, and you get a Sales Engineer.', 'That’s my job, at Whatfix, in Bengaluru.'] },

    'listen': { at: ['process', 0], say: ['Here’s how I work. First, I listen.', 'Usually the real question isn’t the first one.'] },
    'map':    { at: ['process', 1], say: ['Then I map it. What connects to what,', 'and what can stay exactly as it is.'] },
    'demo':   { at: ['process', 2], say: ['Then I build you a demo.', 'Your work on the screen, not a generic one.'] },
    'prove':  { at: ['process', 3], say: ['And then I prove it, in your own environment,', 'against what you asked for.'] },

    'peregrination': { at: ['works', 0], say: ['I make things too. This is a Renaissance painting', 'you can walk around inside.'] },
    'privasea':      { at: ['works', 1], say: ['This one finds your personal data on broker sites,', 'and works on getting it removed.'] },
    'gitgrill':      { at: ['works', 3], say: ['This is a duck that roasts your GitHub profile.', 'Commit by commit.'] },
    'netstalgia':    { at: ['works', 4], say: ['This one loads like dial-up. On purpose.'] },
    'tuneminal':     { at: ['works', 5], say: ['And this is karaoke, in a terminal.', 'The scoring is very forgiving.'] },

    'recognition': { at: ['recognition'], show: 'rows', say: ['GitHub gave two of my projects a prize.', 'And at Whatfix, I’ve been Best Sales Engineer for North America.'] },

    'claim':        { at: ['play'], show: 'claim', say: ['Right, your turn. Try to claim a taxi on this form.', 'When it gets annoying, press the button.'] },
    'claim-helped': { say: ['See? Same form. That’s what I do all day.'] },
    'claim-alone':  { say: ['You did that without help? I’m impressed.'] },
    'claim-skip':   { say: ['No? Fair enough. Nobody likes forms.'] },

    'logs': { at: ['logs'], say: ['I also write. Mostly about AI,', 'and the odd ways things break.'] },
    'end':  { at: ['contact'], say: ['And that’s the tour. Thanks for walking with me.', 'My email’s right here, if you want to talk.'] },
}

export const ROUTES = [
    { label: 'I’m hiring', cues: ['portrait', 'about', 'title', 'peregrination', 'tuneminal', 'recognition', 'listen', 'map', 'demo', 'prove', 'end'] },
    { label: 'I have a problem to solve', cues: ['portrait', 'listen', 'map', 'demo', 'prove', 'privasea', 'recognition', 'end'] },
    { label: 'Just curious', cues: ['portrait', 'about', 'title', 'peregrination', 'gitgrill', 'netstalgia', 'tuneminal', 'claim', 'logs', 'end'] },
]

export const greeting = (hour) =>
    hour < 5 ? 'hello-late' : hour < 12 ? 'hello-morning' : hour < 17 ? 'hello-afternoon' : hour < 23 ? 'hello-evening' : 'hello-late'

export const spoken = (cue) => cue.voice ?? cue.say.join(' ')
