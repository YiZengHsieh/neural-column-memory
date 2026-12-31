// Hierarchical place-value columns: the method itself, run live in the browser.
export const UNIT = 4;                                   // symbols per unit, so every weight has 4 binary digits

export function encode(seq) {                            // the k-th symbol adds 2^-k to its weight
  const w = new Map();
  seq.forEach((c, i) => w.set(c, (w.get(c) || 0) + 2 ** -(i + 1)));
  return w;
}
export function decode(weights, length, error = () => 0) { // find the largest, emit it, double all, subtract 1 from it
  const r = [...weights].map(([c, w]) => [c, w + error()]), out = [];
  for (let k = 0; k < length; k++) {
    let best = 0;
    for (let i = 1; i < r.length; i++) if (r[i][1] > r[best][1]) best = i;
    out.push(r[best][0]);
    r.forEach((x, i) => { x[1] = 2 * x[1] - (i === best ? 1 : 0); });
  }
  return out;
}

export class Memory {
  constructor() { this.units = []; this.index = new Map(); this.items = []; }
  store(name, seq) {                                     // cut into units, then store the unit numbers the same way
    let x = [...seq], level = 0; const path = [];
    do {
      const next = [];
      for (let i = 0; i < x.length; i += UNIT) {
        const part = x.slice(i, i + UNIT), key = level + ':' + part;
        if (!this.index.has(key)) { this.index.set(key, this.units.length); this.units.push({ level, length: part.length, weights: encode(part) }); }
        next.push(this.index.get(key));
      }
      path.push(next); x = next; level++;
    } while (x.length > 1);
    const item = { name, length: seq.length, root: x[0], levels: level, path };
    this.items.push(item);
    return item;
  }
  recall(item, error) {
    let x = [item.root];
    for (let l = 0; l < item.levels; l++) x = x.flatMap(u => decode(this.units[u].weights, this.units[u].length, error));
    return x;
  }
  similarity(item, cue) {                                // LCS computed on match masks read straight from the weights
    const masks = new Map(); let at = 0n;
    for (const u of item.path[0]) {
      const { weights, length } = this.units[u];
      for (const [c, w] of weights) {
        let bits = 0n; const v = Math.round(w * 2 ** UNIT);
        for (let k = 0; k < UNIT; k++) if (v >> (UNIT - 1 - k) & 1) bits |= 1n << BigInt(k);
        masks.set(c, (masks.get(c) || 0n) | bits << at);
      }
      at += BigInt(length);
    }
    const all = (1n << at) - 1n; let V = all;
    for (const c of cue) { const B = masks.get(c) || 0n; V = ((V + (V & B)) | (V & ~B)) & all; }
    let zeros = 0; for (let k = 0n; k < at; k++) if (!(V >> k & 1n)) zeros++;
    return 2 * zeros / (cue.length + item.length);
  }
}
export function distort(seq, rate, symbols, rnd = Math.random) {   // half of the errors are wrong notes, a quarter extra, a quarter missing
  const shown = [];
  for (const c of seq) {
    if (rnd() < rate / 4) shown.push({ c: Math.floor(rnd() * symbols), kind: 'extra' });
    const z = rnd();
    if (z < rate / 4) shown.push({ c, kind: 'missing' });
    else if (z < rate / 4 + rate / 2) { let d = Math.floor(rnd() * (symbols - 1)); if (d >= c) d++; shown.push({ c: d, kind: 'wrong' }); }
    else shown.push({ c, kind: 'ok' });
  }
  return shown;
}
