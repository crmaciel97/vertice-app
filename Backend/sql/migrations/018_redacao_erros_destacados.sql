-- 018 — Erros destacados na correção de redação
--
-- A IA agora devolve, além de notas e pontos fracos, uma lista de ERROS CONCRETOS com
-- o trecho exato do texto do aluno (para o front pintar de vermelho sobre a redação) —
-- pedido do usuário: "pontuados em vermelho no texto os erros encontrados,
-- principalmente gramaticais e de coesão/coerência".
--
-- Cada item: { trecho, tipo ('gramatical' | 'coesao' | ...), explicacao, correcao }.

alter table public.essay_evaluations
  add column if not exists erros_destacados jsonb not null default '[]'::jsonb;
