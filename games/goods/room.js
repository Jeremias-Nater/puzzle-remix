// The room of Shelf Help in the skyline: a little shop shelf with an awning. The tools come from skyline/rooms.js.
export default ({THREE, mergeGeometries, paint, at, sph, cyl, rbox, sec, R, FLOOR, FULL}) => {
  const box = (x, y, z, w, h, d, c) => paint(at(new THREE.BoxGeometry(w, h, d), x, y, z), c), WOOD = '#d98c45', BACK = '#7a4326', RED = '#ee3f4b';
  const stand = [box(0, .3, -.1, .56, .6, .03, BACK), ...[-1, 1].map(q => box(q * .28, .3, 0, .03, .6, .22, WOOD)), ...[.015, .21, .405, .6].map(y => box(0, y, 0, .56, .03, .22, WOOD)), ...[0, 1, 2, 3, 4].map(i => box(-.252 + i * .126, .655, .09, .126, .025, .22, i % 2 ? '#ffffff' : RED))];
  const can = (x, y, c) => [paint(at(cyl(.05, .05, .13, 6), x, y + .08, .02), c), paint(at(cyl(.04, .04, .012, 6), x, y + .15, .02), '#dfe4ea')], ball = (x, y, c) => paint(at(sph(.062, 7, 5), x, y + .075, .02), c), pack = (x, y, c) => [box(x, y + .085, .02, .1, .14, .08, c), box(x, y + .09, .062, .06, .05, .005, '#ffffff')];
  const goods = [[l => pack(l, .03, '#3b86f5'), l => can(l, .03, '#ffd21c'), l => [ball(l, .03, RED)]], [l => [ball(l, .225, '#ff6fae')], l => [ball(l, .225, '#ff6fae')], l => [ball(l, .225, '#ff6fae')]], [l => can(l, .42, '#46b94a'), l => [ball(l, .42, '#ff8a1f')], l => pack(l, .42, '#8a45e6')]];
  const fill = rows => rows.flatMap(r => r.flatMap((f, i) => f((i - 1) * .17))), figure = mergeGeometries([...stand, ...fill(goods)]);
  const flat = (x, y, c) => box(x, y + .08, .07, .11, .12, .08, c), low = mergeGeometries([box(0, .3, -.06, .58, .6, .1, BACK), box(0, .655, .08, .6, .05, .2, RED), flat(-.15, .03, '#3b86f5'), flat(.12, .22, '#ff6fae')]);
  const decor = mergeGeometries([sec(1.45, R - .02, FULL, .03, .125, '#e9b98a', 0, 6), box(.345, FLOOR + .06, 1.7, .13, .12, .11, '#c9874c'), ...[-.033, .033].map(q => paint(at(sph(.04, 9, 7), .345 + q, FLOOR + .14, 1.7), '#e8303a')), paint(at(sph(.04, 9, 7), .345, FLOOR + .165, 1.69), '#7bc742')]); // a crate of apples
  // the rooms before it in a run: more shelves of the same shop, each with other goods
  const more = [['#5cc4ff', '#ffd23f'], ['#8be04e', '#ff8a1f'], ['#b48cff', '#ff6b6b']].map(([a, b]) => ({low: mergeGeometries([box(0, .3, -.06, .58, .6, .1, BACK), flat(-.15, .03, a), flat(.12, .22, b)]),
    figure: mergeGeometries([...stand.slice(0, 7).map(g => g.clone()), ...fill([[l => can(l, .03, a), l => can(l, .03, a), l => [ball(l, .03, b)]], [l => [ball(l, .225, b)], l => pack(l, .225, a), l => [ball(l, .225, b)]], [l => pack(l, .42, b), l => [ball(l, .42, a)], l => can(l, .42, b)]])])}));
  return {wall: '#ffe0a8', figure, low, decor, row: more, roof: at(figure.clone(), 0, 0, 0, 0, 0, 0, 6)};
};
