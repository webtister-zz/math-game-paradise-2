/* 排排队 · 核心逻辑 —— 排队场景的搭、摆、动、判。游戏页与课件页共用，改一处两边生效。
 *
 * 姿势（pose）是这套东西的教学核心：
 *   'col' 纵列 —— 一人跟一人，前后有远近。用来教「从前面数 / 从后面数 / 前面几人」。
 *   'row' 横排 —— 并肩站成一排，面对镜头。用来教「从左数 / 从右数」。
 * 两个方向靠**姿势本身**区分开，孩子才不会把「从左数」和「从前面数」当成同一回事。
 */
const QQ = (() => {
  const NAMES = GAME.kids.map(k => k.name);

  // 纵列沿 -z 排（队首靠近相机侧），横排沿 x 排
  const GAP_COL = 1.15, GAP_ROW = 1.35;
  const COL_Z0 = 2.4, ROW_X0 = -3.6;

  const state = {
    all: [],        // 12 个 3D 组（来自 glb）
    kids: [],       // 本回合在场的 [{g, name, i}]
    n: 8, pose: 'col', labels: [],
  };

  /* ---------- 初始化：从 glb 里把 12 个小朋友认出来 ---------- */
  function init(root, marks) {
    state.all = marks.map(m => root.getObjectByName(m.node)).filter(Boolean);
    state.all.forEach(g => { g.userData._orig = g.position.clone(); });
    return state.all.length;
  }

  /* ---------- 名字牌（画在 canvas 上做成 sprite，永远面向镜头） ---------- */
  function makeLabel(text) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 96;
    const x = c.getContext('2d');
    x.fillStyle = 'rgba(255,255,255,.94)';
    x.beginPath(); x.roundRect(8, 16, 240, 64, 32); x.fill();
    x.fillStyle = '#2F6FB0'; x.font = 'bold 46px "Microsoft YaHei",sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 50);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
    // 宽度必须小于相邻两人的间距（纵列 1.15 / 横排 1.35），否则名字牌会糊成一整条。
    // 第一版给了 1.5，比间距还宽，六个人的名字直接叠成一条横带。
    s.scale.set(.95, .355, 1); s.userData.isLabel = true;
    return s;
  }

  function clearLabels() {
    state.labels.forEach(s => { if (s.parent) s.parent.remove(s); });
    state.labels.length = 0;
  }

  /* ---------- 摆位 ---------- */
  function place(p) {
    state.kids.forEach((k, i) => {
      if (p === 'col') {
        k.g.position.set(0, 0, COL_Z0 - i * GAP_COL);
        k.g.rotation.set(0, 0, 0);                       // 背对镜头、面朝队首，才像在排队
      } else {
        // 横排：下标 0 必须落在**屏幕左边**。
        // 相机站在 -z 侧往 +z 看，屏幕上的"右"对应世界坐标的 -x ——
        // 所以下标越大 x 越小。第一版写成 x0 + i*GAP（下标 0 放在最负的 x），
        // 结果整排左右颠倒：「从左数第 5 个」点在屏幕上其实是倒数第 4 个。
        const half = (state.kids.length - 1) * GAP_ROW / 2;
        k.g.position.set(half - i * GAP_ROW, 0, 0);
        k.g.rotation.set(0, 0, 0);   // 模型默认朝 -z，而横排的相机放在 -z 侧，所以不用转
      }
    });
  }

  /* ---------- 开一局：定人数、定姿势、随机分配名字 ---------- */
  function setup(n, pose, rnd) {
    clearLabels();
    state.n = n; state.pose = pose;
    const pool = shuffle(state.all.slice(), rnd).slice(0, n);
    const names = shuffle(NAMES.slice(), rnd);
    state.kids = pool.map((g, i) => ({ g, name: names[i], i }));
    state.all.forEach(g => { g.visible = false; g.scale.setScalar(1); });
    state.kids.forEach(k => { k.g.visible = true; });
    place(pose);
    return state.kids;
  }

  // 可复现的伪随机：同一 seed 出同一局，出问题能复盘
  function mulberry(seed) {
    let a = seed >>> 0;
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function shuffle(arr, rnd) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  /* ---------- 名字牌 ---------- */
  function labels(on) {
    clearLabels();
    if (!on) return;
    state.kids.forEach(k => {
      const s = makeLabel(k.name);
      s.position.set(0, 1.95, 0);
      k.g.add(s); state.labels.push(s);
    });
  }

  /* ---------- 换算：第几个 ↔ 数组下标 ----------
     dir: front(队首/默认) · back(队尾) · left(屏幕左) · right(屏幕右) */
  function posToIndex(pos, dir, n) {
    const p = pos - 1;
    if (dir === 'back' || dir === 'right') return n - 1 - p;
    return p;                                   // front / left 都从数组头数起
  }

  /* ---------- 走掉一个：移出画面 + 剩下的人重排（序号真的会变） ----------
     踩过的坑：只把数字 +1 而画面不动，看起来完全没发生"走掉"这件事。 */
  function leave(i, onDone) {
    const k = state.kids[i];
    if (!k) return;
    const from = k.g.position.clone();
    const out = state.pose === 'col' ? new THREE.Vector3(9, 0, from.z) : new THREE.Vector3(from.x, 0, -9);
    const t0 = performance.now(), DUR = 800;
    (function walk() {
      const p = Math.min(1, (performance.now() - t0) / DUR);
      const e = p * p * (3 - 2 * p);                        // smoothstep
      k.g.position.lerpVectors(from, out, e);
      k.g.position.y = Math.sin(p * Math.PI) * .12;         // 迈步的小弹跳
      k.g.rotation.y += .12;
      if (p < 1) return requestAnimationFrame(walk);
      k.g.visible = false;
      state.kids.splice(i, 1);
      state.kids.forEach((x, j) => { x.i = j; });
      clearLabels(); labels(state.labels.length > 0);
      place(state.pose);                                    // ← 重排，后面的序号自动前移
      onDone && onDone();
    })();
  }

  /* ---------- 加入一个：插到第 pos 位，后面全部后移 ---------- */
  function insert(pos, onDone) {
    const used = new Set(state.kids.map(k => k.name));
    const free = NAMES.find(n => !used.has(n)) || '新同学';
    const g = state.all.find(x => !x.visible);
    if (!g) return onDone && onDone();
    g.visible = true; g.scale.setScalar(.001);
    const k = { g, name: free, i: pos - 1 };
    state.kids.splice(pos - 1, 0, k);
    state.kids.forEach((x, j) => { x.i = j; });
    place(state.pose);
    const t0 = performance.now(), DUR = 520;
    (function pop() {
      const p = Math.min(1, (performance.now() - t0) / DUR);
      g.scale.setScalar(Math.max(.001, p));
      if (p < 1) return requestAnimationFrame(pop);
      g.scale.setScalar(1);
      clearLabels(); labels(state.labels.length > 0);
      onDone && onDone();
    })();
  }

  /* ---------- 出题：游戏页与课件页共用这一份，各存一份必然走样 ---------- */
  function roundOf(lvIdx, rd, seed) {
    const L = GAME.levels[lvIdx];
    // 人数必须**每题不同**。原来按关卡固定，于是「数总数」那关三题的题干、人数、
    // 答案一模一样 —— 答对后 rd 确实推进了，但画面完全没变，看起来就是"卡住不换题"。
    // （和立体图形那边踩过的"只把序号+1、画面不变"是同一类坑。）
    const n = Math.min(10, Math.max(4, GAME.queueN[L.id] + (rd - 1)));
    const rnd = mulberry(1000 * L.id + rd * 37 + (seed || 0));
    const r = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    // bothSides 问的也是「左右」，必须同 7/8 关一样用横排。
    // 漏了它的话姿势会落到默认的纵列 —— 题目问左右、画面给纵列，两个口径对不上。
    const pose = (L.dir === 'left' || L.dir === 'right' || L.mode === 'bothSides')
                 ? 'row' : 'col';
    const q = { n, pose, lv: L, rd };

    switch (L.mode) {
      case 'count':
        q.tip = `队伍里一共有几个小朋友？`;
        q.say = `数一数，队伍里一共有几个小朋友`;
        q.ans = { kind: 'num', v: n }; break;

      case 'nth': {
        const dir = L.dir || 'front';
        const pos = r(2, n - 1);
        const who = { front: '前面', back: '后面', left: '左边', right: '右边' }[dir];
        q.tip = `从${who}数，第 ${pos} 个是谁？`;
        q.say = `从${who}数，第${pos}个是谁`;
        q.ans = { kind: 'point', i: posToIndex(pos, dir, n) };
        // 这题按位置问、点位置答，**不要显示名字牌** ——
        // 挂了名字孩子就去认名字，不数第几个了，正好把要练的东西绕过去。
        break;
      }

      case 'countNth': {
        const pos = r(2, n - 1);
        q.tip = `队伍里一共有几个小朋友？`;
        q.say = `先看一看，队伍里一共有几个小朋友`;
        q.ans = { kind: 'num', v: n };
        q.then = { tip: `那从前面数，第 ${pos} 个是谁？`,
                   say: `那从前面数，第${pos}个是谁`,
                   ans: { kind: 'point', i: pos - 1 } };
        break;
      }

      case 'before': {
        const i = r(1, n - 2);
        q.pickIdx = i; q.names = true;
        q.tip = `TA 的前面排着几个人？`;
        q.say = `TA 的前面排着几个人`;
        q.ans = { kind: 'num', v: i }; break;
      }

      case 'between': {
        const a = r(1, n - 3), b = r(1, Math.max(1, n - 2 - a));
        q.pickIdx = a; q.names = true; q.between = [a, b];
        q.tip = `TA 前面有 ${a} 个人，后面有 ${b} 个人，TA 排第几个？`;
        q.say = `TA的前面有${a}个人，后面有${b}个人，TA排第几个`;
        q.ans = { kind: 'point', i: a }; break;
      }

      case 'bothSides': {
        const pos = r(2, n - 1);
        q.markIdx = pos - 1;
        q.tip = `从左数第 ${pos} 个，从右数是第几个？`;
        q.say = `从左数第${pos}个，从右数是第几个`;
        q.ans = { kind: 'num', v: n - pos + 1 }; break;
      }

      case 'leave': {
        const i = r(0, n - 1);
        q.leaveAt = i;
        q.tip = `走掉一个小朋友，队伍里还剩几个？`;
        q.say = `走掉一个小朋友，队伍里还剩几个`;
        q.ans = { kind: 'num', v: n - 1 }; break;
      }

      case 'shift': {
        const leaveI = r(0, n - 3), orig = r(leaveI + 2, n);
        q.leaveAt = leaveI; q.orig = orig;
        q.tip = `第 ${leaveI + 1} 个小朋友走了。原来第 ${orig} 个，现在排第几？`;
        q.say = `第${leaveI + 1}个小朋友走了。原来第${orig}个，现在排第几`;
        q.ans = { kind: 'num', v: orig - 1 }; break;
      }

      case 'insert': {
        const pos = r(2, n - 1);
        q.insertAt = pos;
        q.tip = `又来了一个小朋友，插在第 ${pos} 个。原来第 ${pos} 个现在排第几？`;
        q.say = `又来了一个小朋友，插在第${pos}个。原来第${pos}个现在排第几`;
        q.ans = { kind: 'num', v: pos + 1 }; break;
      }
    }
    return q;
  }

  return { state, init, setup, place, labels, posToIndex, leave, insert, mulberry, roundOf };
})();
