-- Teste grátis passa de 14 para 7 dias. Vale só para contas criadas depois desta
-- migração: o prazo de quem já está em teste não muda.
ALTER TABLE public.profiles
  ALTER COLUMN trial_expira_em SET DEFAULT (now() + interval '7 days');
