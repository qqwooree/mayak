// node build.js -> index.html (один файл, работает офлайн)
const fs = require('fs'), path = require('path');
const S = f => fs.readFileSync(path.join(__dirname, 'src', f));
const b64 = f => S(f).toString('base64');
const fonts = `@font-face{font-family:'Pixelify Sans';font-weight:400 700;font-display:block;src:url(data:font/woff2;base64,${b64('cyr.woff2')}) format('woff2');unicode-range:U+0301,U+0400-0419,U+041B-045F,U+0490-0491,U+04B0-04B1,U+2116}
@font-face{font-family:'Pixelify Sans';font-weight:400 700;font-display:block;src:url(data:font/woff2;base64,${b64('lat.woff2')}) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}`;
const js = ['audio.js', 'gfx.js', 'scenes.js', 'fear.js', 'engine.js', 'story.js'].map(f => `// ---- ${f} ----\n` + S(f).toString()).join('\n');
const HEAD = `<title>МАЯК</title>
<meta name="description" content="Сорок километров до света. Пиксельная хоррор-история на 20 минут. Лучше в наушниках.">
<meta name="robots" content="noindex,nofollow">
<meta property="og:title" content="МАЯК"><meta property="og:description" content="Сорок километров до света. Лучше в наушниках.">
<meta name="apple-mobile-web-app-title" content="МАЯК"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="icon" href="icon.png"><link rel="apple-touch-icon" href="icon.png"><link rel="manifest" href="manifest.json">`;
let html = S('shell.html').toString();
html = html.replace('/*FONTS*/', () => fonts).replace('/*CSS*/', () => S('style.css').toString()).replace('/*JS*/', () => '"use strict";\n' + js.replace(/<\/script/gi, '<\\/script'));
html = html.replace(/<meta name="claude:search"[^>]*>\n?/, '').replace(/<title>[^<]*<\/title>/, () => HEAD);
fs.writeFileSync(path.join(__dirname, 'index.html'), html);
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
