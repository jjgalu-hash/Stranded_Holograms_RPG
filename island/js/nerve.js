// What people say about their own strength: those who are far below the rest, and whoever hit the hardest. Written lines, no Claude. Shown as plain text.
import {role} from './tale.js';
const WARY_ANY = ['Hey, I’m not ready for this challenge. I’ll take notes and stand back a bit.', 'You’re all so much stronger than me. I’ll watch from here and learn.', 'My hands are shaking. I’ll keep my distance until I know what I’m doing.', 'That one looked at me. I’m staying behind you.'];
const READY_ANY = ['I think I’m ready. No more standing back.', 'I’ve learned enough to help. Let me at the next one.'];
const HUMBLE = ['Lucky swings. You all did the hard part.', 'That was a team effort. I just happened to stand in the right place.', 'Did I do that? Is everybody all right?', 'I only finished what you started.'];
const PROUD = ['Did you see that? Tell me you saw that.', 'Most of that was me. I’m just saying what everybody’s thinking.', 'You’re welcome, everybody.', 'And that’s how it’s done.'];
const BOLD = /\b(proud|bold|brave|loud|confident|cocky|boast|brag|fierce|vain|smug|daring|dramatic|competitive|showoff|show-off)/i, MEEK = /\b(shy|humble|modest|gentle|quiet|calm|careful|nervous|kind|patient|polite|soft)/i;
const pick = (l, i) => l[Math.abs(Math.floor(i)) % l.length];
export const braggy = (name, self) => { const t = [self?.identity, ...(self?.traits || [])].join(' '); if (BOLD.test(t) !== MEEK.test(t)) return BOLD.test(t); let h = 7; for (const c of name) h = h * 31 + c.charCodeAt(0) >>> 0; return h % 2 === 0; }; // from what they have become, or else a trait of the name
export const wary = (name, i) => pick(role(name)?.wary || WARY_ANY, i), ready = (name, i) => role(name)?.ready || pick(READY_ANY, i);
export const best = (name, self, i) => pick(role(name)?.best || (braggy(name, self) ? PROUD : HUMBLE), i);
