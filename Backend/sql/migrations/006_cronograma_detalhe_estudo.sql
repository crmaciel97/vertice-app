-- Migração 006: célula "Estudo" do Cronograma passa a poder detalhar o que vai ser
-- estudado ali (matéria/assunto/subassunto do Edital) e o tipo de atividade
-- (Teoria, Questões, Revisão, Simulado) — em vez de ficar só com o rótulo genérico
-- "Estudo". Campos opcionais: continuam null para as demais categorias (Trabalho, Sono...).
-- Como aplicar: cole no SQL Editor do Supabase e rode. Idempotente.

alter table availability_blocks
  add column if not exists syllabus_item_id uuid references syllabus_items(id) on delete set null,
  add column if not exists tipo_atividade text check (tipo_atividade in ('teoria', 'questoes', 'revisao', 'simulado'));
