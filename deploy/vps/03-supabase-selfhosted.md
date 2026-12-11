# Etapa 3 — Supabase self-hosted no VPS (Docker, isolado)

Sobe Postgres + Auth (GoTrue) + PostgREST + Storage + Studio + Kong, tudo em containers
isolados do Klinox. Baseado no compose **oficial** do Supabase (sempre testado por eles).

> Pré-requisitos: Etapa 2 feita (pasta `/opt/vertice`, swap, Klinox de pé).

## 3.1 Baixar o repositório oficial do Supabase (só a pasta docker)
```bash
cd /opt/vertice
# clone raso só da branch master, sem histórico
git clone --depth 1 https://github.com/supabase/supabase.git supabase-src
cp -r supabase-src/docker supabase
cd supabase
cp .env.example .env
ls -la
```
Esperado: ver `docker-compose.yml`, `.env`, pasta `volumes/`.

## 3.2 Gerar os segredos (senhas e chaves JWT)
O Supabase precisa de uma senha de banco, um `JWT_SECRET`, e duas chaves JWT derivadas
dele (`ANON_KEY` e `SERVICE_ROLE_KEY`). Vamos gerar tudo no VPS.

```bash
# senha do Postgres e senha do Dashboard (Studio)
echo "POSTGRES_PASSWORD=$(openssl rand -hex 24)"
echo "DASHBOARD_PASSWORD=$(openssl rand -hex 16)"
# segredo JWT (mínimo 32 chars)
echo "JWT_SECRET=$(openssl rand -hex 32)"
# segredo do Storage / etc.
echo "SECRET_KEY_BASE=$(openssl rand -hex 32)"
echo "VAULT_ENC_KEY=$(openssl rand -hex 16)"
```
**Copie essas 5 linhas** — vamos colar no `.env`. Guarde num lugar seguro (gerenciador de
senhas). A `POSTGRES_PASSWORD` e o `JWT_SECRET` são críticos.

### Gerar ANON_KEY e SERVICE_ROLE_KEY a partir do JWT_SECRET
As chaves `anon` e `service_role` são JWTs assinados com o `JWT_SECRET`. O jeito oficial é
o gerador do Supabase: **https://supabase.com/docs/guides/self-hosting#api-keys**
(cole o `JWT_SECRET` lá e ele gera as duas). 

> Me mande o `JWT_SECRET` que você gerou? **NÃO** — segredo não vai no chat. Em vez disso:
> gere as chaves na página oficial acima (roda no seu navegador, nada sai do seu lado),
> ou, se preferir, eu te passo um script em Node que gera localmente no VPS. Avise qual.

## 3.3 Editar o `.env` do Supabase
Abra `/opt/vertice/supabase/.env` (ex.: `nano .env`) e ajuste **pelo menos** estes campos
(deixe o resto no padrão por enquanto):

```ini
############ Segredos (cole os que você gerou) ############
POSTGRES_PASSWORD=...               # do 3.2
JWT_SECRET=...                      # do 3.2 (32+ chars)
ANON_KEY=...                        # gerado a partir do JWT_SECRET
SERVICE_ROLE_KEY=...               # gerado a partir do JWT_SECRET
DASHBOARD_USERNAME=vertice
DASHBOARD_PASSWORD=...              # do 3.2
SECRET_KEY_BASE=...                # do 3.2
VAULT_ENC_KEY=...                  # do 3.2

############ Portas (evitar colisão com Klinox) ############
# Kong (API gateway do Supabase) só no localhost do VPS:
KONG_HTTP_PORT=8000
KONG_HTTPS_PORT=8443

############ URLs (ajustar pro domínio) ############
# Enquanto o domínio não propaga, pode deixar o IP. Depois trocamos para o domínio.
API_EXTERNAL_URL=https://verticeaprova.com.br
SUPABASE_PUBLIC_URL=https://verticeaprova.com.br
SITE_URL=https://verticeaprova.com.br
# Permite o backend/privado baterem internamente:
# (deixe os defaults de STUDIO_* e demais)
```

> Observação: o Studio (painel do Supabase) vai ficar acessível só internamente; depois a
> gente decide se expõe num subdomínio protegido. Por ora, foco em banco+auth+storage.

## 3.4 Fechar as portas para o mundo (segurança)
Por padrão o compose do Supabase publica a porta do Kong em `0.0.0.0` (todo mundo). Vamos
deixar **só no localhost**, pois quem fala com o mundo é o Nginx. No `docker-compose.yml`,
na seção do serviço `kong`, as portas devem ficar assim (edite se estiverem sem `127.0.0.1`):

```yaml
    ports:
      - "127.0.0.1:${KONG_HTTP_PORT}:8000/tcp"
      - "127.0.0.1:${KONG_HTTPS_PORT}:8443/tcp"
```
O mesmo para qualquer serviço que exponha porta (ex.: `analytics`, `studio`): prefixe com
`127.0.0.1:`. Me mande o `docker-compose.yml` (ou os trechos `ports:`) que eu te digo
exatamente o que mudar, sem erro.

## 3.5 Subir o Supabase
```bash
cd /opt/vertice/supabase
docker compose pull
docker compose up -d
sleep 20
docker compose ps
```
Esperado: vários containers `healthy` (db, auth, rest, storage, kong, studio...).

## 3.6 Teste rápido (dentro do VPS)
```bash
# a API deve responder pelo Kong em localhost:
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:8000/rest/v1/
```
Esperado: `401` (precisa de chave) — isso é **bom**, significa que o PostgREST está vivo.

---

**O que me enviar:**
- Saída de `docker compose ps` (quais containers subiram e o status).
- O resultado do teste 3.6.
- Se for editar portas (3.4), me mande o `docker-compose.yml` antes de subir.

**Importante:** nesta etapa escolha se prefere gerar ANON/SERVICE_ROLE pela página oficial
(no seu navegador) ou por um script Node no VPS. Me avise — eu preparo o script se quiser.
