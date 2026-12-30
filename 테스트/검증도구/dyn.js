const {check,split,tokenize}=require("./core.js");const A=JSON.parse(require("fs").readFileSync("data/m.json"));
let tot=0,lit=0,vr=0,mod=0,h=[],kinds={};
for(const x of A){let r;try{r=check(x.s,"E")}catch(e){continue}const z=r.filter(q=>q.rule===0);if(!z.length)continue;mod++;h.push(z.length);tot+=z.length;
 for(const q of z){const k=/^exec(ute)?\s*\(\s*N?'[^+]*'\s*\)/i.test(q.sql)||/sp_executesql\s+(@\w+\s*=\s*)?N?'/i.test(q.sql)?"문자열 그대로":/안 닫힌/.test(q.sql)?"안닫힘":/^exec(ute)?\s+(@\w+\s*=\s*)?@\w+/i.test(q.sql)?"프로시저이름변수":"변수/조립";kinds[k]=(kinds[k]||0)+1}}
console.log({모듈:mod,총:tot,최대:Math.max(...h),kinds});
