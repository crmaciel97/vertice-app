CREATE TABLE IF NOT EXISTS public.usage_credits (
  id               uuid        NOT NULL DEFAULT gen_random_uuid(),
  user_id          uuid        NOT NULL,
  tipo             text        NOT NULL,
  quantidade_usada integer     NOT NULL DEFAULT 0,
  periodo_referencia date      NOT NULL DEFAULT date_trunc('month', CURRENT_TIMESTAMP),
  criado_em        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT usage_credits_pkey PRIMARY KEY (id),
  CONSTRAINT usage_credits_user_id_tipo_periodo_referencia_key UNIQUE (user_id, tipo, periodo_referencia),
  CONSTRAINT usage_credits_tipo_check CHECK (tipo = ANY (ARRAY['ia_tutor'::text, 'ia_simulado'::text, 'ia_extracao_edital'::text])),
  CONSTRAINT usage_credits_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

ALTER TABLE public.usage_credits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS usage_credits_crud_proprio ON public.usage_credits;
CREATE POLICY usage_credits_crud_proprio ON public.usage_credits
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
