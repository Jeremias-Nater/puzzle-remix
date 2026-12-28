// What is seen: every marble with its place, speed and turn. The rules (rules.js) have decided already; this file brings each marble
// to where they want it. Only in the funnel do the marbles really bounce, and there nothing depends on how.
import {CAP, QUEUES, SHOW} from './rules.js'; import {CELL, GAP, R, TRAY, BELT, FUNNEL, track} from './scene.js';
const N = CAP * 3, STEP = 1 / 120, FULL = 30, BY = BELT.y + R - .04; // places on the belt; how many marbles fit into the funnel at once; height of a marble on the belt
const mix = (a, b, t) => a + (b - a) * t, ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, clamp = t => t < 0 ? 0 : t > 1 ? 1 : t;

export function createShow(view, on) { // on: {clink(strength), land(n), full(tray colour), out()}
  const {Quaternion, Vector3} = view, axis = new Vector3(), turn = new Quaternion();
  let s, boxes, trays, planned, marbles, belt, phase, speed, line, time, turns = 0, chutes, leaving, half, halt;
  const spin = () => new Quaternion(Math.random() - .5, Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize();
  const marble = (c, st, x = 0, y = 0, z = 0) => { const m = {c, st, x, y, z, px: x, pz: z, vx: 0, vy: 0, vz: 0, t: 0, q: spin()}; marbles.push(m); return m };
  const cell = at => view.cellAt(at % s.c, at / s.c | 0);

  // everything stands where the rules say, nothing moves
  function reset(state) {
    s = state; marbles = []; leaving = []; line = []; phase = 0; speed = 6; time = 0; halt = false; half = FUNNEL.half(s.c); belt = Array(N).fill(null); chutes = s.chutes;
    boxes = s.color.map((c, i) => s.at[i] < 0 ? null : fill(i)); trays = s.queue.map((q, k) => q.slice(s.pos[k]).map((c, n) => ({c, got: 0, in: 0, k: n}))); planned = Array(QUEUES).fill(0);
    let n = 0; s.belt.forEach((k, c) => { for (let j = 0; j < k * 3; j++) { const m = marble(c, 'belt'); m.slot = n; belt[n++] = m } });
    sync();
  }
  function fill(i) {
    const [x, z] = cell(s.at[i]), b = {i, c: s.color[i], x, z, y: 0, t: 0, shake: 0, lid: s.hidden[i] ? 1 : 0, lidT: 0, ice: s.ice[i], list: [], open: false}, n = s.size[i] * 3;
    for (let k = n; k--;) { const m = marble(b.c, 'box'); m.ox = (k % 3 - 1) * GAP; m.oz = ((k / 3 | 0) % 3 - 1) * GAP; m.oy = .17 + R + (k > 8 ? .84 : 0); b.list.push(m) } return b; // the last ones first: upper layer, then front row
  }
  let open = new Set;
  function sync(free) { // hidden colours and ice as the rules have them now
    boxes.forEach((b, i) => { if (!b || b.gone) return; if (b.lid && !s.hidden[i] && !b.lidT) b.lidT = time + .15; if (b.ice && !s.ice[i]) { view.burst(b.x, 1, b.z, 26, ['#e8faff', '#a9e4ff', '#ffffff'], {v: 6, up: 7, r: .24, life: .6}); on.crack() } else if (b.ice !== s.ice[i]) b.shake = time; b.ice = s.ice[i] });
  }
  // the rules emptied box i
  function pour(i, log) { const b = boxes[i]; b.gone = true; b.t = time; b.x0 = b.x; let n = s.n, peak = n; for (const e of [...log.flow].reverse()) { n += e === 'in' ? -1 : 1; peak = Math.max(peak, n) } const e = {b, left: b.list.length, wait: b.list.length, peak: peak * 3, on: 0}; line.push(e); plan(log.flow, e); for (const [k, t] of log.out) { const n = boxes[k] = fill(k), [fx, fz] = view.cellAt(t.x, t.y); n.from = [fx, fz, time + .12, n.x, n.z]; n.x = fx; n.z = fz } sync() }
  const plan = (flow, by) => { for (const q of flow) if (q !== 'in') { const t = trays[q][planned[q]++]; t.turn = ++turns; t.by = by } }; // trays of one colour are filled in the order of the rules, or marbles would be missing elsewhere
  const spare = (t, c) => { let n = belt.reduce((a, m) => a + (m?.c === c && m.st === 'belt'), 0); for (const l of trays) for (const o of l) if (o.c === c && o.turn < t.turn) n -= 3 - o.got; return n > 0 };
  function swept(log) { // marbles that a power-up took off the belt, and their trays
    for (const c of log.gone) for (let k = 0; k < 3; k++) { const m = marbles.find(m => m.c === c && m.st === 'fun') || marbles.find(m => m.c === c && m.st === 'belt'); if (!m) continue; if (m.st === 'belt') belt[m.slot] = null; m.st = 'up'; m.t = -k * .05 - Math.random() * .25; m.x0 = m.x; m.y0 = m.y; m.z0 = m.z }
    line = []; log.trays.forEach(([q, d]) => { const t = trays[q].splice(d, 1)[0]; if (t && t.k < SHOW) finish(q, t) }); plan(log.flow);
  }

  function mixed(log) { // the trays hop to their new places
    const old = trays.map(l => l.slice()), at = new Map(); old.forEach((l, q) => l.forEach(t => at.set(t, [...trayAt(q, t), t.k])));
    trays = log.deal.map(l => l.map(([q, k], n) => { const t = old[q][k], [x, z, was] = at.get(t); t.from = was < SHOW || n < SHOW ? [x, Math.min(z, TRAY.z + TRAY.step * SHOW), time + n * .04] : null; t.k = n; return t })); plan(log.flow);
  }

  const place = j => track((j + phase) / N);
  function launch(m, b) { m.st = 'fly'; m.t = 0; m.x0 = m.x; m.y0 = m.y; m.z0 = m.z; m.b = b; m.x1 = Math.max(-half + 1.2, Math.min(half - 1.2, m.x * .7 + (Math.random() - .5) * 5)); m.z1 = FUNNEL.top + .6 + Math.random() * .5; m.d = .3 + (m.z1 - m.z) * .016; m.h = 1.6 + Math.random() * .8 + (m.z1 - m.z) * .05 }
  const count = st => marbles.reduce((n, m) => n + (m.st === st), 0);
  let next = 0;
  function feed(dt) { // from the boxes into the funnel, box after box
    next -= dt; const e = line.find(e => e.wait); if (!e || next > 0 || time - e.b.t < .1) return; if (count('fun') + count('fly') >= FULL) return; launch(e.b.list.shift(), e); e.wait--; next = .028; if (!e.wait) { e.b.end = time; leaving.push(e.b); boxes[e.b.i] = null }
  }
  // Marbles of a later box may overtake as long as enough places stay free for all that the boxes before it still need on the belt. If it
  // gets tight they wait, and the others roll over them; otherwise the belt could fill up with marbles that wait for those behind them
  function allow() {
    // on: marbles of this box that went onto the belt, less those that its trays took. What belongs to later boxes came too early for this one
    let tight = false, early = line.reduce((n, e) => n + e.on, 0); for (const e of line) { e.ok = !tight; early -= e.on; if (e.left && e.peak + early >= N) tight = true }
  }
  let quietFor = 0;
  function enter(dt) { // from the funnel onto free places that come by
    if (!line.length) { quietFor = 0; return } allow(); // quietFor: places are free, but nothing that may go on has reached the opening
    if (belt.every(m => m) || marbles.some(m => m.st === 'fun' && m.b.ok && m.z > FUNNEL.gate - .25) || !marbles.some(m => m.st === 'fun' && m.b.ok)) quietFor = 0; else quietFor += dt;
    for (let j = 0; j < N; j++) {
      if (belt[j]) continue; const [x, z] = place(j); if (z > BELT.z - 1 || Math.abs(x) > FUNNEL.mouth - .2) continue; let best = null, d = .9;
      for (const m of marbles) if (m.st === 'fun' && m.b.ok && m.z > FUNNEL.gate - .25) { const q = Math.abs(m.x - .3 - x); if (q < d) { d = q; best = m } } if (!best) continue; // only a marble that lies at the opening rolls on
      best.st = 'enter'; best.t = 0; best.d = .13; best.x0 = best.x; best.y0 = best.y; best.z0 = best.z; best.slot = j; belt[j] = best; best.b.left--; best.b.on++; while (line.length && !line[0].left) line.shift(); quietFor = 0; allow();
    }
  }
  function roll(dt) { // the marbles in the funnel: circles on a slope
    const l = marbles.filter(m => m.st === 'fun'), {top, end, mouth, gate, pin} = FUNNEL, pins = FUNNEL.pins(half), jam = Math.max(0, quietFor - .35), wide = Math.max(.3, 1 - jam * .7), // marbles that hold each other up: after a moment pins let them pass, then they give way to each other more and more, so that they always roll on
      dx = half - mouth, dz = end - top, len = Math.hypot(dx, dz), nx = dz / len, nz = dx / len;
    for (const m of l) {
      m.age += dt; m.vz += 34 * dt; if (jam && m.b.ok && m.z < gate - .3) { m.vx += ((Math.random() - .5) * 60 - Math.sign(m.x) * 14) * dt; m.vz += 10 * dt } if (m.z > 2.9) m.vx -= m.x * 2 * dt; // two that hold each other up are shaken loose
      m.vx *= 1 - .5 * dt; m.vz *= 1 - .5 * dt; m.vy -= 60 * dt; m.x += m.vx * dt; m.z += m.vz * dt; m.y += m.vy * dt; const floor = .05 + R + (m.lift || 0); m.lift = 0; if (m.y < floor) { m.y = floor; if (m.vy < -4) { hit(-m.vy * .5); m.vy *= -.36 } else m.vy = 0 }
      const wall = (px, pz, nx, nz, e = .4) => { const d = (m.x - px) * nx + (m.z - pz) * nz - R; if (d >= 0) return; m.x -= d * nx; m.z -= d * nz; const v = m.vx * nx + m.vz * nz; if (v < 0) { m.vx -= (1 + e) * v * nx; m.vz -= (1 + e) * v * nz; hit(-v) } };
      if (m.z < end + .2) { wall(mouth, end, -nx, -nz); wall(-mouth, end, nx, -nz) } if (m.z > end) { wall(mouth, end, -1, 0); wall(-mouth, end, 1, 0) } wall(0, gate + R, 0, -1, .15);
      if (!jam || !m.b.ok) for (const [x, z] of pins) { const ax = m.x - x, az = m.z - z, d = Math.hypot(ax, az) || .01, q = d - R - pin; if (q < 0) { const ux = ax / d, uz = az / d, v = m.vx * ux + m.vz * uz; m.x -= q * ux; m.z -= q * uz; if (v < 0) { m.vx -= 1.6 * v * ux + (Math.random() - .5) * .4; m.vz -= 1.6 * v * uz; hit(-v) } if (az < 0 && Math.abs(ax) < .35) m.vx += (ax < 0 ? -1 : 1) * 25 * dt } }
    }
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], ax = b.x - a.x, az = b.z - a.z, dd = ax * ax + az * az, size = 2 * R * (a.b.ok ? wide : 1); if (dd > size * size) continue; if (a.b.ok !== b.b.ok) { const up = a.b.ok ? a : b; up.lift = Math.max(up.lift || 0, Math.sqrt(size * size - dd) * .95); continue } if (Math.abs(a.y - b.y) > .75) continue; const d = Math.sqrt(dd) || .01, ux = ax / d, uz = az / d, q = (size - d) * .5, v = (b.vx - a.vx) * ux + (b.vz - a.vz) * uz; a.x -= ux * q; a.z -= uz * q; b.x += ux * q; b.z += uz * q; if (v < 0) { const k = v * .7; a.vx += ux * k; a.vz += uz * k; b.vx -= ux * k; b.vz -= uz * k; hit(-v) } }
  }
  let loud = 0; const hit = v => { if (v > loud) loud = v };
  const trayAt = (q, t) => { const x = TRAY.x[q], z = TRAY.z + t.k * TRAY.step; if (!t.from) return [x, z, 0]; const f = clamp((time - t.from[2]) / .45), e = ease(f); return [mix(t.from[0], x, e), mix(t.from[1], z, e), Math.sin(f * Math.PI) * 1.8] };
  function finish(q, t) { const [x, z] = trayAt(q, t); leaving.push({tray: t, x, z, t: time, c: t.c}); view.burst(x, .9, z, 12, [t.c, '#ffffff', t.c], {v: 5, up: 7, r: .15}); on.full(t.c) }
  function board() { // from the belt into the trays
    for (let j = 0; j < N; j++) { const m = belt[j]; if (!m || m.st !== 'belt') continue; const [x, z] = place(j); if (z < BELT.z + BELT.r - .4) continue; // the first hollow is already at the bend
      for (let q = 0; q < QUEUES; q++) { const t = trays[q][0]; if (!t || !planned[q] || t.c !== m.c || t.got > 2 || t.from || t.k > .6) continue; const tx = TRAY.x[q] + (1 - t.got) * GAP; if (Math.abs(x - tx + .25) > .5 || !spare(t, m.c)) continue; belt[j] = null; m.st = 'drop'; m.t = 0; m.d = .2; m.x0 = m.x; m.y0 = m.y; m.z0 = m.z; m.tray = t; m.queue = q; m.spot = 1 - t.got; t.got++; if (t.by) t.by.on--; break } }
  }
  function step(dt) {
    time += dt; const due = planned.reduce((a, n) => a + n), busy = line.length > 0 || due > 0, want = halt ? 0 : due && !boxes.some(b => b) ? 17 : busy ? 9.5 + Math.min(5.5, Math.max(0, line.length - 1) * 1.2 + Math.max(0, due - 3) * .35) : 5; // faster while a lot is waiting
     speed += (want - speed) * Math.min(1, dt * 3); phase += speed * dt; if (phase >= N) phase -= N;
    feed(dt); roll(dt); enter(dt); board();
    for (let q = 0; q < QUEUES; q++) trays[q].forEach((t, k) => { if (t.from && time - t.from[2] > .45) t.from = null; if (t.k > k) t.k = Math.max(k, t.k - dt * 8) });
    for (const b of boxes) if (b?.from) { const [x, z, t0, x1, z1] = b.from, f = clamp((time - t0) / .3); b.x = mix(x, x1, ease(f)); b.z = mix(z, z1, ease(f)); if (f === 1) b.from = null }
    for (const m of marbles) {
      if (m.st === 'fun') continue;
      if (m.st === 'belt') { const [x, z] = place(m.slot); m.x = x; m.z = z; m.y = BY; continue }
      if (m.st === 'in') { const [x, z] = trayAt(m.queue, m.tray); if (!m.tray.done) { m.x = x + m.spot * GAP; m.z = z } continue } if (m.st === 'box') continue;
      m.t += dt; if (m.t < 0) continue; const f = clamp(m.t / (m.d || .5));
      if (m.st === 'fly') { m.x = mix(m.x0, m.x1, f); m.z = mix(m.z0, m.z1, f); m.y = mix(m.y0, .05 + R, f) + 4 * m.h * f * (1 - f); if (f === 1) { m.st = 'fun'; m.age = 0; m.vx = (m.x1 - m.x0) / m.d * .5 + (Math.random() - .5) * 4; m.vz = 4 + Math.random() * 4; m.vy = 5 + Math.random() * 3; hit(8) } }
      else if (m.st === 'enter') { const [x, z] = place(m.slot); m.x = mix(m.x0, x, f); m.z = mix(m.z0, z, f); m.y = mix(m.y0, BY, f) + .3 * f * (1 - f); if (f === 1) { m.st = 'belt'; hit(4) } }
      else if (m.st === 'drop') { const [x, z] = trayAt(m.queue, m.tray); m.x = mix(m.x0, x + m.spot * GAP, f); m.z = mix(m.z0, z, f); m.y = mix(m.y0, .17 + R, f) + 3.4 * f * (1 - f); if (f === 1) { m.st = 'in'; on.land(++m.tray.in); if (m.tray.in === 3) { const t = m.tray; t.done = true; planned[m.queue]--; trays[m.queue].shift(); finish(m.queue, t) } } }
      else if (m.st === 'up') { m.x = m.x0; m.z = m.z0 - f * 2; m.y = m.y0 + f * f * 14; m.s = 1 - f * f; if (f === 1) m.st = 'gone' }
    }
  }
  function advance(dt) { // moves everything on; long steps are cut into short ones
    for (let n = Math.max(1, Math.ceil(dt / STEP)), i = 0; i < n; i++) step(dt / n);
    if (loud > 2.2) on.clink(Math.min(1, loud / 16)); loud = 0; marbles = marbles.filter(m => m.st !== 'gone');
    for (const m of marbles) { const x = m.x - m.px, z = m.z - m.pz, d = Math.hypot(x, z); if (d > .001 && m.st !== 'box' && m.st !== 'in') { axis.set(z / d, 0, -x / d); turn.setFromAxisAngle(axis, Math.min(2.5, d / R) * (m.st === 'belt' ? .55 : 1)); m.q.premultiply(turn) } m.px = m.x; m.pz = m.z }
  }

  function draw(open, picking, shown) { // open: the boxes that can be tapped; picking: while any box may be picked, those that help now hop
    const {put, label} = view; view.begin();
    for (let j = 0; j < N; j++) { const [x, z] = place(j); put('cup', x, .23, z, 1, view.dark); put('dent', x, .28, z, 1, view.hole) }
    const box = b => {
      const i = b.i, tall = s.size[i] > 3, can = b.gone || (picking || open).has(i), shade = can ? 1 : .72; let y = 0, k = 1, x = b.x, q; const a = time - b.t;
      if (b.gone) { y = a < .12 ? -.12 * Math.sin(a / .12 * Math.PI) : 0; if (b.end !== undefined) { const f = clamp((time - b.end) / .24); k = 1 - f * f; y = f * 1.6; q = view.turned(0, f * 1.2, 0) } else x += Math.sin(a * 60) * .05 } if (picking?.has(i) && !b.gone) y = .3 + .25 * Math.sin(time * 8 + i);
      if (b.shake) { const f = (time - b.shake) / .32; if (f > 1) b.shake = 0; else x += Math.sin(f * 26) * .16 * (1 - f) }
      if (k > .02) put(tall ? 'tall' : 'box', x, y + .06, b.z, k, b.lid === 1 && !b.lidT ? '#7d8aa8' : b.c, q, shade);
      const top = tall ? 1.56 : .8, seen = !(b.lid && !b.lidT);
      if (seen) for (const m of b.list) { m.x = m.px = x + m.ox; m.y = y + .02 + m.oy; m.z = m.pz = b.z + m.oz; put('marble', m.x, m.y, m.z, R, m.c, m.q, shade) }
      if (b.lid) { let ly = top - .1, f = 0; if (b.lidT) { f = clamp((time - b.lidT) / .4); ly += f * 4 * (1.6 - f); if (f === 1) b.lid = 0 } const g = 1 - f * f; if (g > .02) { put('lid', x + f * 1.2, ly + y, b.z, g, '#5a6a94', f ? view.turned(f * 1.5, f, f) : null, can ? 1 : .8); if (!f) label('?', x, ly + y + .6, b.z, 2.5) } }
      if (b.ice) { put('ice', x, .82 + (tall ? .4 : 0), b.z, tall ? [1, 1.45, 1] : 1, '#d5f3ff'); label(b.ice, x, tall ? 2.1 : 1.65, b.z, 2.3) }
    };
    for (const b of boxes) if (b) box(b);
    for (const t of chutes) { const [x, z] = view.cellAt(t.x, t.y), a = view.turnOf(t.dir); if (t.list.length) label(t.list.length, x - Math.cos(a) * .35, 1.75, z + Math.sin(a) * .35, 2.1); label('>', x + Math.cos(a) * 1.1, 1.74, z - Math.sin(a) * 1.1, 1.1, a) }
    trays.forEach((l, q) => { for (let n = 0; n < l.length && l[n].k < SHOW; n++) { const t = l[n], [x, z, y] = trayAt(q, t), k = clamp((SHOW - t.k) * 3); put('tray', x, y + .06 - (1 - k) * .6, z, k, t.c, null, t.k < .5 ? 1 : .86) } });
    leaving = leaving.filter(e => {
      if (!e.tray) { box(e); return time - e.end < .24 } const f = (time - e.t) / .42; if (f >= 1) { for (const m of marbles) if (m.tray === e.tray) m.st = 'gone'; return false }
      const y = .06 + Math.sin(Math.min(1, f * 1.4) * Math.PI / 2) * 2.4, k = f < .35 ? 1 + f * .35 : Math.max(.01, 1.12 * (1 - ((f - .35) / .65) ** 2)); put('tray', e.x, y, e.z, k, e.c); for (const m of marbles) if (m.tray === e.tray) { m.x = e.x + m.spot * GAP * k; m.y = y + (.17 + R) * k; m.z = e.z; m.s = k } return true;
    });
    for (const m of marbles) if (m.st !== 'box' && m.st !== 'gone') put('marble', m.x, m.y, m.z, R * (m.s ?? 1), m.c, m.q);
    for (let i = 0; i < CAP; i++) { const lit = i < shown, c = shown > 8 ? '#ff2418' : shown > 6 ? '#ffa200' : '#36d653'; put('lamp', (i - (CAP - 1) / 2) * 1.12, .5, BELT.z, 1, lit ? c : '#8d7a63', null, lit ? shown > 8 ? .85 + .2 * Math.sin(time * 9) : .95 : .55) }
  }
  return {marbles: () => marbles, reset, pour, swept, mixed, advance, draw, shake(i) { if (boxes[i]) boxes[i].shake = time }, halt(x) { halt = x },
    idle: () => !line.length && !planned.some(n => n) && !leaving.length && !trays.some(l => l.some(t => t.from)) && !marbles.some(m => 'fly fun enter drop up'.includes(m.st)), stuck: () => !planned.some(n => n) && belt.every(m => m?.st === 'belt')};
}
