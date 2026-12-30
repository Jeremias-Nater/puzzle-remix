// Puts together what Cloudflare serves for one branch: node tools/site-build.mjs <main|stable> <empty folder>
// .github/workflows/site.yml runs it after every push and uploads the folder. The files are "static assets" there:
// no code runs when a player loads one, so they are free and without a daily limit. Never add a Worker script or
// run_worker_first for the files: then every single file counts against the 100,000 requests a day again.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync, writeFileSync, copyFileSync, readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
const [branch, out] = process.argv.slice(2), root = join(import.meta.dirname, '..'), site = join(out || '', 'site');
if (!['main', 'stable'].includes(branch) || !out) { console.error('node tools/site-build.mjs <main|stable> <empty folder>'); process.exit(1) }
const git = (...a) => execFileSync('git', a, {cwd: root, encoding: 'utf8', maxBuffer: 1e8}), dev = branch === 'main', sha = git('rev-parse', 'HEAD').trim();
const files = git('ls-files', '-z').split('\0').filter(f => f && !f.split('/').some(p => p.startsWith('.')));
for (const f of files) { mkdirSync(dirname(join(site, f)), {recursive: true}); copyFileSync(join(root, f), join(site, f)) }
if (dev) for (const f of files.filter(f => f.startsWith('tools/dev/'))) copyFileSync(join(root, f), join(site, f.slice(10))) // its own manifest and icons, so that two apps on one phone stay apart
// The version, for the statistics (version() in lag.js). Every script says which file it is and what was in it, which changes only when the file
// does, so phones don't load unchanged files again; the pages say what belongs to this version. Names without .js, or sw.js would follow them.
const marks = {}; for (const f of files.filter(f => /\.js$/.test(f) && !/^(sw|stats\/.*|tools\/.*)\.js$/.test(f))) {
  const name = f.slice(0, -3), text = readFileSync(join(root, f), 'utf8'), mark = marks[name] = createHash('sha256').update(text).digest('hex').slice(0, 8);
  writeFileSync(join(site, f), `${text}\n;(self.ran||={})["${name}"]="${mark}";\n`);
}
for (const f of files.filter(f => /^(games\/[^/]+\/)?index\.html$/.test(f))) {
  const at = f.slice(0, -10), own = Object.entries(marks).filter(([n]) => at ? n.startsWith(at) : /^games\/[^/]+\/room$/.test(n) || !/^(games|bench|kit)\//.test(n)), html = readFileSync(join(root, f), 'utf8'), parts = html.split('</head>');
  if (parts.length !== 2) throw Error(f + ' needs one </head>'); writeFileSync(join(site, f), parts.join(`<script>self.release=${JSON.stringify({v: sha.slice(0, 7), files: Object.fromEntries(own)})}</script></head>`));
}
// releases.json: the versions that were online at this address, newest first, for the dashboard: when, and what each brought. From GitHub's
// list of uploads; without it (on a computer) only this one
let runs = []; if (process.env.GITHUB_TOKEN) try {
  const r = await fetch(`${process.env.GITHUB_API_URL}/repos/${process.env.GITHUB_REPOSITORY}/actions/workflows/site.yml/runs?branch=${branch}&status=success&per_page=100`, {headers: {authorization: 'Bearer ' + process.env.GITHUB_TOKEN}, signal: AbortSignal.timeout(20000)});
  if (!r.ok) throw Error(r.status); runs = (await r.json()).workflow_runs.map(x => ({v: x.head_sha, at: Math.floor(Date.parse(x.updated_at) / 1000)}));
} catch (e) { console.warn('no list of earlier versions:', e.message) }
const known = new Set(), online = [{v: sha, at: Math.floor(Date.now() / 1000)}, ...runs].reverse().filter(x => !known.has(x.v) && known.add(x.v)).reverse(); // uploaded twice: the first time counts
writeFileSync(join(site, 'releases.json'), JSON.stringify(online.map(({v, at}, i) => {
  let what = []; try { const before = online[i + 1]?.v; what = git('log', '--no-merges', '--format=%s', ...(before ? [`${before}..${v}`] : ['-1', v])).split('\n').filter(Boolean) } catch (e) {} return {v: v.slice(0, 7), at, what: what.slice(0, 30)};
})));
writeFileSync(join(site, '_headers'), ['/*', 'Cache-Control: no-cache', 'X-Content-Type-Options: nosniff', 'Strict-Transport-Security: max-age=31536000', 'X-Commit: ' + sha, ...(dev ? ['X-Robots-Tag: noindex'] : [])].join('\n  ') + '\n/releases.json\n  Access-Control-Allow-Origin: https://reports.puzzle-tower.app\n');
// A folder shows its index.html, and index.html itself answers too without a redirect: offline play can't open a stored redirect
writeFileSync(join(site, '_redirects'), files.filter(f => /(^|\/)index\.html$/.test(f)).map(f => `/${f.slice(0, -10)} /${f} 200\n`).join(''));
writeFileSync(join(out, 'wrangler.json'), JSON.stringify({name: 'puzzle-remix-' + branch, compatibility_date: '2026-12-01', workers_dev: false, preview_urls: false, assets: {directory: './site', html_handling: 'none', not_found_handling: 'none'}}, null, 2));
console.log(`${files.length} files of ${branch} ${sha.slice(0, 7)} in ${site}`);
