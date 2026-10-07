-- Migração: adiciona o checklist manual de 3 colunas (Teoria/Questões/Revisão) e o peso
-- de prioridade manual em syllabus_items — parte do modelo híbrido da Fase 3 (o usuário
-- controla o checklist manualmente, como na planilha de referência; o sistema só calcula
-- progresso e mostra sugestões, nunca decide sozinho).
--
-- Como aplicar: cole no SQL Editor do Supabase e rode. Idempotente (IF NOT EXISTS).

alter table syllabus_items
  add column if not exists teoria_feita boolean not null default false,
  add column if not exists questoes_feitas boolean not null default false,
  add column if not exists revisao_feita boolean not null default false,
  add column if not exists peso_prioridade numeric(6,2) default 0;
