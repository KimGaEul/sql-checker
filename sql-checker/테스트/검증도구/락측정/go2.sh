c=$1; f=$2; db=lk$2; P=$(cat ~/w/.sapw); q="docker exec -i $c /opt/mssql-tools18/bin/sqlcmd -C -S 127.0.0.1 -U sa -P $P -I -W -s| -f i:65001,o:65001"
sed "s/\blk\b/$db/g" setup.sql | $q >/dev/null
( while ! (echo "SET NOCOUNT ON SELECT COUNT(*) FROM $db.dbo.win WHERE n='END'" | $q -h-1 | grep -q '^1'); do (echo "USE $db"; echo GO; cat probe.sql; echo GO) | $q >> probe$c$f.txt 2>&1; done ) & sleep 1
(echo "USE $db"; echo GO; cat $f.sql) | $q > $c$f.txt 2>&1; wait
