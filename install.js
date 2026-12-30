// Install as an app on phones and tablets; the steps are the same as in Swellrider and Snake Escape.
// Android browsers hand over their own install dialog (beforeinstallprompt), Chrome only after a tap and about 30 s on
// the page; it may only open from a tap. iOS has no such call, and neither has Firefox: there the card shows the steps.
import {$, isDE, load, save} from './base.js';
const DE = {
  'Install app': 'App installieren', 'Get the app': 'Hol dir die App', 'Free, full screen and always on your Home Screen.': 'Gratis, im Vollbild und immer auf deinem Home-Bildschirm.',
  'The app starts fresh: your coins and levels stay in the browser.': 'Die App fängt neu an: Deine Münzen und Level bleiben im Browser.', 'Just full screen for now': 'Erstmal nur Vollbild', 'Not now': 'Nicht jetzt', 'Got it': 'Verstanden', "Don't show again": 'Nicht mehr anzeigen',
  'Tap the menu': 'Tippe auf das Menü', 'Tap Share': 'Tippe auf Teilen', 'It may be in the browser menu': 'Eventuell im Browser-Menü', 'On the right of the address bar': 'Rechts in der Adressleiste',
  'No Share button in sight? First tap the three lines beside the address': 'Teilen nicht zu sehen? Erst auf die drei Striche neben der Adresse tippen', 'No Share button in sight? First tap the three dots beside the address': 'Teilen nicht zu sehen? Erst auf die drei Punkte neben der Adresse tippen',
  'Tap “View More”': 'Tippe auf „Mehr anzeigen“', 'If “Add to Home Screen” isn’t there yet': 'Falls „Zum Home-Bildschirm“ noch nicht da ist', 'Tap “Add”': 'Tippe auf „Hinzufügen“', 'Leave “Open as Web App” switched on': '„Als Web-App öffnen“ eingeschaltet lassen',
  'Tap the menu of this app': 'Tippe auf das Menü dieser App', 'Mostly ••• at the top right': 'Meistens ••• oben rechts', 'Tap “Open in browser”': 'Tippe auf „Im Browser öffnen“', 'The name differs from app to app': 'Der Name ist je nach App etwas anders', 'No such menu? Copy the link and paste it into Safari.': 'Kein solches Menü? Kopiere den Link und füge ihn in Safari ein.', 'Copy link': 'Link kopieren', 'Copied': 'Kopiert',
  'Tap “Add to Home Screen”': 'Tippe auf „Zum Home-Bildschirm“', 'Scroll down to find it, then tap “Add”': 'Scroll nach unten, dann „Hinzufügen“',
  'Tap “Install app”': 'Tippe auf „App installieren“', 'Or “Add to Home screen”': 'Oder „Zum Startbildschirm hinzufügen“', 'Open this page in Chrome': 'Öffne diese Seite in Chrome',
  'Apps can’t be installed from in here': 'Von hier aus geht die Installation nicht', 'Open Puzzle Tower from your Home Screen': 'Öffne Puzzle Tower vom Home-Bildschirm',
};
const t = s => isDE && DE[s] || s, ua = navigator.userAgent;
const IOS = /iPhone|iPad|iPod/.test(ua) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, ANDROID = /Android/i.test(ua);
const APP = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
const S = p => `<svg class="i" viewBox="0 0 24 24">${p}</svg>`;
const INAPP = /FBAN|FBAV|Instagram|; wv\)/.test(ua) || IOS && !/Safari\//.test(ua); // shown inside another app, where nothing can be installed
const LINES = S('<path d="M5 8h14M5 12h14M5 16h9"/>'), DOWN = S('<path d="M6 9.500l6 6 6-6"/>'), OK = S('<path d="M5 12.500l4.500 4.500L19 7.500"/>'), DOTS = S('<path stroke-width="3.600" d="M5 12h.01M12 12h.01M19 12h.01"/>'), VDOTS = S('<path stroke-width="3.600" d="M12 5v.01M12 12v.01M12 19v.01"/>'), SHARE = S('<path d="M12 15V3M8 7l4-4 4 4M8 10H6a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-2"/>'),
  ADD = S('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.500v7M8.500 12h7"/>'), GET = S('<path d="M12 4v10M8 10.500l4 4 4-4M5 19h14"/>'), WEB = S('<circle cx="12" cy="12" r="8.500"/><path d="M15.500 8.500l-2 5-5 2 2-5z"/>'), PIC = '<img src="icon-192.png" alt="">';
// Safari's address bar with the button to look for: three lines on the left since iOS 27, three dots on the right in iOS 26
const bar = v => `<span class="sbar">${v >= 27 ? `<b>${LINES}</b>` : ''}<span>puzzle-tower.app</span>${v >= 27 ? '' : `<b>${DOTS}</b>`}</span>`;
function steps() { // [icon, what to do, small note, picture]
  const open = [PIC, 'Open Puzzle Tower from your Home Screen'];
  if (INAPP) return IOS ? [[DOTS, 'Tap the menu of this app', 'Mostly ••• at the top right'], [WEB, 'Tap “Open in browser”', 'The name differs from app to app']] : [[WEB, 'Open this page in Chrome', 'Apps can’t be installed from in here']];
  if (!IOS) return [[VDOTS, 'Tap the menu'], [GET, 'Tap “Install app”', 'Or “Add to Home screen”'], open];
  // Safari shows Share at once or hides it behind a button beside the address, as the player set it under Settings, Tabs; a page can't
  // see which. The version is in "Version/27" (the OS number is frozen). Chrome has it in the address bar, other browsers have no "Version"
  const v = +(ua.match(/Version\/(\d+)/) || [])[1] || 0, share = [SHARE, 'Tap Share'], add = 'Tap “Add to Home Screen”';
  if (v && v < 26) return [share, [ADD, add, 'Scroll down to find it, then tap “Add”'], open];
  if (!v) share.push(/CriOS/.test(ua) ? 'On the right of the address bar' : 'It may be in the browser menu');
  else if (/iPhone|iPod/.test(ua)) share.push(`No Share button in sight? First tap the three ${v >= 27 ? 'lines' : 'dots'} beside the address`, bar(v));
  return [share, [DOWN, 'Tap “View More”', 'If “Add to Home Screen” isn’t there yet'], [ADD, add], [OK, 'Tap “Add”', 'Leave “Open as Web App” switched on']];
}
export function setupInstall(played) {
  let installed = load('installed', '') === '1', event = null, seen = false;
  const can = () => (IOS || ANDROID) && !APP && !installed && self === top; // not while shown inside another page
  const box = $('install'), btn = (id, text, go) => `<button id="${id}"${go ? ' class="go"' : ''}>${t(text)}</button>`;
  const hide = () => box.hidden = true, refresh = () => $('b-inst').hidden = !can();
  function show() {
    box.innerHTML = `<div class="card"><div class="app">${PIC}<div><h2>${t('Get the app')}</h2><p>${t('Free, full screen and always on your Home Screen.')}</p></div></div>
      ${event ? '' : `<ol>${steps().map(([i, x, n, pic]) => `<li><i>${i}</i><div>${t(x)}${n ? `<small>${t(n)}</small>` : ''}${pic || ''}</div></li>`).join('')}</ol>`}
      ${IOS && INAPP ? `<p>${t('No such menu? Copy the link and paste it into Safari.')}</p>${btn('inst-copy', 'Copy link', true)}` : ''}
      ${IOS && played() ? `<p>${t('The app starts fresh: your coins and levels stay in the browser.')}</p>` : ''}
      ${event ? btn('inst-go', 'Install app', true) + btn('inst-later', 'Not now') : btn('inst-later', 'Got it', !(IOS && INAPP))}${!event && ANDROID && document.fullscreenEnabled && !document.fullscreenElement ? btn('inst-fs', 'Just full screen for now') : ''}${btn('inst-never', "Don't show again")}</div>`;
    box.hidden = false; $('inst-later').onclick = hide; $('inst-never').onclick = () => { save('inst-hint', '0'); hide() };
    if (event) $('inst-go').onclick = () => { const e = event; event = null; hide(); e.prompt().catch(() => {}) }; // the event works only once
    if ($('inst-copy')) $('inst-copy').onclick = e => navigator.clipboard?.writeText(location.origin + '/').then(() => e.target.textContent = t('Copied')).catch(() => {});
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
