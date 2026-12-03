module.exports = async ({ ev }) => {
  const P = (l, v) => console.log('  ' + l + ' = ' + JSON.stringify(v));
  for (const lv of [0, 1, 4]) {
    const r = await ev(`(() => { const out=[];
      for (let rd=0; rd<3; rd++) { const q = QQ.roundOf(${lv}, rd, 7);
        out.push(rd+1+'题: '+q.n+'人 | '+q.tip+' | 答:'+JSON.stringify(q.ans)); }
      return out; })()`);
    console.log(`第${lv+1}关:`); r.forEach(x => console.log('    ' + x));
  }
};
