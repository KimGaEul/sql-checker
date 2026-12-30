// 실행: node 규칙테스트.js  (Playwright + Chromium 필요. 점검기를 쓰기만 할 거면 필요 없음)
const {chromium}=require("playwright"),path=require("path"),fs=require("fs"),os=require("os");
const file="file://"+path.resolve(__dirname,fs.existsSync(__dirname+"/작업SQL점검기.html")?"":"..","작업SQL점검기.html");
// [이름, 에디션, SQL, 기대값 "규칙@줄" (0=못 봤음)]
const C=[
["1 UPDATE","E","UPDATE t SET a=1","1@1"],["1 DELETE","E","\n\nDELETE FROM dbo.t","1@3"],
["1 세미콜론 없이 이어짐","E","DELETE t\nSELECT * FROM x WHERE a=1","1@1"],
["1 NOCOUNT 뒤","E","SET NOCOUNT ON\nDELETE FROM t","1@2"],
["1 서브쿼리에만 WHERE","E","UPDATE t SET a=(SELECT MAX(b) FROM x WHERE c=1)","1@1"],
["1 IF/ELSE 안","E","IF @a=1\n DELETE t\nELSE\n UPDATE t SET a=1","1@2 1@4"],
["1 CASE","E","UPDATE t SET a=CASE WHEN b=1 THEN 1 ELSE 2 END\nDELETE x WHERE a=1","1@1"],
["1 JOIN 주의","E","UPDATE a SET x=1 FROM t a JOIN b ON a.i=b.i","1@1주"],["1 TOP 주의","E","DELETE TOP (100) FROM t","1@1주"],
["1 CTE 조건있음","E","WITH c AS (SELECT * FROM t WHERE a=1) DELETE FROM c","1@1주"],["1 CTE 조건없음","E",";WITH c AS (SELECT * FROM t) DELETE FROM c","1@1"],
["1x WHERE","E","UPDATE t SET a=1 WHERE i=1; DELETE FROM t WHERE i=2",""],["1x CTE WHERE","E","WITH c AS (SELECT ROW_NUMBER() OVER(ORDER BY a) r FROM t) DELETE c WHERE r>1",""],
["1x 통계","E","UPDATE STATISTICS dbo.t WITH FULLSCAN",""],["1x 임시","E","DELETE #t; DELETE @t; DELETE x FROM #t x",""],
["1x MERGE","E","MERGE t USING s ON t.i=s.i WHEN MATCHED THEN UPDATE SET a=1 WHEN NOT MATCHED BY SOURCE THEN DELETE;",""],
["1x FK CASCADE","E","CREATE TABLE z(i int REFERENCES p(i) ON DELETE CASCADE ON UPDATE SET NULL)",""],
["1x GRANT","E","GRANT SELECT, UPDATE, DELETE ON dbo.t TO u",""],["1x 트리거","E","CREATE TRIGGER tr ON t AFTER INSERT, UPDATE, DELETE AS IF UPDATE(a) PRINT 1",""],
["1x 커서","E","DECLARE c CURSOR FOR SELECT a FROM t FOR UPDATE OF a",""],
["1 프로시저 본문","E","CREATE OR ALTER PROC p @a AS int WITH EXECUTE AS OWNER AS\nBEGIN\nDELETE t\nEND\nGO\nDELETE u","1@3 1@6"],
["2 DROP","E","DROP TABLE a","2@1"],["2 IF EXISTS","E","DROP TABLE IF EXISTS a, #b","2@1"],["2 DB","E","DROP DATABASE d","2@1"],
["2 컬럼","E","ALTER TABLE t DROP COLUMN a","2@1"],["2 컬럼2","E","ALTER TABLE t DROP CONSTRAINT c, COLUMN a","2@1"],
["2x 임시","E","DROP TABLE #a, #b; DROP TABLE IF EXISTS [#c]",""],["2x 제약","E","ALTER TABLE t DROP CONSTRAINT c",""],["2x 프로시저","E","DROP PROC p; DROP VIEW v",""],
["3 TRUNCATE","E","TRUNCATE TABLE dbo.t","3@1"],["3 연속","E","TRUNCATE TABLE a\nTRUNCATE TABLE b","3@1 3@2"],["3x","E","TRUNCATE TABLE #t",""],["3x 문자열","E","PRINT 'TRUNCATE TABLE t'",""],
["4 CI","E","CREATE UNIQUE CLUSTERED INDEX i ON t(a)","4@1"],["4 REBUILD","E","ALTER INDEX ALL ON t REBUILD","4@1"],["4 OFF","E","ALTER INDEX i ON t REBUILD WITH (ONLINE=OFF)","4@1"],
["4 DROP","E","DROP INDEX i ON t","4@1"],["4 옛문법","E","DROP INDEX t.i","4@1"],["4 PK","E","ALTER TABLE t ADD CONSTRAINT pk PRIMARY KEY (a)","4@1"],["4 힙","E","ALTER TABLE t REBUILD","4@1"],
["4x ONLINE","E","CREATE CLUSTERED INDEX i ON t(a) WITH (FILLFACTOR=90, ONLINE = ON)",""],["4x 저우선","E","ALTER INDEX i ON t REBUILD WITH (ONLINE=ON (WAIT_AT_LOW_PRIORITY (MAX_DURATION=1, ABORT_AFTER_WAIT=SELF)))",""],["4x REORG","E","ALTER INDEX i ON t REORGANIZE",""],["4x 새 테이블","E","CREATE TABLE dbo.n(a int)\nGO\nCREATE CLUSTERED INDEX i ON [n](a)",""],
["4 IF 안 새 테이블","E","IF OBJECT_ID('n') IS NULL\nCREATE TABLE n(a int)\nCREATE CLUSTERED INDEX i ON n(a)","4@3"],
["4 다른 DB 동명","E","USE a\nGO\nCREATE TABLE n(a int)\nGO\nUSE b\nGO\nCREATE CLUSTERED INDEX i ON n(a)","4@7"],
["5 NCI","E","CREATE INDEX i ON t(a) INCLUDE (b) WHERE a>1","5@1"],["5x 제약은 4번","E","ALTER TABLE t ADD CONSTRAINT u UNIQUE(a)","4@1"],["실측 PK 넌클","E","ALTER TABLE t ADD CONSTRAINT p PRIMARY KEY NONCLUSTERED(a)","4@1"],["5 UNIQUE","S","CREATE UNIQUE NONCLUSTERED INDEX i ON t(a)","5@1"],["5x","E","CREATE INDEX i ON t(a) WITH(ONLINE=ON)",""],["5x 임시","E","CREATE INDEX i ON #t(a)",""],
["6","S","CREATE INDEX i ON t(a) WITH (ONLINE=ON)","6@1"],["6 줄","S","ALTER INDEX i ON t REBUILD\nWITH (ONLINE = ON)","6@2"],["6x E","E","ALTER INDEX i ON t REBUILD WITH (ONLINE = ON)",""],["6x OFF","S","CREATE INDEX i ON #t(a) WITH (ONLINE=OFF)",""],
["7","E","ALTER TABLE t ALTER COLUMN a bigint NOT NULL","7@1"],["7 S","S","ALTER TABLE t\n ALTER COLUMN a varchar(50)","7@1"],["7x 새","E","CREATE TABLE t(a int); ALTER TABLE dbo.t ALTER COLUMN a bigint",""],["7x 임시","E","ALTER TABLE #t ALTER COLUMN a bigint",""],
["8","E","ALTER TABLE t ADD a int NOT NULL CONSTRAINT d DEFAULT 0","8@1"],["8 여러개","S","ALTER TABLE t ADD\n a int NULL,\n b decimal(10,2) DEFAULT (0) NOT NULL","8@3"],["8x NULL","E","ALTER TABLE t ADD a int NULL DEFAULT 0",""],["8x 제약만","E","ALTER TABLE t ADD CONSTRAINT d DEFAULT 0 FOR a",""],
["9 FK","E","ALTER TABLE t ADD CONSTRAINT f FOREIGN KEY(a) REFERENCES p(a) ON DELETE CASCADE","9@1"],["9 CHECK","E","ALTER TABLE t WITH CHECK ADD CHECK (a>0)","9@1"],["9x","E","ALTER TABLE t WITH NOCHECK ADD CONSTRAINT f FOREIGN KEY(a) REFERENCES p(a)",""],["9x 새","E","CREATE TABLE t(a int)\nALTER TABLE t ADD CONSTRAINT c CHECK(a>0)",""],
["10","E","BEGIN TRAN\nUPDATE t SET a=1 WHERE i=1","10@1"],["10 두번째만","E","BEGIN TRAN;COMMIT\nBEGIN TRANSACTION","10@2"],["10 주석 커밋","E","BEGIN TRAN\n--COMMIT","10@1"],["10x","E","BEGIN TRAN; COMMIT TRAN",""],["10x TRY","E","BEGIN TRY BEGIN TRAN SELECT 1 COMMIT END TRY BEGIN CATCH ROLLBACK END CATCH",""],
["주석","E","-- DROP TABLE a\n/* DELETE t /* 중첩 */ DROP TABLE b */\nSELECT 'DELETE FROM t', N'it''s DROP TABLE x', [DROP TABLE y] FROM z",""],
["주석 뒤 줄번호","E","/*\n\n*/\r\nPRINT 'a\nb'\r\nDROP TABLE a","2@6"],
["동적","E","EXEC('DROP TABLE a'+@x)\nEXEC sp_executesql @s\nEXEC (@s)\nEXEC dbo.usp_x 1\nEXEC @r = dbo.usp_y","2@1 0@1 0@2 0@3"],
["따옴표 안 닫힘","E","PRINT 'abc\nDROP TABLE a","0@1"],["소문자","E","delete from 주문","1@1"],["USE","E","USE d DROP TABLE a","2@1"],
["ALTER 뒤 DROP","E","ALTER TABLE t ADD a int\nDROP TABLE b","2@2"],
// QA 1차에서 나온 것
["QA1 파티션","E","ALTER PARTITION FUNCTION PF_월() MERGE RANGE ('20200101')\nTRUNCATE TABLE dbo.주문\nDROP TABLE dbo.o\nDELETE FROM dbo.로그","3@2 2@3 1@4"],
["QA1 조인힌트","E","UPDATE a SET x=1 FROM dbo.a a LEFT MERGE JOIN dbo.b b ON a.id=b.id WHERE b.y=1\nDELETE dbo.로그\nTRUNCATE TABLE dbo.c\nGO\nDROP TABLE d","1@2 3@3 2@5"],
["QA2 GRANT","E","GRANT SELECT ON dbo.주문 TO u1 WITH GRANT OPTION\nDROP TABLE dbo.o\nDELETE dbo.로그","2@2 1@3"],
["QA3 D1","E","BEGIN TRY\nBEGIN TRAN\nUPDATE t SET a=1 WHERE id=1\nEND TRY\nBEGIN CATCH\nIF @@TRANCOUNT>0 ROLLBACK\nTHROW\nEND CATCH","10@2"],
["QA3 D2","E","BEGIN TRAN\nUPDATE a SET x=1 WHERE id=1\nGO\nBEGIN TRAN\nCOMMIT","10@1"],
["QA3 D3","E","BEGIN TRAN\nBEGIN TRAN\nDELETE t WHERE a=1\nCOMMIT","10@1"],
["QA3 D4","E","BEGIN TRAN\nSAVE TRAN sp1\nDELETE b WHERE id=1\nROLLBACK TRAN sp1","10@1"],
["QA3 DB옵션","E","BEGIN TRAN\nALTER DATABASE x SET SINGLE_USER WITH ROLLBACK IMMEDIATE\nDROP TABLE a","10@1 11@2 2@3"],
["QA3 오류때만 ROLLBACK","E","BEGIN TRAN\nDELETE t WHERE a=1\nIF @@ERROR<>0 BEGIN ROLLBACK RETURN END","10@1"],
["QA3x 정석","E","BEGIN TRY\nBEGIN TRAN\nDELETE t WHERE a=1\nCOMMIT\nEND TRY\nBEGIN CATCH\nIF @@TRANCOUNT>0 ROLLBACK;\nTHROW\nEND CATCH",""],
["QA3x IF ELSE","E","BEGIN TRAN\nIF @@ERROR<>0 ROLLBACK ELSE COMMIT",""],["QA3x 확인용 ROLLBACK","E","BEGIN TRAN\nDELETE t WHERE a=1\nROLLBACK",""],
["QA3x IF 블록 안","E","IF @a=1\nBEGIN\nBEGIN TRAN\nROLLBACK\nEND",""],
["QA3x 비교도구 배포 스크립트","E","BEGIN TRANSACTION\nGO\nPRINT 1\nGO\nIF @@ERROR <> 0 AND @@TRANCOUNT > 0 BEGIN ROLLBACK; END\nIF @@TRANCOUNT = 0 BEGIN INSERT INTO #e VALUES(1); BEGIN TRANSACTION; END\nGO\nIF @@TRANCOUNT>0 BEGIN PRINT 2 COMMIT TRANSACTION END ELSE PRINT 3",""],
["QA4","E","DROP INDEX a ON t WITH (ONLINE=ON), b ON t2","4@1"],["QA4x","E","DROP INDEX a ON t WITH (ONLINE=ON)",""],
["QA10 괄호","E","SELECT COUNT(* FROM t\nDROP TABLE x\nGO\nDROP TABLE y","0@1 2@4"],
["QA11 이름변경","E","CREATE TABLE dbo.b(a int)\nEXEC sp_rename 'dbo.b','b2'\nEXEC sp_rename 'dbo.a','b'\nALTER INDEX ALL ON dbo.b REBUILD","4@4"],
["QA12","E","UPDATE x SET a=1 FROM (SELECT TOP 10 * FROM dbo.t WHERE b=1) x","1@1주"],["QA12 조건없음","E","UPDATE x SET a=1 FROM (SELECT * FROM dbo.t) x","1@1"],
["재QA1","E","DELETE dbo.로그\nRECEIVE TOP(1) * FROM q WHERE h=@h","1@1"],
["재QA2","E","BEGIN TRAN\nSET @e=@@ERROR\nIF @e<>0 AND @@TRANCOUNT>0 ROLLBACK","10@1"],["재QA2x","E","BEGIN TRAN\nIF @@TRANCOUNT>0 ROLLBACK",""],
["재QA3","E","DELETE t WHERE a=1DROP TABLE x","2@1"],["재QA3x 숫자","E","DELETE t WHERE a=0xDEAD AND b=1.5e-3 AND c=1e5 AND d=.5",""],
["재QA4","E","CREATE TABLE dbo.n(a int)\nALTER SCHEMA old TRANSFER dbo.n\nALTER SCHEMA dbo TRANSFER s2.n\nALTER INDEX ALL ON dbo.n REBUILD","4@4"],
["재QA5","E","CREATE TRIGGER tr ON t FOR UPDATE AS\nSELECT CASE WHEN UPDATE(a) THEN 1 END",""],
["ALTER 뒤 SET ON","E","ALTER TABLE t SWITCH TO t2\nSET NOCOUNT ON\nDELETE t2","1@3"],["보안정책","E","ALTER SECURITY POLICY p ADD BLOCK PREDICATE dbo.f(a) ON dbo.t AFTER UPDATE",""],
["실측 XACT_STATE","E","BEGIN TRAN\nIF XACT_STATE() = -1 BEGIN ROLLBACK RETURN END","10@1"],
// 2차
["조립 글자","E","EXEC(N'\nDROP TABLE a;\nDELETE b')","2@2 1@3"],["조립 따옴표","E","EXEC('PRINT ''DROP TABLE a''\n DELETE b WHERE c=''x''')",""],
["조립 이름칸","E","SET @s=N'DROP TABLE '+QUOTENAME(@a)+'.'+QUOTENAME(@t)\nEXEC(@s)","2@1"],["조립 이름칸 안걸림","E","SET @s=N'ALTER DATABASE '+QUOTENAME(@d)+N' SET MULTI_USER'; EXEC sp_executesql @s",""],
["조립 숫자","E","DECLARE @i int, @s varchar(max)='KILL '+CAST(@i AS varchar(9))\nPRINT @s\nEXEC(@s)",""],["조립 숫자 아님","E","DECLARE @i varchar(9), @s varchar(max)='KILL '+CAST(@i AS varchar(9))\nEXEC(@s)","0@2"],
["조립 CASE","E","EXEC('SELECT 1')\nSET @s='DELETE t'+CASE WHEN @a=1 THEN ' WHERE a=1' ELSE '' END\nEXEC(@s)","1@2"],
["조립 모르는 칸","E","SET @s='DELETE t '+@w\nEXEC(@s)","1@1주 0@2"],["조립 모르는 칸 조건있음","E","SET @s='DELETE t WHERE a='+@w\nEXEC(@s)","0@2"],
["조립 조건부 SET","E","SET @s='SELECT 1'\nIF @a=1 SET @s='DROP TABLE x'\nEXEC(@s)","0@3"],["조립 이어붙임","E","SET @s='SELECT 1'\nSET @s+=' DROP TABLE x'\nEXEC(@s)","2@2 0@3"],
["조립 반복문","E","SET @s='SELECT 1'\nWHILE 1=1 BEGIN EXEC(@s) SET @s=@x END","0@2"],["조립 SELECT INTO","E","SET @s='SELECT 1'\nSELECT @s=a FROM t\nEXEC(@s)","0@3"],
["조립 중첩","E","EXEC('EXEC(''DROP TABLE a'')')","2@1"],["조립 중첩 못봄","E","EXEC('SELECT 1 EXEC(@x)')","0@1"],["조립 새 테이블","E","CREATE TABLE n(a int)\nEXEC('CREATE INDEX i ON n(a)')",""],
["조립 CREATE DB","E","EXEC('CREATE DATABASE x')",""],["조립 안닫힘","E","EXEC('SELECT ''abc')","0@1"],
["11","E","ALTER DATABASE d SET SINGLE_USER WITH ROLLBACK IMMEDIATE","11@1"],["11 AFTER","S","ALTER DATABASE CURRENT SET READ_COMMITTED_SNAPSHOT ON WITH ROLLBACK AFTER 5","11@1"],["11 OFFLINE","E","ALTER DATABASE d SET OFFLINE WITH ROLLBACK IMMEDIATE","11@1"],
["11x","E","ALTER DATABASE d SET MULTI_USER; ALTER DATABASE d SET RECOVERY SIMPLE WITH ROLLBACK IMMEDIATE",""],["11x NO_WAIT","E","ALTER DATABASE d SET SINGLE_USER WITH NO_WAIT",""],
["1=1","E","DELETE t WHERE 1=1","1@1"],["1=1 괄호","E","UPDATE t SET a=1 WHERE (1 = 1) OPTION (MAXDOP 1)","1@1"],["1=1 OR","E","DELETE t WHERE a=1 OR 1=1","1@1"],["'a'='a'","E","DELETE t WHERE 'a'='a' AND 1=1","1@1"],
["1=1x","E","DELETE t WHERE 1=1 AND a=1",""],["1=0x","E","DELETE t WHERE 1=0",""],["1=1 JOIN","E","DELETE a FROM t a JOIN b ON a.i=b.i WHERE 1=1","1@1주"],
["재검사","E","ALTER TABLE t WITH CHECK CHECK CONSTRAINT ALL","9@1"],["재검사x","E","ALTER TABLE t CHECK CONSTRAINT ALL; ALTER TABLE t WITH NOCHECK CHECK CONSTRAINT c",""],
// 2차 QA에서 나온 것
["2QA1a","E","SET @s=N'-- 정리'+CHAR(13)+CHAR(10)+N'DROP TABLE dbo.주문'\nEXEC(@s)","2@1"],["2QA1b","E","EXEC('SELECT 1 -- x'+CHAR(10)+'DELETE FROM dbo.t')","1@1"],
["2QA2","E","SET @q=N'EXEC '+QUOTENAME(@s)+N'.'+QUOTENAME(@p)\nEXEC(@q)","0@1"],["2QA2x 아는 프로시저","E","SET @q=N'EXEC '+QUOTENAME(@d)+N'.dbo.usp_a'\nEXEC(@q)",""],
["2QA3a","E","SET @q=N'EXEC '+QUOTENAME(@db)+N'.sys.sp_executesql N'+QUOTENAME(@i,'''')\nEXEC(@q)","0@1"],["2QA3b","E","EXEC('EXEC('+QUOTENAME(@i,'''')+')')","0@1"],["2QA3x 값 자리","E","SET @q='DELETE t WHERE a='+QUOTENAME(@v,'''')\nEXEC(@q)",""],
["2QA4a","E","SET @s=N'CREATE TABLE '+QUOTENAME(@t+N'_new')+N'(a int); ALTER INDEX ALL ON '+QUOTENAME(@t)+N' REBUILD;'\nEXEC(@s)","4@1"],["2QA4c","E","EXEC('CREATE TABLE '+QUOTENAME(@a+@b)+'(a int); ALTER INDEX ALL ON '+QUOTENAME(@a+@c)+' REBUILD')","4@1"],
["2QA4 숫자이름","E","DECLARE @i int,@j int\nEXEC('CREATE TABLE t_'+CAST(@i AS varchar(9))+'(a int); ALTER INDEX ALL ON t_'+CAST(@j AS varchar(9))+' REBUILD')","4@2"],["2QA4x 같은 변수","E","EXEC('CREATE TABLE '+QUOTENAME(@t)+'(a int); CREATE INDEX i ON '+QUOTENAME(@t)+'(a)')",""],
["2QA5a","E","CREATE TABLE dbo.o(a int)\nEXEC OtherDB.sys.sp_executesql N'CREATE CLUSTERED INDEX i ON dbo.o(a)'","4@2"],["2QA5a2","E","CREATE TABLE dbo.o(a int)\nEXEC('ALTER INDEX ALL ON dbo.o REBUILD') AT LINK1","4@2"],
["2QA5b","E","CREATE TABLE dbo.b(a int)\nEXEC('EXEC sp_rename ''dbo.b'',''b2''; EXEC sp_rename ''dbo.a'',''b''')\nALTER INDEX ALL ON dbo.b REBUILD","4@3"],
["2QA6","E","SET @s=N'EXEC(''SELECT 1; '\n+N'SELECT 2; '\n+N'DROP TABLE x'')'\nEXEC(@s)","2@3"],
["2QA7a","E","SET @s='DROP TABLE x'\nWHILE @i<0 SET @s='SELECT 1'\nEXEC(@s)","0@3"],["2QA7b","E","SET @s='DROP TABLE x';\nIF @a=1 GOTO r;\nSET @s='SELECT 1';\nSELECT @i=1\nr:\nEXEC(@s);","0@6"],
["2QA8","E","DELETE t WHERE a BETWEEN 1 AND 2 OR 1=1","1@1"],["2QA9","E","DECLARE @s varchar(20)\nSET @s='DELETE FROM dbo.주문 WHERE 주문일<''2020'''\nEXEC(@s)","0@3"],["2QA10","E","SET @s='SELECT 1'\nINSERT INTO #r EXEC(@s)",""],
// 2차 QA 재검사에서 나온 것
["3QA1","E","DECLARE @i int\nSET @s='UPDATE a SET x=1 WHERE id='+CONVERT(varchar(9),@i)+'DELETE dbo.b'\nEXEC(@s)","1@2"],["3QA2","E","SET @q=QUOTENAME(@s)+N'.'+QUOTENAME(@p)\nEXEC(@q)","0@1"],["3QA2b","E","DECLARE @i int\nEXEC('dbo.usp_'+CAST(@i AS varchar(9)))","0@2"],["3QA2x","E","EXEC(QUOTENAME(@db)+N'.dbo.usp_x 1')",""],
["3QA3a","E","SET @s='SELECT 1'\nIF @d=1 PRINT @s\nELSE EXEC(@s)",""],["3QA3b","E","SET @s='SELECT 1'\nIF @d=1 BEGIN PRINT @s END\nEXEC(@s)",""],["3QA3 ELSE SET","E","SET @s='SELECT 1'\nIF @d=1 PRINT 1\nELSE SET @s='DROP TABLE x'\nEXEC(@s)","0@4"],
["3QA3 TRY","E","SET @s='DROP TABLE x'\nBEGIN TRY\nSELECT 1/0\nSET @s='SELECT 1'\nEND TRY BEGIN CATCH END CATCH\nEXEC(@s)","0@6"],["3QA4 사이 문장","E","SET @s='SELECT 1'\nCREATE TABLE #r(a int)\nTRUNCATE TABLE #r\nEXEC dbo.l N'x'\nINSERT #r EXEC(@s)\nEXEC(@s)",""],
["3QA4 반복문","E","SET @s='SELECT 1'\nWHILE @i<3 BEGIN\nEXEC(@s)\nSET @i+=1\nEND",""],["3QA4 반복문 뒤 변경","E","SET @s='SELECT 1'\nWHILE @i<3 BEGIN\nEXEC(@s)\nSET @s='DROP TABLE x'\nEND","0@3"],["3QA4 OUTPUT","E","SET @s='SELECT 1'\nEXEC dbo.p @s OUTPUT\nEXEC(@s)","0@3"],["3QA4 FETCH","E","SET @s='SELECT 1'\nFETCH NEXT FROM c INTO @s\nEXEC(@s)","0@3"],["3QA4 UPDATE","E","SET @s='SELECT 1'\nUPDATE t SET @s=a WHERE a=1\nEXEC(@s)","0@3"],
["3QA5","E","SET @s=CAST(N'' AS nvarchar(max))+(N'SELECT '+CHAR(39)+'a'+CHAR(39))+CONVERT(nvarchar(max),N' DROP TABLE x')\nEXEC(@s)","2@1"],["3QA5 짧은 CAST","E","EXEC sp_executesql @s\nSET @s=CAST('DELETE t WHERE a=1' AS varchar(8))\nEXEC(@s)","0@1 0@3"],
["3QA7","E","SET @s=N'DELETE t "+" ".repeat(3900)+"'+N'"+" ".repeat(200)+" WHERE a=1'\nEXEC(@s)","0@2"],["3QA7x max","E","SET @s=CAST(N'' AS nvarchar(max))+N'DELETE t "+" ".repeat(3900)+"'+N'"+" ".repeat(200)+" WHERE a=1'\nEXEC(@s)",""],
// 마지막 QA에서 나온 것
["4QA 가","E","SET @s='DELETE '+QUOTENAME(@t)+' "+" ".repeat(3000)+"'+'"+" ".repeat(1500)+" WHERE a=1'\nEXEC(@s)","0@2"],
["4QA 나","E","SET @s='DELETE '+QUOTENAME(@t)+'"+" ".repeat(4100)+" WHERE a=1'\nEXEC(@s)","0@2"],
["4QA 다","E","DECLARE @i int\nSET @s='DELETE t'+'"+" ".repeat(4100)+" WHERE a='+CAST(@i AS nvarchar(9))\nEXEC(@s)","0@3"],
["4QA 라","E","SET @s='DELETE t'+NCHAR(10)+'"+" ".repeat(4100)+" WHERE a=1'\nEXEC(@s)","0@2"],
["4QA 마","E","SET @s='DELETE t'+CASE WHEN @a=1 THEN N' ' ELSE N'' END+'"+" ".repeat(4100)+" WHERE a=1'\nEXEC(@s)","0@2"],
["4QA x varchar만","E","SET @s='DELETE t'+CHAR(10)+'"+" ".repeat(4100)+" WHERE a=1'\nEXEC(@s)",""],
["4QA 매개변수 이름","E","SET @sql='SELECT 1'\nEXEC dbo.usp_log @sql=@sql\nEXEC(@sql)",""],
["4QA 매개변수 OUTPUT","E","SET @sql='SELECT 1'\nEXEC dbo.usp_log @sql=@sql OUTPUT\nEXEC(@sql)","0@3"],
["ALTER ROLE","E","ALTER ROLE r DROP MEMBER m",""],["컬럼명","E","SELECT a.b FROM t WHERE go=1",""],
];
(async()=>{
 const b=await chromium.launch(process.env.EDGE?{executablePath:process.env.EDGE}:{}),p=await b.newPage(); await p.context().setOffline(true); const net=[],err=[];
 p.on("request",r=>{if(!r.url().startsWith("file:"))net.push(r.url())}); p.on("pageerror",e=>err.push(e.message));
 await p.goto(file); let bad=0; const ok=(n,c,x)=>{if(!c){bad++;console.log("실패",n,x??"")}};
 for(const [n,e,s,w] of C){
  const g=await p.evaluate(([s,e])=>check(s,e).map(r=>r.rule+"@"+r.line+(r.rule===1&&r.lv==="주의"?"주":"")).join(" "),[s,e]); ok(n,g===w,`기대 [${w}] 실제 [${g}]`);
 }
 // 여러 가지 조립 SQL이 섞인 예제
 const ex=[__dirname+"/사례/조립SQL_예제.sql"].find(fs.existsSync);
 if(ex){const g=await p.evaluate(s=>check(s,"E").map(r=>r.lv+r.rule+"@"+r.line).join(" "),fs.readFileSync(ex,"utf8")); ok("조립 SQL 예제",g==="위험3@5 위험11@8 일부0@17 위험2@22",g)}else ok("조립 SQL 예제 파일",false);
 // 안내 문구
 const why=(q,e="E")=>p.evaluate(([q,e])=>check(q,e)[0].why,[q,e]);
 ok("QA5 max",(await why("ALTER TABLE t ADD 비고 nvarchar(max) NOT NULL DEFAULT N''")).includes("온라인으로 안 돼"));
 ok("QA5 일반",(await why("ALTER TABLE t ADD 비고 nvarchar(10) NOT NULL DEFAULT N''")).includes("고정값이면"));
 ok("실측 UNIQUE",(await why("ALTER TABLE t ADD CONSTRAINT u UNIQUE(a)")).includes("조회까지 막혀"));
 // 화면
 await p.fill("#sql","SELECT 1"); await p.click("#run"); ok("에디션 안내",(await p.textContent("#msg")).includes("에디션"));
 await p.check("input[value=E]"); ok("안 걸림 문구",(await p.textContent("#msg")).includes("11개 규칙에는 안 걸림"));
 await p.fill("#sql","DROP TABLE <img src=x onerror=alert(1)>"); await p.click("#run"); ok("표",await p.locator("table tr").count()===2&&await p.locator("table img").count()===0);
 await p.fill("#sql","EXEC(@a)\nDROP TABLE x\nEXEC sp_executesql @b\nEXEC(@c)"); await p.click("#run");
 ok("못 본 곳 묶기",await p.locator("table tr").count()===2&&(await p.textContent(".blind")).includes("줄 번호: 1, 3, 4")&&(await p.textContent("#msg")).includes("못 본 곳 3개"));
 await p.fill("#sql","EXEC(@a)"); await p.click("#run"); ok("못 본 곳만",await p.locator("table").count()===0&&await p.locator(".blind").count()===1&&(await p.textContent("#msg")).includes("못 본 곳 1개"));
 // 파일: UTF-8, CP949, 유니코드
 const d=fs.mkdtempSync(os.tmpdir()+"/q");
 const cp=Buffer.concat([Buffer.from("DELETE FROM "),Buffer.from([0xC1,0xD6,0xB9,0xAE])]);
 for(const [n,x] of [["utf8",Buffer.from("DELETE FROM 주문")],["bom",Buffer.from("\ufeffDELETE FROM 주문")],["cp949",cp],["utf16",Buffer.from("\ufeffDELETE FROM 주문","utf16le")]]){
  fs.writeFileSync(d+"/a.sql",x); await p.setInputFiles("#file",d+"/a.sql"); await p.waitForTimeout(150);
  ok("파일 "+n,(await p.textContent("td.s").catch(()=>""))==="DELETE FROM 주문",await p.textContent("#tbl"));
 }
 // 끌어다 놓기
 const dt=await p.evaluateHandle(()=>{const x=new DataTransfer();x.items.add(new File(["TRUNCATE TABLE 끌기"],"b.sql"));return x});
 await p.dispatchEvent("#sql","drop",{dataTransfer:dt}); await p.waitForTimeout(150); ok("끌어다 놓기",(await p.textContent("td.s"))==="TRUNCATE TABLE 끌기");
 // 5,000줄
 const big=Array.from({length:1250},(_,i)=>`UPDATE dbo.t${i} SET a = ${i}\nWHERE id = ${i}\nDELETE FROM dbo.t${i}\nGO`).join("\n");
 const ms=await p.evaluate(s=>{box.value=s;const t=performance.now();run();document.body.offsetHeight;return performance.now()-t},big); ok("5000줄",ms<3000,ms); ok("5000줄 건수",await p.locator("table tr").count()===1251);
 ok("외부 통신",!net.length,net); ok("화면 오류",!err.length,err);
 console.log(await p.evaluate(()=>navigator.userAgent.match(/Edg\/[\d.]+|Chrome\/[\d.]+/g).pop()));
 console.log(`규칙 ${C.length}건 + 화면 확인, 실패 ${bad}건, 5,000줄 ${Math.round(ms)}ms`);
 await p.fill("#sql","-- 주문 정리\nBEGIN TRAN\nDELETE FROM dbo.주문\nALTER TABLE dbo.회원 ADD 등급 int NOT NULL DEFAULT 0\nCREATE INDEX IX_1 ON dbo.주문(회원번호)\nEXEC(@sql)"); await p.click("#run"); await p.setViewportSize({width:1280,height:800}); if(process.argv[2])await p.screenshot({path:process.argv[2]});
 await b.close(); process.exit(bad?1:0);
})();
