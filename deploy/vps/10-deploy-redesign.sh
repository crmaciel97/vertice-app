#!/bin/bash
# Deploy do redesign (fases 1 a 3): atualiza o código, aplica a migração 023 (teste
# grátis de 7 dias para contas novas), reconstrói backend e frontend do Vértice e
# confere se tudo respondeu. Não mexe no Klinox nem no Supabase (só lê o banco
# para a migração). Nenhum segredo é exibido.
#
# Uso no VPS:  bash /opt/vertice/vertice-app/deploy/vps/10-deploy-redesign.sh
set -e
APP="${APP:-/opt/vertice/vertice-app}"
COMPOSE="docker compose --project-directory $APP -f $APP/deploy/docker-compose.vertice.yml"
cd "$APP"

echo "== 1. Código"
git fetch origin main
git checkout main
git pull --ff-only origin main
git log --oneline -1

echo "== 2. Migração 023 (teste de 7 dias para contas novas)"
docker exec -i supabase-db psql -q -U postgres -d postgres -v ON_ERROR_STOP=1 \
  < Backend/sql/migrations/023_trial_7_dias.sql
docker exec supabase-db psql -At -U postgres -d postgres -c \
  "select column_default from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='trial_expira_em'"

echo "== 3. Build (o site segue no ar com a versão anterior durante o build)"
$COMPOSE build --no-cache

echo "== 4. Troca dos containers"
$COMPOSE up -d
sleep 5
$COMPOSE ps

echo "== 5. Conferência"
printf 'backend /saude (esperado 200) -> '; curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:3333/saude
printf 'frontend (127.0.0.1:8080) -> '; curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8080/
printf 'site público              -> '; curl -s -o /dev/null -w '%{http_code}\n' https://verticeaprova.com.br/
printf 'termos                    -> '; curl -s -o /dev/null -w '%{http_code}\n' https://verticeaprova.com.br/termos
printf 'robots.txt                -> '; curl -s -o /dev/null -w '%{http_code}\n' https://verticeaprova.com.br/robots.txt
printf 'og.png                    -> '; curl -s -o /dev/null -w '%{http_code}\n' https://verticeaprova.com.br/og.png
printf 'rota nova /conferir (sem login deve dar 401) -> '
curl -s -o /dev/null -w '%{http_code}\n' -X POST http://127.0.0.1:3333/mock-exams/x/conferir
echo "== Pronto. Últimas linhas do backend:"
docker logs --tail 15 vertice-backend
