// The game moved from jeremias-nater.github.io to puzzle-remix.nater-web.ch. Browsers save per address, so the old one
// hands coins and levels over in the link. An installed old app stays where it is: it could not take its saves along.
if (location.protocol === 'http:' && location.hostname.endsWith('.nater-web.ch')) location.replace('https:' + location.href.slice(5)); // saves and offline play belong to the https address
(() => {
  const OLD = 'https://jeremias-nater.github.io', NEW = 'https://puzzle-remix.nater-web.ch', KEY = /^(remix-(?!inst)|game-)/;
  const won = s => { try { return Object.values(JSON.parse(s['remix-state']).wins).reduce((a, b) => a + b, 0) } catch (e) { return 0 } };
  try {
    if (location.origin === OLD) {
      if (self !== top || navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches) return;
      const s = Object.fromEntries(Object.entries(localStorage).filter(([k]) => KEY.test(k)));
      location.replace(NEW + '/#move=' + encodeURIComponent(JSON.stringify(s)));
    } else if (location.hash.startsWith('#move=')) {
      const s = JSON.parse(decodeURIComponent(location.hash.slice(6))); history.replaceState(null, '', location.pathname);
      if (document.referrer !== OLD + '/' || localStorage['remix-restarted'] || won(s) <= won(localStorage)) return; // never over a game that is further, or whose tower was reset
      Object.keys(localStorage).filter(k => KEY.test(k)).forEach(k => localStorage.removeItem(k)); // no mix of two games
      for (const k in s) if (KEY.test(k)) localStorage.setItem(k, s[k]);
    }
  } catch (e) {}
})();
