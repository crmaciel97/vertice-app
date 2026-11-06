// Testes da lógica pura e crítica do Vértice, usando o test runner nativo do Node
// (node --test) — sem dependências extras. Cobrem os algoritmos que decidem a
// experiência do aluno: repetição espaçada (SM-2), relevância de questões, projeção
// de conclusão e Vértice Score. Rode com: npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'

import { calcularProximaRevisaoSM2 } from '../src/services/sm2.js'
import { scoreRelevancia, rotuloProcedencia } from '../src/services/bancoQuestoes.js'
import { calcularProjecaoConclusao, calcularVerticeScore } from '../src/services/motorVertice.js'
import { precoEfetivo, ehNovembro, PLANOS as PLANOS_ASSINATURA } from '../src/services/planosAssinatura.js'

// ---------------------------------------------------------------------------
// SM-2 (repetição espaçada)
// ---------------------------------------------------------------------------
test('SM-2: acerto fácil aumenta o intervalo e sobe repetições', () => {
  const r = calcularProximaRevisaoSM2({ easeFactor: 2.5, repeticoes: 0, qualidade: 5 })
  assert.equal(r.repeticoes, 1)
  assert.equal(r.intervaloDias, 1) // 1ª repetição sempre 1 dia
  assert.ok(r.easeFactor >= 2.5)
})

test('SM-2: segunda repetição vai para 6 dias', () => {
  const r = calcularProximaRevisaoSM2({ easeFactor: 2.5, repeticoes: 1, qualidade: 4 })
  assert.equal(r.repeticoes, 2)
  assert.equal(r.intervaloDias, 6)
})

test('SM-2: erro (qualidade < 3) reseta repetições e volta em 1 dia', () => {
  const r = calcularProximaRevisaoSM2({ easeFactor: 2.5, repeticoes: 5, qualidade: 1 })
  assert.equal(r.repeticoes, 0)
  assert.equal(r.intervaloDias, 1)
})

test('SM-2: ease factor nunca cai abaixo de 1.3', () => {
  const r = calcularProximaRevisaoSM2({ easeFactor: 1.3, repeticoes: 0, qualidade: 0 })
  assert.ok(r.easeFactor >= 1.3)
})

// ---------------------------------------------------------------------------
// Relevância de questões (banco de provas reais)
// ---------------------------------------------------------------------------
const alvo = { orgao: 'Polícia Federal', banca: 'Cebraspe', nivel: 'superior', cargo: 'Agente' }

test('relevância: prova do próprio órgão pontua mais que mesma banca', () => {
  const mesmoOrgao = scoreRelevancia({ orgao: 'Polícia Federal', banca: 'Cebraspe', nivel: 'superior' }, alvo)
  const mesmaBanca = scoreRelevancia({ orgao: 'PRF', banca: 'Cebraspe', nivel: 'superior' }, alvo)
  const soNivel = scoreRelevancia({ orgao: 'TRF', banca: 'FCC', nivel: 'superior' }, alvo)
  assert.ok(mesmoOrgao > mesmaBanca)
  assert.ok(mesmaBanca > soNivel)
})

test('relevância: questão sem relação pontua zero', () => {
  assert.equal(scoreRelevancia({ orgao: 'Prefeitura X', banca: 'Vunesp', nivel: 'medio' }, alvo), 0)
})

test('relevância: tolera acento/caixa (normalização)', () => {
  const s = scoreRelevancia({ orgao: 'policia federal', banca: 'CEBRASPE' }, alvo)
  assert.ok(s >= 150) // órgão (100) + banca (50)
})

test('procedência: rótulo correto para prova do próprio concurso', () => {
  assert.equal(rotuloProcedencia({ orgao: 'Polícia Federal' }, alvo), 'Prova anterior do seu concurso')
})

// ---------------------------------------------------------------------------
// Projeção de conclusão do edital
// ---------------------------------------------------------------------------
test('projeção: edital vazio não projeta', () => {
  const r = calcularProjecaoConclusao({ pontosFeitos: 0, pontosTotais: 0 })
  assert.equal(r.editalVazio, true)
})

test('projeção: sem histórico mas com cronograma usa o plano como base', () => {
  const r = calcularProjecaoConclusao({
    pontosFeitos: 10,
    pontosTotais: 100,
    pontosGanhosUltimas4Semanas: [0, 0, 0, 0],
    dataProva: '2027-12-01',
    horasSemanaisNoCronograma: 20,
    pontosPorHoraEstudada: 0.5,
  })
  assert.equal(r.baseProjecao, 'cronograma')
  assert.ok(r.dataEstimadaCentral)
})

test('projeção: sem histórico e sem cronograma pede para montar a agenda', () => {
  const r = calcularProjecaoConclusao({
    pontosFeitos: 10,
    pontosTotais: 100,
    pontosGanhosUltimas4Semanas: [0, 0, 0, 0],
    horasSemanaisNoCronograma: 0,
  })
  assert.equal(r.semDadosSuficientes, true)
})

test('projeção: cronograma montado mas SEM produtividade histórica ainda projeta (usa ritmo de referência)', () => {
  // Reproduz o bug relatado: aluno novo montou a agenda (tem blocos de estudo) mas nunca
  // registrou uma sessão, então pontosPorHoraEstudada é null. Antes isso caía em
  // "sem dados suficientes" para sempre; agora deve projetar pelo plano, marcando a
  // produtividade como estimada.
  const r = calcularProjecaoConclusao({
    pontosFeitos: 6,
    pontosTotais: 100,
    pontosGanhosUltimas4Semanas: [0, 0, 0, 0],
    dataProva: '2027-12-01',
    horasSemanaisNoCronograma: 20,
    pontosPorHoraEstudada: null,
  })
  assert.equal(r.semDadosSuficientes, undefined)
  assert.equal(r.baseProjecao, 'cronograma')
  assert.ok(r.dataEstimadaCentral)
  assert.equal(r.projecaoPeloCronograma.produtividadeEhEstimada, true)
})

test('projeção: edital concluído sinaliza concluido', () => {
  const r = calcularProjecaoConclusao({ pontosFeitos: 100, pontosTotais: 100 })
  assert.equal(r.concluido, true)
})

// ---------------------------------------------------------------------------
// Vértice Score
// ---------------------------------------------------------------------------
test('Vértice Score: fica entre 0 e 100 e pesa os componentes', () => {
  const { score } = calcularVerticeScore({
    coberturaPercentual: 80,
    dominioMedioPercentual: 70,
    diasComSessaoUltimos30: 20,
    mediaSimulados: 75,
  })
  assert.ok(score >= 0 && score <= 100)
  assert.ok(score > 50) // bons componentes => score alto
})

// ---------------------------------------------------------------------------
// Preço de assinatura + Black Friday (somente novembro)
// ---------------------------------------------------------------------------
test('Black Friday: ehNovembro só é verdadeiro no mês 11', () => {
  assert.equal(ehNovembro(new Date('2026-11-15T12:00:00')), true)
  assert.equal(ehNovembro(new Date('2026-10-31T12:00:00')), false)
  assert.equal(ehNovembro(new Date('2026-12-01T12:00:00')), false)
})

test('precoEfetivo: aplica 30% off em novembro e preço cheio fora dele', () => {
  const emNov = new Date('2026-11-10T12:00:00')
  const foraNov = new Date('2026-06-10T12:00:00')
  // Performance R$69,90 → 30% off = 48,93
  assert.equal(precoEfetivo('performance', emNov), 48.93)
  assert.equal(precoEfetivo('performance', foraNov), 69.9)
})

test('precoEfetivo: plano inválido retorna null', () => {
  assert.equal(precoEfetivo('inexistente', new Date('2026-11-10')), null)
})

test('planos de assinatura têm os três níveis esperados', () => {
  assert.deepEqual(Object.keys(PLANOS_ASSINATURA).sort(), ['elite', 'essencial', 'performance'])
})
