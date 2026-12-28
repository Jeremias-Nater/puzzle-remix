// A small working game to start from: pop all the dots. Replace it.
import {play, rng, tone} from './kit.js';
let dots = [], c = null;
const kit = play({
  id: 'GAME_ID', name: {en: 'GAME_NAME', de: 'GAME_NAME'}, levels: 100, challenge: 30, hard: level => level < 15 || level % 10 < 9 ? 0 : level % 50 === 49 ? 2 : 1,
  start(level, challenge) { const r = rng(level + (challenge ? 1001 : 1)), a = kit.area(); dots = Array.from({length: (challenge ? 10 : 4) + level}, () => ({x: a.x + 30 + r() * (a.w - 60), y: a.y + 30 + r() * (a.h - 60)})); draw(); kit.hint({en: 'Tap the dots.', de: 'Tippe auf die Punkte.'}) },
  resize() { c = kit.fit2d(); draw() },
  powers: [{id: 'half', name: {en: 'Half of them', de: 'Die Hälfte weg'}, price: 50, icon: '<b>½</b>'}],
  power() { if (dots.length < 2) return false; dots.length = Math.ceil(dots.length / 2); draw(); return true },
});
function draw() { c.clearRect(0, 0, innerWidth, innerHeight); c.fillStyle = '#ffd23f'; for (const d of dots) { c.beginPath(); c.arc(d.x, d.y, 24, 0, 7); c.fill() } }
kit.canvas.addEventListener('pointerdown', e => { const i = dots.findIndex(d => Math.hypot(d.x - e.clientX, d.y - e.clientY) < 34); if (i < 0 || !kit.playing) return; dots.splice(i, 1); tone(500, 800, 0, .1, .15); draw(); if (!dots.length) kit.win(3) });
self.test = {next: () => dots[0] && [dots[0].x, dots[0].y], left: () => dots.length}; // for tools/test.mjs
