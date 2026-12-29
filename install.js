// Install as an app on phones and tablets; the steps are the same as in Swellrider and Snake Escape.
// Android browsers hand over their own install dialog (beforeinstallprompt), Chrome only after a tap and about 30 s on
// the page; it may only open from a tap. iOS has no such call, and neither has Firefox: there the card shows the steps.
import {$, isDE, load, save} from './base.js';
const DE = {
  'Install app': 'App installieren', 'Get the app': 'Hol dir die App', 'Free, full screen and always on your Home Screen.': 'Gratis, im Vollbild und immer auf deinem Home-Bildschirm.',
  'The app starts fresh: your coins and levels stay in the browser.': 'Die App fängt neu an: Deine Münzen und Level bleiben im Browser.', 'Just full screen for now': 'Erstmal nur Vollbild', 'Not now': 'Nicht jetzt', 'Got it': 'Verstanden', "Don't show again": 'Nicht mehr anzeigen',
  'Tap the menu': 'Tippe auf das Menü', 'Tap Share': 'Tippe auf Teilen', 'It may be in the browser menu': 'Eventuell im Browser-Menü', 'Tap “Add to Home Screen”': 'Tippe auf „Zum Home-Bildschirm“', 'Scroll down to find it, then tap “Add”': 'Scroll nach unten, dann „Hinzufügen“',
  'Tap “Install app”': 'Tippe auf „App installieren“', 'Or “Add to Home screen”': 'Oder „Zum Startbildschirm hinzufügen“', 'Open this page in Safari': 'Öffne diese Seite in Safari', 'Open this page in Chrome': 'Öffne diese Seite in Chrome',
  'Apps can’t be installed from in here': 'Von hier aus geht die Installation nicht', 'Open Puzzle Remix from your Home Screen': 'Öffne Puzzle Remix vom Home-Bildschirm',
};
const t = s => isDE && DE[s] || s, ua = navigator.userAgent;
const IOS = /iPhone|iPad|iPod/.test(ua) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, ANDROID = /Android/i.test(ua);
const APP = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
const S = p => `<svg class="i" viewBox="0 0 24 24">${p}</svg>`;
const DOTS = S('<path stroke-width="3.600" d="M5 12h.01M12 12h.01M19 12h.01"/>'), VDOTS = S('<path stroke-width="3.600" d="M12 5v.01M12 12v.01M12 19v.01"/>'), SHARE = S('<path d="M12 15V3M8 7l4-4 4 4M8 10H6a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-2"/>'),
  ADD = S('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.500v7M8.500 12h7"/>'), GET = S('<path d="M12 4v10M8 10.500l4 4 4-4M5 19h14"/>'), WEB = S('<circle cx="12" cy="12" r="8.500"/><path d="M15.500 8.500l-2 5-5 2 2-5z"/>'), PIC = '<img src="icon-192.png" alt="">';
function steps() { // [icon, what to do, small note]
  const open = [PIC, 'Open Puzzle Remix from your Home Screen'];
  if (/FBAN|FBAV|Instagram|; wv\)/.test(ua) || IOS && !/Safari\//.test(ua)) return [[WEB, IOS ? 'Open this page in Safari' : 'Open this page in Chrome', 'Apps can’t be installed from in here']]; // inside another app
  if (!IOS) return [[VDOTS, 'Tap the menu'], [GET, 'Tap “Install app”', 'Or “Add to Home screen”'], open];
  // Safari on iPhone keeps Share behind its ••• button since iOS 26 (the version is in "Version/26", the OS number is frozen)
  const v = +(ua.match(/Version\/(\d+)/) || [])[1] || 0;
  return [...(v >= 26 && /iPhone|iPod/.test(ua) ? [[DOTS, 'Tap the menu']] : []), [SHARE, 'Tap Share', v ? '' : 'It may be in the browser menu'], [ADD, 'Tap “Add to Home Screen”', 'Scroll down to find it, then tap “Add”'], open];
}
export function setupInstall(played) {
  let installed = load('installed', '') === '1', event = null, seen = false;
  const can = () => (IOS || ANDROID) && !APP && !installed && self === top; // not while shown inside another page
  const box = $('install'), btn = (id, text, go) => `<button id="${id}"${go ? ' class="go"' : ''}>${t(text)}</button>`;
  const hide = () => box.hidden = true, refresh = () => $('b-inst').hidden = !can();
  function show() {
    box.innerHTML = `<div class="card"><div class="app">${PIC}<div><h2>${t('Get the app')}</h2><p>${t('Free, full screen and always on your Home Screen.')}</p></div></div>
      ${event ? '' : `<ol>${steps().map(([i, x, n]) => `<li><i>${i}</i><div>${t(x)}${n ? `<small>${t(n)}</small>` : ''}</div></li>`).join('')}</ol>`}
      ${IOS && played() && !self.movedAlong ? `<p>${t('The app starts fresh: your coins and levels stay in the browser.')}</p>` : ''}
      ${event ? btn('inst-go', 'Install app', true) + btn('inst-later', 'Not now') : btn('inst-later', 'Got it', true)}${!event && ANDROID && document.fullscreenEnabled && !document.fullscreenElement ? btn('inst-fs', 'Just full screen for now') : ''}${btn('inst-never', "Don't show again")}</div>`;
    box.hidden = false; $('inst-later').onclick = hide; $('inst-never').onclick = () => { save('inst-hint', '0'); hide() };
    if (event) $('inst-go').onclick = () => { const e = event; event = null; hide(); e.prompt().catch(() => {}) }; // the event works only once
    if ($('inst-fs')) $('inst-fs').onclick = () => { hide(); document.documentElement.requestFullscreen().catch(() => {}) };
  }
  function offer() { // on its own only over the menu, once per visit, after the first finished level, and not again for three days
    if (seen || !can() || load('inst-hint', '') === '0' || Date.now() - load('inst-last', 0) < 3 * 864e5 || $('home').hidden || !played() || !event && ANDROID && 'onbeforeinstallprompt' in window) return;
    seen = true; save('inst-last', Date.now()); show();
  }
  addEventListener('beforeinstallprompt', e => { if (!ANDROID) return; e.preventDefault(); event = e; if (installed) { installed = false; save('installed', null) } refresh(); if (!box.hidden) show() });
  addEventListener('appinstalled', () => { installed = true; event = null; save('installed', '1'); hide(); refresh() });
  $('b-inst').innerHTML = GET; $('b-inst').ariaLabel = t('Install app'); $('b-inst').onclick = show; refresh(); return {offer};
}
