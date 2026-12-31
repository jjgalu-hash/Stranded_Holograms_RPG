// The opening: a small guide in the corner, one short step at a time, that leads to somebody with a trouble and to the main quest.
// STEPS is the whole of it, so another story only has to bring its own table. Plain rules, no Claude.
// say: what the guide shows. {lead} is whoever the main quest belongs to. A text can depend on x: {phone, own, near}. own: the player is the lead
// done: when the next step comes. x also has {moved, taken, step, over, built, town, fixed, wait}. fixed: how many buildings of the town stand wait: seconds this step has been up
// to: where the arrow points: lead, place, glint, person, town or repair. ok: a button that just goes on
export const STEPS = [
  {say: x => x.phone ? 'Tap the ground to roll there. Drag to look around.' : 'Roll with W, A, S and D. Drag with the mouse to look around.', done: x => x.moved > 5},
  {say: x => x.own ? 'Something of yours came loose when you got here. You’d like it back.' : x.near ? 'Something is on {lead}’s mind. Press “Can I help you?”' : 'Somebody here has lost something. Find {lead}.', to: 'lead', begin: 'Look for it', done: x => x.taken},
  {say: () => 'A light marks the place to go.', to: 'place', done: x => x.step > 0},
  {say: () => 'By the way: you can also build here, if you feel like it. The story never needs it. It’s at the bottom, under “Builder and Library”.', ok: 'Got it', done: x => x.built || x.wait > 40},
  {say: x => 'Glints are small sparkles on the ground. Roll up to one and ' + (x.phone ? 'tap “Examine this”.' : 'press E.'), to: 'glint', done: x => x.step > 1},
  {say: () => 'A “?” over somebody’s head means your quest needs a word with them.', to: 'person', done: x => x.over},
  {say: x => 'A “!” means somebody else could use help. And east, over the sandbar, ' + (x.fixed ? 'there’s a town. The rest is up to you.' : 'lies an old town.'), to: 'town', ok: 'Got it', done: x => x.wait > 90 || x.town},
  {say: x => 'The town is in ruins, but you can repair it. Start with the kitchen: gather wood and vegetables, then take them there.', to: 'repair', ok: 'Got it', done: x => x.fixed > 0},
];
export const fresh = () => ({at: 0, lessons: false});
export const over = o => o.at >= STEPS.length;
export function clean(o, played, midway) { // played: an island from before this opening, which never sees it. midway: it was in the middle of the building lessons
  if (o && typeof o === 'object' && Number.isInteger(o.at) && o.at >= 0) return {at: Math.min(o.at, STEPS.length), lessons: o.lessons === true}; return {at: played ? STEPS.length : 0, lessons: !!played && !!midway};
}
let wait = 0, moved = 0, last = null;
export function reset() { wait = moved = 0; last = null; }
export function tick(o, dt, at, x) { // true when a new step is up
  if (over(o)) return false; wait += dt; if (last && o.at === 0) moved += Math.min(1, Math.hypot(at.x - last[0], at.z - last[1])); last = [at.x, at.z];
  if (!STEPS[o.at].done({...x, moved, wait})) return false; go(o); while (!over(o) && !STEPS[o.at].ok && STEPS[o.at].done({...x, moved, wait: 0})) o.at++; return true;
}
export function go(o) { o.at = Math.min(STEPS.length, o.at + 1); wait = 0; }
