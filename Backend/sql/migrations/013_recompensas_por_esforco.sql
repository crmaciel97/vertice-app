-- 013 — Recompensas condicionadas a esforço (pedido do usuário).
--
-- Antes: recompensa era só "nome + custo em V-Points". Agora cada recompensa é um
-- BENEFÍCIO DA VIDA REAL (sair, praia, cinema, jogo de futebol...) que o aluno só
-- libera depois de cumprir um esforço concreto. O custo em V-Points continua sendo o
-- esforço (V-Points são ganhos por horas de estudo, questões certas, simulados etc.),
-- mas a UI passa a tratar isso explicitamente como "cumpra a meta para liberar".
--
-- Idempotente: todas as colunas usam "add column if not exists".

alter table rewards
  -- Categoria do benefício, usada para o ícone e o agrupamento na interface.
  add column if not exists categoria text
    check (categoria in (
      'lazer', 'social', 'cinema', 'praia', 'esporte', 'jogo',
      'comida', 'compra', 'descanso', 'viagem', 'outro'
    )),
  -- Texto curto opcional que o aluno escreve para tornar o benefício dele concreto.
  add column if not exists descricao text,
  -- Marca recompensas já resgatadas/concluídas para histórico (sem apagar da lista).
  add column if not exists concluida_em timestamptz;

-- Backfill: recompensas-modelo antigas sem categoria recebem uma categoria coerente
-- pelo nome, para a interface nova já mostrar ícones mesmo em contas existentes.
update rewards set categoria = 'lazer'    where categoria is null and nome ilike '%lazer%';
update rewards set categoria = 'cinema'   where categoria is null and (nome ilike '%série%' or nome ilike '%serie%' or nome ilike '%filme%' or nome ilike '%episódio%' or nome ilike '%episodio%');
update rewards set categoria = 'comida'   where categoria is null and (nome ilike '%comida%' or nome ilike '%pedir%');
update rewards set categoria = 'descanso' where categoria is null and (nome ilike '%folga%' or nome ilike '%descanso%');
update rewards set categoria = 'compra'   where categoria is null and nome ilike '%compra%';
update rewards set categoria = 'outro'    where categoria is null;
