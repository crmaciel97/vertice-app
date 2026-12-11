# Etapa 5 — Backend e Frontend do Vértice em containers

> Pré-requisito: Etapa 4 feita (schema + dados migrados, Supabase self-hosted respondendo).

Nesta etapa vamos:
1. Clonar o repositório do Vértice no VPS.
2. Criar o arquivo de secrets do backend (`.env.production`).
3. Fazer o build e subir os containers do backend e frontend.

---

## 5.1 Clonar o repositório no VPS

```bash
cd /opt/vertice
git clone https://github.com/<SEU_USUARIO>/<SEU_REPO>.git vertice-app
cd vertice-app
ls
```
> Se o repositório for privado, use um deploy key ou personal access token (read-only).
> Me avise e eu preparo os passos.

---

## 5.2 Criar o arquivo de secrets do backend

O backend lê as variáveis de ambiente de `Backend/.env.production` (nunca commitado no git).

```bash
nano /opt/vertice/vertice-app/Backend/.env.production
```

Cole e preencha:
```ini
# Supabase self-hosted (rodar no VPS, porta 8000 = Kong)
SUPABASE_URL=http://127.0.0.1:8000
SUPABASE_SERVICE_ROLE_KEY=<SERVICE_ROLE_KEY gerada na etapa 3>

# Origem permitida para CORS (o frontend)
FRONTEND_URL=https://verticeaprova.com.br

# Porta do servidor Express (interna ao container → host 127.0.0.1:3333)
PORT=3333
```

> `SUPABASE_URL` aponta para o Kong interno (mesmo host, via Docker bridge).
> Quando o backend estiver no mesmo VPS, `127.0.0.1:8000` funciona porque
> as portas do Kong foram mapeadas para `127.0.0.1`.

Salve (`Ctrl+O`, `Enter`, `Ctrl+X`).

---

## 5.3 Build e subida dos containers

O `docker-compose.vertice.yml` fica na raiz do repo:
```bash
cd /opt/vertice/vertice-app
docker compose -f deploy/docker-compose.vertice.yml build
docker compose -f deploy/docker-compose.vertice.yml up -d
docker compose -f deploy/docker-compose.vertice.yml ps
```

Esperado: dois containers `running` — `vertice-backend` e `vertice-frontend`.

---

## 5.4 Teste rápido (dentro do VPS)

```bash
# Backend: deve retornar algum JSON (mesmo que "not found")
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3333/

# Frontend: deve retornar 200 (HTML do index.html)
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:8080/
```

---

## 5.5 Redeployar após atualizações

Quando fizer push de novas versões:
```bash
cd /opt/vertice/vertice-app
git pull
docker compose -f deploy/docker-compose.vertice.yml build --no-cache
docker compose -f deploy/docker-compose.vertice.yml up -d
```

---

**O que me enviar:**
- Saída de `docker compose ps` (os dois containers).
- Resultado dos dois `curl` (5.4).
- Qualquer erro de build (geralmente dependência faltando ou variável errada).
