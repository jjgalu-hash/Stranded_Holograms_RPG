// Reads the pictures out of an MP4 without the browser's video player. The player stops working while its tab is in the background, or when ComfyUI fills the graphics card.
const text = (d, p) => String.fromCharCode(d.getUint8(p), d.getUint8(p + 1), d.getUint8(p + 2), d.getUint8(p + 3));
function* boxes(d, from, to) { for (let p = from; p + 8 <= to;) { let n = d.getUint32(p), h = 8; if (n === 1) { n = Number(d.getBigUint64(p + 8)); h = 16; } else if (n === 0) n = to - p; if (n < h || p + n > to) return; yield [text(d, p + 4), p + h, p + n]; p += n; } }
const into = (d, at, ...names) => { for (const n of names) { let hit = null; for (const b of boxes(d, at[0], at[1])) if (b[0] === n) { hit = [b[1], b[2]]; break; } if (!hit) return null; at = hit; } return at; };
function read(buf) { // the video track: how to start the decoder, and every picture's place, time and kind
  const d = new DataView(buf), moov = into(d, [0, d.byteLength], 'moov'); if (!moov) return null;
  for (const [name, a, z] of boxes(d, ...moov)) {
    if (name !== 'trak') continue; const hd = into(d, [a, z], 'mdia', 'hdlr'); if (!hd || text(d, hd[0] + 8) !== 'vide') continue; const mh = into(d, [a, z], 'mdia', 'mdhd'), st = into(d, [a, z], 'mdia', 'minf', 'stbl'); if (!mh || !st) return null;
    const scale = d.getUint32(mh[0] + (d.getUint8(mh[0]) ? 20 : 12)), at = n => into(d, st, n)?.[0], sd = into(d, st, 'stsd'); if (!sd) return null; const entry = [...boxes(d, sd[0] + 8, sd[1])][0]; if (!entry || !/^avc[13]$/.test(entry[0])) return null; const w = d.getUint16(entry[1] + 24), h = d.getUint16(entry[1] + 26), cc = into(d, [entry[1] + 78, entry[2]], 'avcC'); if (!cc) return null;
    const hex = p => d.getUint8(p).toString(16).padStart(2, '0'), config = {codec: `avc1.${hex(cc[0] + 1)}${hex(cc[0] + 2)}${hex(cc[0] + 3)}`, codedWidth: w, codedHeight: h, description: new Uint8Array(buf, cc[0], cc[1] - cc[0]), hardwareAcceleration: 'prefer-software'};
    const sz = at('stsz'), ts = at('stts'), sc = at('stsc'), co = at('stco'), c8 = at('co64'), ct = at('ctts'), ss = at('stss'); if (!sz || !ts || !sc || !(co || c8)) return null; const n = d.getUint32(sz + 8), one = d.getUint32(sz + 4); if (!n || n > 3000) return null;
    const list = Array.from({length: n}, (_, i) => ({size: one || d.getUint32(sz + 12 + i * 4), key: !ss, off: 0, time: 0}));
    for (let i = 0, k = 0, t = 0; i < d.getUint32(ts + 4); i++) for (let c = d.getUint32(ts + 8 + i * 8), by = d.getUint32(ts + 12 + i * 8); c-- && k < n; k++, t += by) list[k].time = t;
    if (ct) for (let i = 0, k = 0; i < d.getUint32(ct + 4); i++) for (let c = d.getUint32(ct + 8 + i * 8), by = d.getInt32(ct + 12 + i * 8); c-- && k < n; k++) list[k].time += by;
    if (ss) for (let i = 0; i < d.getUint32(ss + 4); i++) { const k = d.getUint32(ss + 8 + i * 4) - 1; if (list[k]) list[k].key = true; }
    const runs = d.getUint32(sc + 4), chunks = d.getUint32((co || c8) + 4); let k = 0; for (let r = 0; r < runs; r++) { const first = d.getUint32(sc + 8 + r * 12), per = d.getUint32(sc + 12 + r * 12), end = r + 1 < runs ? d.getUint32(sc + 20 + r * 12) : chunks + 1; for (let c = first; c < end && c <= chunks && k < n; c++) { let off = co ? d.getUint32(co + 4 + c * 4) : Number(d.getBigUint64(c8 + 8 + (c - 1) * 8)); for (let q = 0; q < per && k < n; q++, k++) { list[k].off = off; off += list[k].size; } } }
    if (k < n || list.some(s => s.off + s.size > buf.byteLength)) return null; const least = list.reduce((m, s) => Math.min(m, s.time), Infinity); for (const s of list) s.time = Math.round((s.time - least) / scale * 1e6); const order = list.map(s => s.time).sort((a, b) => a - b), gap = order.length > 1 ? order.at(-1) - order.at(-2) : 41667; return {config, list, w, h, seconds: (order.at(-1) + gap) / 1e6};
  } return null;
}
export async function frames(blob, draw, rate = 24, most = 145) { // draw(picture, i, width, height), rate times a second. Gives how many, or null when this kind of file or browser needs the video player
  if (typeof VideoDecoder !== 'function') return null; const buf = await blob.arrayBuffer(); let m = null; try { m = read(buf); } catch { } if (!m) return null; try { if (!(await VideoDecoder.isConfigSupported(m.config)).supported) return null; } catch { return null; }
  const n = Math.max(1, Math.min(most, Math.round(m.seconds * rate))), got = []; let bad = null, i = 0, last = null; const dec = new VideoDecoder({output: f => got.push(f), error: e => { bad = e; }});
  const serve = end => { while (got.length && i < n) { const f = got[0], at = (i + .5) / rate * 1e6; if (f.timestamp <= at) { last?.close(); last = got.shift(); continue; } if (!last) last = got.shift(); draw(last, i++, m.w, m.h); } if (end) while (last && i < n) draw(last, i++, m.w, m.h); };
  try {
    dec.configure(m.config); for (const s of m.list) { if (bad) throw bad; dec.decode(new EncodedVideoChunk({type: s.key ? 'key' : 'delta', timestamp: s.time, data: new Uint8Array(buf, s.off, s.size)})); while (dec.decodeQueueSize > 8 && !bad) await new Promise(r => dec.addEventListener('dequeue', r, {once: true})); serve(); }
    await dec.flush(); serve(true); if (bad || i < n) throw bad || new Error('pictures are missing'); return n;
  } finally { for (const f of got) f.close(); last?.close(); if (dec.state !== 'closed') dec.close(); }
}
