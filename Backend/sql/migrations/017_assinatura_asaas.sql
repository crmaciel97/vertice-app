-- 017 — Pagamento recorrente via Asaas (PIX, cartão e boleto).
--
-- Liga o profile ao cliente/assinatura do Asaas e registra todos os eventos de
-- pagamento recebidos por webhook, para auditoria e conciliação. O plano do aluno só
-- é liberado quando o Asaas confirma o pagamento (ver controllers/assinaturaController.js:
-- rota /assinatura/webhook) — nunca pela tela.
--
-- Idempotente.

-- Vínculo do profile com o Asaas e o plano que o aluno iniciou mas ainda não pagou.
alter table profiles
  add column if not exists asaas_customer_id text,
  add column if not exists asaas_subscription_id text,
  add column if not exists plano_pendente text;

-- Auditoria de todo webhook de pagamento recebido do Asaas. É gravada pelo backend com
-- service_role (o webhook não é um usuário logado), então não habilitamos acesso via RLS:
-- nenhuma policy = nenhum acesso pelo cliente anônimo/autenticado, só pelo service_role.
create table if not exists payment_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  evento text not null,
  payment_id text,
  plano text,
  payload jsonb,
  criado_em timestamptz not null default now()
);

create index if not exists idx_payment_events_user on payment_events (user_id, criado_em desc);

alter table payment_events enable row level security;
