-- 016 — Simulado cronometrado + base para ranking.
--
-- Guarda o tempo total gasto no simulado (para exibir e para desempate no ranking).
-- O ranking em si é calculado no backend com service_role (agrega resultados de
-- vários usuários do mesmo concurso) e expõe só posição + nota + primeiro nome, nunca
-- os dados privados de cada um — por isso não mexemos na RLS de mock_results.
--
-- Idempotente.

alter table mock_results
  add column if not exists tempo_total_segundos int;

-- Índice para o ranking: resultados por concurso-alvo, melhores primeiro. Como
-- mock_results não tem target_exam_id direto (vem via mock_exams), o ranking faz join;
-- este índice acelera a ordenação por nota.
create index if not exists idx_mock_results_ranking
  on mock_results (nota desc, tempo_total_segundos asc);
