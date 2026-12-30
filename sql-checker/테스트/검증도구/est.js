// 계획 숫자 확인용: 빈칸 종류별로 몇 곳이나 읽히는지 세기
const {check,split,tokenize}=require("./core.js"),fs=require("fs");
function est(src){src=src.replace(/\r\n?/g,"\n");const {T}=tokenize(src),S=split(src,T,[]);const out=[];const num=new Set();
 for(const s of S)if(s.verb==="DECLARE")s.a.forEach((t,i)=>{if(t.t==="var"&&/^(int|bigint|smallint|tinyint|bit)$/i.test((s.a[i+1]||{}).v||""))num.add(t.v.toLowerCase())});
 function terms(a){const r=[];let k=0,c=[];for(const t of a){if(t.v==="("&&t.t==="p")k++;if(t.v===")"&&t.t==="p")k--;if(t.t==="p"&&t.v==="+"&&!k){r.push(c);c=[]}else c.push(t)}r.push(c);return r}
 function kind(x){if(!x.length)return"X";if(x.length===1&&x[0].t==="str")return"L";const u=x.map(t=>t.v).join(" ");
  if(x[0].up==="QUOTENAME")return"N";if(/^(CONVERT|CAST|STR)$/.test(x[0].up)&&x.filter(t=>t.t==="var").length&&x.filter(t=>t.t==="var").every(t=>num.has(t.v.toLowerCase())))return"#";
  if(x[0].up==="CASE"&&x.every((t,i)=>!(/^(THEN|ELSE)$/.test(t.up))||x[i+1].t==="str"&&/^(WHEN|ELSE|END)$/.test((x[i+2]||{}).up)))return"C";return"?"}
 S.forEach((s,i)=>{const ex=/^EXEC(UTE)?$/.test(s.verb);if(!ex)return;let a=s.a,e=null;
  if(a[1]&&a[1].v==="("&&a[1].t==="p"){let k=0,j=1;for(;j<a.length;j++){if(a[j].t==="p"&&a[j].v==="(")k++;if(a[j].t==="p"&&a[j].v===")"&&!--k)break}e=a.slice(2,j)}
  else{const j=a.findIndex(t=>/^sp_executesql$/i.test(t.v));if(j<0){let q=a[1]&&a[1].t==="var"?(a[2]&&a[2].v==="="?3:1):0;if(q&&a[q]&&a[q].t==="var")out.push([a[0].line,"이름변수"]);return}
   let q=j+1;if(a[q+1]&&a[q+1].v==="=")q+=2;let z=q;while(z<a.length&&!(a[z].t==="p"&&a[z].v===","))z++;e=a.slice(q,z)}
  let all=terms(e);
  if(all.length===1&&all[0].length===1&&all[0][0].t==="var"){const v=all[0][0].v.toLowerCase(),p=S[i-1];
   if(p&&/^(SET|SELECT)$/.test(p.verb)&&p.a[1]&&p.a[1].v.toLowerCase()===v&&p.a[2].v==="="&&p.mod===s.mod)all=terms(p.a.slice(3));else{out.push([a[0].line,"바로 앞에 없음"]);return}}
  const k=all.map(kind);out.push([a[0].line,k.every(c=>c==="L")?"전부 글자":k.includes("?")||k.includes("X")?"모르는 빈칸":"형태 확실",k.join("")])});return out}
module.exports=est;
if(require.main===module){const f=process.argv[2];if(f){const s=fs.readFileSync(f,"utf8");console.log(check(s,"E").map(r=>[r.line,r.lv,r.rule,r.sql.slice(0,60)].join(" | ")).join("\n"));console.log(est(s).map(x=>x.join(" ")).join("\n"))}
else{const c={};for(const x of JSON.parse(fs.readFileSync("data/m.json")))for(const r of est(x.s))c[r[1]]=(c[r[1]]||0)+1;console.log(c)}}
