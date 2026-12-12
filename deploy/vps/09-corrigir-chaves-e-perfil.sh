#!/bin/bash
# Gera um JWT_SECRET novo e as chaves derivadas, aplica em todos os .env, restaura o
# perfil a partir do dump e confere a migração. Nenhum segredo é exibido na tela.
set -e
BASE="${BASE:-/opt/vertice}"
SUPA="$BASE/supabase/.env"
BACK="$BASE/vertice-app/Backend/.env.production"
FRONT="$BASE/vertice-app/Frontend/.env.production"
DUMP="$BASE/dump-dados.sql"
SITE=https://verticeaprova.com.br
umask 077
for f in "$SUPA" "$BACK" "$FRONT"; do cp "$f" "$f.bak-$(date +%s)"; done

definir() {
  if grep -q "^$2=" "$1"; then sed -i "s|^$2=.*|$2=$3|" "$1"; else echo "$2=$3" >> "$1"; fi
}
chave() {
  JWT="$JWT" PAPEL="$1" node -e '
    const c = require("crypto"), b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url")
    const iat = Math.floor(Date.now() / 1000)
    const d = b({ alg: "HS256", typ: "JWT" }) + "." + b({ role: process.env.PAPEL, iss: "supabase", iat, exp: iat + 315360000 })
    console.log(d + "." + c.createHmac("sha256", process.env.JWT).update(d).digest("base64url"))'
}

JWT=$(openssl rand -hex 32)
ANON=$(chave anon)
SERVICE=$(chave service_role)

definir "$SUPA" JWT_SECRET "$JWT"
definir "$SUPA" ANON_KEY "$ANON"
definir "$SUPA" SERVICE_ROLE_KEY "$SERVICE"
definir "$SUPA" SITE_URL "$SITE"
definir "$BACK" SUPABASE_URL "$SITE/supabase"
definir "$BACK" SUPABASE_SERVICE_ROLE_KEY "$SERVICE"
definir "$BACK" FRONTEND_URL "$SITE,https://www.verticeaprova.com.br"
definir "$FRONT" VITE_SUPABASE_ANON_KEY "$ANON"
echo "1/5 chaves gravadas"
[ -n "$SO_CHAVES" ] && exit 0

(cd "$BASE/supabase" && docker compose up -d)
COMPOSE="docker compose --project-directory $BASE/vertice-app -f $BASE/vertice-app/deploy/docker-compose.vertice.yml"
$COMPOSE build frontend
$COMPOSE up -d --force-recreate
echo "2/5 containers atualizados; aguardando 40s"
sleep 40

{
  echo "set session_replication_role = replica;"
  echo "create temp table p (like public.profiles including defaults);"
  sed -n '/^COPY public\.profiles /,/^\\.$/p' "$DUMP" | sed '1s/^COPY public\.profiles /COPY pg_temp.p /'
  echo "delete from public.profiles where id in (select id from p);"
  echo "insert into public.profiles select * from p;"
} | docker exec -i supabase-db psql -q -U postgres -d postgres -v ON_ERROR_STOP=1 -1 \
  && echo "3/5 perfil original restaurado" || echo "3/5 FALHOU ao restaurar o perfil (nada foi alterado)"

echo "4/5 tabelas com contagem diferente da origem:"
awk '/^COPY /{t=$2;n=0;b=1;next} /^\\.$/{if(b)print t,n;b=0;next} b{n++}' "$DUMP" | while read -r t n; do
  r=$(docker exec supabase-db psql -U postgres -d postgres -Atc "select count(*) from $t" 2>/dev/null || echo "nao existe")
  [ "$r" = "$n" ] || echo "   $t: origem=$n novo=$r"
done

echo "5/5 testes (esperado 200 nos dois):"
curl -s -o /dev/null -w "   chave publica: %{http_code}\n" -H "apikey: $ANON" -H "Authorization: Bearer $ANON" "$SITE/supabase/rest/v1/profiles?select=id&limit=1"
docker exec vertice-backend node -e 'const k=process.env.SUPABASE_SERVICE_ROLE_KEY;fetch(process.env.SUPABASE_URL+"/rest/v1/profiles?select=id&limit=1",{headers:{apikey:k,Authorization:"Bearer "+k}}).then(r=>console.log("   backend -> banco: "+r.status)).catch(e=>console.log("   backend -> banco: FALHOU "+(e.cause?.code||e.message)))'
