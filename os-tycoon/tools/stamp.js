#!/usr/bin/env node
/* 운영체제 타이쿤 빌드 스탬프
   js/*.js · style.css · index.html(스탬프 줄 제외) 내용으로 해시를 만들어
   version.json 과 index.html 의 ?v= / OS_BUILD 를 갱신한다. (pre-commit 훅이 자동 실행) */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..');
const htmlPath = path.join(root, 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

const strip = function (s) {
  return s.replace(/\?v=[0-9a-f]+/g, '').replace(/<script>window\.OS_BUILD='[0-9a-f]*'<\/script>\n?/, '');
};
const files = fs.readdirSync(path.join(root, 'js')).filter(function (f) { return /\.js$/.test(f); }).sort().map(function (f) { return 'js/' + f; });
files.push('style.css');
const h = crypto.createHash('sha1');
files.forEach(function (f) { h.update(f + '\0').update(fs.readFileSync(path.join(root, f))).update('\0'); });
h.update('index.html\0').update(strip(html));
const v = h.digest('hex').slice(0, 8);

html = strip(html)
  .replace(/(<script src="js\/[\w.-]+\.js)(")/g, '$1?v=' + v + '$2')
  .replace(/(<link rel="stylesheet" href="style\.css)(")/, '$1?v=' + v + '$2')
  .replace(/(<script src="js\/balance\.js)/, "<script>window.OS_BUILD='" + v + "'</script>\n$1");
fs.writeFileSync(htmlPath, html);
fs.writeFileSync(path.join(root, 'version.json'), JSON.stringify({ v: v }) + '\n');
console.log('os-tycoon build ' + v);
