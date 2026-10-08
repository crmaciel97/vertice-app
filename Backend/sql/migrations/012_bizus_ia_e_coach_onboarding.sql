-- Migração 012: suporte a sugestão de Bizus por IA e novas preferências do Plano de
-- Estudos (coach pergunta hora de início do dia e se inclui fim de semana antes de
-- gerar a agenda automática). Idempotente.

-- 1) Bizus: rastrear o que foi gerado por IA vs. digitado manualmente pelo usuário —
-- mesmo padrão de "origem" já usado em flashcards.
alter table bizus add column if not exists origem text not null default 'usuario' check (origem in ('ia_gerada', 'usuario'));

-- 2) Plano de Estudos como coach: preferências de horário coletadas antes de gerar a
-- agenda automática (perguntas do coach), usadas por geradorAgenda.js para restringir
-- a janela diária de slots e decidir se sábado/domingo entram no pool.
alter table profiles add column if not exists hora_inicio_estudo time not null default '06:00';
alter table profiles add column if not exists hora_fim_estudo time not null default '23:00';
alter table profiles add column if not exists incluir_fim_de_semana boolean not null default true;
