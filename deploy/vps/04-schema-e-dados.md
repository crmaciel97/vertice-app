# Etapa 4 — Schema, migrações e migração dos dados

Agora que o Supabase self-hosted está de pé (Etapa 3), vamos: (A) criar o schema do
Vértice no banco novo; (B) trazer os **dados** do Supabase.com (usuários, tabelas e
arquivos). O Supabase.com precisa estar **restaurado/ativo** para exportar.

> O schema usa `auth.users`, `auth.uid()` e trigger em `auth.users` — tudo existe igual no
> self-hosted, então roda sem adaptação.

---

## PARTE A — Criar o schema do Vértice no banco novo

### 4.1 Copiar os arquivos SQL para o VPS
No seu PC, os arquivos estão em `Backend/sql/`. Vamos colocá-los no VPS. Duas opções:

**Opção 1 (git):** se o VPS tem acesso ao repositório:
```bash
cd /opt/vertice
git clone <URL_DO_SEU_REPO> vertice-app   # ou git pull se já existir
ls vertice-app/Backend/sql/
```

**Opção 2 (upload manual):** no hPanel → Gerenciador de arquivos, suba a pasta `Backend/sql`
para `/opt/vertice/sql`. (Claude pode te ajudar a empacotar.)

### 4.2 Aplicar schema + migrações EM ORDEM
O container do Postgres se chama (por padrão) `supabase-db`. Rode:
```bash
cd /opt/vertice/vertice-app/Backend/sql    # ou /opt/vertice/sql
DB=supabase-db

# schema base primeiro:
docker exec -i $DB psql -U postgres -d postgres < schema.sql

# depois as migrações, em ordem numérica:
for f in migrations/0*.sql; do
  echo ">>> aplicando $f"
  docker exec -i $DB psql -U postgres -d postgres < "$f"
done
```
Esperado: cada arquivo roda sem erro fatal. Avisos de "already exists" são OK (idempotente).

### 4.3 Conferir que as tabelas existem
```bash
docker exec -i supabase-db psql -U postgres -d postgres -c "\dt public.*" | head -40
```
Esperado: ver `profiles`, `target_exams`, `syllabi`, `essays`, etc.

---

## PARTE B — Migrar os DADOS do Supabase.com

> **Pré-requisito:** restaurar o projeto no Supabase.com (está pausado) para poder exportar.

### 4.4 Pegar a connection string do Supabase.com
No painel do Supabase.com → **Project Settings → Database → Connection string → URI**
(modo *Session*, não pooler). Vai ser algo como:
```
postgresql://postgres:[SENHA]@db.irjxkakjzioujuujggbm.supabase.co:5432/postgres
```
Essa senha é a do banco do Supabase.com (Settings → Database → Database password; se não
souber, dá pra resetar ali).

### 4.5 Exportar os dados (do Supabase.com) — rodar no VPS
Vamos exportar **só os dados** (sem recriar estrutura, que já criamos na Parte A), dos
schemas `auth`, `storage` e `public`. O container do Supabase tem `pg_dump` disponível.

```bash
# guarde a URI do Supabase.com numa variável temporária (não fica salva em arquivo)
read -s -p "Cole a URI do Supabase.com e Enter: " SRC; echo

# dump só de dados de auth + public (usuários e todas as tabelas do app):
docker exec supabase-db pg_dump "$SRC" \
  --data-only --no-owner --no-privileges \
  --schema=auth --schema=public \
  --exclude-table-data='auth.schema_migrations' \
  > /opt/vertice/dump-dados.sql

echo "=== tamanho do dump ===" && ls -lh /opt/vertice/dump-dados.sql
```
> Se `pg_dump` reclamar de versão incompatível, me avise — a gente usa uma imagem do
> postgres client compatível via `docker run`.

### 4.6 Importar os dados no banco novo
```bash
# desliga temporariamente triggers de validação durante a carga, e importa:
docker exec -i supabase-db psql -U postgres -d postgres -c "set session_replication_role = replica;" 
docker exec -i supabase-db psql -U postgres -d postgres < /opt/vertice/dump-dados.sql
docker exec -i supabase-db psql -U postgres -d postgres -c "set session_replication_role = default;"
```
> `session_replication_role = replica` evita que o trigger `ao_criar_usuario` dispare de
> novo e cause conflito, já que os `profiles` vêm no dump.

### 4.7 Conferir contagens (comparar com o Supabase.com)
```bash
docker exec -i supabase-db psql -U postgres -d postgres -c \
 "select 'usuarios' t, count(*) from auth.users
  union all select 'profiles', count(*) from public.profiles
  union all select 'target_exams', count(*) from public.target_exams
  union all select 'essays', count(*) from public.essays;"
```
Compare com os mesmos counts no Supabase.com (SQL Editor). Têm que bater.

---

## PARTE C — Migrar os ARQUIVOS do Storage (buckets)

Buckets a migrar: **`dream-board-photos`** e **`essay-uploads`**.

O jeito mais simples é baixar os arquivos do Supabase.com e subir no Storage novo via a
API. Claude vai preparar um script Node (`migrar-storage.mjs`) que:
1. Lista os arquivos de cada bucket no Supabase.com (com a service_role de lá).
2. Baixa cada um.
3. Cria o bucket no self-hosted e faz upload (com a service_role nova).

> Esse script precisa das duas service_role keys (origem e destino). Rode no VPS, passando
> as chaves por variável de ambiente (não em arquivo). Claude entrega o script na hora de
> executar esta parte, junto com o comando certo.

---

**O que me enviar:**
- Saída de 4.3 (tabelas criadas) e 4.7 (contagens) — para eu confirmar que bateu.
- Qualquer erro de `pg_dump`/`psql` (versão, permissão) para eu adaptar.
