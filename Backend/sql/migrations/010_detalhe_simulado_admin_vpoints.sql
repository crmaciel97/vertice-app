-- Migração 010: 3 ajustes independentes pedidos pelo usuário.
-- Como aplicar: cole no SQL Editor do Supabase e rode. Idempotente.

-- 1) Detalhe de simulado no histórico (bug: histórico de simulados antigos só mostrava
-- nota/data, nunca o detalhe por questão, porque question_attempts não tinha como
-- amarrar uma tentativa a QUAL simulado ela pertence — se o aluno respondesse a mesma
-- questão em dois simulados diferentes, não dava pra saber qual tentativa era de qual).
alter table question_attempts
  add column if not exists mock_exam_id uuid references mock_exams(id) on delete set null;

-- 2) Área de Admin: role em profiles (não existia nenhum conceito de permissão —
-- RLS sempre foi só "auth.uid() = user_id"). Rotas de admin usam supabaseAdmin
-- (service_role, já ignora RLS) com checagem manual de role no middleware, então não
-- precisa de policy nova — só a coluna pra identificar quem é admin.
alter table profiles
  add column if not exists role text not null default 'aluno' check (role in ('aluno', 'admin'));

-- 3) Cupons de desconto (gerenciados pelo admin) — aplicados manualmente a um usuário
-- (ex: liberar acesso completo sem pagamento), já que não há gateway de pagamento real
-- integrado. percentual_desconto é informativo (não debita de lugar nenhum ainda, pois
-- não há cobrança real) — usado junto com "liberar acesso" (mudar profiles.plano).
create table if not exists coupons (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  descricao text,
  percentual_desconto int check (percentual_desconto between 1 and 100),
  plano_liberado text check (plano_liberado in ('essencial', 'performance', 'elite')),
  usos_maximos int,
  usos_atuais int not null default 0,
  ativo boolean not null default true,
  expira_em timestamptz,
  criado_por uuid references auth.users(id) on delete set null,
  criado_em timestamptz not null default now()
);

create table if not exists coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references coupons(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  resgatado_em timestamptz not null default now(),
  unique (coupon_id, user_id)
);

-- Tabelas de admin não têm RLS "dono vê só o próprio" porque o acesso é sempre via
-- service_role nas rotas /admin/* (middleware verificarAdmin barra quem não é admin
-- antes de qualquer query) — mas habilitamos RLS mesmo assim por padrão de segurança,
-- sem nenhuma policy pra usuário comum (só service_role, que ignora RLS, consegue ler).
alter table coupons enable row level security;
alter table coupon_redemptions enable row level security;

-- 4) V-Points: sistema de pontos acumulados (ganhe/gaste), substituindo o modelo
-- antigo de "progresso por regra" sem saldo real. Cada ação relevante credita pontos;
-- resgatar uma recompensa debita do saldo.
alter table profiles
  add column if not exists v_points int not null default 0;

create table if not exists v_points_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  pontos int not null, -- positivo = crédito, negativo = débito (resgate)
  motivo text not null check (
    motivo in ('hora_estudo', 'questao_certa', 'simulado_concluido', 'revisao_concluida', 'redacao_avaliada', 'resgate_recompensa', 'ajuste_manual')
  ),
  referencia_id uuid, -- id da origem (study_session, question_attempt, mock_exam, etc.) — informativo, sem FK porque a origem varia
  criado_em timestamptz not null default now()
);

alter table v_points_ledger enable row level security;
drop policy if exists "v_points_ledger_select_proprio" on v_points_ledger;
create policy "v_points_ledger_select_proprio" on v_points_ledger for select using (auth.uid() = user_id);

-- rewards.custo_vpoints e a tabela reward_redemptions já existiam no schema original
-- (sql/schema.sql) mas nunca foram usados de verdade — agora o resgate (ver
-- rewardsController.js) passa a debitar v_points_ledger e gravar em reward_redemptions
-- de fato, em vez de ser só uma barra de progresso visual sem ação por trás.
