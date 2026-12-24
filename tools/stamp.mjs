// 打包後依內容產生版本號，寫進 index.html 的網址和 sw.js 的快取名稱，瀏覽器才不會繼續用留著的舊檔案
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
const at = (f) => new URL(`../${f}`, import.meta.url), read = (f) => readFileSync(at(f), 'utf8').replace(/\r\n/g, '\n');
const page = (v) => read('index.html').replace(/"(style\.css|app\.js)(\?v=\w+)?"/g, `"$1${v}"`), sw = (v) => read('sw.js').replace(/'stray-home-\w+'/, `'stray-home-${v}'`);
export const version = () => createHash('sha256').update([page(''), sw('x'), ...['app.js', 'style.css', 'manifest.webmanifest', 'icon.svg'].map(read)].join('\n')).digest('hex').slice(0, 8);
export const stamped = () => { const v = version(); return read('index.html') === page(`?v=${v}`) && read('sw.js') === sw(v); };
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const v = version(); for (const [f, t] of [['index.html', page(`?v=${v}`)], ['sw.js', sw(v)]]) if (t !== read(f)) writeFileSync(at(f), t); console.log(`版本 ${v}`);
}
