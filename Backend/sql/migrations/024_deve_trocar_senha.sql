-- Migração 024: adiciona flag que sinaliza que o usuário deve trocar a senha
-- no primeiro acesso (usado quando o admin cria uma conta com senha temporária).
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS deve_trocar_senha boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.profiles.deve_trocar_senha IS
  'true quando o admin criou a conta com senha temporária; o frontend exige troca na primeira sessão.';
