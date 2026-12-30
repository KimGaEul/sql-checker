// node cmp.js in.json : 공식 해석기와 비교
const {check}=require("./core.js"),fs=require("fs"),{execFileSync}=require("child_process");
const A=JSON.parse(fs.readFileSync(process.argv[2],"utf8")).map(x=>({n:x.n,s:x.s.replace(/\r\n?/g,"\n")}));
const O=JSON.parse(execFileSync("dotnet",[__dirname+"/out/orc.dll"],{input:JSON.stringify(A),maxBuffer:1<<30}));
let ok=0,bad=0,perr=0,ev=0,stm=0;const miss=[],extra=[],crash=[];
A.forEach((x,i)=>{const o=O[i];if(o.err){perr++;return}stm+=o.stm;
 let m;try{m=check(x.s,"E")}catch(e){crash.push(x.n+" "+e.message);return}
 const z=m.filter(r=>r.rule===0&&/안 닫힌/.test(r.sql));if(z.length)extra.push(x.n+" 안닫힘 "+z[0].line);
 const L=x.s.split("\n"),a=o.ev.map(e=>e.replace("~","")),b=m.filter(r=>!r.dyn&&[1,2,3,4,5,7,8,9].includes(r.rule)).map(r=>r.rule+"@"+r.line);ev+=a.length;
 const cnt=l=>l.reduce((q,k)=>(q[k]=(q[k]||0)+1,q),{}),ca=cnt(a),cb=cnt(b);let d=0;
 for(const k in ca)if((cb[k]||0)<ca[k]){d=1;miss.push((x.n||x.s.replace(/\n/g," ⏎ ").slice(0,170))+" ▶ "+k+" "+(x.n?L[k.split("@")[1]-1].trim().slice(0,110):""))}
 for(const k in cb)if((ca[k]||0)<cb[k]){d=1;extra.push((x.n||x.s.replace(/\n/g," ⏎ ").slice(0,170))+" ▶ "+k+" "+(x.n?L[k.split("@")[1]-1].trim().slice(0,110):""))}
 d?bad++:ok++});
console.log({ok,bad,perr,ev,stm,miss:miss.length,extra:extra.length,crash});const N=+process.argv[3]||25;
console.log("--놓침\n"+miss.slice(0,N).join("\n"));console.log("--괜히\n"+extra.slice(0,N).join("\n"));
