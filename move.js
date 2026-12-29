// The game lives at puzzle-tower.app (dev.puzzle-tower.app for the newest state). Browsers save per address, so the older
// addresses hand coins, levels and the tower over in the link: a browser goes there by itself, an installed app can't leave
// its address and shows a card with that link (remix.js). Runs before everything else, so a save arrives before the game reads it.
if (location.protocol === 'http:' && location.hostname.endsWith('.nater-web.ch')) location.replace('https:' + location.href.slice(5)); // saves and offline play belong to the https address
(() => {
  const NEW = {'https://jeremias-nater.github.io': 'https://puzzle-tower.app', 'https://puzzle-remix.nater-web.ch': 'https://puzzle-tower.app', 'https://dev.puzzle-remix.nater-web.ch': 'https://dev.puzzle-tower.app'}, KEY = /^(remix-(?!inst)|game-)/;
  const APP = navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches, IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const saves = () => Object.fromEntries(Object.entries(localStorage).filter(([k]) => KEY.test(k))), link = () => '#move=' + encodeURIComponent(JSON.stringify(saves()));
  // how far a game is: rooms won, and at the same number (0 after a reset of the tower) the levels
  const far = s => { let won = 0, at = 0; try { won = Object.values(JSON.parse(s['remix-state']).wins).reduce((a, b) => a + b, 0) } catch (e) {} for (const k in s) if (/^game-.*level$/.test(k)) at += +s[k] || 0; return won * 1e6 + at };
  try {
    const to = NEW[location.origin];
    if (to) {
      if (self !== top) return;
      const there = fetch(to + '/games.json', {mode: 'no-cors', cache: 'no-store'}); // offline, or the new address is out of reach: the game goes on here
      if (APP) self.movedTo = there.then(() => () => to + '/' + link(), () => null); else there.then(() => location.replace(to + '/' + (localStorage['remix-state'] ? link() : '')), () => {});
    } else if (location.hash.startsWith('#move=')) {
      const s = JSON.parse(decodeURIComponent(location.hash.slice(6))), keep = IOS && !APP; if (!keep) history.replaceState(null, '', location.pathname);
      const sent = Object.keys(NEW).some(o => document.referrer.startsWith(o + '/')), mine = far(localStorage), reset = localStorage['remix-restarted'];
      // never over a game that is further, or whose tower was reset here; and if the link didn't come from an old address, only into an empty game
      if (far(s) > mine && (!reset || reset === s['remix-restarted']) && (sent || !mine && !reset) && Object.values(s).every(v => typeof v === 'string' && !v.includes('<'))) {
        Object.keys(localStorage).filter(k => KEY.test(k)).forEach(k => localStorage.removeItem(k)); // no mix of two games
        for (const k in s) if (KEY.test(k)) localStorage.setItem(k, s[k]);
      }
      // An app on the Home Screen of an iPhone starts empty, with nothing but the address it was made from. So the save stays in
      // the address, always the newest one, and without the manifest Safari takes this address, not its start_url.
      if (keep) { self.movedAlong = true; addEventListener('DOMContentLoaded', () => document.querySelector('link[rel=manifest]')?.remove()); let last = ''; setInterval(() => { try { const l = link(); if (l !== last) history.replaceState(history.state, '', last = l) } catch (e) {} }, 2000) }
    }
  } catch (e) {}
})();
