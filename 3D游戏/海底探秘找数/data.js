/* 海底探秘找数 · 一年级 认识 1~99
   两种玩法:
     mode "find"    —— 找出数量正好是目标数的那一群(L1/L2/L4/L5)
     mode "collect" —— 点一只收一只,凑够目标数就走(L3/L6)
   数量 ≥ 11 的群用「盒(10只) + 零头」呈现,直接体现"十和几"。
   生物模型由 Blender 生成(模型/creatures.glb);图鉴插画由 ComfyUI 生成(art/)。 */
const GAME = {
  title: "海底探秘找数",
  subtitle: "一年级 · 认识 1~99",
  levels: [
    { id: 1, name: "第一关", range: "1 ~ 5", mode: "find",
      tip: "开着小潜艇找到各群生物,数一数哪一群正好是目标数。",
      rounds: [
        { target: 3, groups: [{ n: 1, kind: "star" }, { n: 3, kind: "fish" }, { n: 2, kind: "shell" }, { n: 5, kind: "shark" }] },
        { target: 5, groups: [{ n: 2, kind: "fish" }, { n: 5, kind: "star" }, { n: 4, kind: "dolphin" }, { n: 1, kind: "crab" }] },
        { target: 1, groups: [{ n: 4, kind: "crab" }, { n: 2, kind: "turtle" }, { n: 1, kind: "shell" }, { n: 3, kind: "star" }] },
      ] },
    { id: 2, name: "第二关", range: "6 ~ 10", mode: "find",
      tip: "数量变多了,可以两只两只地数。",
      rounds: [
        { target: 8, groups: [{ n: 6, kind: "fish2" }, { n: 8, kind: "star" }, { n: 10, kind: "jelly" }, { n: 7, kind: "puffer" }] },
        { target: 10, groups: [{ n: 9, kind: "crab" }, { n: 7, kind: "ray" }, { n: 10, kind: "seahorse" }, { n: 6, kind: "lobster" }] },
        { target: 6, groups: [{ n: 8, kind: "shell" }, { n: 6, kind: "crab" }, { n: 9, kind: "octopus" }, { n: 7, kind: "shark" }] },
      ] },
    { id: 3, name: "第三关", range: "1 ~ 10", mode: "collect",
      tip: "点一只收一只。收够数就停手,别多收哦!",
      rounds: [
        { target: 4, kind: "seahorse" },
        { target: 7, kind: "clown" },
        { target: 9, kind: "croc" },
      ] },
    { id: 4, name: "第四关", range: "11 ~ 19", mode: "find",
      tip: "满 10 只装一小盒。1 盒 + 几只,就是「十几」。",
      rounds: [
        { target: 13, groups: [{ n: 11, kind: "fish" }, { n: 13, kind: "star" }, { n: 15, kind: "jelly" }, { n: 12, kind: "shell" }] },
        { target: 17, groups: [{ n: 14, kind: "croc" }, { n: 16, kind: "octopus" }, { n: 17, kind: "fish2" }, { n: 19, kind: "jelly" }] },
        { target: 19, groups: [{ n: 12, kind: "turtle" }, { n: 18, kind: "fish" }, { n: 19, kind: "crab" }, { n: 15, kind: "star" }] },
      ] },
    { id: 5, name: "第五关", range: "20 ~ 99", mode: "find",
      tip: "几盒就是几个十。几盒 + 几只,先读十再读个。",
      rounds: [
        { target: 34, groups: [{ n: 23, kind: "fish" }, { n: 34, kind: "dolphin" }, { n: 41, kind: "jelly" }, { n: 30, kind: "shell" }] },
        { target: 56, groups: [{ n: 45, kind: "crab" }, { n: 60, kind: "octopus" }, { n: 56, kind: "turtle" }, { n: 39, kind: "fish2" }] },
        { target: 72, groups: [{ n: 68, kind: "jelly" }, { n: 72, kind: "fish" }, { n: 81, kind: "crab" }, { n: 59, kind: "star" }] },
      ] },
    { id: 6, name: "第六关", range: "第几", mode: "ordinal",
      tip: "看清从哪边数起 —— 有旗子那边就是第 1 只。",
      rounds: [
        { count: 6, kind: "seahorse", pos: 3, dir: "lr" },
        { count: 7, kind: "fish",     pos: 5, dir: "rl" },
        { count: 6, kind: "crab",     pos: 2, dir: "tb" },
        { count: 8, kind: "turtle",   pos: 6, dir: "bt" },
        { count: 9, kind: "jelly",    pos: 4, dir: "lr" },
        { count: 7, kind: "clown",    pos: 3, dir: "rl" },
      ] },
    { id: 7, name: "第七关", range: "比多少", mode: "compare",
      tip: "两群都数一数,再点数量多(或少)的那一群。",
      rounds: [
        { want: "more",  groups: [{ n: 4, kind: "fish" }, { n: 7, kind: "star" }, { n: 2, kind: "shell" }] },
        { want: "less",  groups: [{ n: 9, kind: "crab" }, { n: 5, kind: "jelly" }, { n: 8, kind: "croc" }] },
        { want: "more",  groups: [{ n: 6, kind: "seahorse" }, { n: 10, kind: "turtle" }, { n: 3, kind: "octopus" }, { n: 8, kind: "star" }] },
        { want: "less",  groups: [{ n: 11, kind: "puffer" }, { n: 14, kind: "fish2" }, { n: 13, kind: "lobster" }] },
      ] },
    { id: 8, name: "第八关", range: "1 ~ 20", mode: "collect",
      tip: "大搜集!边游边数,刚好收够才通关。",
      rounds: [
        { target: 12, kind: "fish" },
        { target: 15, kind: "seahorse" },
      ] },
  ],
};

/* 生物:名字 + 主色(与 Blender 材质一致)。图鉴插画在 art/art_<kind>.png */
const KINDS = {
  fish:     { name: "热带鱼", color: 0xF5A25C },
  fish2:    { name: "蝴蝶鱼", color: 0x5AA9E6 },
  star:     { name: "海星",   color: 0xEF6F6C },
  shell:    { name: "贝壳",   color: 0xF2A8BE },
  crab:     { name: "小螃蟹", color: 0xE0563F },
  jelly:    { name: "水母",   color: 0xA88FE0 },
  turtle:   { name: "海龟",   color: 0x7FD48A },
  octopus:  { name: "章鱼",   color: 0xD06FAE },
  seahorse: { name: "海马",   color: 0xE8873C },
  shark:    { name: "鲨鱼",   color: 0x7A96B0 },
  croc:     { name: "鳄鱼",   color: 0x5F9E58 },
  clown:    { name: "小丑鱼", color: 0xF58220 },
  puffer:   { name: "河豚",   color: 0xF0D48A },
  dolphin:  { name: "海豚",   color: 0x8FA9C4 },
  lobster:  { name: "龙虾",   color: 0xD8452F },
  ray:      { name: "蝠鲼",   color: 0xB8C6D4 },
};
