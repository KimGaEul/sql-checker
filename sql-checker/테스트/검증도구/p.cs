using Microsoft.SqlServer.TransactSql.ScriptDom; using System.Text.Json;
// stdin: JSON array of {n,s}; stdout: JSON array of {n,err,ev:["rule@line"]}
var inp=JsonSerializer.Deserialize<List<Dictionary<string,string>>>(Console.In.ReadToEnd())!;
var res=new List<object>();
foreach(var d in inp){
  var p=new TSql160Parser(true); var f=p.Parse(new StringReader(d["s"]),out var errs); var v=new V();
  if(errs.Count==0) f.Accept(v);
  res.Add(new{n=d["n"],err=errs.Count==0?"":errs[0].Line+":"+errs[0].Message,ev=v.E,stm=v.N});
}
Console.WriteLine(JsonSerializer.Serialize(res));
class V:TSqlFragmentVisitor{
  public List<string> E=new(); public int N;
  void A(int r,TSqlFragment f)=>E.Add(r+"@"+f.StartLine);
  static bool Tmp(SchemaObjectName? s)=>s!=null&&s.BaseIdentifier.Value.StartsWith("#")&&!s.BaseIdentifier.Value.StartsWith("##");
  public override void Visit(TSqlStatement s){N++;}
  void Dml(UpdateDeleteSpecificationBase s,TSqlFragment verb){
    if(s.WhereClause!=null&&!(s.WhereClause.SearchCondition!=null&&True(s.WhereClause.SearchCondition)))return;
    if(s.Target is VariableTableReference)return;
    if(s.Target is NamedTableReference n){
      if(Tmp(n.SchemaObject))return;
      if(s.FromClause!=null&&n.SchemaObject.Identifiers.Count==1){var a=new Al{w=n.SchemaObject.BaseIdentifier.Value};s.FromClause.Accept(a);if(a.tmp)return;}
    }
    A(1,verb);
  }
  static bool True(BooleanExpression b)=>b switch{BooleanParenthesisExpression p=>True(p.Expression),
    BooleanBinaryExpression x=>x.BinaryExpressionType==BooleanBinaryExpressionType.And?True(x.FirstExpression)&&True(x.SecondExpression):True(x.FirstExpression)||True(x.SecondExpression),
    BooleanComparisonExpression c=>c.ComparisonType==BooleanComparisonType.Equals&&c.FirstExpression is Literal l&&c.SecondExpression is Literal m&&l.Value==m.Value,_=>false};
  public override void Visit(AlterTableConstraintModificationStatement s){if(!Tmp(s.SchemaObjectName)&&s.ExistingRowsCheckEnforcement==ConstraintEnforcement.Check&&s.ConstraintEnforcement==ConstraintEnforcement.Check)A(9,s);}
  class Al:TSqlFragmentVisitor{public string w="";public bool tmp;
    public override void Visit(NamedTableReference n){if(n.Alias!=null&&n.Alias.Value.Equals(w,StringComparison.OrdinalIgnoreCase)&&n.SchemaObject.BaseIdentifier.Value.StartsWith("#"))tmp=true;}
    public override void Visit(VariableTableReference n){if(n.Alias!=null&&n.Alias.Value.Equals(w,StringComparison.OrdinalIgnoreCase))tmp=true;}}
  public override void Visit(UpdateStatement s)=>Dml(s.UpdateSpecification,s.UpdateSpecification);
  public override void Visit(DeleteStatement s)=>Dml(s.DeleteSpecification,s.DeleteSpecification);
  public override void Visit(DropTableStatement s){if(s.Objects.Any(o=>!Tmp(o)))A(2,s);}
  public override void Visit(DropDatabaseStatement s)=>A(2,s);
  public override void Visit(TruncateTableStatement s){if(!Tmp(s.TableName))A(3,s);}
  static bool On(IEnumerable<IndexOption> o)=>o.OfType<OnlineIndexOption>().Any(x=>x.OptionState==OptionState.On);
  public override void Visit(CreateIndexStatement s){if(!Tmp(s.OnName)&&!On(s.IndexOptions))A(s.Clustered==true?4:5,s);}
  public override void Visit(CreateColumnStoreIndexStatement s){if(!Tmp(s.OnName)&&!On(s.IndexOptions))A(s.Clustered==true?4:5,s);}
  public override void Visit(AlterIndexStatement s){if(s.AlterIndexType==AlterIndexType.Rebuild&&!Tmp(s.OnName)&&!On(s.IndexOptions))A(4,s);}
  public override void Visit(DropIndexStatement s){foreach(var c in s.DropIndexClauses){
     if(c is DropIndexClause d){if(!Tmp(d.Object)&&!On(d.Options)){A(4,s);return;}}
     else if(c is BackwardsCompatibleDropIndexClause b){var ids=b.Index.Identifiers;if(ids.Count<2||!ids[ids.Count-2].Value.StartsWith("#")){A(4,s);return;}}}}
  public override void Visit(AlterTableDropTableElementStatement s){if(!Tmp(s.SchemaObjectName)&&s.AlterTableDropTableElements.Any(e=>e.TableElementType==TableElementType.Column))E.Add("2@"+s.StartLine+"~");}
  public override void Visit(AlterTableRebuildStatement s){if(!Tmp(s.SchemaObjectName)&&!On(s.IndexOptions))A(4,s);}
  public override void Visit(AlterTableAlterColumnStatement s){if(!Tmp(s.SchemaObjectName))A(7,s);}
  public override void Visit(AlterTableAddTableElementStatement s){
    if(Tmp(s.SchemaObjectName))return;
    void Con(ConstraintDefinition c,TSqlFragment at){
      if(c is ForeignKeyConstraintDefinition||c is CheckConstraintDefinition){if(s.ExistingRowsCheckEnforcement!=ConstraintEnforcement.NoCheck)A(9,at);}
      if(c is UniqueConstraintDefinition u&&!On(u.IndexOptions))A(4,at);
    }
    foreach(var c in s.Definition.ColumnDefinitions){
      if(c.Constraints.OfType<NullableConstraintDefinition>().Any(n=>!n.Nullable)&&(c.DefaultConstraint!=null))A(8,c);
      foreach(var k in c.Constraints)Con(k,c);
    }
    foreach(var c in s.Definition.TableConstraints)Con(c,c);
  }
}
