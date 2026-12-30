import pymssql,json,os,sys
c=pymssql.connect('172.17.0.2','sa',open(os.path.expanduser('~/w/.sapw')).read().strip(),'tempdb',autocommit=True);k=c.cursor()
k.execute("IF OBJECT_ID('dbo.w') IS NULL CREATE TABLE dbo.w(a int)")
o=[]
for s in json.load(open('t.json')):
    e=0
    try:
        k.execute(s)
        while True:
            if k.description and any('CAUGHT' in str(r) for r in k.fetchall()): e=1
            if not k.nextset(): break
    except Exception: e=1
    k.execute("SELECT @@TRANCOUNT"); t=k.fetchone()[0]; o.append([e,t])
    k.execute("WHILE @@TRANCOUNT>0 ROLLBACK")
json.dump(o,open('t.out','w'))
