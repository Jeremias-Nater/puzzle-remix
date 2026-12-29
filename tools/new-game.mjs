// node tools/new-game.mjs <id> "<Name>"   makes games/<id> from the kit, without challenge levels, and adds it to games.json
// node tools/new-game.mjs --kit <id>      brings that game's copy of the kit up to date (one game at a time, on purpose)
import {cpSync, existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
const root = new URL('..', import.meta.url).pathname, args = process.argv.slice(2), update = args[0] === '--kit', id = update ? args[1] : args[0], name = args[1] || id;
if (!/^[a-z][a-z0-9-]*$/.test(id || '')) { console.error('usage: new-game.mjs <id> "<Name>" | --kit <id>'); process.exit(1) }
const dir = root + 'games/' + id;
if (update !== existsSync(dir)) { console.error(update ? 'no such game' : 'that game exists already'); process.exit(1) }
mkdirSync(dir, {recursive: true}); for (const f of ['kit.js', 'kit.css', 'fredoka.woff2']) cpSync(root + 'kit/' + f, dir + '/' + f);
if (!update) {
  for (const f of ['index.html', 'game.js', 'game.json', 'cover.svg', 'test.mjs']) writeFileSync(dir + '/' + f, readFileSync(root + 'kit/template/' + f, 'utf8').replace(' challenge: 30,', '').replaceAll('GAME_ID', id).replaceAll('GAME_NAME', name));
  const list = JSON.parse(readFileSync(root + 'games.json', 'utf8')); list.push('games/' + id); writeFileSync(root + 'games.json', JSON.stringify(list).replaceAll(',', ', ') + '\n');
}
console.log('games/' + id + (update ? ': kit updated' : ' is ready: edit game.js'));
