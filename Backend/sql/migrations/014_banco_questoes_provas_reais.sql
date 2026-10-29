-- 014 — Banco de questões com provas reais + busca por concurso similar.
--
-- Estende a tabela `questions` existente para suportar um banco de QUESTÕES DE PROVA
-- REAL, com origem rastreável, e metadados que permitem buscar questões do concurso-
-- alvo do aluno E de concursos SIMILARES (mesma banca, mesmo nível de escolaridade,
-- dificuldade próxima). Questões públicas têm user_id NULL (a RLS existente já libera
-- select de questões com user_id null para todos os usuários autenticados).
--
-- Idempotente.

-- 1) Nova origem 'prova_real' no CHECK de questions.origem (além de ia_gerada/usuario/
--    importada). Em Postgres não dá pra "add value" a um CHECK, então recria a constraint.
do $$
begin
  if exists (
    select 1 from information_schema.constraint_column_usage
    where table_name = 'questions' and constraint_name = 'questions_origem_check'
  ) then
    alter table questions drop constraint questions_origem_check;
  end if;
end $$;

alter table questions
  add column if not exists orgao text,
  add column if not exists cargo text,
  add column if not exists ano int,
  add column if not exists nivel text check (nivel in ('fundamental', 'medio', 'superior')),
  add column if not exists disciplina text,
  add column if not exists assunto text,
  -- Identifica a prova de origem (ex.: "Cebraspe · PF · Agente · 2021") para rastrear
  -- e agrupar. NULL em questões geradas por IA.
  add column if not exists prova_origem text;

-- Recria o CHECK de origem já com 'prova_real'.
alter table questions
  add constraint questions_origem_check
  check (origem in ('ia_gerada', 'usuario', 'importada', 'prova_real'));

-- 2) Índices para a busca do banco (por banca/nível/disciplina), restrita às questões
--    públicas de prova real (user_id null), que são as compartilhadas entre alunos.
create index if not exists idx_questions_banco_publico
  on questions (banca, nivel, disciplina)
  where user_id is null and origem = 'prova_real';

create index if not exists idx_questions_assunto
  on questions (assunto)
  where user_id is null and origem = 'prova_real';

-- 3) Catálogo de provas importadas (uma linha por prova/PDF ingerido), para auditoria
--    e para o aluno ver DE ONDE vêm as questões reais. Alimentado pelo importador.
create table if not exists imported_exams (
  id uuid primary key default gen_random_uuid(),
  banca text,
  orgao text,
  cargo text,
  ano int,
  nivel text check (nivel in ('fundamental', 'medio', 'superior')),
  titulo text not null,
  fonte_url text,            -- de onde veio (prova pública da banca)
  total_questoes int not null default 0,
  importado_em timestamptz not null default now()
);

-- Catálogo é leitura pública (todos os alunos podem ver as provas disponíveis).
alter table imported_exams enable row level security;
drop policy if exists "imported_exams_select_todos" on imported_exams;
create policy "imported_exams_select_todos" on imported_exams for select using (true);

-- Vínculo opcional de cada questão real à prova catalogada.
alter table questions
  add column if not exists imported_exam_id uuid references imported_exams(id) on delete set null;

-- 4) target_exams ganha o nível de escolaridade do cargo-alvo, usado para buscar
--    questões de concursos de dificuldade comparável.
alter table target_exams
  add column if not exists nivel text check (nivel in ('fundamental', 'medio', 'superior'));
