import rateLimit from 'express-rate-limit'

// Limite mais apertado para rotas sensíveis (login, cadastro, IA) — dificulta força bruta
// e uso indevido de créditos, conforme seção 11 do documento mestre.
export const limiteSensivel = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { erro: 'Muitas tentativas. Tente novamente em alguns minutos.' },
})
