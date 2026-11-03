-- 015 — Caderno de Erros: ciclo de superação do erro.
--
-- Antes um erro registrado ficava no caderno para sempre, sem forma de marcar que o
-- aluno já o superou. Agora cada erro tem um status (pendente → revisando → dominado),
-- o que permite: tirar do radar o que já foi vencido, medir quantos erros foram
-- superados e priorizar revisão dos pendentes. É o que os melhores apps de estudo
-- fazem (transformar o erro num ciclo, não num cemitério de anotações).
--
-- Idempotente.

alter table error_notebook
  add column if not exists status text not null default 'pendente'
    check (status in ('pendente', 'revisando', 'dominado')),
  -- Quantas vezes o aluno revisou este erro (incrementa a cada revisão).
  add column if not exists vezes_revisado int not null default 0,
  add column if not exists dominado_em timestamptz;

-- Índice para listar rápido os pendentes (o caso mais comum na tela).
create index if not exists idx_error_notebook_status
  on error_notebook (user_id, status);
