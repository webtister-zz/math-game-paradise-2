/* 平面图形拼搭 · 三关 —— 唯一数据源，游戏页与课件页共 <script src="../data.js">，不存副本。
 *
 * 前两关是**像素画**：一张方格网，每格放一个**同样大小**的图形，吸附到格子上。
 * 第三关是**自由摆放**：图形大小不一、可旋转、位置随意（像七巧板）。
 * 两种手感，难度递进。
 *
 * 像素图用 rows 写：一个字符串一行，一个汉字一格，`.` 是空格子。
 * 这样看得见形状，改一行就能调，不用去算坐标。
 */

const SHAPES = {
  tri:    { name: "三角形" },
  sq:     { name: "正方形" },
  circle: { name: "圆" },
};
const COLORS = { 红: 0xE0554F, 黄: 0xF2C14E, 绿: 0x64B45F, 蓝: 0x4A90D9,
                 橙: 0xF07A2B, 紫: 0xC77BB0, 棕: 0x8B6B4A, 白: 0xF2EFE6 };

/* rows → 格子列表。空白行/超宽的行的容错都在这儿处理，
   免得每张图都要人工数一遍宽度。 */
function cellsOf(rows) {
  const out = [];
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== '.' && COLORS[ch] !== undefined) out.push({ x, y, c: ch });
  }));
  return out;
}

const LEVELS = [
  {
    id: 1, name: "第一关 · 三角形", tip: "每一格放一个三角形，拼出下面这张图",
    kind: "grid", shape: "tri", gw: 6, gh: 6, art: "儿童画",
    pics: [
      { key: "帆船", name: "小帆船", rows: [
        "..黄红..",
        ".黄红红..",
        "黄红红红..",
        "..蓝蓝..",
        ".蓝蓝蓝..",
      ] },
      { key: "蝴蝶", name: "花蝴蝶", rows: [
        "紫....紫",
        "紫紫..紫紫",
        "紫紫紫紫紫紫",
        ".紫紫紫紫.",
      ] },
      { key: "圣诞树", name: "圣诞树", rows: [
        "..绿绿..",
        ".绿绿绿绿",
        "绿绿绿绿绿绿",
        "..棕棕..",
      ] },
    ],
  },
  {
    id: 2, name: "第二关 · 正方形", tip: "每一格放一个正方形，拼出下面这张图",
    kind: "grid", shape: "sq", gw: 6, gh: 6, art: "水彩画",
    pics: [
      { key: "小房子", name: "小房子", rows: [
        "..红红..",
        ".红红红红.",
        "黄黄黄黄黄黄",
        "黄黄蓝黄黄黄",
        "黄黄蓝蓝黄黄",
      ] },
      { key: "小台阶", name: "小台阶", rows: [
        "....橙橙",
        "..橙橙橙橙",
        "橙橙橙橙橙橙",
        "蓝蓝蓝蓝蓝蓝",
      ] },
      { key: "小机器人", name: "小机器人", rows: [
        "..黄黄..",
        "..黄黄..",
        ".黄黄黄黄.",
        "蓝蓝蓝蓝蓝蓝",
        "蓝蓝蓝蓝蓝蓝",
        "..棕..棕..",
      ] },
    ],
  },
  {
    id: 3, name: "第三关 · 各种图形", tip: "三角形、正方形、圆都用上，自由拼出下面这张图",
    kind: "free", shape: null, gw: 6, gh: 6, art: "油画 / 国画",
    pics: [
      { key: "花园小屋", name: "花园小屋",
        shapes: [ {t:"sq",  x:3.0, y:3.2, s:2.6, rot:0,  c:"黄"},
                  {t:"tri", x:3.0, y:1.0, s:2.8, rot:0,  c:"红"},
                  {t:"sq",  x:1.2, y:4.0, s:1.1, rot:0,  c:"棕"},
                  {t:"circle", x:5.0, y:1.4, s:1.6, rot:0, c:"绿"} ] },
      { key: "小花猫", name: "小花猫",
        shapes: [ {t:"circle", x:3.0, y:1.6, s:2.2, rot:0, c:"黄"},
                  {t:"tri", x:2.2, y:0.4, s:1.2, rot:0, c:"黄"},
                  {t:"tri", x:3.8, y:0.4, s:1.2, rot:0, c:"黄"},
                  {t:"sq",  x:3.0, y:3.6, s:2.2, rot:0,  c:"橙"} ] },
      { key: "小汽车", name: "小汽车",
        shapes: [ {t:"sq", x:3.0, y:2.8, s:2.6, rot:0, c:"蓝"},
                  {t:"sq", x:3.0, y:1.3, s:1.8, rot:0, c:"黄"},
                  {t:"circle", x:1.9, y:4.3, s:1.1, rot:0, c:"棕"},
                  {t:"circle", x:4.1, y:4.3, s:1.1, rot:0, c:"棕"} ] },
    ],
  },
];

/* 9 次拼搭 → 8 张真迹（风格逐关升级）→ 第 9 次"全部集齐" */
const ARTS = [
  { style: "儿童画", n: 1 }, { style: "儿童画", n: 2 }, { style: "水彩画", n: 1 },
  { style: "水彩画", n: 2 }, { style: "油画",   n: 1 }, { style: "油画",   n: 2 },
  { style: "国画",   n: 1 }, { style: "国画",   n: 2 }, { style: "全部集齐", n: 0 },
];

const STAGES = [];
LEVELS.forEach((L, li) => L.pics.forEach((p, pi) => {
  STAGES.push({
    lv: li, lvId: L.id, level: L, pic: p, art: ARTS[STAGES.length],
    // 像素关：格子列表；自由关：图形列表。下游按 kind 分支。
    cells: L.kind === "grid" ? cellsOf(p.rows) : null,
  });
}));

const GAME = { title: "平面图形拼搭", subtitle: "三关 · 双人 PK · 拼完揭晓真迹",
               shapes: SHAPES, colors: COLORS, levels: LEVELS, arts: ARTS, stages: STAGES,
               artCount: ARTS.filter(a => a.style !== "全部集齐").length };

if (typeof module !== "undefined") module.exports = GAME;
