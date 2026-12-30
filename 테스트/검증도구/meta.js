// 같은 SQL을 그냥 넣었을 때와 문자열로 감싸 EXEC 했을 때 결과가 같은지
const {check}=require("./core.js"),A=JSON.parse(require("fs").readFileSync(process.argv[2]));let ok=0,bad=[],N=+process.argv[3]||1e9;
const sig=(r,d)=>r.filter(x=>x.rule&&x.rule!==10).map(x=>x.rule+x.lv+"@"+(x.line-d)).sort().join(" ");
A.slice(0,N).forEach(({s},i)=>{s=s.replace(/\r\n?/g,"\n");const p=check(s,"E");if(p.some(r=>r.lv==="못봄"))return;const q=s.replace(/'/g,"''"),c=s.length>>1;
 const h=(s.slice(0,c)).replace(/'/g,"''")+"'\n + N'"+s.slice(c).replace(/'/g,"''");
 const w=[["EXEC(N'"+q+"')",0],["DECLARE @q nvarchar(max) = N'"+q+"'\nPRINT @q\nEXEC sys.sp_executesql @q",0],["\nSET @q = N'"+q+"';\nIF @run = 1 EXEC (@q)",1]][i%3];
 const g=check(w[0],"E");if(sig(p,0)===sig(g,w[1])&&!g.some(r=>r.lv==="일부"&&!p.some(z=>z.rule===0)))ok++;else bad.push(s.slice(0,200)+"\n  원래 "+sig(p,0)+"\n  감쌈 "+sig(g,w[1])+" "+g.filter(r=>!r.rule).map(r=>r.lv));
 const g2=check("EXEC(N'"+h+"')","E").filter(r=>r.rule&&r.rule!==10).length;if(g2!==p.filter(r=>r.rule&&r.rule!==10).length)bad.push("둘로 나눔: "+s.slice(0,200));});
console.log({ok,bad:bad.length});console.log(bad.slice(0,4).join("\n~~\n"));
