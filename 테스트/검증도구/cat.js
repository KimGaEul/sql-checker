// 이어 붙이기 결과가 실제 MSSQL이 만든 글과 같은지
const {split,tokenize,dynText}=require("./core.js"),fs=require("fs"),{execFileSync}=require("child_process");
let seed=+process.argv[2]||5;const R=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return(seed>>8)%n},pick=a=>a[R(a.length)];
const lit=()=>pick(["","N"])+"'"+Array.from({length:R(6)},()=>pick(["DROP TABLE ","''","a"," ","\n","[x]","--c\n","한글","''''",";","+","(",")","WHERE a=1 "])).join("")+"'";
const val={"@d":"my]db","@t":"o'x","@i":"0"};
const part=()=>pick([lit,lit,lit,()=>"QUOTENAME("+pick(["@d","@t"])+")",()=>"QUOTENAME(@d, '\"')",()=>"QUOTENAME(@t,'''')",()=>"CONVERT(nvarchar(10), @i)",()=>"CAST(@i AS varchar(10))",()=>"CHAR("+pick([32,10,13,9,39,65])+")",
 ()=>"CASE @i WHEN "+R(2)+" THEN "+lit()+" ELSE "+lit()+" END",()=>"@d"])();
const E=Array.from({length:3000},()=>Array.from({length:2+R(6)},part).join(pick([" + ","+","\n  + "])));
fs.writeFileSync("t2.json",JSON.stringify(E));
execFileSync("python3",["-c",`
import pymssql,json,os
c=pymssql.connect('172.17.0.2','sa',open(os.path.expanduser('~/w/.sapw')).read().strip(),'tempdb',autocommit=True,charset='UTF-8');k=c.cursor();o=[]
for e in json.load(open('t2.json')):
    k.execute("DECLARE @d sysname=N'my]db',@t sysname=N'o''x',@i int=0; DECLARE @s nvarchar(max)="+e.replace("'한글","'한글")+"; SELECT CAST(@s AS nvarchar(max))"); o.append(k.fetchone()[0])
json.dump(o,open('t2.out','w'))`]);
const O=JSON.parse(fs.readFileSync("t2.out"));let ok=0,bad=[],nul=0;
E.forEach((e,i)=>{const s="DECLARE @i int\nSET @s = "+e+"\nEXEC (@s)";const S=split(s,tokenize(s).T,[]);const d=dynText(s,S,S.length-1);if(!d){nul++;return}
 const q=d.texts.map(t=>t.x.replace(/\[\uE002(@\w)\uE001\]/g,(m,v)=>"["+val[v].replace(/]/g,"]]")+"]").replace(/'\uE000(@t)\uE001'/g,(m,v)=>"'"+val[v].replace(/'/g,"''")+"'").replace(/[\uE000\uE003](@\w)\uE001/g,(m,v)=>val[v]));
 const norm=x=>x.replace(/\r/g,'\n').replace(/\t/g,' ').replace(/한글/g,'??').replace(/"my]db"/g,'[my]]db]'); const real=norm(O[i]); const alt=q.some(x=>norm(x)===real);
 alt?ok++:bad.push(e+"\n 실제 "+JSON.stringify(real)+"\n 우리 "+JSON.stringify(q.slice(0,3)))});
console.log({ok,nul,bad:bad.length});console.log(bad.slice(0,4).join("\n~~\n"));
