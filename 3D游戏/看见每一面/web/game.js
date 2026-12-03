/* 奇奇·梦幻观察游乐园 v4 —— 《彩虹小火车的货》
   故事任务:照片找货。三关:几何 → 生活物品(组合) → 积木拼搭。自由绕行看实物,照片为离屏真实渲染。 */
'use strict';
if (typeof THREE === 'undefined') {
  document.body.innerHTML = '<h2 style="color:#fff;padding:40px">three.js 未加载(请用 http://127.0.0.1:8000 打开)</h2>';
  throw new Error('no three');
}

// ---------- 场景 ----------
const scene = new THREE.Scene();
// 绘本舞台:背景色取自插画天空采样,图见 BGART(assets/bg_kingdom.png | ?bg=2)
const BGART = {
  url: (location.search.indexOf('bg=2') >= 0 ? 'assets/bg_birth.png' : 'assets/bg_kingdom.png'),
  sky: (location.search.indexOf('bg=2') >= 0 ? 0x889aa4 : 0x7fb3c2),
  depth: 150, width: 640, height: 270,
};
scene.background = new THREE.Color(BGART.sky);
scene.fog = new THREE.FogExp2(BGART.sky, 0.0013);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 900);
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('cv'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
scene.add(new THREE.HemisphereLight(0xfff2dd, 0xcfe6c0, 1.05));
const sun = new THREE.DirectionalLight(0xfff1cf, 1.5);
sun.position.set(46, 84, 60); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -70; sun.shadow.camera.right = 70;
sun.shadow.camera.top = 70; sun.shadow.camera.bottom = -70;
sun.shadow.bias = -0.0004;
scene.add(sun);

const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
const camT = new THREE.Vector3(), camLT = new THREE.Vector3();

const _G = {}, _M = {};
function mat(color, rough = 0.9, emis = 0) {
  const k = color + '|' + rough + '|' + emis;
  if (!_M[k]) _M[k] = new THREE.MeshStandardMaterial({
    color, roughness: rough, metalness: 0,
    emissive: emis ? color : 0x000000, emissiveIntensity: emis });
  return _M[k];
}
function cube(s = 1) { return _G['b' + s] || (_G['b' + s] = new THREE.BoxGeometry(s, s, s)); }
function upCyl(rt, rb, h, seg = 40) {
  const k = 'c' + rt + rb + h + seg;
  if (!_G[k]) { const g = new THREE.CylinderGeometry(rt, rb, h, seg); g.rotateX(Math.PI / 2); _G[k] = g; }
  return _G[k];
}
function sphereG(r, seg = 26) { return _G['s' + r + seg] || (_G['s' + r + seg] = new THREE.SphereGeometry(r, seg, seg >> 1)); }
function boxM(x, y, z, s, col, ry) {
  const m = new THREE.Mesh(cube(s), mat(col));
  m.position.set(x, y, z); if (ry) m.rotation.y = ry;
  m.castShadow = m.receiveShadow = true; return m;
}
function boxG(w, h, d) {
  const k = 'B' + w + '_' + h + '_' + d;
  if (!_G[k]) _G[k] = new THREE.BoxGeometry(w, h, d);
  return _G[k];
}
function box3M(x, y, z, w, h, d, col, ry) {
  const m = new THREE.Mesh(boxG(w, h, d), mat(col));
  m.position.set(x, y, z); if (ry) m.rotation.y = ry;
  m.castShadow = m.receiveShadow = true; return m;
}
function cylM(x, y, z, rt, rb, h, col) {
  const m = new THREE.Mesh(upCyl(rt, rb, h), mat(col));
  m.position.set(x, y, z); m.castShadow = true; return m;
}
function sphM(x, y, z, r, col) {
  const m = new THREE.Mesh(sphereG(r), mat(col));
  m.position.set(x, y, z); m.castShadow = true; return m;
}

// ---------- 地面 / 装饰 ----------
function disc(x, y, r, col, z = -0.02) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 60), mat(col, 1));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m;
}
disc(0, 0, 240, 0x8fd28c);
for (let i = -3; i <= 3; i++) disc(0, i * 40, 300, 0x82c97f, -0.06);
// 绘本大背景板(远景插画,稍加雾融合)
const texLoader = new THREE.TextureLoader();
(function makeBackdrop() {
  const tex = texLoader.load(BGART.url);
  const geo = new THREE.PlaneGeometry(BGART.width, BGART.height);
  geo.rotateX(Math.PI / 2);                 // 竖直立起,面向南(-y),本地高→世界 +z
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex }));
  mesh.position.set(0, BGART.depth, BGART.height / 2 - 4);   // 底缘略埋入草地
  scene.add(mesh);
})();
function cloud(x, y, z, s) {
  const g = new THREE.Group();
  for (let i = -2; i <= 2; i++) {
    const p = sphM(i * 2.6, (Math.abs(i) % 2) * 1.4 - 0.4, 0, 2.4, 0xffffff);
    p.scale.set(1, 0.55, 1); g.add(p);
  }
  g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g);
}
cloud(-70, 24, 8, 1.2); cloud(8, 34, 14, 1.6); cloud(70, 28, 8, 1.1); cloud(-16, 48, 24, 1.1);

// ---------- 角色:奇奇 ----------
const qiqi = new THREE.Group();
function qPart(m) { qiqi.add(m); return m; }
qPart(sphM(0, 0, 0.5, 0.44, 0x8a5a34));
qPart(cylM(0, 0, 0.3, 0.47, 0.47, 0.5, 0xffcf3f, 0.7));
qPart(sphM(0, 0.05, 1.15, 0.36, 0x8a5a34));
qPart(sphM(-0.23, 0, 1.56, 0.14, 0x8a5a34)); qPart(sphM(0.23, 0, 1.56, 0.14, 0x8a5a34));
for (const s of [-1, 1]) {
  qPart(sphM(s * 0.13, 0.3, 1.23, 0.1, 0xffffff));
  qPart(sphM(s * 0.15, 0.37, 1.2, 0.055, 0x20202a));
}
qPart(sphM(0, 0.39, 1.12, 0.05, 0x2a2f3a));
qPart(sphM(-0.13, -0.4, 0.62, 0.32, 0xa06a3a)); qPart(sphM(0.1, -0.5, 0.84, 0.22, 0xa06a3a));
qPart(cylM(0, 0, 0.96, 0.38, 0.38, 0.16, 0xe04530, 0.8));
scene.add(qiqi);

// ============================ 物品库(返回 THREE.Group,中心大致居中) ============================
const ITEMS = {};
function defItem(key, name, fn) { ITEMS[key] = { key, name, build: fn }; }
defItem('ball', '小皮球', g => {
  const b = sphM(0, 0, 0.68, 0.68, 0xf06a5a);
  g.add(b);
  const patch = sphM(0.16, 0.1, 0.98, 0.16, 0xfff3d6);
  patch.scale.set(1.25, 1.25, 0.55); g.add(patch);
});
defItem('cone', '甜筒(圆锥)', g => {
  g.add(cylM(0, 0, 0.06, 0.52, 0.56, 0.14, 0xf3e2c8));
  const c = new THREE.Mesh(_G.cn || (_G.cn = (() => { const gg = new THREE.ConeGeometry(0.62, 1.6, 40); gg.rotateX(Math.PI / 2); return gg; })()), mat(0xffa14f));
  c.position.set(0, 0, 0.9); c.castShadow = true; g.add(c);
});
defItem('cyl', '圆木桩(圆柱)', g => {
  g.add(cylM(0, 0, 0.9, 0.62, 0.62, 1.8, 0x6aa8e0));
  g.add(cylM(0, 0, 0.1, 0.78, 0.82, 0.16, 0xf3e2c8));
});
defItem('cube', '礼物方盒(正方体)', g => {
  g.add(boxM(0, 0, 0.62, 1.24, 0x86c86a));
  g.add(boxM(0, 0, 1.3, 0.4, 0xf7e07a));
  for (const s of [-1, 1]) g.add(sphM(s * 0.62, 0, 1.0, 0.1, 0xf7a0b8));
});
defItem('snowman', '小雪人', g => {
  g.add(sphM(0, 0, 0.5, 0.55, 0xf6f8f6));
  g.add(sphM(0, 0, 1.55, 0.4, 0xffffff));
  g.add(cylM(0, 0, 2.12, 0.3, 0.3, 0.28, 0x8a5a34));
  for (const s of [-1, 1]) { g.add(sphM(s * 0.14, 0.3, 1.62, 0.06, 0x2a2f3a)); }
  g.add(sphM(0, 0.32, 1.42, 0.07, 0xffa14f)); // 萝卜鼻朝 +y
});
defItem('rocket', '小火箭', g => {
  g.add(cylM(0, 0, 0.85, 0.5, 0.5, 1.3, 0xf5f5f2));
  const tip = new THREE.Mesh(_G.rc || (_G.rc = (() => { const gg = new THREE.ConeGeometry(0.5, 0.7, 30); gg.rotateX(Math.PI / 2); return gg; })()), mat(0xef5a56));
  tip.position.set(0, 0, 1.85); tip.castShadow = true; g.add(tip);
  g.add(cylM(0, 0, 1.05, 0.52, 0.52, 0.16, 0xef5a56));
  for (const sx of [-1, 1]) {
    const fin = boxM(sx * 0.55, 0, 0.85, 0.16, 0xef5a56);
    g.add(fin);
  }
  g.add(sphM(0, 0, 1.1, 0.16, 0x86c86a)); // 舷窗
});
defItem('gift', '礼物盒(带结)', g => {
  g.add(boxM(0, 0, 0.62, 1.24, 0xef9a9a));
  g.add(boxM(0, 0, 1.32, 0.42, 0xfff1c9));
  g.add(cylM(0, 0, 1.32, 0.12, 0.12, 0.5, 0xffffff, 0.5)); // 竖直缎带(轴已 up)
  g.add(cylM(0.28, 0, 1.06, 0.05, 0.05, 1.3, 0xffffff));
});
defItem('house', '小木屋(拼搭)', g => {
  const layout = [[0,0,0],[1,0,0],[2,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[2,0,1],[0,1,1]];
  const cols = [0xef9a9a, 0xf7d06a, 0x86c86a, 0x8fb4e0, 0xe8b0cf];
  layout.forEach((c, i) => {
    const m = boxM(c[0] - 1, c[1] - 0.5, c[2] * 1.02 + 0.55, 0.94, cols[i % cols.length]);
    g.add(m);
  });
});
// 积木拼搭形状(按格子)
const VOXELS = {
  tower: { name: '积木高塔', layout: [[0,0,0],[1,0,0],[2,0,0],[1,0,1],[1,0,2],[1,1,0],[1,0,0]] },
  stairs: { name: '积木阶梯', layout: [[0,0,0],[1,0,0],[2,0,0],[1,0,1],[2,0,1],[2,0,2]] },
  bridge: { name: '积木小桥', layout: [[0,0,0],[1,0,0],[2,0,0],[0,1,0],[2,1,0],[1,0,1]] },
  castle: { name: '积木小堡', layout: [[0,0,0],[2,0,0],[0,0,1],[1,0,1],[2,0,1],[0,1,1],[2,1,1]] },
};
function buildVoxel(key) {
  const v = VOXELS[key];
  return g => {
    const cols = [0xf6a84a, 0x6fc0e8, 0xf79ec0, 0x9bd19b, 0xf2cf5f];
    v.layout.forEach((c, i) => {
      const m = boxM(c[0] - 1, c[1] - 0.5, c[2] * 1.02 + 0.55, 0.96, cols[i % cols.length]);
      g.add(m);
    });
    g.userData.vox = v.layout;
  };
}
for (const k of Object.keys(VOXELS)) {
  ITEMS['v_' + k] = { key: 'v_' + k, name: VOXELS[k].name, build: buildVoxel(k) };
}

// ============================ 照片渲染(离屏真实渲染) ============================
const rt = new THREE.WebGLRenderTarget(256, 256);
const offScene = new THREE.Scene();
offScene.background = new THREE.Color(0xffffff);
offScene.add(new THREE.HemisphereLight(0xffffff, 0xffffff, 1.2));
offScene.add(new THREE.DirectionalLight(0xffffff, 1.4).translateX(3));
const offCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
const DIR_V = {
  front: new THREE.Vector3(0, -1, 0),
  back: new THREE.Vector3(0, 1, 0),
  left: new THREE.Vector3(-1, 0, 0),
  right: new THREE.Vector3(1, 0, 0),
  top: new THREE.Vector3(0, 0, 1),
};
const UP_V = { top: new THREE.Vector3(0, -1, 0) };
function snapshotCanvas(itemKey, dir) {
  const clone = ITEMS[itemKey].build ? (() => { const g = new THREE.Group(); ITEMS[itemKey].build(g); return g; })() : null;
  offScene.add(clone);
  const bb = new THREE.Box3().setFromObject(clone);
  const c = new THREE.Vector3(); bb.getCenter(c);
  const size = bb.getSize(new THREE.Vector3());
  const half = Math.max(size.x, size.y, size.z) * 0.75 + 0.3;
  const dirV = DIR_V[dir];
  const up = UP_V[dir] || new THREE.Vector3(0, 0, 1);
  const eye = c.clone().addScaledVector(dirV, half * 3 + 6);
  offCam.position.copy(eye); offCam.up.copy(up); offCam.lookAt(c);
  offCam.left = -half; offCam.right = half; offCam.top = half; offCam.bottom = -half;
  offCam.near = 0.1; offCam.far = 80; offCam.updateProjectionMatrix();
  renderer.setRenderTarget(rt);
  renderer.clear();
  renderer.render(offScene, offCam);
  const px = new Uint8Array(256 * 256 * 4);
  renderer.readRenderTargetPixels(rt, 0, 0, 256, 256, px);
  renderer.setRenderTarget(null);
  offScene.remove(clone);
  // 清理 clone 网格占用的几何无需(共享)
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(256, 256);
  // readRenderTargetPixels 的行序是自下而上(WebGL 原点在左下),需按行翻转,否则照片上下颠倒
  const rowBytes = 256 * 4;
  for (let y = 0; y < 256; y++) {
    const src = (255 - y) * rowBytes;
    img.data.set(px.subarray(src, src + rowBytes), y * rowBytes);
  }
  ctx.putImageData(img, 0, 0);
  return cv.toDataURL('image/png');
}

// ============================ 三关任务 ============================
const TASKS = [
  { title: '几何图形·找相同',
    goal: '照片拍的是四个图形里的一个。绕着它们走,看看哪一面和照片一样?',
    photoDir: ['front'], cand: ['ball', 'cone', 'cyl', 'cube'], target: 'cone',
    cart: 0 },
  { title: '生活物品·多角度',
    goal: '这张货有“正面”和“上面”两张照片,是雪人/火箭/礼物盒/果汁杯之一。多转几圈看看?',
    photoDir: ['front', 'top'], cand: ['snowman', 'rocket', 'gift', 'house'], target: 'rocket',
    cart: 1 },
  { title: '积木拼搭·对照片',
    goal: '照片里是一组积木拼的。地上四堆积木,看看哪一堆从正面、上面看和照片一样?',
    photoDir: ['front', 'top'], cand: ['v_tower', 'v_stairs', 'v_bridge', 'v_castle'], target: 'v_bridge',
    cart: 2 },
];

// ============================ 世界构建 ============================
const PLACES = [[-3.4, -1.6], [3.4, -1.6], [-3.4, 2.4], [3.4, 2.4]];
function buildGrandpa() {
  const g = new THREE.Group();
  g.add(sphM(0, 0, 0.5, 0.46, 0x6f7bb8));
  g.add(sphM(0, 0, 1.35, 0.3, 0xffffff));
  g.add(cylM(0, 0, 1.6, 0.26, 0.3, 0.3, 0x6f7bb8));
  g.add(sphM(0, 0.22, 1.38, 0.05, 0x2a2f3a));
  for (const s of [-1, 1]) g.add(sphM(s * 0.2, 0.26, 1.28, 0.03, 0xd9d4c8));
  g.position.set(6.5, -0.4, 0); scene.add(g); return g;
}
const grandpa = buildGrandpa();

// 彩虹小火车(北侧装饰)
function buildTrain() {
  const g = new THREE.Group();
  const cartCol = [0xf6a84a, 0x6fc0e8, 0xf79ec0];
  g.add(box3M(0, 0, 0.9, 2.6, 1.4, 1.6, 0x4a5aa0)); // 机车
  g.add(cylM(0, 0, 1.0, 0.6, 0.6, 0.5, 0x9aa5c8));
  for (let i = 0; i < 3; i++) {
    const gx = -4 - i * 3.6;
    const cart = box3M(gx, 0, 0.8, 2.4, 1.5, 1.1, cartCol[i]);
    cart.name = 'cart' + i;
    g.add(cart);
  }
  g.position.set(0, 0, 0);
  // 让车头朝东
  g.position.x = -4;
  g.rotation.y = Math.PI / 2;
  g.position.y = 13;
  scene.add(g);
  return g;
}
const train = buildTrain();
const carts = {};

// 候选货 + 软垫
let taskObjects = [];
function clearStage() {
  taskObjects.forEach(o => { if (o.group.parent) o.group.parent.remove(o.group); if (o.pad && o.pad.parent) o.pad.parent.remove(o.pad); });
  taskObjects = [];
}
function placeCandidates(keys) {
  const grp = [];
  keys.forEach((k, i) => {
    const [px, py] = PLACES[i];
    const pad = disc(px, py, 1.7, 0xf6ecdc, 0.02);
    const g = new THREE.Group();
    ITEMS[k].build(g); g.position.set(px, py, 0.02); scene.add(g);
    grp.push({ key: k, group: g, pos: [px, py], pad });
  });
  return grp;
}

// ============================ UI / 状态 ============================
const state = {
  phase: 'menu', task: 0, line: 0, cand: null, photos: [],
  demo: false, notice: 0, winT: 0, selKey: null, selected: null,
};
const keys = { W: false, S: false, A: false, D: false };
const $ = id => document.getElementById(id);
const dlg = $('dlg'), dlgWho = dlg.querySelector('.who'), dlgTxt = dlg.querySelector('.go');
const toastEl = $('toast'), hovEl = $('hov'), ov = $('ov'), photosEl = $('photos');

function toast(msg, dur = 1.8) {
  toastEl.textContent = msg; toastEl.style.opacity = 1;
  clearTimeout(toastEl._t); toastEl._t = setTimeout(() => toastEl.style.opacity = 0, dur * 1000);
}
function say(who, text) { dlgWho.textContent = who; dlgTxt.textContent = text; dlg.style.display = 'block'; }
function dlgHide() { dlg.style.display = 'none'; }
function storyLines() {
  const t = TASKS[state.task];
  const first = state.task === 0
    ? '嗨,奇奇!彩虹小火车又要装货啦,这次拜托你帮爷爷认货。'
    : `货又丢啦——来「${t.title}」!`;
  return [
    ['🧙 爷爷', first],
    ['🧙 爷爷', '爷爷用拍立得拍好了照片(在右下角),你帮我对回地上那堆货。'],
    ['🧙 爷爷', t.goal],
    ['🧙 爷爷', '先仔细看照片,再绕着地上四堆货走几圈,把它们的正面、上面、侧面都瞧瞧。'],
    ['🧙 爷爷', '找到后就走近它,按 空格/回车(或点一下),说声“就是它!”'],
  ];
}
function showPhotos() {
  const t = TASKS[state.task];
  photosEl.innerHTML = t.photoDir.map((d, i) =>
    `<div class="pic"><img src="${state.photos[i]}"><div class="tag">${d === 'front' ? '正面' : d === 'top' ? '上面' : d}</div></div>`).join('');
}
function startTask(task, demo) {
  state.task = task; state.phase = 'talk'; state.line = 0;
  state.demo = demo; state.winT = 0; state.notice = 0; state.selKey = null; state.selected = null;
  const t = TASKS[task];
  clearStage();
  taskObjects = placeCandidates(t.cand);
  state.cand = taskObjects;
  state.target = taskObjects.find(o => o.key === t.target) || taskObjects[0];
  state.photos = t.photoDir.map(d => snapshotCanvas(state.target.key, d));
  showPhotos();
  qiqi.position.set(0, -7, 0); qiqi.rotation.z = 0;
  snapCam();
  ov.style.display = 'none';
  state.lines = storyLines();
}
function snapCam() {
  const p = qiqi.position;
  camPos.set(p.x, p.y - 6.5, 5.2); camLook.set(p.x, p.y + 1, 1.2);
}
function nearestCand() {
  if (state.phase !== 'go') return null;
  let best = null, bd = 2.6 * 2.6;
  for (const o of state.cand) {
    const d = (qiqi.position.x - o.pos[0]) ** 2 + (qiqi.position.y - o.pos[1]) ** 2;
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}
function judge(o) {
  const t = TASKS[state.task];
  if (state.phase !== 'go') return;
  if (o.key !== t.target) {
    toast('嗯……再比一比:绕着它走,和照片上的面比较看看');
    say('🧙 爷爷', '不是这个哦。多绕几圈,把它每一面和照片比一比再选。');
    state.notice = 2.4; return;
  }
  state.selected = o; state.phase = 'win'; state.winT = 0;
  glowCart(state.task);
  o.group.traverse(mm => { if (mm.isMesh) mm.material = mat(0xffe9a0, 0.35, 0.9); });
  say('🎉 爷爷', `对了!第 ${state.task + 1} 节车厢装好货啦!(空格直接开下一站)`);
}
function glowCart(i) {
  const cart = scene.getObjectByName('cart' + i);
  if (cart) {
    const b = box3M(cart.position.x, cart.position.y, 1.35, 2.5, 1.6, 1.3, 0xffe9a0);
    b.material = mat(0xffe9a0, 0.3, 1.4);
    scene.add(b);
  }
}
function goNext() {
  if (state.task + 1 < TASKS.length) startTask(state.task + 1, state.demo);
  else {
    state.phase = 'done';
    say('🏵️ 爷爷', '三节车厢都装好啦!彩虹小火车又要出发咯——谢谢你,小小观察家!');
    photosEl.innerHTML = '';
  }
}
function press() {
  if (state.phase === 'talk') {
    if (state.line < state.lines.length - 1) state.line++;
    else { state.phase = 'go'; dlgHide(); }
    return;
  }
  if (state.phase === 'go') {
    const o = nearestCand();
    if (o) { judge(o); return; }
    toast('走近一堆货再按空格(或直接点它)');
    return;
  }
  if (state.phase === 'win') { goNext(); return; }
  if (state.phase === 'done') { openMenu(); }
  if (state.phase === 'menu') { $('startBtn').click(); }
}
function openMenu(isPause) {
  state.phase = isPause ? 'paused' : 'menu'; ov.style.display = 'flex';
  $('startBtn').style.display = isPause ? 'none' : 'inline-block';
  $('demoStart').style.display = isPause ? 'none' : 'inline-block';
  $('contBtn').style.display = isPause ? 'inline-block' : 'none';
  $('restartBtn').style.display = isPause ? 'inline-block' : 'none';
  ov.querySelector('h1').textContent = isPause ? '⏸ 暂停' : '🚂 奇奇·彩虹小火车的货';
  dlgHide();
}
function start(demo) { startTask(0, demo); }

addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  const k = e.key;
  const U = k === 'w' || k === 'W' || k === 'ArrowUp', D = k === 's' || k === 'S' || k === 'ArrowDown';
  const L = k === 'a' || k === 'A' || k === 'ArrowLeft', R = k === 'd' || k === 'D' || k === 'ArrowRight';
  if (U || D || L || R) { if (state.demo) { state.demo = false; toast('已切手动'); } keys.W = U; keys.S = D; keys.A = L; keys.D = R; return; }
  if (e.repeat) return;
  if (k === ' ' || k === 'Enter') press();
  else if (k === 'Escape') { if (state.phase !== 'menu') openMenu(true); }
  else if (k === 'r' || k === 'R') start(false);
});
addEventListener('keyup', e => {
  const k = e.key;
  if (k === 'w' || k === 'W' || k === 'ArrowUp') keys.W = false;
  if (k === 's' || k === 'S' || k === 'ArrowDown') keys.S = false;
  if (k === 'a' || k === 'A' || k === 'ArrowLeft') keys.A = false;
  if (k === 'd' || k === 'D' || k === 'ArrowRight') keys.D = false;
});
$('startBtn').onclick = () => start(false);
$('demoStart').onclick = () => start(true);
$('contBtn').onclick = () => { ov.style.display = 'none'; state.phase = 'go'; dlgHide(); };
$('restartBtn').onclick = () => start(false);
$('demoBtn').onclick = () => {
  if (state.demo) state.demo = false;
  else if (state.phase === 'menu') start(true);
  else { state.demo = true; dlgHide(); }
};

// 点击选中
const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
document.getElementById('cv').addEventListener('pointerdown', e => {
  if (ov.style.display === 'flex') return;
  ndc.x = (e.clientX / innerWidth) * 2 - 1; ndc.y = -(e.clientY / innerHeight) * 2 + 1;
  ray.setFromCamera(ndc, camera);
  if (!state.cand) return;
  const meshes = [];
  state.cand.forEach((o, i) => o.group.traverse(m => { if (m.isMesh) m.userData._o = i; meshes.push(m); }));
  const hit = ray.intersectObjects(meshes, false)[0];
  if (hit) judge(state.cand[hit.object.userData._o]);
});

// 自动演示
const picker = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 16), mat(0xffe166, 0.4, 1));
picker.rotation.x = Math.PI; picker.visible = false; scene.add(picker);
function demoStep(dt) {
  state.winT += dt;
  if (state.phase === 'talk') {
    if (state.winT > 1.6) { state.winT = 0; if (state.line < state.lines.length - 1) state.line++; else { state.phase = 'go'; dlgHide(); } }
    return;
  }
  if (state.phase === 'win') { if (state.winT > 2.6) goNext(); return; }
  if (state.phase !== 'go') return;
  const gx = state.target.pos[0], gy = state.target.pos[1];
  const dx = gx - qiqi.position.x, dy = gy - qiqi.position.y;
  let mx = 0, my = 0;
  if (Math.abs(dx) > 0.4 && Math.abs(dy) > 1.6) mx = Math.sign(dx);
  else { mx = Math.sign(dx); my = Math.sign(dy); }
  const sp = 5.2 * dt;
  if (mx) qiqi.position.x += mx * sp;
  if (my) qiqi.position.y += my * sp;
  qiqi.rotation.z = mx ? Math.atan2(-mx, 0) : Math.atan2(0, my);
  qiqi.position.z = 0.05 + Math.sin(performance.now() / 100) * 0.04;
  if (Math.abs(dx) < 0.4 && Math.abs(dy) < 0.5) { judge(state.target); state.winT = 0; }
}

// 相机
function setCam() {
  const p = qiqi.position;
  if (state.phase === 'menu' || state.phase === 'paused') {
    const a = performance.now() * 0.00015;
    camT.set(p.x + Math.cos(a) * 10, p.y + Math.sin(a) * 10, 6);
    camLT.set(p.x, p.y, 1.2); return;
  }
  camT.set(p.x, p.y - 6.2, 5.0); camLT.set(p.x, p.y + 0.9, 1.3);
}
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  const anyMove = keys.W || keys.S || keys.A || keys.D;
  if (state.phase !== 'menu' && state.phase !== 'paused' && !state.demo && anyMove) {
    let dx = 0, dy = 0;
    if (keys.W) dy++; if (keys.S) dy--; if (keys.A) dx--; if (keys.D) dx++;
    const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
    qiqi.position.x += dx * 5 * dt; qiqi.position.y += dy * 5 * dt;
    qiqi.rotation.z = Math.atan2(-dx, dy);
    qiqi.position.z = 0.05 + Math.sin(now / 100) * 0.04;
  } else if (!state.demo) qiqi.position.z = 0;
  if (state.demo && state.phase !== 'menu' && state.phase !== 'paused') demoStep(dt);

  const near = nearestCand();
  if (near) {
    picker.visible = true; picker.position.set(near.pos[0], near.pos[1], 3.4);
    if (state.phase === 'go') { hovEl.style.opacity = 1; hovEl.textContent = `这堆是「${ITEMS[near.key].name}」——走近按空格,或点它`; }
  } else { picker.visible = false; hovEl.style.opacity = 0; }

  if (state.phase === 'win') {
    state.winT += dt;
    if (state.selected && state.selected.group) {
      const sc = Math.max(0.01, 1 - state.winT * 0.8);
      state.selected.group.scale.setScalar(sc);
      if (state.winT > 1.2) state.selected.group.visible = false;
    }
    if (state.winT > 4.6 && state.demo) goNext();
  }
  if (state.phase === 'talk') say(state.lines[state.line][0], state.lines[state.line][1]);
  else if (state.phase === 'go') {
    if (state.notice > 0) { state.notice -= dt; if (state.notice <= 0) dlgHide(); }
  } else if (state.phase === 'done') { /* keep celebration */ }

  $('lvlNow').textContent = state.task + 1; $('lvlName').textContent = TASKS[state.task].title;
  $('demoBtn').textContent = state.demo ? '🤖 演示中(按任意键接管)' : '🤖 自动演示 / 手动';
  setCam();
  const k = state.phase === 'menu' ? 0.07 : 0.12;
  camPos.lerp(camT, Math.min(1, k * 60 * dt)); camLook.lerp(camLT, Math.min(1, k * 60 * dt));
  camera.position.copy(camPos); camera.lookAt(camLook);
  renderer.render(scene, camera);
}
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
qiqi.position.set(0, -7, 0);
openMenu();
requestAnimationFrame(loop);
