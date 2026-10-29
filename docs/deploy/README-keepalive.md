# Keep-alive do Supabase (adicionar manualmente)

O arquivo `supabase-keepalive.yml.txt` contém um GitHub Actions workflow que
impede o projeto Supabase (plano free) de pausar por inatividade — a causa do
antigo erro "Failed to fetch" no login.

Ele não pôde ser enviado por push automático porque o token em uso não tem o
escopo `workflow`. Para ativá-lo:

1. No GitHub, vá em **Actions** → **New workflow** → **set up a workflow yourself**.
2. Nomeie o arquivo `supabase-keepalive.yml`.
3. Cole o conteúdo de `supabase-keepalive.yml.txt`.
4. Em **Settings → Secrets and variables → Actions**, crie:
   - `SUPABASE_URL` = https://irjxkakjzioujuujggbm.supabase.co
   - `SUPABASE_ANON_KEY` = a anon key JWT (eyJ...)
5. Commit. Em **Actions**, rode "Supabase Keep-Alive" uma vez para testar.
