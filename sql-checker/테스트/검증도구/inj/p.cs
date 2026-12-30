using Microsoft.SqlServer.TransactSql.ScriptDom; using System.Text.Json; using System.Text;
// 문장 사이마다 위험 구문을 끼워 넣고 세미콜론을 걷어낸다
var inp=JsonSerializer.Deserialize<List<Dictionary<string,string>>>(Console.In.ReadToEnd())!;
var res=new List<object>(); string[] I={"TRUNCATE TABLE dbo.zz","DELETE dbo.zz","DROP TABLE dbo.zz","CREATE INDEX i ON dbo.zz(a)","UPDATE dbo.zz SET a=1","ALTER TABLE dbo.zz ADD b int NOT NULL DEFAULT 0","ALTER INDEX i ON dbo.zz REBUILD","DROP INDEX i ON dbo.zz","ALTER TABLE dbo.zz DROP COLUMN c"};
int c=0,skip=0;
foreach(var d in inp){
  var p=new TSql160Parser(true); var f=p.Parse(new StringReader(d["s"]),out var e); if(e.Count>0)continue;
  var v=new V(); f.Accept(v); var pos=v.P.Distinct().ToHashSet(); if(pos.Count==0)continue;
  foreach(var strip in new[]{true,false}){
  var sb=new StringBuilder(); var T=f.ScriptTokenStream;
  foreach(var t in T){
    if(t.TokenType==TSqlTokenType.EndOfFile)break;
    if(strip&&t.TokenType==TSqlTokenType.Semicolon)sb.Append(' '); else sb.Append(t.Text);
    if(pos.Contains(t.Offset+t.Text.Length)) sb.Append((c%3==0?"\n":c%3==1?" ":"\n\t")+I[c++%I.Length]+(c%2==0?"\n":" "));
  }
  var s=sb.ToString(); p.Parse(new StringReader(s),out e); if(e.Count>0){skip++;continue;}
  res.Add(new{n=d["n"]+(strip?"/s":""),s}); }
}
Console.Error.WriteLine($"made {res.Count} skipped {skip} injected {c}"); Console.WriteLine(JsonSerializer.Serialize(res));
class V:TSqlFragmentVisitor{public List<int> P=new();
 public override void Visit(StatementList l){foreach(var s in l.Statements)P.Add(s.StartOffset+s.FragmentLength);}
 public override void Visit(TSqlBatch b){if(b.Statements.Count==1&&b.Statements[0] is ProcedureStatementBodyBase)return;foreach(var s in b.Statements)P.Add(s.StartOffset+s.FragmentLength);}}
