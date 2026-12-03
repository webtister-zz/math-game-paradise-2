/* 一致性校验:
   1) queueSteps() 真正出题时会说的每一句话,都必须能被 voiceDynamic() 枚举到
      —— 这两处是一对模板,改了一边忘了另一边,孩子就会遇到"这题没声音"。
      这里拿几千个随机种子把 5 个小关全跑一遍,逐句比对。
   2) 顺带把逻辑也查了:答案是合法格子、参照方块不占答案格、小关 5 只留 3 格。
   用法:node check.js   (退出码非 0 表示有问题) */
const fs = require('fs'), path = require('path');
const HTML = fs.readFileSync(path.join(__dirname, '..', '游戏', 'index.html'), 'utf8');

function slice(a, b) {
  const i = HTML.indexOf(a), j = HTML.indexOf(b, i);
  if (i < 0 || j < 0) throw new Error('标记没找到: ' + a);
  return HTML.slice(i, j + b.length);
}
function sliceFn(name) {
  const a = HTML.indexOf('function ' + name + '(');
  let i = HTML.indexOf('{', a), depth = 0;
  for (; i < HTML.length; i++) {
    if (HTML[i] === '{') depth++;
    else if (HTML[i] === '}' && --depth === 0) return HTML.slice(a, i + 1);
  }
  throw new Error('花括号不配对: ' + name);
}
const src = slice('const QCOLORS = [', 'const QPALETTE = [QCOLORS[0], QCOLORS[2], QCOLORS[3], QCOLORS[4]];')
          + '\n' + sliceFn('queueSteps') + '\n' + sliceFn('voiceDynamic');
const mod = { exports: {} };
new Function('module', 'exports', src + '\nmodule.exports = { queueSteps, voiceDynamic, QPALETTE, QN };')(mod, mod.exports);
const { queueSteps, voiceDynamic, QPALETTE, QN } = mod.exports;

const known = new Set(voiceDynamic());
const ri = rnd => n => Math.floor(rnd() * n);
function mkrnd(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

let said = 0, missing = new Set(), bad = [];
const shuffle = (a, r) => a.slice().sort(() => r() - .5);

for (let seed = 1; seed <= 4000; seed++) {
  const rnd = mkrnd(seed);
  const steps = queueSteps(rnd, shuffle(QPALETTE, rnd));
  steps.forEach((st, si) => {
    if (st.qs.length !== 4) bad.push(`小关${si + 1} 题数不是 4`);
    st.qs.forEach(q => {
      said++;
      if (!known.has(q.t)) missing.add(q.t);
      const pads = q.dropped ? 3 : 4;
      if (!(q.at >= 0 && q.at < 4)) bad.push(`小关${si + 1} 答案格越界: ${q.at}`);
      if (q.dropped && q.at === 0) bad.push(`小关${si + 1} 答案落在被拿走的那格`);
      (q.refs || []).forEach(r => {
        if (r.c.n === q.c.n) bad.push(`小关${si + 1} 参照方块和答案同色`);
        if (r.at === q.at) bad.push(`小关${si + 1} 参照方块占了答案格`);
      });
      // 参照方块必须落在真实存在的格子上
      (q.refs || []).forEach(r => { if (!(r.at >= 0 && r.at < (q.dropped ? 3 : 4))) bad.push(`参照格越界 ${r.at}`); });
    });
  });
}

console.log(`跑了 4000 组随机出题,共 ${said} 道题`);
console.log(`枚举表里共 ${known.size} 句`);
if (missing.size) {
  console.log(`\n✗ 有 ${missing.size} 句出题时会说、但枚举表里没有(会导致没声音):`);
  [...missing].slice(0, 10).forEach(t => console.log('   ', t));
} else {
  console.log('✓ 出题说出的每一句都在枚举表里');
}
const uniqBad = [...new Set(bad)];
if (uniqBad.length) { console.log(`\n✗ 逻辑问题 ${uniqBad.length} 类:`); uniqBad.slice(0, 10).forEach(t => console.log('   ', t)); }
else console.log('✓ 答案格 / 参照方块 / 格子数 都合法');
process.exit(missing.size || uniqBad.length ? 1 : 0);
