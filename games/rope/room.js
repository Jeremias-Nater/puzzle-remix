// The room of Loose Ends in the skyline: two thick ropes wound around each other. In a run of rooms they go on from room to room and
// end in the pins of the game; coils of rope hang on the wall. The tools come from skyline/rooms.js, see AGENTS.md, "A room in the skyline".
export default ({THREE, mergeGeometries, paint, at, cyl, tor, rbox, sec, hang, along, R, FULL, STEP, RISE}) => {
  const Y = .155, Z = R - .215, T = .066, WIDE = .078, HIGH = Y + .2, P = Math.PI * 2, CREAM = '#fff0cf', PIN = '#ffc414';
  const soft = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x), twist = (v, l) => { const f = ((3 * (v / P + l)) % 1 + 1) % 1 - .5; return [1.08 - .75 * f * f, .5 + .58 * (1 - 4 * f * f) ** .5] }; // three strands: how thick and how light
  // rope k (0 or 1) from u to u; where it ends inside the room it goes down into its pin
  const place = (k, from, to) => u => { const a = from > -.5 ? soft((u - from) / .26) : 1, b = to < .5 ? soft((to - u) / .26) : 1, s = Math.min(a, b), w = u * P * 2 + k * Math.PI, side = k ? .1 : -.1, r = Z + side + (Math.cos(w) * WIDE - side) * s, y = Y + .06 + (HIGH + Math.sin(w) * WIDE - Y - .06) * s + .1 * s * (1 - s); return new THREE.Vector3(Math.sin(u * STEP) * r, y + u * RISE, Math.cos(u * STEP) * r) };
  const cord = (k, from, to, c) => {
    const f = place(k, from, to), n = Math.round((to - from) * 44), m = 12, V = [], K = [], I = [], base = new THREE.Color(c), t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let i = 0; i <= n; i++) { const u = from + (to - from) * i / n, q = f(u); t.copy(f(u + .004)).sub(f(u - .004)).normalize(); a.set(Math.sin(u * STEP), 0, Math.cos(u * STEP)); a.addScaledVector(t, -a.dot(t)).normalize(); b.crossVectors(t, a); for (let j = 0; j <= m; j++) { const v = j / m * P, [w, l] = twist(v, u * 5), r = T * w; V.push(q.x + (a.x * Math.cos(v) + b.x * Math.sin(v)) * r, q.y + (a.y * Math.cos(v) + b.y * Math.sin(v)) * r, q.z + (a.z * Math.cos(v) + b.z * Math.sin(v)) * r); K.push(base.r * l, base.g * l, base.b * l) } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const e = i * (m + 1) + j, g = e + m + 1; I.push(e, e + 1, g, g, e + 1, g + 1) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(K), 3)); g.setIndex(I); g.computeVertexNormals(); return g.toNonIndexed();
  };
  const pin = (k, u, c) => { const r = Z + (k ? .1 : -.1); return along(paint(at(new THREE.LatheGeometry([[0, 0], [.092, 0], [.096, .03], [.088, .062], [.068, .078], [0, .078]].map(p => new THREE.Vector2(...p)), 18), 0, Y, r), c), u) };
  const pair = (from, to) => { const ends = [...(from > -.5 ? [from] : []), ...(to < .5 ? [to] : [])]; return {whole: true, skin: mergeGeometries([cord(0, from, to, '#ffffff'), ...ends.map(u => pin(0, u, '#ffffff'))]), figure: mergeGeometries([cord(1, from, to, CREAM), ...ends.map(u => pin(1, u, PIN))])} };
  // a coil on a hook
  const coil = (x, y, c, n = 3) => [...Array.from({length: n}, (_, i) => paint(hang(tor(.088 - i * .012, .017, 6, 18), x, y, .02 + (i % 2) * .012), i % 2 ? new THREE.Color(c).multiplyScalar(.82) : c)), paint(hang(rbox(.03, .075, .03, .008), x, y + .085, .025), CREAM), paint(hang(cyl(.013, .013, .06, 8).rotateX(Math.PI / 2), x, y + .062, .03), '#8b98ab')];
  const decor = mergeGeometries([sec(1.45, R - .02, FULL, .03, .125, '#c98f55', 0, 6), sec(R - .06, R - .035, FULL, .034, .125, '#e9b779', 0, 6), ...coil(-.27, .6, '#2f6bf2'), ...coil(0, .6, '#24a845'), ...coil(.27, .6, '#ff7a14')]);
  // two big links of rope for the roof
  const link = (c, q) => { const g = paint(new THREE.TorusGeometry(1.05, .34, 14, 60), c), k = g.attributes.color, p = g.attributes.position; for (let i = 0; i < k.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), d = Math.hypot(p.getX(i), p.getY(i)) - 1.05, v = Math.atan2(p.getZ(i), d), s = .62 + .42 * Math.abs(Math.cos(v * 1.5 + a * 9)) ** .7; k.setXYZ(i, k.getX(i) * s, k.getY(i) * s, k.getZ(i) * s) } return at(g, q * .62, 1.95 + q * .35, 0, q > 0 ? Math.PI / 2 - .35 : .15, q > 0 ? .3 : -.2, q > 0 ? .3 : 0) };
  const roof = mergeGeometries([paint(at(cyl(1.35, 1.5, .4, 32), 0, .2, 0), PIN), link('#e8283c', -1), link('#2f6bf2', 1)]);
  return {wall: '#bfe3f2', colours: ['#e8283c', '#2f6bf2', '#24a845', '#ff7a14', '#9a35e6', '#19bfe0', '#ff62b4'], perRun: true, solo: pair(-.36, .36), first: pair(-.36, .5), row: [pair(-.5, .5)], last: pair(-.5, .36), decor, roof};
};
