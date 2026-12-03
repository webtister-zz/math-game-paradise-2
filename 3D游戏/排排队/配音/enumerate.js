/* 把「页面会念出口的每一句话」抽出来 → lines.json
 *
 * 关键：**不另抄一份文案**，而是把 data.js + queue.js 真加载进来、真跑一遍出题，
 * 把 QQ.roundOf() 吐出来的 say 收集起来。抄一份文案的话，改了出题逻辑忘了改文案，
 * 就会出现"页面念的句子没有配音"——而且这种错是静默的，听不出来。
 *
 * 题目里带变量（第几个、几个人、叫谁），所以不是列几条就行：要把种子空间扫一遍，
 * 让所有可能出现的数字和名字都被覆盖到。
 *
 * 用法：node enumerate.js
 */
const fs = require('fs'), path = require('path'), vm = require('vm');

const ROOT = path.dirname(__dirname);
const sandbox = {
  console,
  THREE: { Sprite: class {}, SpriteMaterial: class {}, CanvasTexture: class {}, Color: class {} },
  document: { createElement: () => ({ getContext: () => ({}) }) },
  performance: { now: () => 0 },
  requestAnimationFrame: () => {},
};
vm.createContext(sandbox);

// 顶层 const 在 vm 的全局词法作用域里，不会挂到 sandbox 对象上 —— 必须显式导出来
for (const f of ['data.js', 'queue.js']) {
  const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
  vm.runInContext(src + '\n;globalThis.' + (f === 'data.js' ? 'GAME' : 'QQ') +
                  ' = ' + (f === 'data.js' ? 'GAME' : 'QQ') + ';', sandbox, { filename: f });
}
const { GAME, QQ } = sandbox;

const set = new Set();
const add = t => { if (t && t.trim()) set.add(t.trim()); };

// ① 固定句：每关的题干和讲解（课件里会念）
for (const L of GAME.levels) {
  add(L.tip.replace(/^[^：]*：/, ''));      // 去掉"点一点："这类前缀，只念真正的题目
  add(L.explain);
}
// ② 出题句：扫种子空间，把数字/名字的所有组合逼出来
const SEEDS = 4000;
for (let lv = 0; lv < GAME.levels.length; lv++) {
  for (let rd = 0; rd < 3; rd++) {
    for (let s = 0; s < SEEDS; s++) {
      let q;
      try { q = QQ.roundOf(lv, rd, s); } catch (e) { continue; }
      add(q.say);
      if (q.then) add(q.then.say);
    }
  }
}
// ③ 界面固定语
['答对啦', '再数一数', '太厉害了，全部答完啦'].forEach(add);

// TA 是出题时留的占位，页面运行时会换成真名（"小红的前面有 3 个人"）。
// 枚举时必须把 12 个名字都展开 —— 否则配出来的音和页面实际念的对不上，
// 而且是静默的：跑起来才发现有的句子没声音。
const NAMES = GAME.kids.map(k => k.name);
const expanded = new Set();
for (const t of set) {
  if (t.indexOf('TA') < 0) { expanded.add(t); continue; }
  for (const nm of NAMES) expanded.add(t.replace(/TA/g, nm));
}
const lines = [...expanded].sort();
fs.writeFileSync(path.join(__dirname, 'lines.json'),
  JSON.stringify(lines, null, 0), 'utf8');
console.log(`[台词] 共 ${lines.length} 句 → 配音/lines.json`);
// 抽几句看看长什么样，免得抽出一堆垃圾还不知道
console.log('  样例：'); lines.slice(0, 3).forEach(t => console.log('    ' + t));
console.log('    ...'); lines.slice(-2).forEach(t => console.log('    ' + t));
