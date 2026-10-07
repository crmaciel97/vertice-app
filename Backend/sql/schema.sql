-- =====================================================================================
-- VÉRTICE — SCHEMA DO BANCO (Supabase / PostgreSQL)
-- =====================================================================================
-- Como aplicar: cole este arquivo inteiro no SQL Editor do painel do Supabase e execute.
-- Idempotente: pode ser rodado de novo com segurança (usa IF NOT EXISTS / OR REPLACE).
--
-- Princípio de segurança (seção 10/11 do documento mestre):
-- Toda tabela com dado de usuário tem RLS habilitado e uma policy
-- auth.uid() = user_id para SELECT/INSERT/UPDATE/DELETE. Isso é a defesa contra um
-- usuário acessar dado de outro só trocando um ID na requisição — o banco barra,
-- não só o código do Backend.
-- =====================================================================================

-- Extensão para gerar UUID (gen_random_uuid) — já vem habilitada por padrão no Supabase,
-- mas garantimos aqui para ambientes novos.
create extension if not exists "pgcrypto";

-- =====================================================================================
-- 1. PROFILES — dados do usuário além do que o Supabase Auth já guarda em auth.users
-- =====================================================================================
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nome_completo text,
  avatar_url text,
  plano text not null default 'trial' check (plano in ('trial', 'essencial', 'performance', 'elite')),
  trial_expira_em timestamptz not null default (now() + interval '14 days'),
  horas_semanais_disponiveis numeric(5,1),
  situacao_trabalho text check (situacao_trabalho in ('integral', 'parcial', 'escala', 'nao_trabalha')),
  onboarding_concluido boolean not null default false,
  conta_demonstracao boolean not null default false,
  telefone text,
  data_nascimento date,
  bio text,
  cargo_alvo text,
  tema_preferido text not null default 'escuro' check (tema_preferido in ('escuro', 'claro')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

alter table profiles enable row level security;

create policy "profiles_select_proprio" on profiles for select using (auth.uid() = id);
create policy "profiles_update_proprio" on profiles for update using (auth.uid() = id);
create policy "profiles_insert_proprio" on profiles for insert with check (auth.uid() = id);

-- Cria automaticamente uma linha em profiles sempre que um usuário se cadastra no Supabase Auth.
create or replace function public.lidar_novo_usuario()
returns trigger as $$
begin
  insert into public.profiles (id, nome_completo)
  values (new.id, new.raw_user_meta_data ->> 'nome_completo');
  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute procedure public.lidar_novo_usuario();


-- =====================================================================================
-- 2. SUBSCRIPTIONS — histórico/estado de assinatura (checkout pode começar mockado)
-- =====================================================================================
create table if not exists subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plano text not null check (plano in ('essencial', 'performance', 'elite')),
  periodicidade text not null default 'mensal' check (periodicidade in ('mensal', 'anual')),
  status text not null default 'ativa' check (status in ('ativa', 'cancelada', 'inadimplente', 'expirada')),
  metodo_pagamento text check (metodo_pagamento in ('cartao', 'pix', 'mock')),
  inicio_em timestamptz not null default now(),
  proxima_cobranca_em timestamptz,
  criado_em timestamptz not null default now()
);

alter table subscriptions enable row level security;
create policy "subscriptions_crud_proprio" on subscriptions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);


-- =====================================================================================
-- 3. TARGET_EXAMS — concursos-alvo do usuário (múltiplos concursos, seção 8.16)
-- =====================================================================================
create table if not exists target_exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nome_concurso text not null,
  cargo text,
  orgao text,
  banca text,
  data_prova date,
  data_prova_estimada boolean not null default false,
  prioridade int not null default 1,
  ativo boolean not null default true,
  -- Percepção do próprio usuário sobre matérias fortes/fracas, coletada no onboarding
  -- (seção 6, pergunta 7). Serve de sinal inicial para o Motor Vértice (Fase 3) até que
  -- haja dado real de desempenho em questões.
  materias_fortes text[] default '{}',
  materias_fracas text[] default '{}',
  criado_em timestamptz not null default now()
);

alter table target_exams enable row level security;
create policy "target_exams_crud_proprio" on target_exams for all using (auth.uid() = user_id) with check (auth.uid() = user_id);


-- =====================================================================================
-- 4. SYLLABI / SYLLABUS_SUBJECTS / SYLLABUS_ITEMS — edital estruturado (seção 8.4)
-- =====================================================================================
create table if not exists syllabi (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_exam_id uuid not null references target_exams(id) on delete cascade,
  arquivo_pdf_url text,
  status_extracao text not null default 'pendente' check (status_extracao in ('pendente', 'processando', 'aguardando_revisao', 'confirmado', 'erro')),
  criado_em timestamptz not null default now()
);

alter table syllabi enable row level security;
create policy "syllabi_crud_proprio" on syllabi for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists syllabus_subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  syllabus_id uuid not null references syllabi(id) on delete cascade,
  nome text not null,
  peso_edital numeric(5,2) default 1,
  ordem int default 0,
  criado_em timestamptz not null default now()
);

alter table syllabus_subjects enable row level security;
create policy "syllabus_subjects_crud_proprio" on syllabus_subjects for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists syllabus_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  syllabus_subject_id uuid not null references syllabus_subjects(id) on delete cascade,
  assunto text not null,
  subassunto text,
  estado text not null default 'nao_iniciado' check (estado in ('nao_iniciado', 'estudando', 'primeira_leitura', 'revisando', 'consolidado')),
  -- Checklist manual de 3 colunas (Teoria/Questões/Revisão), igual à planilha de referência
  -- do usuário: cada caixa é marcada manualmente, sem nenhuma automação por trás.
  teoria_feita boolean not null default false,
  questoes_feitas boolean not null default false,
  revisao_feita boolean not null default false,
  -- Peso de prioridade atribuído manualmente pelo usuário (nº de incidências em prova,
  -- ou qualquer escala que ele queira usar) — não é calculado pelo sistema.
  peso_prioridade numeric(6,2) default 0,
  dominio_estimado numeric(5,2) default 0,
  -- Classificação forte/fraco/atenção calculada a partir dos últimos simulados
  -- (ver services/analiseDesempenho.js) — alimenta o Motor Vértice com peso extra
  -- para assuntos fracos.
  classificacao_desempenho text check (classificacao_desempenho in ('forte', 'fraco', 'atencao')),
  ordem int default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

alter table syllabus_items enable row level security;
create policy "syllabus_items_crud_proprio" on syllabus_items for all using (auth.uid() = user_id) with check (auth.uid() = user_id);


-- =====================================================================================
-- 5. AVAILABILITY_BLOCKS / CALENDAR_EVENTS — disponibilidade e agenda (seção 8.3)
-- =====================================================================================
-- categoria é texto livre (sem CHECK): as 8 categorias padrão (estudo, trabalho, sono,
-- refeicao, treino, familia, religiao, livre) vivem no Frontend, mas o usuário pode
-- criar categorias próprias (ver custom_categories) — o banco não trava o valor.
create table if not exists availability_blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  dia_semana int not null check (dia_semana between 0 and 6),
  hora_inicio time not null,
  hora_fim time not null,
  categoria text not null,
  criado_em timestamptz not null default now()
);

alter table availability_blocks enable row level security;
create policy "availability_blocks_crud_proprio" on availability_blocks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  titulo text not null,
  categoria text not null,
  inicio_em timestamptz not null,
  fim_em timestamptz not null,
  syllabus_item_id uuid references syllabus_items(id) on delete set null,
  criado_em timestamptz not null default now()
);

alter table calendar_events enable row level security;
create policy "calendar_events_crud_proprio" on calendar_events for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Categorias personalizadas por usuário (além das 8 padrão fixas no Frontend).
create table if not exists custom_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  chave text not null,
  label text not null,
  cor_hex text not null default '#8A93A0',
  criado_em timestamptz not null default now(),
  unique (user_id, chave)
);

alter table custom_categories enable row level security;
create policy "custom_categories_crud_proprio" on custom_categories for all using (auth.uid() = user_id) with check (auth.uid() = user_id);


-- =====================================================================================
-- 6. STUDY_PLANS / STUDY_PLAN_ITEMS — plano de estudos e ciclo inteligente
-- =====================================================================================
create table if not exists study_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_exam_id uuid references target_exams(id) on delete cascade,
  modo text not null default 'ciclo' check (modo in ('agenda', 'ciclo')),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

alter table study_plans enable row level security;
create policy "study_plans_crud_proprio" on study_plans for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists study_plan_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  study_plan_id uuid not null references study_plans(id) on delete cascade,
  syllabus_item_id uuid references syllabus_items(id) on delete set null,
  ordem int not null default 0,
  duracao_minutos int not null default 50,
  concluido boolean not null default false,
  criado_em timestamptz not null default now()
);

alter table study_plan_items enable row level security;
create policy "study_plan_items_crud_proprio" on study_plan_items for all using (auth.uid() = user_id) with check (auth.uid() = user_id);


-- =====================================================================================
-- 7. STUDY_SESSIONS — sessão de estudo / Focus Mode (seção 8.7)
-- =====================================================================================
create table if not exists study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  syllabus_item_id uuid references syllabus_items(id) on delete set null,
  tipo text not null check (tipo in ('teoria', 'videoaula', 'pdf', 'lei_seca', 'questoes', 'revisao', 'resumo')),
  -- técnica de estudo escolhida (aba Sessão de Estudo) — usada na comparação
  -- planejado x realizado por técnica.
  tecnica text check (tecnica in ('pomodoro', 'livre', '52_17', 'timeboxing', 'outra')),
  duracao_liquida_segundos int not null default 0,
  paginas_lidas int,
  questoes_feitas int,
  questoes_acertos int,
  dificuldade_percebida int check (dificuldade_percebida between 1 and 5),
  retencao_percebida int check (retencao_percebida between 1 and 5),
  anotacao text,
  ponto_de_parada text,
  iniciado_em timestamptz not null default now(),
  finalizado_em timestamptz
);

alter table study_sessions enable row level security;
create policy "study_sessions_crud_proprio" on study_sessions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Quadro dos Sonhos: até 6 fotos + layout, exibido antes/durante a sessão de estudo.
create table if not exists dream_boards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  layout text not null default 'grade' check (layout in ('grade', 'colagem', 'destaque_central')),
  atualizado_em timestamptz not null default now()
);

alter table dream_boards enable row level security;
create policy "dream_boards_crud_proprio" on dream_boards for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists dream_board_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  dream_board_id uuid not null references dream_boards(id) on delete cascade,
  url text not null,
  legenda text,
  ordem int not null default 0,
  criado_em timestamptz not null default now()
);

alter table dream_board_photos enable row level security;
create policy "dream_board_photos_crud_proprio" on dream_board_photos for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Ritual pré-estudo: checklist configurável marcado antes de cada sessão.
create table if not exists ritual_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  descricao text not null,
  ordem int not null default 0,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

alter table ritual_items enable row level security;
create policy "ritual_items_crud_proprio" on ritual_items for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists ritual_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  study_session_id uuid references study_sessions(id) on delete cascade,
  ritual_item_id uuid not null references ritual_items(id) on delete cascade,
  concluido_em timestamptz not null default now()
);

alter table ritual_completions enable row level security;
create policy "ritual_completions_crud_proprio" on ritual_completions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);


-- =====================================================================================
-- 8. REVIEWS — revisões adaptativas (seção 8.8)
-- =====================================================================================
create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  syllabus_item_id uuid not null references syllabus_items(id) on delete cascade,
  tipo text not null default 'flashcard' check (tipo in ('flashcard', 'questao', 'recordacao_livre', 'resumo_proprio')),
  agendada_para date not null,
  concluida boolean not null default false,
  desempenho int check (desempenho between 1 and 5),
  criado_em timestamptz not null default now()
);

alter table reviews enable row level security;
create policy "reviews_crud_proprio" on reviews for all using (auth.uid() = user_id) with check (auth.uid() = user_id);


-- =====================================================================================
-- 9. QUESTIONS / QUESTION_ATTEMPTS — banco de questões e tentativas
-- =====================================================================================
create table if not exists questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  syllabus_subject_id uuid references syllabus_subjects(id) on delete set null,
  -- Vínculo fino com o assunto (não só a matéria) — necessário para a fórmula
  -- dominio_disciplina = média(acertos/tentativas) por syllabus_item.
  syllabus_item_id uuid references syllabus_items(id) on delete set null,
  enunciado text not null,
  alternativas jsonb,
  resposta_correta text,
  justificativa text,
  banca text,
  dificuldade text check (dificuldade in ('facil', 'medio', 'dificil')),
  origem text not null default 'ia_gerada' check (origem in ('ia_gerada', 'usuario', 'importada')),
  criado_em timestamptz not null default now()
);

alter table questions enable row level security;
create policy "questions_select_proprio_ou_publica" on questions for select using (auth.uid() = user_id or user_id is null);
create policy "questions_insert_proprio" on questions for insert with check (auth.uid() = user_id);
create policy "questions_update_proprio" on questions for update using (auth.uid() = user_id);
create policy "questions_delete_proprio" on questions for delete using (auth.uid() = user_id);

create table if not exists question_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id uuid not null references questions(id) on delete cascade,
  resposta_dada text,
  acertou boolean,
  tempo_gasto_segundos int,
  criado_em timestamptz not null default now()
);

alter table question_attempts enable row level security;
create policy "question_attempts_crud_proprio" on question_attempts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);


-- =====================================================================================
-- 10. ERROR_NOTEBOOK — caderno de erros inteligente (seção 8.10)
-- =====================================================================================
create table if not exists error_notebook (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  question_attempt_id uuid references question_attempts(id) on delete set null,
  disciplina text not null,
  assunto text,
  subassunto text,
  banca text,
  motivo_erro text check (motivo_erro in ('nao_sabia', 'esqueci', 'confundi_conceitos', 'interpretacao', 'calculo', 'desatencao', 'chute', 'estrategia')),
  -- Guarda a questão e a resposta da IA como contexto, para o usuário poder ver de
  -- novo depois (o Caderno de Erros não pode ser só um rótulo sem a pergunta original).
  questao text,
  resposta_ia text,
  revisao_agendada_em date,
  criado_em timestamptz not null default now()
);

alter table error_notebook enable row level security;
create policy "error_notebook_crud_proprio" on error_notebook for all using (auth.uid() = user_id) with check (auth.uid() = user_id);


-- =====================================================================================
-- 11. MOCK_EXAMS / MOCK_EXAM_QUESTIONS / MOCK_RESULTS — simulados (seção 8.11)
-- =====================================================================================
create table if not exists mock_exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_exam_id uuid references target_exams(id) on delete set null,
  nome text not null,
  tipo text not null check (tipo in ('registro_externo', 'gerado_sistema')),
  modo text check (modo in ('livre', 'adaptativo', 'somente_estudado', 'prova_completa', 'revisao_fraquezas')),
  data_realizado date not null default current_date,
  criado_em timestamptz not null default now()
);

alter table mock_exams enable row level security;
create policy "mock_exams_crud_proprio" on mock_exams for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists mock_exam_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mock_exam_id uuid not null references mock_exams(id) on delete cascade,
  question_id uuid references questions(id) on delete set null,
  ordem int default 0
);

alter table mock_exam_questions enable row level security;
create policy "mock_exam_questions_crud_proprio" on mock_exam_questions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists mock_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mock_exam_id uuid not null references mock_exams(id) on delete cascade,
  total_questoes int not null,
  total_acertos int not null,
  nota numeric(6,2),
  criado_em timestamptz not null default now()
);

alter table mock_results enable row level security;
create policy "mock_results_crud_proprio" on mock_results for all using (auth.uid() = user_id) with check (auth.uid() = user_id);


-- =====================================================================================
-- 12. GOALS — metas (seção 8.13)
-- =====================================================================================
create table if not exists goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('horas', 'questoes', 'acertos', 'simulados', 'revisoes')),
  escopo text not null default 'global' check (escopo in ('global', 'disciplina')),
  syllabus_subject_id uuid references syllabus_subjects(id) on delete set null,
  meta_valor numeric(10,2) not null,
  valor_atual numeric(10,2) not null default 0,
  periodo text not null default 'semanal' check (periodo in ('semanal', 'mensal')),
  criado_em timestamptz not null default now()
);

alter table goals enable row level security;
create policy "goals_crud_proprio" on goals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);


-- =====================================================================================
-- 13. REWARDS / REWARD_REDEMPTIONS / ACHIEVEMENTS — gamificação (seção 8.14)
-- =====================================================================================
create table if not exists rewards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null,
  custo_vpoints int not null,
  afeta_cronograma boolean not null default false,
  -- Regra de como o V-Points é conquistado — existe para o usuário não se
  -- autossabotar dando pontos fáceis demais por qualquer coisa.
  regra_conquista text check (regra_conquista in ('horas_estudo', 'acerto_simulado', 'atividade_concluida', 'materia_concluida', 'manual')),
  meta_conquista numeric(10,2),
  eh_modelo boolean not null default false,
  criado_em timestamptz not null default now()
);

alter table rewards enable row level security;
create policy "rewards_crud_proprio" on rewards for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists reward_redemptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reward_id uuid not null references rewards(id) on delete cascade,
  resgatado_em timestamptz not null default now()
);

alter table reward_redemptions enable row level security;
create policy "reward_redemptions_crud_proprio" on reward_redemptions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  chave text not null,
  titulo text not null,
  desbloqueado_em timestamptz not null default now(),
  unique (user_id, chave)
);

alter table achievements enable row level security;
create policy "achievements_crud_proprio" on achievements for all using (auth.uid() = user_id) with check (auth.uid() = user_id);


-- =====================================================================================
-- 14. AI_INTERACTIONS / AI_USAGE_MONTHLY — Tutor IA e controle de uso
-- =====================================================================================
-- Modelo de IA: chave única do Backend (OPENAI_API_KEY em Backend/.env), nunca por
-- usuário. Não existe tabela de credencial de IA — o controle de acesso é por CRÉDITOS
-- mensais do plano (ai_usage_monthly), não por posse de chave.
create table if not exists ai_interactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  modo text check (modo in ('dica', 'explicar', 'resolver_comigo', 'mostrar_solucao', 'ensinar_do_zero', 'incidencia_provas')),
  pergunta text,
  resposta text,
  criado_em timestamptz not null default now()
);

alter table ai_interactions enable row level security;
create policy "ai_interactions_crud_proprio" on ai_interactions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Saldo de créditos de IA consumidos no mês corrente. Só o Backend (service_role)
-- escreve aqui — por isso não há policy de insert/update para o usuário, só select,
-- assim ele não consegue zerar o próprio consumo direto pelo Supabase client.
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


-- =====================================================================================
-- 15. NOTIFICATIONS / WEEKLY_REPORTS
-- =====================================================================================
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  titulo text not null,
  corpo text,
  lida boolean not null default false,
  criado_em timestamptz not null default now()
);

alter table notifications enable row level security;
create policy "notifications_crud_proprio" on notifications for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists weekly_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  semana_inicio date not null,
  semana_fim date not null,
  resumo jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now()
);

alter table weekly_reports enable row level security;
create policy "weekly_reports_crud_proprio" on weekly_reports for all using (auth.uid() = user_id) with check (auth.uid() = user_id);


-- =====================================================================================
-- 16. EXAM_CALENDAR_ITEMS — Calendário de Provas com checklist (módulo pedido à parte
-- do documento mestre): datas de provas + tarefas (ler edital, inscrever-se, pagar,
-- imprimir comprovante, separar materiais).
-- =====================================================================================
create table if not exists exam_calendar_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_exam_id uuid references target_exams(id) on delete set null,
  nome_prova text not null,
  orgao text,
  banca text,
  data_prova date not null,
  local_prova text,
  horario_apresentacao time,
  observacoes text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

alter table exam_calendar_entries enable row level security;
create policy "exam_calendar_entries_crud_proprio" on exam_calendar_entries for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Itens do checklist de cada prova. tipo_padrao identifica os itens sugeridos
-- automaticamente ao criar uma entrada (ler edital, inscrever-se, pagar taxa,
-- imprimir comprovante, separar materiais) — o usuário pode adicionar itens livres também.
create table if not exists exam_calendar_checklist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exam_calendar_entry_id uuid not null references exam_calendar_entries(id) on delete cascade,
  descricao text not null,
  tipo_padrao text check (tipo_padrao in ('ler_edital', 'inscrever', 'pagar_taxa', 'imprimir_comprovante', 'separar_materiais', 'livre')),
  concluido boolean not null default false,
  prazo date,
  ordem int not null default 0,
  criado_em timestamptz not null default now()
);

alter table exam_calendar_checklist_items enable row level security;
create policy "exam_calendar_checklist_items_crud_proprio" on exam_calendar_checklist_items for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Ao criar uma nova prova no calendário, gera automaticamente os 5 itens de checklist
-- padrão descritos no pedido do usuário, já na ordem lógica de execução.
create or replace function public.gerar_checklist_padrao_prova()
returns trigger as $$
begin
  insert into public.exam_calendar_checklist_items (user_id, exam_calendar_entry_id, descricao, tipo_padrao, ordem)
  values
    (new.user_id, new.id, 'Ler o edital completo', 'ler_edital', 1),
    (new.user_id, new.id, 'Realizar a inscrição', 'inscrever', 2),
    (new.user_id, new.id, 'Pagar a taxa de inscrição', 'pagar_taxa', 3),
    (new.user_id, new.id, 'Imprimir o comprovante de inscrição', 'imprimir_comprovante', 4),
    (new.user_id, new.id, 'Separar os materiais para levar no dia da prova', 'separar_materiais', 5);
  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists ao_criar_prova_no_calendario on exam_calendar_entries;
create trigger ao_criar_prova_no_calendario
  after insert on exam_calendar_entries
  for each row execute procedure public.gerar_checklist_padrao_prova();


-- =====================================================================================
-- ÍNDICES — acelera as queries mais comuns (filtro por usuário + ordenação por data)
-- =====================================================================================
create index if not exists idx_syllabus_items_subject on syllabus_items(syllabus_subject_id);
create index if not exists idx_study_sessions_user_data on study_sessions(user_id, iniciado_em desc);
create index if not exists idx_reviews_user_agendada on reviews(user_id, agendada_para);
create index if not exists idx_error_notebook_user on error_notebook(user_id, criado_em desc);
create index if not exists idx_exam_calendar_user_data on exam_calendar_entries(user_id, data_prova asc);
create index if not exists idx_calendar_events_user_periodo on calendar_events(user_id, inicio_em);

-- =====================================================================================
-- FIM DO SCHEMA — Fase 1
-- =====================================================================================
