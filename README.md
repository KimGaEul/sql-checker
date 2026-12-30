# 작업 SQL 위험 점검기

SQL Server(MSSQL) 2022에 작업 SQL을 돌리기 직전에, 사고 날 만한 구문을 한 번 걸러주는 도구입니다.
HTML 파일이라 설치가 없고, 더블클릭하면 열립니다.
인터넷이 안 되는 폐쇄망에서 쓰려고 만들었습니다.

DB에 접속하지 않고 SQL을 실행하지도 않습니다. 붙여넣은 SQL은 PC 밖으로 나가지 않습니다.

![화면](화면.png)

## 쓰는 법

1. `작업SQL점검기.html`을 내려받아 Edge나 Chrome으로 엽니다.
2. SQL을 붙여넣거나 .sql 파일을 끌어다 놓습니다.
3. 에디션(Enterprise / Standard)을 고르고 결과 표를 봅니다.

자세한 내용은 [사용법.md](사용법.md)에 있습니다.

## 잡는 것 (규칙 11개)

| 번호 | 잡는 것 | 등급 |
|---|---|---|
| 1 | WHERE가 없거나 `1=1`뿐인 UPDATE, DELETE | 위험 (JOIN, TOP이 있으면 주의) |
| 2 | DROP TABLE / DATABASE, 컬럼 DROP | 위험 |
| 3 | TRUNCATE TABLE | 위험 |
| 4 | ONLINE 없는 클러스터드 인덱스 생성, REBUILD, 인덱스 DROP, PK/UNIQUE 추가 | 위험 |
| 5 | ONLINE 없는 넌클러스터드 인덱스 생성 | 주의 |
| 6 | Standard에서 ONLINE = ON 사용 | 위험 |
| 7 | ALTER COLUMN | 주의 |
| 8 | NOT NULL + DEFAULT 컬럼 추가 | 주의 |
| 9 | FK, CHECK 제약 추가와 재검사 | 주의 |
| 10 | COMMIT/ROLLBACK 없이 남는 BEGIN TRAN | 위험 |
| 11 | 다른 접속을 끊는 ALTER DATABASE (`WITH ROLLBACK ...`) | 위험 |

`EXEC(@sql)`, `sp_executesql`로 실행하는 SQL도 문자열이 파일 안에 적혀 있으면 속까지 읽습니다. 못 읽은 곳은 줄 번호로 알려줍니다.

## 못 잡는 것

**"안 걸림"은 안전하다는 뜻이 아닙니다.** 대표적으로 이런 것은 못 잡습니다.

- 호출하는 프로시저 속 내용, 테이블에서 꺼내오거나 여러 번 이어 붙인 SQL
- MERGE가 하는 수정과 삭제
- `WHERE a=a`처럼 돌려 쓴 의미 없는 조건
- 테이블 크기, 작업에 걸리는 시간

전체 목록은 [사용법.md](사용법.md)의 "못 잡는 것"에 있습니다.

## 검증한 것

- 규칙 테스트 190건과 화면 동작을 인터넷을 끊은 Chromium에서 통과했습니다.
- 규칙 1~5, 7~9번은 MS 공식 T-SQL 해석기(ScriptDom)와 SQL 약 20만 개로 비교해 결과가 같았습니다.
- 규칙 10번은 트랜잭션 스크립트 약 7천 개를 연습용 SQL Server 2022에서 실제로 돌려 비교했습니다.
- 락 설명은 연습용 SQL Server 2022에서 작업 중 조회와 수정이 되는지 확인하고 적었습니다.

**한계**
- 마지막 수정 뒤에는 규칙 테스트만 다시 돌렸고, 별도 QA는 다시 하지 않았습니다.
- Standard 에디션은 직접 못 재보고, ONLINE이 똑같이 안 되는 Express로 대신했습니다.
- 운영 환경에서 검증한 도구가 아닙니다. 참고용으로만 쓰고 최종 판단은 직접 하세요.

## 개발용

규칙을 고칠 때만 필요합니다. Node.js와 Playwright가 있어야 합니다.

```
npm install playwright
npx playwright install chromium
node 테스트/규칙테스트.js
```

`테스트/검증도구`는 위 비교에 쓴 스크립트 모음입니다. 연습용 SQL Server 컨테이너와 .NET, pymssql이 필요하고, 접속 주소와 비밀번호 파일 위치는 각자 환경에 맞게 바꿔야 합니다. 일부는 저장소에 없는 입력 파일이 필요합니다. 운영 DB에 연결해서 돌리지 마세요.

Claude와 함께 만들었습니다.
