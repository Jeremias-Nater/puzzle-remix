// small helpers for the menu
export const $ = id => document.getElementById(id);
export const isDE = /^de/i.test(navigator.language || '');
export const say = x => isDE ? x.de : x.en; // texts are {en, de}
if (isDE) document.documentElement.lang = 'de';
export const load = (k, d) => { try { return localStorage.getItem('remix-' + k) ?? d } catch (e) { return d } };
export const save = (k, v) => { try { v === null ? localStorage.removeItem('remix-' + k) : localStorage.setItem('remix-' + k, v) } catch (e) {} };
