-- 020 — Janela de estudo separada para o fim de semana
--
-- O aluno quase sempre tem uma rotina diferente no sábado/domingo (acorda mais tarde,
-- tem mais tempo livre, ou o contrário). Antes, a agenda usava a MESMA janela de horário
-- para todos os dias. Agora o coach pode perguntar uma janela específica de fim de
-- semana — pedido do usuário: "seja mais sensato com relação ao horário dos alunos em
-- dias de semana e final de semana e monte o mais adequado para ele".
--
-- Quando nulas, o gerador reusa a janela de dia de semana (comportamento antigo).

alter table public.profiles
  add column if not exists hora_inicio_estudo_fds time,
  add column if not exists hora_fim_estudo_fds time;
