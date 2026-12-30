-- 테스트용으로 지어낸 예제. 실행하지 말 것.
DECLARE @shop sysname = N'연습_상점', @keep int = 30, @path nvarchar(200) = N'X:\연습\', @cmd nvarchar(max);

-- 전부 글자
EXEC (N'TRUNCATE TABLE dbo.연습_임시집계;');

-- 이름 자리만 비어 있음
SET @cmd = N'ALTER DATABASE ' + QUOTENAME(@shop) + N' SET OFFLINE WITH ROLLBACK IMMEDIATE;';
EXEC (@cmd);

-- 숫자 자리만 비어 있음
SET @cmd = N'DELETE FROM dbo.연습_로그 WHERE 보관일수 > ' + CONVERT(nvarchar(10), @keep);
EXEC sp_executesql @cmd;

-- 모르는 글자가 끼어 있음
SET @cmd = N'BACKUP DATABASE ' + QUOTENAME(@shop) + N' TO DISK = N''' + @path + N'a.bak''';
EXEC (@cmd);

-- 여러 줄 문자열
EXEC (N'
SELECT 1;
DROP TABLE dbo.연습_옛날주문;
');
