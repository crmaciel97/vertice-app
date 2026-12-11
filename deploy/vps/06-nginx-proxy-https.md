# Etapa 6 — Nginx proxy reverso + HTTPS para verticeaprova.com.br

> Pré-requisito: Etapa 5 feita (containers rodando em 127.0.0.1:3333 e :8080).
> O domínio `verticeaprova.com.br` deve ter propagado (A record → IP do VPS).

Nesta etapa vamos adicionar um novo arquivo de configuração no Nginx do sistema
para o Vértice, **sem tocar nos arquivos do Klinox**.

---

## 6.1 Verificar que o domínio chegou no VPS

```bash
dig +short verticeaprova.com.br
# ou
curl -s https://dns.google/resolve?name=verticeaprova.com.br&type=A | python3 -m json.tool
```
Esperado: retornar o IP do seu VPS. Se ainda não propagou, aguarde (pode levar até 24h).

---

## 6.2 Criar o arquivo de configuração do Nginx (HTTP primeiro)

Vamos criar um novo `server block` apenas para o Vértice. **Não edite nenhum arquivo existente.**

```bash
nano /etc/nginx/sites-available/verticeaprova.com.br
```

Cole o conteúdo abaixo:
```nginx
# Vértice — proxy reverso (HTTP temporário, antes do certbot)
server {
    listen 80;
    server_name verticeaprova.com.br www.verticeaprova.com.br;

    # Frontend (SPA React/Vite)
    location / {
        proxy_pass         http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header   Upgrade $http_upgrade;
        proxy_set_header   Connection keep-alive;
        proxy_set_header   Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # Backend (API Express)
    location /api/ {
        proxy_pass         http://127.0.0.1:3333/;
        proxy_http_version 1.1;
        proxy_set_header   Upgrade $http_upgrade;
        proxy_set_header   Connection keep-alive;
        proxy_set_header   Host $host;
        proxy_set_header   X-Real-IP $remote_addr;
        proxy_set_header   X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Supabase Auth + PostgREST + Storage via Kong (self-hosted)
    location /supabase/ {
        proxy_pass         http://127.0.0.1:8000/;
        proxy_http_version 1.1;
        proxy_set_header   Upgrade $http_upgrade;
        proxy_set_header   Connection keep-alive;
        proxy_set_header   Host $host;
        proxy_set_header   X-Real-IP $remote_addr;
        proxy_set_header   X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Ative o site e teste:
```bash
ln -s /etc/nginx/sites-available/verticeaprova.com.br /etc/nginx/sites-enabled/
nginx -t          # deve dizer "syntax is ok"
systemctl reload nginx
```

Teste: `curl -s -o /dev/null -w "%{http_code}\n" http://verticeaprova.com.br/`
Esperado: `200` (o frontend responde).

---

## 6.3 HTTPS com Certbot (Let's Encrypt)

```bash
# Instala certbot se ainda não tiver
apt-get install -y certbot python3-certbot-nginx

# Emite certificado e reconfigura o Nginx automaticamente
certbot --nginx -d verticeaprova.com.br -d www.verticeaprova.com.br \
  --email <SEU_EMAIL> --agree-tos --non-interactive
```
O certbot vai:
1. Verificar os A records (precisa ter propagado — etapa 6.1).
2. Emitir o certificado.
3. Editar **somente** o arquivo `/etc/nginx/sites-available/verticeaprova.com.br` para adicionar HTTPS.
4. Recarregar o Nginx.

> Ele **não toca** nos arquivos do Klinox.

Teste final:
```bash
curl -s -o /dev/null -w "%{http_code}\n" https://verticeaprova.com.br/
```
Esperado: `200`.

---

## 6.4 Atualizar as variáveis de ambiente para HTTPS

Agora que o HTTPS está de pé, edite `/opt/vertice/vertice-app/Backend/.env.production`:
```ini
FRONTEND_URL=https://verticeaprova.com.br
```

E reconstrua os containers:
```bash
cd /opt/vertice/vertice-app
docker compose -f deploy/docker-compose.vertice.yml up -d --force-recreate backend
```

---

**O que me enviar:**
- Saída de `nginx -t` e do último `curl` com HTTPS.
- Se o certbot falhar (geralmente propagação de DNS), me avise e aguardamos.
