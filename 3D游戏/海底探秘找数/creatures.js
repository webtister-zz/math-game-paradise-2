/* 公共:海底生物模型(Blender 导出的 creatures.glb) + 一群生物的构建
   游戏与课件共用,改一处两边生效。 */

const TARGET_SIZE = 1.25;
const CARD_SIZE = 1.55;            // 卡片生物的边长          // 每个生物归一化后的最大边长,保证大小统一且看得清
const CREATURES = {};              // kind -> 已归一化、已居中的 Group
/* 摆放朝向:平躺的生物(海星/贝壳)立起来面朝镜头,才看得出造型 */
const DISPLAY_ROT = { star: [-1.15, 0, 0], shell: [-.35, 0, 0], turtle: [0, 0, 0] };
/* 细长的生物归一化后会显得太小,按种类补一点 */
const SIZE_BOOST = { seahorse: 1.55, jelly: 1.15, fish: 1.05 };

function _b64ToBuf(b64) {
  const bin = atob(b64), buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return buf.buffer;
}

/* 载入 Blender 模型:统一缩放到 TARGET_SIZE 并居中,clone 出来直接摆。
   若页面引入了 creatures.glb.js(内联 base64),就走 parse —— file:// 双击打开也不会被 CORS 拦。 */
function loadCreatures(url) {
  return new Promise((resolve, reject) => {
    const loader = new THREE.GLTFLoader();
    const done = g => {
      // 必须遍历副本:wrap.add(o) 会把 o 从 g.scene 摘除,边遍历边改会漏掉一半
      [...g.scene.children].forEach(o => {
        const bb = new THREE.Box3().setFromObject(o);
        const size = bb.getSize(new THREE.Vector3());
        const c = bb.getCenter(new THREE.Vector3());
        o.position.sub(c);                                  // 居中到原点
        const r = DISPLAY_ROT[o.name];
        if (r) o.rotation.set(r[0], r[1], r[2]);
        const wrap = new THREE.Group();
        wrap.add(o);
        wrap.scale.setScalar(TARGET_SIZE * (SIZE_BOOST[o.name] || 1) / Math.max(size.x, size.y, size.z, 1e-6));
        wrap.userData.kind = o.name;
        CREATURES[o.name] = wrap;
      });
      resolve(CREATURES);
    };
    if (typeof CREATURES_GLB_B64 === 'string') {
      try { loader.parse(_b64ToBuf(CREATURES_GLB_B64), '', done, reject); }
      catch (e) { reject(e); }
    } else {
      loader.load(url, done, undefined, reject);
    }
  });
}

/* 载入 ComfyUI 插画卡片作为生物外观(比几何体拼的写实得多)。
   失败的种类留给 3D 模型兜底。 */
const SPRITE_H = 1.30;          // 生物显示高度(宽度按各自宽高比)
let _circleT = null;
function circleTex() {          // 占位用的素色圆(程序生成,不受 file:// 限制)
  if (_circleT) return _circleT;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.clearRect(0, 0, 128, 128);
  x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 62, 0, Math.PI * 2); x.fill();
  return _circleT = new THREE.CanvasTexture(c);
}

/* 载入生物。优先用 art/cards.js 里抠好背景的 data URI ——
   file:// 下 <img> 会被判为跨域数据, texImage2D 抛 SecurityError, 有贴图的物体整片画不出来;
   data URI 同源, 没这个问题。贴图没到之前先显示素色圆, 所以第一帧就有生物。 */
function loadCards(prefix) {
  const kinds = Object.keys(KINDS);
  const tl = new THREE.TextureLoader();
  tl.crossOrigin = undefined;
  const circle = circleTex();
  const failed = [];
  const one = k => new Promise(res => {
    const art = (typeof CARD_ART !== 'undefined') ? CARD_ART[k] : null;
    const ar = art ? art.ar : 1;
    const url = art ? art.url : (prefix + k + '.png');
    const mat = new THREE.MeshBasicMaterial({
      alphaMap: circle, color: KINDS[k].color, transparent: true, depthWrite: false,
      toneMapped: false, side: THREE.DoubleSide, alphaTest: .02 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(SPRITE_H * ar, SPRITE_H), mat);
    m.userData.kind = k; m.userData.isCard = true;
    CREATURES[k] = m;
    tl.load(url, tex => {
      mat.map = tex; mat.alphaMap = null;      // 抠图自带透明通道,不再需要圆形蒙版
      mat.color.set(0xffffff); mat.needsUpdate = true;
      res(k);
    }, undefined, () => { failed.push(k); res(null); });
  });
  return kinds.reduce((p, k) => p.then(() => one(k)), Promise.resolve()).then(() => {
    if (failed.length) console.warn('[creatures] 贴图没加载到(保留素色圆):', failed.join(','));
    return { loaded: kinds.filter(k => !failed.includes(k)), missing: failed };
  });
}

/* 一盒 = 10 只(依然用代码生成,数字好换) */
const _M = {}, mat = c => _M[c] || (_M[c] = new THREE.MeshStandardMaterial({ color: c, roughness: .75 }));
const _T = {};
function labelTex(txt) {
  if (_T[txt]) return _T[txt];
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#fdf6e3'; x.fillRect(0, 0, 128, 128);
  x.fillStyle = '#a87c33'; x.font = 'bold 80px sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 64, 70);
  return _T[txt] = new THREE.CanvasTexture(c);
}
function mkBox() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(.98, .78, .78),
    new THREE.MeshStandardMaterial({ color: 0xe8cf9e, roughness: .85 })));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(.68, .6),
    new THREE.MeshBasicMaterial({ map: labelTex('10') }));
  face.position.z = .40; g.add(face);
  return g;
}

/* 一群生物:n<11 全部散放;n>=11 用「盒(10只) + 零头」 */
function buildGroup(n, kind, compact) {
  const g = new THREE.Group();
  const tens = Math.floor(n / 10), ones = n % 10;
  const src = CREATURES[kind];
  const mk = () => (src ? src.clone() : new THREE.Mesh(new THREE.SphereGeometry(.35, 16, 12), mat(0xF5A25C)));
  // 间距不能小于生物本身,否则会挤在一起 —— 直接由 TARGET_SIZE 推出来
  const SP = SPRITE_H * 1.42;                          // 间距:保证相邻两只不重叠
  if (n < 11) {
    // 游戏(非 compact):全部排成一排,没有前后遮挡;课件(compact):网格排布才看得清
    const cols = compact ? (n <= 2 ? n : n <= 4 ? 2 : n <= 6 ? 3 : 4) : n;
    for (let i = 0; i < n; i++) {
      const p = mk();
      const row = Math.floor(i / cols), cnt = Math.min(cols, n - row * cols);
      p.position.set((i % cols - (cnt - 1) / 2) * SP, 0, compact ? (row - (Math.ceil(n / cols) - 1) / 2) * SP : 0);
      if (!p.userData.isCard) p.userData.spin = .4 + (i % 5) * .12;
      g.add(p);
    }
  } else {
    const tens = Math.floor(n / 10), ones = n % 10;
    const tcols = compact ? Math.min(tens, 4) : tens;
    for (let i = 0; i < tens; i++) {
      const b = mkBox();
      b.position.set((i % tcols - (Math.min(tcols, tens - Math.floor(i / tcols) * tcols) - 1) / 2) * 1.18,
                     .42 - Math.floor(i / tcols) * .95, -.15);
      g.add(b);
    }
    const ocols = compact ? Math.min(ones, 4) : ones;
    const rowY = .42 - (Math.ceil(tens / tcols) - 1) * .95 - .95;
    for (let i = 0; i < ones; i++) {
      const p = mk();
      const row = Math.floor(i / ocols), cnt = Math.min(ocols, ones - row * ocols);
      p.position.set((i % ocols - (cnt - 1) / 2) * SP, rowY - row * SP, 0);
      if (!p.userData.isCard) p.userData.spin = .4 + (i % 5) * .12;
      g.add(p);
    }
  }
  const bb = new THREE.Box3().setFromObject(g);
  const c = bb.getCenter(new THREE.Vector3()), s = bb.getSize(new THREE.Vector3());
  g.position.y -= c.y;                                      // 竖直居中,便于悬浮
  g.userData.half = { x: Math.max(s.x / 2, .95), y: Math.max(s.y / 2, .75), z: Math.max(s.z / 2, .75) };
  g.userData.n = n; g.userData.kind = kind;
  return g;
}

/* 背景:用 DOM 图层(painted 背景图)而不是 3D 贴图 —— 避免被色调映射二次处理而发白 */
function setBackdrop(url) {
  const d = document.getElementById('bg');
  if (d) d.style.backgroundImage = `url("${url}")`;
}

/* 海底点缀(气泡 + 少量珊瑚水草)。背景图已有沙底,这里不再画沙盘 */
function buildSeabed(scene, { bed = false } = {}) {
  const deco = new THREE.Group(); scene.add(deco);
  if (bed) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(60, 64),
      new THREE.MeshStandardMaterial({ color: 0xc9b58c, roughness: 1 }));
    m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m);
  }
  for (let i = 0; i < 14; i++) {
    const h = 1.6 + (i % 3) * .7, g = new THREE.Group();
    for (let k = 0; k < 3; k++) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(.06, .1, h, 6),
        new THREE.MeshStandardMaterial({ color: 0x3f8f6a, roughness: .9 }));
      w.position.set((k - 1) * .3, h / 2, 0); w.rotation.z = (k - 1) * .16; g.add(w);
    }
    g.position.set(-20 + i * 3.1 + (i % 3), -6.2 - (i % 4) * 1.6, 0); deco.add(g);
  }
  for (let i = 0; i < 26; i++) {
    const rock = i % 2 === 0;
    const m = new THREE.Mesh(
      rock ? new THREE.DodecahedronGeometry(.32 + (i % 5) * .09)
           : new THREE.ConeGeometry(.16 + (i % 3) * .06, .6 + (i % 4) * .28, 6),
      new THREE.MeshStandardMaterial({ color: rock ? 0x8a9aa6 : [0xe8746a, 0xf0a35c, 0xd06fae][i % 3], roughness: .95 }));
    m.position.set(-22 + (i * 7.3) % 44, rock ? -6.0 : -5.8, -9 + (i * 5.1) % 15);
    m.rotation.y = i * .7; m.castShadow = true; deco.add(m);
  }
  const bubbles = [];
  for (let i = 0; i < 40; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(.06 + (i % 7) * .01, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xd6f0ff, transparent: true, opacity: .5 }));
    b.position.set(-18 + (i * 3.7) % 36, (i * 1.3) % 10, -6 + (i * 2.1) % 10);
    scene.add(b); bubbles.push(b);
  }
  return { bubbles, deco };
}

/* 4 群的摆位:宽屏排一行,窄屏排 2×2 —— 两种比例下都不裁切、也不用把相机拉太远 */
/* 间距变大后每群更宽,位置和可视范围要跟着放大,否则相邻两群会叠在一起 */
function groupLayout(aspect, y0 = 2.9) {
  if (aspect >= 1.35)
    return { pos: [[-11.8, y0], [-4.3, y0], [4.3, y0], [11.8, y0]], spanX: 33.5, spanY: 10.5, lookY: 2.6, camY: 4.4 };
  return {
    pos: [[-4.9, 6.2], [4.9, 6.2], [-4.9, 1.2], [4.9, 1.2]],
    spanX: 17.5, spanY: 13.5, lookY: 3.6, camY: 5.4,
  };
}

/* 按"需要看到的范围"自动定相机距离 */
function fitCamera(camera, spanX = 20.5, spanY = 8.5, lookY = 1.9, camY = 3.4, margin = 2.6) {
  const tan = Math.tan(camera.fov * Math.PI / 360);
  const d = Math.max(spanX / (2 * tan * camera.aspect), spanY / (2 * tan)) + margin;
  camera.position.set(0, camY, d);
  camera.lookAt(0, lookY, 0);
}

/* 3D 模型兜底:内联的 creatures.glb.js(2.7MB)按需加载,不拖慢正常启动 */
function loadGlbFallback(glbUrl) {
  const go = () => loadCreatures(glbUrl);
  if (typeof CREATURES_GLB_B64 === 'string') return go();
  return new Promise((res, rej) => {
    const sc = document.createElement('script');
    sc.src = '../模型/creatures.glb.js';
    sc.onload = () => go().then(res, rej);
    sc.onerror = () => rej(new Error('无法加载 模型/creatures.glb.js'));
    document.head.appendChild(sc);
  });
}
