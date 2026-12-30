// stands in for node:fs: files come from the server
export const readFileSync = u => { const x = new XMLHttpRequest(); x.open('GET', u, false); x.send(); if (x.status >= 400) throw Error('no ' + u); return x.responseText };
export const existsSync = () => true, readdirSync = () => [], writeFileSync = () => {}, mkdirSync = () => {}; export default {readFileSync, existsSync, readdirSync, writeFileSync, mkdirSync};
