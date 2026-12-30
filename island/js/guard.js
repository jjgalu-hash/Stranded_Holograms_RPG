/* Keeps the browser's own menus and shortcuts out of the way of the game: a right click on a button next to the
   picture opened the browser's menu, and the next A in it was "Save as". What the system or the browser keeps for
   itself (Ctrl+W, Ctrl+T, Ctrl+N, Alt+Space and the like) can't be stopped from a page. */
const GAME = /^(Key[WASDEQFG]|Digit\d|Numpad\d|Space)$/, KEEP = /^(Key[CR]|Minus|Equal|Digit0|Numpad(0|Add|Subtract))$/, LOUD = /^(F1|F3|F6|F7|F10|Tab|Slash|Quote|Alt(Left|Right)|ContextMenu)$/;
const field = t => !!t?.closest?.('input:not([type=range]):not([type=checkbox]),textarea,select'), copying = t => !!t?.closest?.('.list,#cprompt') && !getSelection().isCollapsed;
export function guard(busy) { // busy: in a fight, or out where fights happen
  const on = (t, f) => addEventListener(t, f, {capture: true, passive: false}), no = e => e.preventDefault();
  on('contextmenu', e => { if (busy() || !field(e.target) && !copying(e.target)) no(e); });
  for (const t of ['mousedown', 'mouseup', 'auxclick']) on(t, e => { if (e.button > 2 || e.button === 1 && busy()) no(e); }); // back, forward, and the wheel's click
  on('dragstart', e => { if (e.target.nodeType !== 1 || !field(e.target)) no(e); });
  let ctrl = -9999;
  addEventListener('beforeunload', e => { if (performance.now() - ctrl < 1500 && busy()) e.preventDefault(); }); // walking with Ctrl held is Ctrl+W: ask before the tab closes in the middle of a fight
  on('keydown', e => {
    if (e.ctrlKey) ctrl = performance.now(); const mod = e.ctrlKey || e.altKey || e.metaKey, typing = field(e.target);
    if (typing) { if (busy() && (e.ctrlKey || e.metaKey) && !e.altKey && /^(Key[SDEOPFGUHJ]|Digit[1-9])$/.test(e.code)) no(e); return; }
    if (busy() ? (LOUD.test(e.code) || mod && !KEEP.test(e.code)) : mod && GAME.test(e.code)) no(e);
  });
  on('keyup', e => { if (e.ctrlKey || e.key === 'Control') ctrl = performance.now(); if (e.key === 'Alt' && busy()) no(e); }); // letting go of Alt moves the keyboard to the browser's menu
}
