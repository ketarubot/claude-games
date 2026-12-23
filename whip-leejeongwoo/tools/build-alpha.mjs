#!/usr/bin/env node
/* 알파 테스트용 업로드 폴더(alpha-build/)를 만든다. 게임에 필요한 파일만 넣고 확인용 ?dev를 뺀다.
   node tools/build-alpha.mjs */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.join(root, 'alpha-build');
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('바꿀 곳을 찾지 못했어요: ' + a); return s.replace(a, () => b); };
const read = f => fs.readFileSync(path.join(root, f), 'utf8'), write = (f, s) => fs.writeFileSync(path.join(out, f), s);
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out);
fs.cpSync(path.join(root, 'js'), path.join(out, 'js'), { recursive: true, filter: f => !path.basename(f).startsWith('.') });
fs.copyFileSync(path.join(root, 'style.css'), path.join(out, 'style.css')); fs.copyFileSync(path.join(root, '../favicon.svg'), path.join(out, 'favicon.svg'));
write('index.html', swap(swap(read('index.html'), 'href="/favicon.svg"', 'href="favicon.svg"'), '<title>', '<meta name="robots" content="noindex, nofollow">\n<title>'));
let m = read('js/main.js'); const at = m.indexOf("if (query.has('dev')) window.WJ"); if (at < 0) throw new Error('window.WJ를 찾지 못했어요');
m = m.slice(0, at) + m.slice(m.indexOf('\n', at) + 1 || m.length);
m = swap(m, "if (!query.has('dev') || query.has('cloud')) {", '{'); m = swap(m, 'const query = new URLSearchParams(location.search);\n', ''); write('js/main.js', m);
/* Cloudflare Pages 응답 헤더: 새로 올리면 바로 바뀌고, 검색에 나오지 않고, 다른 사이트에 끼워 넣지 못한다 */
write('_headers', '/*\n  Cache-Control: no-cache\n  X-Robots-Tag: noindex, nofollow\n  X-Frame-Options: DENY\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n');
const files = fs.readdirSync(out, { recursive: true }).filter(f => fs.statSync(path.join(out, f)).isFile());
for (const f of files) if (/window\.WJ|service_role|sb_secret/.test(fs.readFileSync(path.join(out, f), 'utf8'))) throw new Error('들어가면 안 되는 내용: ' + f);
/* 접근 제한을 걸기 전에 먼저 올리는 빈 페이지 */
const first = path.join(root, 'alpha-first'); fs.rmSync(first, { recursive: true, force: true }); fs.mkdirSync(first);
fs.writeFileSync(path.join(first, 'index.html'), '<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>준비 중</title><p>준비 중이에요.</p>\n');
console.log(`${out}\n파일 ${files.length}개, ${Math.round(files.reduce((a, f) => a + fs.statSync(path.join(out, f)).size, 0) / 1024)}KB`);
