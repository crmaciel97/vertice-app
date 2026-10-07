-- Migração 008: novas técnicas de estudo (Ciclo de 90min, Flowtime) além das já
-- existentes (Pomodoro, 52/17, Timeboxing, Livre) — pedido do usuário por mais opções
-- de técnica eficientes na aba Estudar.
-- Como aplicar: cole no SQL Editor do Supabase e rode. Idempotente.

alter table study_sessions drop constraint if exists study_sessions_tecnica_check;
alter table study_sessions
  add constraint study_sessions_tecnica_check
  check (tecnica in ('pomodoro', 'livre', '52_17', 'timeboxing', 'ciclo_90min', 'flowtime', 'outra'));
