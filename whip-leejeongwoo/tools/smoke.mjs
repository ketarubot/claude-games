#!/usr/bin/env node
/* 헤드리스 Chrome으로 게임을 열어 콘솔 오류를 확인하고 스크린샷을 찍는다. 설치할 패키지는 없다.
   node tools/smoke.mjs [--size=1280x800] [--mobile] [--root=폴더] [--path=/whip-leejeongwoo/?dev] [--eval='JS'] [--wait=ms] [--shot=파일] [--slow=배수] [--init=먼저 실행할 JS 파일] [--sleep=ms] [--chrome=크롬 옵션]
   --eval, --shot, --sleep은 여러 번 쓸 수 있고 적은 순서대로 실행한다. 찍고 싶은 시점에 --shot을 끼워 넣는다. --slow=6은 CPU를 6배 늦춘다. 결과가 있으면 출력한다. CHROME 환경 변수로 실행 파일을 바꿀 수 있다. */
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const args = process.argv.slice(2), opt = (k, d) => (args.find(a => a.startsWith(`--${k}=`)) || `=${d}`).split('=').slice(1).join('=');
const mobile = args.includes('--mobile'), [W, H] = opt('size', mobile ? '375x812' : '1280x800').split('x').map(Number);
const root = path.resolve(opt('root', '') || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };
const srv = http.createServer((q, r) => {
  let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root)) return r.writeHead(403).end();
  if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, b) => e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(b));
});
await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'whip-smoke-'));
const chrome = spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new', '--autoplay-policy=no-user-gesture-required', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--mute-audio', '--hide-scrollbars', '--enable-unsafe-swiftshader', ...process.argv.filter(a => a.startsWith('--chrome=')).map(a => a.slice(9)), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
let code = 0; const errors = [], sleep = ms => new Promise(r => setTimeout(r, ms));
try {
  const port = await new Promise((ok, no) => { let s = ''; chrome.stderr.on('data', d => { s += d; const m = s.match(/127\.0\.0\.1:(\d+)/); if (m) ok(m[1]); }); chrome.on('exit', () => no(new Error('Chrome이 꺼졌어요'))); setTimeout(() => no(new Error('Chrome 시작 시간 초과')), 15000); });
  const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page');
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(ok => ws.onopen = ok);
  let id = 0; const wait = new Map();
  ws.onmessage = e => {
    const m = JSON.parse(e.data); if (m.id) return wait.get(m.id)?.(m);
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' '));
    if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) errors.push(m.params.response.status + ' ' + m.params.response.url);
  };
  const send = (method, params = {}) => new Promise(ok => { wait.set(++id, ok); ws.send(JSON.stringify({ id, method, params })); });
  await send('Runtime.enable'); await send('Network.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: mobile ? 2 : 1, mobile });
  if (+opt('slow', 1) > 1) await send('Emulation.setCPUThrottlingRate', { rate: +opt('slow', 1) });
  if (mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  if (opt('init', '')) await send('Page.addScriptToEvaluateOnNewDocument', { source: fs.readFileSync(opt('init', ''), 'utf8') });
  await send('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}${opt('path', '/whip-leejeongwoo/?dev')}` });
  await sleep(+opt('wait', 2500));
  const snap = async f => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(f, Buffer.from(r.result.data, 'base64')); };
  for (const a of args) {                                    // --eval과 --shot은 적은 순서대로 실행한다
    if (a.startsWith('--shot=')) { await snap(a.slice(7)); continue; } if (a.startsWith('--sleep=')) { await sleep(+a.slice(8)); continue; } if (!a.startsWith('--eval=')) continue;
    const r = await send('Runtime.evaluate', { expression: `(async()=>{${a.slice(7)}})()`, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) errors.push('eval: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
    else if (r.result.result.value !== undefined) console.log(r.result.result.value);
  }
} catch (e) { errors.push(e.message); }
chrome.kill(); srv.close(); await sleep(300); try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 }); } catch (_) { /* 임시 폴더가 남아도 결과에는 영향이 없다 */ }
if (errors.length) { console.log('오류 ' + errors.length + '개'); errors.slice(0, 10).forEach(e => console.log(' - ' + e)); code = 1; } else console.log('콘솔 오류 0');
process.exit(code);
