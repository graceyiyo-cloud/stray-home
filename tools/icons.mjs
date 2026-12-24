// 從本機的 Lucide 套件挑出要用的圖示，寫成 src/icons.js。用法：node tools/icons.mjs <lucide/dist/esm/icons 的位置>
import fs from 'fs'; import { pathToFileURL } from 'url';
const dir = process.argv[2], use = ['x', 'pause', 'play', 'house', 'settings', 'music', 'volume-2', 'camera', 'paw-print', 'cat', 'dog', 'moon', 'sunset', 'star', 'check', 'chevron-left', 'chevron-right', 'chevron-down', 'eye', 'stethoscope', 'download', 'dices', 'pencil', 'trash-2', 'images', 'clock', 'rotate-ccw', 'log-out', 'heart', 'mail-open', 'megaphone', 'lock', 'bell', 'van', 'share-2', 'heart-handshake', 'bandage'], out = {};
for (const n of use) { const m = (await import(pathToFileURL(`${dir}/${n}.js`))).default; out[n] = m.map(([t, a]) => `<${t} ${Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`).join(''); }
const own = { // 自己畫的：同樣是 24 格、圓角線條
  can: '<ellipse cx="12" cy="8" rx="7" ry="2.6"/><path d="M5 8v9.4C5 18.8 8.1 20 12 20s7-1.2 7-2.6V8"/><path d="M8.2 14.4c1.5-1.7 4.1-1.7 5.6 0-1.5 1.7-4.1 1.7-5.6 0Z"/><path d="m13.8 14.4 2-1.5v3z"/><path d="M7 5.2C8.3 3.6 13 2.6 16.6 3.6"/>',
  wand: '<path d="M4 21 13.5 4.5"/><path d="M13.5 4.5c3.6-.6 5.3 2.6 4.6 7.5"/><path d="M18.1 12c-1.9 1-2.9 3-2.5 5.6 1.2-.2 2-.8 2.5-1.6.5.8 1.3 1.4 2.5 1.6.4-2.600-.6-4.600-2.500-5.600Z"/>',
  ball: '<circle cx="12" cy="12" r="9"/><path d="M5.7 5.6c3.300 3.500 3.300 9.300 0 12.800"/><path d="M18.300 5.600c-3.300 3.500-3.300 9.300 0 12.800"/>',
  cage: '<path d="M3 9.500h13.500V20H3z"/><path d="M6.400 9.500V20M9.800 9.500V20M13.200 9.500V20"/><path d="M16.500 9.500V3.500H21v6h-4.500M18.750 3.500v6M16.500 20H21"/>',
  net: '<circle cx="9.300" cy="9.300" r="6.300"/><path d="m13.900 13.900 6.600 6.600"/><path d="M5.200 7 11 14.500M8 3.900l6.600 8M4 11.500l7.500-7.800M7.700 14.700l7-7.300"/>',
  duck: '<circle cx="15" cy="6.500" r="2.500"/><path d="M13 10.500c-2.600.300-5 2.100-5.600 5L11 18v3"/><path d="M13 10.500 14.500 15l3.500 1"/><path d="M7.400 15.500 4 17.500V21"/>',
  stand: '<circle cx="12" cy="4.500" r="2.500"/><path d="M12 9v6M12 15l-2.500 6M12 15l2.500 6M8 12l4-2.500 4 2.500"/>',
};
for (const k in own) out[k] = own[k].replace(/(\.\d*?[1-9])0+(?=\D)/g, '$1').replace(/\.0+(?=\D)/g, '');
fs.writeFileSync('src/icons.js', `// 圖示：Lucide（ISC 授權）加上幾個自己畫的。由 tools/icons.mjs 產生\nconst P = ${JSON.stringify(out, null, 1)};\nexport const icon = (n, s = 22, w = 1.8) => \`<svg viewBox="0 0 24 24" width="\${s}" height="\${s}" fill="none" stroke="currentColor" stroke-width="\${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">\${P[n]}</svg>\`;\n`);
