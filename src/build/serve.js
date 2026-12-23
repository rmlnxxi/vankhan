#!/usr/bin/env node
/* serve.js – Dev server: build, phục vụ dist/ với URL sạch, tự build lại khi sửa content/ hoặc src/.
   Xem trước PC + mobile cùng lúc: http://localhost:8080/__preview/ */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '../..');
const DIST = path.join(ROOT, 'dist');
const PORT = +process.env.PORT || 8080;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.ico': 'image/x-icon' };

function build() {
  try { process.stdout.write(execFileSync(process.execPath, [path.join(__dirname, 'build.js')], { env: Object.assign({}, process.env, { SITE_URL: process.env.SITE_URL || 'https://vankhan.org' }) })); }
  catch (e) { console.error(String(e.stdout || ''), String(e.stderr || e.message)); }
}
build();
let timer;
['content', 'src', 'static'].forEach((d) => fs.watch(path.join(ROOT, d), { recursive: true }, () => { clearTimeout(timer); timer = setTimeout(build, 150); }));

const PREVIEW = `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>Xem trước PC + Mobile – Văn Khấn</title><style>
*{box-sizing:border-box;margin:0}body{font-family:system-ui,sans-serif;background:#2b2420;color:#eee;height:100vh;display:flex;flex-direction:column}
.bar{display:flex;gap:10px;align-items:center;padding:8px 14px;background:#1d1815;flex-wrap:wrap}.bar b{margin-right:auto}
.bar input,.bar button{background:#4a3a2f;color:#fff;border:1px solid #6b5544;border-radius:6px;padding:6px 10px;font:inherit}.bar input{width:280px}
.stage{flex:1;display:flex;gap:24px;padding:16px;min-height:0;justify-content:center;align-items:flex-start}
.col{display:flex;flex-direction:column;align-items:center;gap:6px}.col small{color:#c9b9a8}
.desk{overflow:hidden;border-radius:8px;box-shadow:0 10px 40px rgba(0,0,0,.5);background:#fff}.desk iframe{width:1440px;height:900px;border:0;transform-origin:0 0;display:block}
.phone{width:414px;height:868px;border-radius:44px;background:#111;padding:12px;box-shadow:0 10px 40px rgba(0,0,0,.6);transform-origin:top center}
.phone iframe{width:390px;height:844px;border:0;border-radius:32px;background:#fff;display:block}
</style></head><body><div class="bar"><b>Văn Khấn · Xem trước PC + Mobile</b><input id="u" value="/" aria-label="Đường dẫn"><button id="go">Mở</button><button id="r">↻ Tải lại</button></div>
<div class="stage"><div class="col"><small>PC · 1440px</small><div class="desk" id="dk"><iframe id="d" src="/"></iframe></div></div><div class="col"><small>Mobile · 390px</small><div id="pw"><div class="phone" id="ph"><iframe id="m" src="/"></iframe></div></div></div></div>
<script>var d=document.getElementById('d'),m=document.getElementById('m');
function fit(){var st=document.querySelector('.stage'),h=st.clientHeight-30,ps=Math.min(1,h/868),ph=document.getElementById('ph');ph.style.transform='scale('+ps+')';document.getElementById('pw').style.height=868*ps+'px';document.getElementById('pw').style.width=414*ps+'px';var s=Math.min((st.clientWidth-414*ps-70)/1440,h/900);d.style.transform='scale('+s+')';var k=document.getElementById('dk');k.style.width=1440*s+'px';k.style.height=900*s+'px'}
addEventListener('resize',fit);fit();
document.getElementById('go').onclick=function(){var u=document.getElementById('u').value;d.src=u;m.src=u};
document.getElementById('r').onclick=function(){d.contentWindow.location.reload();m.contentWindow.location.reload()};
d.addEventListener('load',function(){try{document.getElementById('u').value=d.contentWindow.location.pathname+d.contentWindow.location.hash}catch(e){}});
</script></body></html>`;

http.createServer((req, res) => {
  let url;
  try { url = decodeURIComponent(req.url.split('?')[0]); } catch (e) { res.writeHead(400); return res.end('Bad request'); }
  if (url === '/__preview/' || url === '/__preview') { res.writeHead(200, { 'Content-Type': TYPES['.html'] }); return res.end(PREVIEW); }
  let file = path.join(DIST, url);
  if (!file.startsWith(DIST)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    if (!url.endsWith('/')) { res.writeHead(301, { Location: url + '/' }); return res.end(); }
    file = path.join(file, 'index.html');
  }
  if (!fs.existsSync(file)) { res.writeHead(404, { 'Content-Type': TYPES['.html'] }); return res.end(fs.readFileSync(path.join(DIST, '404.html'))); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log('→ http://localhost:' + PORT + '/   ·   Xem trước PC + mobile: http://localhost:' + PORT + '/__preview/'));
