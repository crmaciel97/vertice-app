-- Migração 011: Flashcards com IA, aba Bizus e Teoremas, e campos de suporte para o
-- Plano de Estudos virar um coach de verdade (tipo_atividade nos blocos de agenda já
-- existia na migração 006 mas nunca era preenchido pelo gerador — fica pronto pra uso).
-- Como aplicar: cole no SQL Editor do Supabase e rode. Idempotente.

-- 1) Flashcards gerados por IA, por concurso + matéria/assunto do edital. Repetição
-- espaçada real (algoritmo tipo SM-2: ease_factor cresce com acerto, cai com erro) —
-- diferente da tabela "reviews" existente, que é só uma agenda de data sem conteúdo.
create table if not exists flashcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_exam_id uuid not null references target_exams(id) on delete cascade,
  syllabus_subject_id uuid references syllabus_subjects(id) on delete set null,
  syllabus_item_id uuid references syllabus_items(id) on delete set null,
  frente text not null,
  verso text not null,
  origem text not null default 'ia_gerada' check (origem in ('ia_gerada', 'usuario')),
  -- Estado do algoritmo de repetição espaçada (SM-2 simplificado):
  --   ease_factor começa em 2.5, sobe até 0.15 por acerto fácil, desce até 0.3 por erro.
  --   intervalo_dias é o próximo intervalo calculado; repeticoes conta acertos seguidos.
  ease_factor numeric(4,2) not null default 2.5,
  intervalo_dias int not null default 1,
  repeticoes int not null default 0,
  proxima_revisao date not null default current_date,
  ultima_revisao_em timestamptz,
  criado_em timestamptz not null default now()
);

alter table flashcards enable row level security;
drop policy if exists "flashcards_crud_proprio" on flashcards;
create policy "flashcards_crud_proprio" on flashcards for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists idx_flashcards_user_proxima on flashcards(user_id, proxima_revisao);

-- Histórico de cada revisão de flashcard (auditoria + base para eventualmente refinar
-- o algoritmo) — desempenho 0-5 no estilo SM-2 original (0-2 = errou, 3-5 = acertou
-- com dificuldade crescente de recordação).
create table if not exists flashcard_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  flashcard_id uuid not null references flashcards(id) on delete cascade,
  desempenho int not null check (desempenho between 0 and 5),
  intervalo_resultante_dias int not null,
  revisado_em timestamptz not null default now()
);

alter table flashcard_reviews enable row level security;
drop policy if exists "flashcard_reviews_crud_proprio" on flashcard_reviews;
create policy "flashcard_reviews_crud_proprio" on flashcard_reviews for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 2) Bizus e Teoremas: mnemônicos, fórmulas, frases, macetes — o aluno salva livre,
-- organiza por disciplina, e pode exportar (filtrando) pra revisar impresso no dia da
-- prova. target_exam_id opcional: um bizu pode valer pra mais de um concurso (ex: regra
-- de concordância verbal serve pra qualquer prova), então não é obrigatório.
create table if not exists bizus (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_exam_id uuid references target_exams(id) on delete set null,
  disciplina text not null,
  titulo text not null,
  conteudo text not null,
  tipo text not null default 'mnemonico' check (tipo in ('mnemonico', 'formula', 'teorema', 'frase', 'macete', 'outro')),
  favorito boolean not null default false,
  criado_em timestamptz not null default now()
);

alter table bizus enable row level security;
drop policy if exists "bizus_crud_proprio" on bizus;
create policy "bizus_crud_proprio" on bizus for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists idx_bizus_user_disciplina on bizus(user_id, disciplina);
