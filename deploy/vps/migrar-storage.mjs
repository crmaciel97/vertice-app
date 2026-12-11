// Script para migrar os buckets do Supabase.com para o Supabase self-hosted.
// Roda no VPS com Node 22. Nenhuma credencial vai para o chat ou arquivo git.
//
// Uso (passe as keys por variável de ambiente):
//   SRC_URL="https://irjxkakjzioujuujggbm.supabase.co" \
//   SRC_KEY="<service_role do Supabase.com>" \
//   DST_URL="http://127.0.0.1:8000" \
//   DST_KEY="<service_role do self-hosted>" \
//   node migrar-storage.mjs

import { createClient } from '@supabase/supabase-js'

const { SRC_URL, SRC_KEY, DST_URL, DST_KEY } = process.env
if (!SRC_URL || !SRC_KEY || !DST_URL || !DST_KEY) {
  console.error('Variáveis obrigatórias: SRC_URL, SRC_KEY, DST_URL, DST_KEY')
  process.exit(1)
}

const src = createClient(SRC_URL, SRC_KEY, { auth: { persistSession: false } })
const dst = createClient(DST_URL, DST_KEY, { auth: { persistSession: false } })

const BUCKETS = ['dream-board-photos', 'essay-uploads']

async function migrarBucket(nomeBucket) {
  console.log(`\n=== Bucket: ${nomeBucket} ===`)

  // Garante que o bucket existe no destino (público se o nome for dream-board-photos)
  const isPublic = nomeBucket === 'dream-board-photos'
  const { error: errCriar } = await dst.storage.createBucket(nomeBucket, { public: isPublic })
  if (errCriar && !errCriar.message.includes('already exists')) {
    console.error('Erro ao criar bucket:', errCriar.message)
    return
  }

  // Lista todos os arquivos (paginado)
  let offset = 0
  const limite = 100
  let total = 0
  let erros = 0

  while (true) {
    const { data: arquivos, error: errListar } = await src.storage
      .from(nomeBucket)
      .list('', { limit: limite, offset, sortBy: { column: 'name', order: 'asc' } })

    if (errListar) { console.error('Erro ao listar:', errListar.message); break }
    if (!arquivos || arquivos.length === 0) break

    for (const arq of arquivos) {
      if (arq.id === null) continue // pasta/prefixo

      // Download do arquivo original
      const { data: blob, error: errDown } = await src.storage
        .from(nomeBucket)
        .download(arq.name)
      if (errDown) {
        console.error(`  ✗ DOWNLOAD ${arq.name}: ${errDown.message}`)
        erros++
        continue
      }

      // Upload no destino
      const { error: errUp } = await dst.storage
        .from(nomeBucket)
        .upload(arq.name, blob, { contentType: arq.metadata?.mimetype, upsert: true })
      if (errUp) {
        console.error(`  ✗ UPLOAD   ${arq.name}: ${errUp.message}`)
        erros++
      } else {
        process.stdout.write('.')
        total++
      }
    }

    if (arquivos.length < limite) break
    offset += limite
  }

  console.log(`\n  → ${total} arquivos migrados, ${erros} erros`)
}

for (const bucket of BUCKETS) {
  await migrarBucket(bucket)
}

console.log('\n=== Migração de Storage concluída ===')
