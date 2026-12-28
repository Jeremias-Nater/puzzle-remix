// small helpers for the menu
export const $ = id => document.getElementById(id);
// German or English, as in Swellrider: the first of the browser's languages that there is (every German is the same one, also
// Swiss German), else English. ?lang=de or ?lang=en forces one, for the games too
export const isDE = (() => {
  const forced = new URLSearchParams(location.search).get('lang'); if (forced === 'de' || forced === 'en') return forced === 'de';
  for (const l of navigator.languages?.length ? navigator.languages : [navigator.language || '']) { const b = l.toLowerCase().split(/[-_]/)[0]; if (b === 'de' || b === 'gsw') return true; if (b === 'en') return false }
  return false;
})();
export const say = x => isDE ? x.de ?? x.en : x.en; // texts are {en, de}
document.documentElement.lang = isDE ? 'de' : 'en';
export const load = (k, d) => { try { return localStorage.getItem('remix-' + k) ?? d } catch (e) { return d } };
export const save = (k, v) => { try { v === null ? localStorage.removeItem('remix-' + k) : localStorage.setItem('remix-' + k, v) } catch (e) {} };
