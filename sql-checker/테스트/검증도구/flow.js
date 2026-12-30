// EXEC(@s) 앞의 SET을 맞게 찾는지: 무작위 분기, 반복, TRY 스크립트를 실제로 돌려 비교
const {split,tokenize,dynText}=require("./core.js"),fs=require("fs"),{execFileSync}=require("child_process");
let seed=+process.argv[2]||3;const R=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return(seed>>8)%n},pick=a=>a[R(a.length)];
let v,site,lp,lb;const set=()=>pick(["SET","SET","SELECT"])+" @s = 'SELECT "+(++v)+"'",ex=()=>`SELECT 'k${++site}'\nEXEC (@s)`;
const c=()=>pick(["@a = 1","@a = 0","1 = 1","@s LIKE '%1%'"]);
function it(d){switch(R(d>2?8:15)){case 0:case 1:return set();case 2:case 3:case 4:return ex();case 5:return "PRINT @s";case 6:return "EXEC #p @s OUTPUT";case 7:return "SET @a = 1 - @a";
 case 8:return "IF "+c()+" "+pick([set(),"PRINT 1","SET @a = 1"]);case 9:return `IF ${c()} ${pick([set(),"PRINT 1"])}\nELSE ${pick([set(),"PRINT 2"])}`;case 10:return `IF ${c()}\nBEGIN\n${b(d+1)}\nEND\nELSE\nBEGIN\n${b(d+1)}\nEND`;
 case 11:{const n=++lp;return `DECLARE @i${n} int = 0\nWHILE @i${n} < ${R(3)}\nBEGIN\nSET @i${n} += 1\n${b(d+1)}\n${pick(["","IF @a = 1 BREAK","IF @a = 0 CONTINUE"])}\n${b(d+1)}\nEND`}
 case 12:return `BEGIN TRY\n${b(d+1)}\n${pick(["","SELECT 1/0"])}\n${b(d+1)}\nEND TRY\nBEGIN CATCH\n${b(d+1)}\nEND CATCH`;
 case 13:{const n=++lb;return `IF ${c()} GOTO l${n}\n${set()}\n${pick(["PRINT 1","SELECT @a = @a"])}\nl${n}:\n${pick(["PRINT 3",set()])}`} default:return `BEGIN\n${b(d+1)}\nEND`}}
function b(d){return Array.from({length:1+R(3)},()=>it(d)).join("\n")}
const S=Array.from({length:2500},()=>{v=site=lp=lb=0;return "DECLARE @s varchar(50) = 'SELECT 0', @a int = "+R(2)+"\n"+b(0)+"\n"+b(0)});
fs.writeFileSync("t3.json",JSON.stringify(S));
execFileSync("python3",["-c",`
import pymssql,json,os
k=pymssql.connect('172.17.0.2','sa',open(os.path.expanduser('~/w/.sapw')).read().strip(),'tempdb',autocommit=True).cursor();k.execute("CREATE PROC #p @x varchar(50) OUTPUT AS SET @x='SELECT 999'");o=[]
for s in json.load(open('t3.json')):
    r=[];e=''
    try:
        k.execute(s)
        while True:
            if k.description: r+=[str(x[0]) for x in k.fetchall()]
            if not k.nextset(): break
    except Exception as x: e=str(x)[:80]
    o.append([r,e])
json.dump(o,open('t3.out','w'))`]);
const O=JSON.parse(fs.readFileSync("t3.out"));let sites=0,known=0,runs=0,err=0;const bad=[];
S.forEach((s,i)=>{const T=tokenize(s).T,P=split(s,T,[]),m={};P.forEach((z,k)=>{if(z.verb==="EXEC"&&z.a[1].v==="("){const id=P[k-1].a[1].v;const d=dynText(s,P,k);sites++;if(d&&!d.hole){known++;m[id]=d.texts[0].x.replace("SELECT ","")}}});
 const [r,e]=O[i];if(e)err++;r.forEach((x,j)=>{if(/^k/.test(x)&&m[x]!==undefined&&r[j+1]!==undefined&&/^\d+$/.test(r[j+1])){runs++;if(r[j+1]!==m[x])bad.push(x+" 예상 "+m[x]+" 실제 "+r[j+1]+"\n"+s)}})});
console.log({스크립트:S.length,EXEC:sites,읽음:known,실행비교:runs,틀림:bad.length,오류:err});bad.sort((a,b)=>a.length-b.length);console.log(bad.slice(0,2).join("\n~~\n"));
