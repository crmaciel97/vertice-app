-- Bloqueia escrita direta de clientes nos perfis e assinaturas.
-- Apenas o service_role (backend) pode inserir/atualizar/deletar.
-- Leitura continua permitida ao próprio usuário.

-- profiles
DROP POLICY IF EXISTS profiles_insert_proprio ON public.profiles;
DROP POLICY IF EXISTS profiles_update_proprio ON public.profiles;
DROP POLICY IF EXISTS profiles_delete_proprio ON public.profiles;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='public' AND tablename='profiles' AND policyname='profiles_select_proprio'
  ) THEN
    CREATE POLICY profiles_select_proprio ON public.profiles
      FOR SELECT USING (auth.uid() = id);
  END IF;
END $$;

-- subscriptions
DROP POLICY IF EXISTS subscriptions_insert_proprio ON public.subscriptions;
DROP POLICY IF EXISTS subscriptions_update_proprio ON public.subscriptions;
DROP POLICY IF EXISTS subscriptions_delete_proprio ON public.subscriptions;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='public' AND tablename='subscriptions' AND policyname='subscriptions_select_proprio'
  ) THEN
    CREATE POLICY subscriptions_select_proprio ON public.subscriptions
      FOR SELECT USING (auth.uid() = user_id);
  END IF;
END $$;

-- Revoga permissões de escrita do papel authenticated nas duas tabelas.
-- O backend usa service_role (bypassa RLS), então não é afetado.
REVOKE INSERT, UPDATE, DELETE ON public.profiles     FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.subscriptions FROM authenticated;
