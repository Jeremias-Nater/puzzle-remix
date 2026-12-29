// Puts together what Cloudflare serves for one branch: node tools/site-build.mjs <main|stable> <empty folder>
// .github/workflows/site.yml runs it after every push and uploads the folder. The files are "static assets" there:
// no code runs when a player loads one, so they are free and without a daily limit. Never add a Worker script or
// run_worker_first for the files: then every single file counts against the 100,000 requests a day again.
import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, writeFileSync, copyFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
const [branch, out] = process.argv.slice(2), root = join(import.meta.dirname, '..'), site = join(out || '', 'site');
if (!['main', 'stable'].includes(branch) || !out) { console.error('node tools/site-build.mjs <main|stable> <empty folder>'); process.exit(1) }
const git = (...a) => execFileSync('git', a, {cwd: root, encoding: 'utf8', maxBuffer: 1e8}), dev = branch === 'main', sha = git('rev-parse', 'HEAD').trim();
const files = git('ls-files', '-z').split('\0').filter(f => f && !f.split('/').some(p => p.startsWith('.')));
for (const f of files) { mkdirSync(dirname(join(site, f)), {recursive: true}); copyFileSync(join(root, f), join(site, f)) }
if (dev) { const m = join(site, 'manifest.webmanifest'); writeFileSync(m, readFileSync(m, 'utf8').replaceAll('"Puzzle Remix"', '"Puzzle Remix Dev"')) } // two apps on one phone stay apart
writeFileSync(join(site, '_headers'), ['/*', 'Cache-Control: no-cache', 'X-Content-Type-Options: nosniff', 'Strict-Transport-Security: max-age=31536000', 'X-Commit: ' + sha, ...(dev ? ['X-Robots-Tag: noindex'] : [])].join('\n  ') + '\n');
// A folder shows its index.html, and index.html itself answers too without a redirect: offline play can't open a stored redirect
writeFileSync(join(site, '_redirects'), files.filter(f => /(^|\/)index\.html$/.test(f)).map(f => `/${f.slice(0, -10)} /${f} 200\n`).join(''));
writeFileSync(join(out, 'wrangler.json'), JSON.stringify({name: 'puzzle-remix-' + branch, compatibility_date: '2026-12-01', workers_dev: false, preview_urls: false, assets: {directory: './site', html_handling: 'none', not_found_handling: 'none'}}, null, 2));
console.log(`${files.length} files of ${branch} ${sha.slice(0, 7)} in ${site}`);
