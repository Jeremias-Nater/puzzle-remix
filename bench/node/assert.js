// stands in for node:assert when a game's test.mjs is loaded in the browser: nothing is checked here, the level is only played
const a = () => {}; a.equal = a.notEqual = a.deepEqual = a.match = a.throws = a.ok = a.strictEqual = a; export default a;
