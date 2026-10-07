-- Migração 005: nova aba "Sessão de Estudo" (técnicas, cronômetro, Quadro dos Sonhos,
-- ritual pré-estudo), ajustes em Recompensas (regras de pontuação prontas + antisabotagem)
-- e campos de perfil do usuário em Configurações.
-- Como aplicar: cole no SQL Editor do Supabase e rode. Idempotente.

-- 1) study_sessions precisa saber a técnica de estudo usada (Pomodoro, Livre, etc.) —
-- é o que alimenta a comparação planejado × realizado por técnica.
alter table study_sessions
  add column if not exists tecnica text check (tecnica in ('pomodoro', 'livre', '52_17', 'timeboxing', 'outra'));

-- 2) Quadro dos Sonhos: até 6 fotos + layout escolhido pelo usuário, exibido antes/durante
-- a sessão de estudo como reforço visual de motivação. Fotos ficam no Supabase Storage,
-- bucket "dream-board-photos" (público, já criado via API para este projeto).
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

-- 3) Ritual pré-estudo: checklist configurável (organizar ambiente, ver o plano,
-- escolher estratégia, montar playlist, celular no modo avião etc.) marcado antes de
-- cada sessão. Os itens padrão são inseridos automaticamente para todo novo usuário;
-- o usuário pode adicionar/remover os seus.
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

-- Marca quais itens do ritual foram concluídos numa sessão específica.
create table if not exists ritual_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  study_session_id uuid references study_sessions(id) on delete cascade,
  ritual_item_id uuid not null references ritual_items(id) on delete cascade,
  concluido_em timestamptz not null default now()
);

alter table ritual_completions enable row level security;
create policy "ritual_completions_crud_proprio" on ritual_completions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 4) Recompensas (item 15): regras de como os pontos podem ser conquistados, para o
-- usuário não se autossabotar dando pontos fáceis demais. rewards ganha uma coluna de
-- "regra" (como o ponto é conquistado) e uma flag "modelo" para as recompensas prontas
-- que todo usuário recebe ao se cadastrar.
alter table rewards
  add column if not exists regra_conquista text check (
    regra_conquista in ('horas_estudo', 'acerto_simulado', 'atividade_concluida', 'materia_concluida', 'manual')
  ),
  add column if not exists meta_conquista numeric(10,2),
  add column if not exists eh_modelo boolean not null default false;

-- 5) Perfil do usuário: campos adicionais para a tela de Configurações (item 16).
alter table profiles
  add column if not exists telefone text,
  add column if not exists data_nascimento date,
  add column if not exists bio text,
  add column if not exists cargo_alvo text,
  add column if not exists tema_preferido text not null default 'escuro' check (tema_preferido in ('escuro', 'claro'));
