const {check}=require("./core.js"),{execFileSync}=require("child_process"),fs=require("fs"),os=require("os");
let seed=+process.argv[2]||1;const R=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return (seed>>8)%n},pick=a=>a[R(a.length)];
const upd="UPDATE dbo.w SET a = a WHERE a = 1";
const err=["@@ERROR <> 0","@@ERROR <> 0 AND @@TRANCOUNT > 0","XACT_STATE() = -1"];
function item(d){switch(R(d>2?9:14)){
 case 0:case 1:return pick(["BEGIN TRAN","BEGIN TRANSACTION","BEGIN TRAN x1"]);
 case 2:case 3:return pick(["COMMIT","COMMIT TRAN","COMMIT TRANSACTION x1","COMMIT WORK"]);
 case 4:return "ROLLBACK"; case 5:return upd; case 6:return "IF @@TRANCOUNT > 0 "+pick(["COMMIT","ROLLBACK TRAN"]);
 case 7:return "IF "+pick(err)+" "+pick(["ROLLBACK","BEGIN ROLLBACK RETURN END"]); case 8:return "IF @@ERROR <> 0 ROLLBACK ELSE COMMIT";
 case 9:return "BEGIN\n"+body(d+1)+"\nEND"; case 10:case 11:return "BEGIN TRY\n"+body(d+1)+"\nEND TRY\nBEGIN CATCH\nSELECT 'CAUGHT'\nIF @@TRANCOUNT > 0 ROLLBACK\nEND CATCH";
 case 12:return "IF @@TRANCOUNT = 0 BEGIN TRAN"; default:return "IF @@TRANCOUNT > 0 BEGIN\n"+upd+"\nSAVE TRAN s1\n"+upd+"\nROLLBACK TRAN s1\nEND";}}
function body(d){return Array.from({length:1+R(4)},()=>item(d)).join("\n")}
const S=Array.from({length:3000},()=>body(0));
fs.writeFileSync("t.json",JSON.stringify(S));execFileSync("python3",["run.py"]);const O=JSON.parse(fs.readFileSync("t.out"));
let ok=0,skip=0,miss=[],extra=[];
S.forEach((s,i)=>{const [e,t]=O[i];if(e){skip++;return}const f=check(s,"E").filter(r=>r.rule===10).length;(t>0)===(f>0)?ok++:(t?miss:extra).push(`T=${t} f=${f}\n${s}`)});
console.log({ok,skip,miss:miss.length,extra:extra.length});for(const k of[miss,extra]){k.sort((a,b)=>a.length-b.length);console.log("-----\n"+k.slice(0,4).join("\n~~\n"))}
