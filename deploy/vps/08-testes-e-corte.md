# Etapa 8 — Checklist de testes e corte (desligar Supabase.com / Render)

> Pré-requisito: Etapas 2–7 feitas. HTTPS e Google OAuth funcionando.

Antes de desligar o Supabase.com (e o deploy antigo no Render/etc.),
confirme cada item abaixo. Só corte quando tudo estiver ✅.

---

## 8.1 Checklist de infraestrutura

- [ ] `https://verticeaprova.com.br` abre o app e carrega sem erros no console
- [ ] HTTPS válido (cadeado verde, sem aviso de certificado)
- [ ] Klinox (`www.klinox.com.br`) continua funcionando normalmente
- [ ] `docker compose ps` no Supabase: todos os containers `healthy`
- [ ] `docker compose ps` no Vértice: backend e frontend `running`
- [ ] Logs limpos: `docker compose logs backend --tail 50` sem erros de conexão

## 8.2 Checklist de autenticação

- [ ] Cadastro com e-mail + senha funciona
- [ ] Login com e-mail + senha funciona
- [ ] Login com Google funciona (fluxo completo OAuth)
- [ ] Logout funciona e redireciona para a tela de login
- [ ] Sessão persiste ao recarregar a página

## 8.3 Checklist de dados

- [ ] Perfil do usuário carrega corretamente
- [ ] Plano de Estudos: modelos aparecem, agenda é gerada
- [ ] Cronograma: blocos aparecem e podem ser editados
- [ ] Redação: pode criar e ver redações salvas
- [ ] Vértice IA: responde a um prompt simples
- [ ] Mural de sonhos: fotos carregam (bucket `dream-board-photos`)
- [ ] Contagens batem com o Supabase.com (compare com etapa 4.7)

## 8.4 Checklist de Storage

- [ ] Upload de foto no mural de sonhos funciona
- [ ] Upload de arquivo na Vértice IA funciona (PDF/imagem)
- [ ] Redações com anexo carregam o arquivo

## 8.5 Teste de carga mínimo

```bash
# No VPS: 20 requisições em paralelo ao frontend
ab -n 20 -c 5 https://verticeaprova.com.br/ 2>/dev/null | grep -E "Complete|Failed|per second"
```
Esperado: 0 falhas, tempo de resposta razoável.

---

## 8.6 Corte — desligar o ambiente antigo

Só execute quando **todos os itens acima estiverem ✅**.

### 8.6.1 Remover URI antigo do Google OAuth
No Google Cloud Console, remova o URI do Supabase.com dos "URIs de redirecionamento autorizados" (manteve lá durante a transição).

### 8.6.2 Pausar/deletar o projeto no Supabase.com
1. Acesse https://supabase.com/dashboard
2. Projeto → **Settings → General → Danger Zone**
3. Clique em **"Pause project"** (pode restaurar depois se precisar) ou **"Delete project"** (irreversível).

> **Recomendação:** pause primeiro. Espere 1 semana sem problemas, depois delete.

### 8.6.3 Parar o deploy antigo do backend (Render / Railway / etc.)
Se o backend rodava em outro serviço, pare ou delete o serviço lá.

### 8.6.4 Atualizar o DNS do domínio antigo (se houver)
Se antes o app rodava em outro domínio, atualize o DNS ou redirecione para `verticeaprova.com.br`.

---

## 8.7 Monitoramento pós-corte

```bash
# Acompanhar logs em tempo real por alguns minutos
docker compose -f /opt/vertice/vertice-app/deploy/docker-compose.vertice.yml logs -f --tail 100

# Verificar uso de recursos
docker stats --no-stream
free -h
```

---

**Parabéns — o Vértice está 100% no VPS!** 🎉

Próximos passos opcionais:
- Configurar backups automáticos do Postgres (`pg_dump` via cron → bucket S3 ou Google Drive).
- Expor o Supabase Studio num subdomínio protegido por senha (ex.: `studio.verticeaprova.com.br`).
- Configurar alertas de uptime (UptimeRobot, BetterUptime — plano gratuito disponível).
