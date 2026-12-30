// A worker for skyline.js: makes the simpler sizes of a shape (see SIZES there), so that the screen never waits for it.
// Gets {id, index, position, normal, colour, items, sizes}, answers {id, list}: one list of triangles for every size, or {id: -1} if it can't
import {MeshoptSimplifier as S} from './meshopt.js';
export const simpler = (S, {index, position, normal, colour, items, sizes}) => { const n = position.length / 3, V = new Float32Array(n * 6), list = []; for (let v = 0; v < n; v++) for (let q = 0; q < 3; q++) { V[v * 6 + q] = normal[v * 3 + q]; V[v * 6 + 3 + q] = colour[v * items + q % items] }
  let last = Uint32Array.from(index); for (const e of sizes) { last = S.simplifyWithAttributes(last, position, 3, V, 6, [.02, .02, .02, .05, .05, .05], null, 0, e * .8, ['ErrorAbsolute', 'Prune', 'Permissive'])[0]; list.push(n < 65536 ? new Uint16Array(last) : new Uint32Array(last)) } return list };
if (typeof WorkerGlobalScope !== 'undefined') { const ok = S.ready.then(() => S.supported); self.onmessage = async ({data}) => { if (!await ok) return postMessage({id: -1}); const list = simpler(S, data); postMessage({id: data.id, list}, list.map(x => x.buffer)) } }
