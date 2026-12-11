// Gera ANON_KEY e SERVICE_ROLE_KEY do Supabase self-hosted a partir do JWT_SECRET.
// Roda no VPS (ou em qualquer máquina com Node) — nada sai do seu lado, nenhum segredo
// trafega pela internet. É o equivalente local da página oficial de API keys do Supabase.
//
// Uso:
//   JWT_SECRET="cole-aqui-o-seu-jwt-secret" node gerar-chaves-jwt.mjs
//   (ou passe como argumento: node gerar-chaves-jwt.mjs "SEU_JWT_SECRET")
//
// Requer apenas Node (>=16), sem instalar nada — usa o módulo nativo crypto.

import crypto from 'node:crypto'

const segredo = process.env.JWT_SECRET || process.argv[2]
if (!segredo || segredo.length < 32) {
  console.error('ERRO: forneça um JWT_SECRET com pelo menos 32 caracteres.')
  console.error('Ex.: JWT_SECRET="..." node gerar-chaves-jwt.mjs')
  process.exit(1)
}

function base64url(input) {
  return Buffer.from(input).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')
}

function assinarJWT(payload, secret) {
  const header = { alg: 'HS256', typ: 'JWT' }
  const h = base64url(JSON.stringify(header))
  const p = base64url(JSON.stringify(payload))
  const data = `${h}.${p}`
  const assinatura = crypto.createHmac('sha256', secret).update(data).digest('base64')
    .replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')
  return `${data}.${assinatura}`
}

// Validade longa (10 anos) — igual ao padrão do Supabase self-hosted.
const agora = Math.floor(Date.now() / 1000)
const dezAnos = 60 * 60 * 24 * 365 * 10

const anon = assinarJWT({ role: 'anon', iss: 'supabase', iat: agora, exp: agora + dezAnos }, segredo)
const service = assinarJWT({ role: 'service_role', iss: 'supabase', iat: agora, exp: agora + dezAnos }, segredo)

console.log('\n============ COPIE PARA O .env DO SUPABASE ============\n')
console.log('ANON_KEY=' + anon)
console.log('\nSERVICE_ROLE_KEY=' + service)
console.log('\n======================================================')
console.log('\nA ANON_KEY é pública (vai no Frontend). A SERVICE_ROLE_KEY é SECRETA (só Backend).')
