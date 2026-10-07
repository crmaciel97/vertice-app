-- Migração 004: correções pós-teste da Fase 4.
-- Como aplicar: cole no SQL Editor do Supabase e rode. Idempotente.

-- Bug 4: usuário não conseguia criar categorias próprias no Cronograma (categoria era
-- travada por CHECK fixo no banco). Remove o CHECK e cria uma tabela de categorias
-- personalizadas por usuário — as 8 categorias padrão continuam existindo no Frontend,
-- e o usuário pode adicionar as dele.
alter table availability_blocks drop constraint if exists availability_blocks_categoria_check;
alter table calendar_events drop constraint if exists calendar_events_categoria_check;

-- Bug 9/11: caderno de erros precisa guardar a questão e a resposta da IA (para o
-- usuário poder ver de novo depois) e permitir edição do motivo posteriormente.
alter table error_notebook
  add column if not exists questao text,
  add column if not exists resposta_ia text;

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
