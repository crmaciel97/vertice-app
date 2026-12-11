# Etapa 7 — Reconfigurar Google OAuth para o novo domínio

> Pré-requisito: Etapa 6 feita (HTTPS funcionando em verticeaprova.com.br).

O login com Google precisa de dois ajustes:
1. **Google Cloud Console** — adicionar o novo domínio como URI de redirecionamento autorizado.
2. **Supabase self-hosted** — confirmar que a URL de callback está correta.

---

## 7.1 Atualizar o Google Cloud Console

1. Acesse https://console.cloud.google.com/
2. Vá em **APIs e Serviços → Credenciais**.
3. Clique na credencial OAuth 2.0 que o Vértice usa (tipo "ID do cliente OAuth").
4. Em **"URIs de redirecionamento autorizados"**, adicione:
   ```
   https://verticeaprova.com.br/supabase/auth/v1/callback
   ```
   (mantenha o URI do Supabase.com por enquanto, para não quebrar o ambiente atual durante a transição)
5. Em **"Origens JavaScript autorizadas"**, adicione:
   ```
   https://verticeaprova.com.br
   ```
6. Clique em **Salvar**.

---

## 7.2 Atualizar o Supabase self-hosted

No arquivo `.env` do Supabase (`/opt/vertice/supabase/.env`), confirme:
```ini
SITE_URL=https://verticeaprova.com.br
API_EXTERNAL_URL=https://verticeaprova.com.br/supabase
SUPABASE_PUBLIC_URL=https://verticeaprova.com.br/supabase
```

> **Atenção:** como o Nginx roteia `/supabase/` para o Kong (porta 8000), a URL pública do
> Supabase para o mundo externo é `https://verticeaprova.com.br/supabase`.
> O backend interno ainda acessa `http://127.0.0.1:8000` diretamente.

Depois de editar o `.env`:
```bash
cd /opt/vertice/supabase
docker compose restart auth
```

---

## 7.3 Atualizar o Frontend (variáveis de ambiente)

No build do Frontend, as variáveis `VITE_*` precisam apontar para o novo Supabase.
Crie (ou edite) `Frontend/.env.production` localmente:
```ini
VITE_SUPABASE_URL=https://verticeaprova.com.br/supabase
VITE_SUPABASE_ANON_KEY=<ANON_KEY gerada na etapa 3>
VITE_API_URL=https://verticeaprova.com.br/api
```

Depois faça rebuild e redeploy:
```bash
cd /opt/vertice/vertice-app
git pull   # certifique-se que o .env.production do Frontend foi para o VPS
docker compose -f deploy/docker-compose.vertice.yml build frontend
docker compose -f deploy/docker-compose.vertice.yml up -d frontend
```

---

## 7.4 Teste do login com Google

1. Abra `https://verticeaprova.com.br` em modo anônimo.
2. Clique em "Entrar com Google".
3. Faça o fluxo OAuth normalmente.
4. Esperado: ser redirecionado de volta para o Vértice logado.

Se aparecer erro `redirect_uri_mismatch`, revise o URI no Google Cloud Console (7.1).
Se aparecer erro do Supabase (`invalid_client`), revise o `GOOGLE_ID` / `GOOGLE_SECRET` no `.env` do Supabase.

---

> **Dica:** o `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` do Supabase self-hosted ficam em
> `/opt/vertice/supabase/.env` nos campos `GOTRUE_EXTERNAL_GOOGLE_CLIENT_ID` e
> `GOTRUE_EXTERNAL_GOOGLE_SECRET`. Se ainda não estiverem lá, me avise que eu mostro onde
> encontrar no painel do Supabase.com atual.
