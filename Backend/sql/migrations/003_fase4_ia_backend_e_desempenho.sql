-- Migração Fase 4: remove o modelo BYOK (chave de IA do usuário) e troca por chave
-- única do Backend + controle de créditos por plano; adiciona vínculo direto de
-- questions a syllabus_item (para as fórmulas de cobertura/domínio) e a classificação
-- forte/fraco/atenção usada pelo Motor Vértice.
--
-- Como aplicar: cole no SQL Editor do Supabase e rode. Idempotente.

-- 0) Garante a migração 002 (caso ainda não tenha sido rodada): checklist manual de
--    Teoria/Questões/Revisão e peso de prioridade em syllabus_items.
alter table syllabus_items
  add column if not exists teoria_feita boolean not null default false,
  add column if not exists questoes_feitas boolean not null default false,
  add column if not exists revisao_feita boolean not null default false,
  add column if not exists peso_prioridade numeric(6,2) default 0;

-- 1) Derruba a tabela de credenciais de IA por usuário — modelo BYOK abandonado.
--    A chave de IA agora vive só em Backend/.env (OPENAI_API_KEY), nunca no banco.
drop table if exists ai_credentials;

-- 2) question_attempts precisa saber a qual assunto do edital a questão pertence,
--    para calcular dominio_disciplina = média(acertos/tentativas) por syllabus_item.
--    questions.syllabus_subject_id já existe (matéria); adicionamos o vínculo mais fino
--    com syllabus_item (assunto) direto nas tentativas, que é o nível que a fórmula pede.
alter table questions
  add column if not exists syllabus_item_id uuid references syllabus_items(id) on delete set null,
  add column if not exists justificativa text,
  add column if not exists dificuldade text check (dificuldade in ('facil', 'medio', 'dificil'));

-- 2b) mock_exams.modo precisa aceitar os modos dos simulados gerados por IA.
alter table mock_exams drop constraint if exists mock_exams_modo_check;
alter table mock_exams add constraint mock_exams_modo_check
  check (modo in ('livre', 'adaptativo', 'somente_estudado', 'prova_completa', 'revisao_fraquezas'));

-- 3) Créditos de IA por plano (seção 9): saldo mensal que decrementa a cada chamada,
--    substituindo o controle "tinha chave própria ou não" do modelo BYOK.
create table if not exists ai_usage_monthly (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  periodo_referencia date not null default date_trunc('month', current_date),
  creditos_usados int not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (user_id, periodo_referencia)
);

alter table ai_usage_monthly enable row level security;
create policy "ai_usage_monthly_select_proprio" on ai_usage_monthly for select using (auth.uid() = user_id);
-- Só o Backend (service_role) grava aqui — nunca o Frontend diretamente, para o usuário
-- não conseguir zerar o próprio consumo.

-- 4) Classificação forte/fraco/atenção por assunto, usada pelo Motor Vértice para dar
--    peso extra a assuntos fracos (seção 5 do prompt de correção).
alter table syllabus_items
  add column if not exists classificacao_desempenho text
    check (classificacao_desempenho in ('forte', 'fraco', 'atencao', null));

-- 5) ai_interactions precisa saber o modo "incidência nas provas anteriores" e guardar
--    anexos (PDF de provas antigas) usados como contexto RAG simples.
alter table ai_interactions
  drop constraint if exists ai_interactions_modo_check;
alter table ai_interactions
  add constraint ai_interactions_modo_check
    check (modo in ('dica', 'explicar', 'resolver_comigo', 'mostrar_solucao', 'ensinar_do_zero', 'incidencia_provas'));
