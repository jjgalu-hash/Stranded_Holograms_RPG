// Easy start only. Tells the run log what goes wrong on the page, and sets an island from an earlier version up the same way as a new one, once.
{
  const tell = text => fetch('/api/note', {method: 'POST', headers: {'content-type': 'application/json', 'x-bigbangbuilder': '1'}, body: JSON.stringify({text: String(text).slice(0, 400)})}).catch(() => { }), file = u => String(u || '').split('?')[0].split('/').slice(3).join('/');
  addEventListener('error', e => tell(e.target?.src || e.target?.href ? `could not load ${file(e.target.src || e.target.href)}` : `error: ${e.message} (${file(e.filename)}:${e.lineno})`), true); addEventListener('unhandledrejection', e => tell(`error: ${e.reason?.stack || e.reason}`));
  const shout = console.error; console.error = (...l) => { shout.apply(console, l); tell('console: ' + l.map(x => x?.stack || x).join(' ')); };
  addEventListener('load', () => { let gl = 'no 3D graphics (WebGL 2 is missing)'; try { const g = document.createElement('canvas').getContext('webgl2'); if (g) { const x = g.getExtension('WEBGL_debug_renderer_info'); gl = '3D by ' + g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER); g.getExtension('WEBGL_lose_context')?.loseContext(); } } catch (e) { } tell(`opened in ${navigator.userAgent}, window ${innerWidth}x${innerHeight}, ${gl}`); });
  try { const K = 'bigbangbuilder-easy', T = 'bigbangbuilder-thinker', I = 'bigbangbuilder-island-1';
    if (!localStorage.getItem(K)) { let t = {}; try { t = JSON.parse(localStorage.getItem(T)) || {}; } catch (e) { } localStorage.setItem(T, JSON.stringify({...t, id: 'ollama'}));
      let g = null; try { g = JSON.parse(localStorage.getItem(I)); } catch (e) { } if (g?.v === 1) { g.goal = GOALCOUNT; g.all = true; if (g.town?.bag) g.town.bag.coins = Math.max(100, +g.town.bag.coins || 0); localStorage.setItem(I, JSON.stringify(g)); } localStorage.setItem(K, '1'); }
  } catch (e) { tell('this browser does not keep anything: ' + e); }
}
