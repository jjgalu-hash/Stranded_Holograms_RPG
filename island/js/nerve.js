// What people say about their own strength: those who are far below the rest, and whoever hit the hardest. Written lines, no Claude. Shown as plain text.
const WARY = {
  Kira: ['I’m not ready for this one. I’ll take notes and stand back a bit.', 'I can fix an engine in the dark. This, not yet. I’ll watch from here.'],
  Lysandra: ['Another life of mine could do this. This one needs practice. I’ll keep behind you.', 'My knee says no, and it has been right before. I’ll watch how you do it.'],
  Julius: ['I’ve done the numbers, and they’re not on my side. I’ll stand back and count.', 'This is well above my shelf. I’ll take notes. Good ones.'],
  Shizuka: ['I’m not scared. I’m observing. From back here.', 'I could. I just don’t feel like it yet. Go ahead, I’ll point out your mistakes.'],
  Jimbo: ['Hey, I’m not ready for this! I’ll stand back here and not touch anything.', 'Is it too late to say I left something on? I’ll take notes. From far away.'],
  MaryAnn: ['These are bigger than the ones on my farm. I’ll hang back and learn first.', 'I know when a bull is too big for me. You go first, I’ll watch.'],
  Mike: ['A good guard knows the limits. I’ll hold the rear until I’m stronger.', 'I’m not up to this yet, and I won’t pretend. I’ll cover the way out.'],
  Steven: ['I’d only be in the way. Let me carry the bags and learn.', 'That’s heavier than anything I’ve lifted. I’ll stay back for now.'],
};
const WARY_ANY = ['Hey, I’m not ready for this challenge. I’ll take notes and stand back a bit.', 'You’re all so much stronger than me. I’ll watch from here and learn.', 'My hands are shaking. I’ll keep my distance until I know what I’m doing.', 'That one looked at me. I’m staying behind you.'];
const READY = {Shizuka: 'I’ve seen enough. Step aside, I’m joining in.', Jimbo: 'I think I get it now! Which end do I point at them?', Mike: 'I’m ready. I’ll stand at the front from now on.', Julius: 'My notes are complete. Time for the practical exam.', MaryAnn: 'Right, I’ve watched long enough. Move over.', Lysandra: 'I remember how this goes now. I’m with you.', Steven: 'I can carry my own weight now. Let me help.', Kira: 'All right, notes are done. I’m coming with you this time.'};
const READY_ANY = ['I think I’m ready. No more standing back.', 'I’ve learned enough to help. Let me at the next one.'];
const HUMBLE = ['Lucky swings. You all did the hard part.', 'That was a team effort. I just happened to stand in the right place.', 'Did I do that? Is everybody all right?', 'I only finished what you started.'];
const PROUD = ['Did you see that? Tell me you saw that.', 'Most of that was me. I’m just saying what everybody’s thinking.', 'You’re welcome, everybody.', 'And that’s how it’s done.'];
const BEST = {
  Kira: ['It’s only aim and timing. Everybody kept them busy for me.', 'Not bad for somebody who’s only passing through.', 'Thank the group, not me. I just had the good angle.'],
  Lysandra: ['The wind did most of it. I only let go.', 'I’ve done that before. I couldn’t tell you when.', 'Even with this knee. Imagine the other one.'],
  Julius: ['Statistically, somebody had to. Soup, anyone?', 'I counted my hits. Then I counted again. How embarrassing.', 'Please don’t clap. It was mostly geometry.'],
  Shizuka: ['Obviously that was me. Try to keep up.', 'You may thank me. Quietly.', 'I did most of the work. As usual. Don’t mention it. Really, don’t.'],
  Jimbo: ['Was that me? I was aiming at something else!', 'I take full credit! Unless something broke.', 'Ha! And for once nobody can say I pressed the wrong button.'],
  MaryAnn: ['Ha! Nine days with a pitchfork, and this was easier.', 'Champion of the harvest fair, three years running. It shows, right?', 'Next! I’m only just warm.'],
  Mike: ['Everybody is still standing. That’s the only number I count.', 'I did my duty. You did yours. Good work.', 'You held the line. I only hit what came through it.'],
  Steven: ['I just hit things until they stopped. You were the clever ones.', 'It’s like cargo. Lift, throw, repeat. No, no, you did well.', 'Don’t look at me. Well, all right. That felt good.'],
};
const BOLD = /\b(proud|bold|brave|loud|confident|cocky|boast|brag|fierce|vain|smug|daring|dramatic|competitive|showoff|show-off)/i, MEEK = /\b(shy|humble|modest|gentle|quiet|calm|careful|nervous|kind|patient|polite|soft)/i;
const own = (o, k) => Object.hasOwn(o, k) ? o[k] : null, pick = (l, i) => l[Math.abs(Math.floor(i)) % l.length];
export const braggy = (name, self) => { const t = [self?.identity, ...(self?.traits || [])].join(' '); if (BOLD.test(t) !== MEEK.test(t)) return BOLD.test(t); let h = 7; for (const c of name) h = h * 31 + c.charCodeAt(0) >>> 0; return h % 2 === 0; }; // from what they have become, or else a trait of the name
export const wary = (name, i) => pick(own(WARY, name) || WARY_ANY, i), ready = (name, i) => own(READY, name) || pick(READY_ANY, i);
export const best = (name, self, i) => pick(own(BEST, name) || (braggy(name, self) ? PROUD : HUMBLE), i);
