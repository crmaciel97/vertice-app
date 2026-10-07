-- Migração 009: Modelos de Estudo (pedido do usuário) — o aluno escolhe entre 4
-- perfis de ritmo: Manual (sem automação, comportamento atual preservado), Iniciante
-- (até 15h/semana), Intermediário (15-40h/semana) e Avançado (40h+/semana). Cada
-- perfil não-manual define metas de revisão espaçada, cadência de simulados, volume
-- de questões/dia e gera automaticamente os blocos de "Estudo" no Cronograma,
-- distribuindo o tempo entre matérias proporcionalmente ao peso delas no edital.
-- Parâmetros calibrados por pesquisa em ciência da aprendizagem (Ebbinghaus, SM-2/
-- Leitner para espaçamento; Roediger & Karpicke e Dunlosky et al. 2013 pro testing
-- effect/cadência de simulados; Rohrer para interleaving) — constantes no código do
-- Motor Vértice, não precisam de tabela própria.
-- Como aplicar: cole no SQL Editor do Supabase e rode. Idempotente.

-- 1) Perfil de estudo do usuário + quantas horas/semana ele de fato tem dentro da
-- faixa do nível escolhido (usado pra calcular a distribuição de blocos).
alter table profiles
  add column if not exists modelo_estudo text not null default 'manual'
    check (modelo_estudo in ('manual', 'iniciante', 'intermediario', 'avancado'));

-- 2) availability_blocks ganha uma flag de "protegido" — horários que o aluno marcou
-- como intocáveis (refeição, translado, etc.) antes de gerar a agenda automática.
-- O gerador de agenda nunca sobrescreve um bloco protegido; pode sobrescrever o resto.
alter table availability_blocks
  add column if not exists protegido boolean not null default false;

-- 3) Marca blocos gerados automaticamente pelo Motor Vértice (distinto de blocos que
-- o aluno criou manualmente no Cronograma) — permite ao gerador limpar e regenerar
-- só os blocos que ele mesmo criou, sem tocar em nada que o aluno editou à mão depois.
alter table availability_blocks
  add column if not exists gerado_automaticamente boolean not null default false;

-- 4) Bloco gerado automaticamente guarda a MATÉRIA alvo (não o assunto específico —
-- esse continua sendo decidido na hora pelo Motor Vértice via priorização, pra nunca
-- ficar desatualizado conforme o aluno avança no edital). syllabus_item_id (migração
-- 006) continua existindo pra quando o aluno detalha manualmente um bloco específico.
alter table availability_blocks
  add column if not exists syllabus_subject_id uuid references syllabus_subjects(id) on delete set null;
