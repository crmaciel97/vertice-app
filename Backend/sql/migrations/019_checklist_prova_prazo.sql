-- 019 — Prazo por item do checklist de prova (Calendário de Provas)
--
-- Garante a coluna `prazo` em exam_calendar_checklist_items para bancos que foram
-- criados antes dela existir no schema. Sem esta coluna, o seletor "+ data" por tarefa
-- (e os avisos de prazo próximo/vencido na tela Hoje e no card da prova) falham ao
-- salvar — era o que fazia o recurso "não entrar no ar" mesmo com o código publicado.
--
-- Idempotente: pode rodar várias vezes sem efeito colateral.

alter table public.exam_calendar_checklist_items
  add column if not exists prazo date;
