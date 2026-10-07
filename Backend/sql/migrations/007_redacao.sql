-- Migração 007: aba de Redação — IA gera tema, aluno faz a redação (texto direto ou
-- upload de PDF/Word/imagem) e a IA avalia seguindo o modelo de correção daquele
-- concurso específico (extraído do edital já cadastrado: tipo de redação exigido,
-- limite de linhas/palavras, critérios de avaliação e peso de cada um).
-- Como aplicar: cole no SQL Editor do Supabase e rode. Idempotente.

-- 1) Modelo de correção por concurso — extraído uma vez do PDF do edital (reaproveita
-- o mesmo fluxo de upload+IA do Edital Inteligente) e reutilizado em toda redação
-- daquele concurso. criterios é um array de {nome, descricao, peso}.
create table if not exists essay_models (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_exam_id uuid not null unique references target_exams(id) on delete cascade,
  tipo_redacao text not null,
  limite_linhas int,
  limite_palavras int,
  criterios jsonb not null default '[]'::jsonb,
  observacoes text,
  criado_em timestamptz not null default now()
);

alter table essay_models enable row level security;
create policy "essay_models_crud_proprio" on essay_models for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 2) Temas gerados pela IA para aquele concurso — o aluno pode gerar quantos quiser,
-- cada um vira uma "proposta de redação" (tema + textos motivadores/coletânea).
create table if not exists essay_prompts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_exam_id uuid not null references target_exams(id) on delete cascade,
  tema text not null,
  coletanea text,
  criado_em timestamptz not null default now()
);

alter table essay_prompts enable row level security;
create policy "essay_prompts_crud_proprio" on essay_prompts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 3) Redação do aluno: texto digitado direto OU upload de arquivo (PDF/Word/imagem),
-- com o texto já extraído (via pdf-parse/mammoth/GPT-4o Vision conforme o tipo).
create table if not exists essays (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_exam_id uuid not null references target_exams(id) on delete cascade,
  essay_prompt_id uuid references essay_prompts(id) on delete set null,
  arquivo_url text,
  arquivo_tipo text check (arquivo_tipo in ('pdf', 'word', 'imagem', 'texto_direto')),
  texto_extraido text not null,
  status text not null default 'avaliando' check (status in ('avaliando', 'avaliada', 'erro')),
  criado_em timestamptz not null default now()
);

alter table essays enable row level security;
create policy "essays_crud_proprio" on essays for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 4) Avaliação da IA: nota final + detalhamento por critério (do essay_model daquele
-- concurso) + pontos fortes/fracos e sugestões de melhoria.
create table if not exists essay_evaluations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  essay_id uuid not null unique references essays(id) on delete cascade,
  nota_final numeric(5,2) not null,
  nota_maxima numeric(5,2) not null default 100,
  avaliacao_por_criterio jsonb not null default '[]'::jsonb,
  pontos_fortes jsonb not null default '[]'::jsonb,
  pontos_fracos jsonb not null default '[]'::jsonb,
  sugestoes text,
  criado_em timestamptz not null default now()
);

alter table essay_evaluations enable row level security;
create policy "essay_evaluations_crud_proprio" on essay_evaluations for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
