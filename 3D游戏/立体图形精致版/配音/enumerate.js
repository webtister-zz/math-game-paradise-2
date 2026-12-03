/* 把「页面会念出口的每一句话」从 游戏/index.html 和 游戏/课堂.html 里抽出来,输出成 JSON。
   为什么不在 Python 里再抄一遍台词?—— 抄一份就会走样。这里直接 eval 页面自己的
   数据结构和 voiceDynamic(),所以只要改了页面里的台词,重跑本脚本就同步了。
   用法:node enumerate.js > lines.json */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

/* 从 startMark 开始,找到后面第一个 { 或 [ ,按括号配对切出整块 */
function block(src, startMark) {
  const a = src.indexOf(startMark);
  if (a < 0) throw new Error('找不到标记: ' + startMark);
  const open = src.slice(a).search(/[[{]/);
  const i0 = a + open, opener = src[i0], closer = opener === '{' ? '}' : ']';
  let depth = 0;
  for (let i = i0; i < src.length; i++) {
    if (src[i] === opener) depth++;
    else if (src[i] === closer && --depth === 0) return src.slice(a, i + 1);
  }
  throw new Error('括号不配对: ' + startMark);
}
function fn(src, name) { return block(src, 'function ' + name + '('); }
/* 取一整行(给箭头函数这种一行写完的用 —— block() 找括号会被对象字面量骗到) */
function line(src, startMark) {
  const a = src.indexOf(startMark);
  if (a < 0) throw new Error('找不到标记: ' + startMark);
  return src.slice(a, src.indexOf('\n', a));
}

/* ---- 关卡页 ---- */
const GAME = read('游戏/index.html');
const gameSrc = [
  read('模型/rooms.js'),                                   // const ROOMS_DATA = ...
  block(GAME, 'const PLACED = ROOMS_DATA.placed;') + ';',
  block(GAME, 'const SHAPES = {') + ';',
  line(GAME, 'const GROUP = (title, items)') + ';',
  block(GAME, 'const LEVELS = [') + ';',
  'const FLAT = LEVELS.flatMap(g => g.items);',
  block(GAME, 'const QCOLORS = [') + ';',
  'const CN_NUM = ["", "一", "二", "三", "四", "五", "六"]; const QN = CN_NUM;',
  block(GAME, 'const QPALETTE = [') + ';',
  block(GAME, 'const VOICE_STATIC = [') + ';',
  fn(GAME, 'voiceDynamic'),
].join('\n');

/* ---- 课堂页 ---- */
const CLASS = read('游戏/课堂.html');
const classSrc = [
  block(CLASS, 'const SHAPES = {') + ';',
  block(CLASS, 'const QS = [') + ';',
  block(CLASS, 'const VOICE_STATIC = [') + ';',
  fn(CLASS, 'voiceDynamic'),
].join('\n');

const all = [];
for (const [tag, src] of [['关卡页', gameSrc], ['课堂页', classSrc]]) {
  const mod = { exports: {} };
  new Function('module', 'exports', src + '\nmodule.exports = [...VOICE_STATIC, ...voiceDynamic()];')(mod, mod.exports);
  const n = mod.exports.filter(t => t && String(t).trim()).length;
  console.error(`${tag}: ${n} 句`);
  all.push(...mod.exports);
}

const lines = [...new Set(all.filter(t => t && String(t).trim()))];
console.error('去重后共 ' + lines.length + ' 句');
process.stdout.write(JSON.stringify(lines, null, 1));
