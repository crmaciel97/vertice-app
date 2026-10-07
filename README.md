# Vértice — Sistema de Performance para Concursos Públicos

> "O que eu devo estudar agora, por quanto tempo, por quê, e o que preciso mudar para chegar preparado na prova?"

O Vértice é o sistema operacional do concurseiro: a camada que fica por cima de qualquer curso (Gran, Estratégia, TEC, QConcursos, PDF avulso...) e organiza, prioriza e diagnostica o estudo — todos os dias.

## Arquitetura

Duas pastas, sem monorepo tooling extra:

```
vertice-app/
├── Frontend/   # React + Vite + JavaScript + Tailwind CSS
└── Backend/    # Node.js + Express + JavaScript + Supabase
```

## Stack

- **Frontend**: React 18 + Vite + Tailwind CSS (dark mode padrão)
- **Backend**: Node.js + Express
- **Banco + Auth**: Supabase (PostgreSQL + Auth + Storage + Row Level Security)
- **IA**: OpenAI, com chave única do sistema em `Backend/.env` (`OPENAI_API_KEY`) — nunca exposta ao Frontend, nunca por usuário. Controle de acesso por créditos mensais do plano (`ai_usage_monthly`), mostrados em Configurações. Toda chamada passa pela abstração `Backend/src/services/ia.js`.

## Como rodar (desenvolvimento)

### 1. Backend

```bash
cd Backend
cp .env.example .env
# preencha SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, OPENAI_API_KEY
npm install
npm run dev
```

### 2. Banco de dados

No painel do Supabase (SQL Editor), rode o conteúdo de `Backend/sql/schema.sql` inteiro. Ele cria todas as tabelas, índices e policies de Row Level Security.

### 3. Frontend

```bash
cd Frontend
cp .env.example .env
# preencha VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_API_URL
npm install
npm run dev
```

## Deploy (Render)

Este repositório tem um `render.yaml` (Blueprint) na raiz, com os dois serviços já configurados:

- `vertice-backend` — Web Service Node (Express), plano free
- `vertice-frontend` — Static Site (build do Vite), plano free, com rewrite de SPA

### Passo a passo

1. No [painel do Render](https://dashboard.render.com), **New** → **Blueprint**, selecione este repositório.
2. O Render vai detectar o `render.yaml` e propor os dois serviços. Confirme a criação.
3. Antes do primeiro deploy ser bem-sucedido, preencha as variáveis de ambiente marcadas como secretas em cada serviço (Render não aceita segredos dentro do `render.yaml` versionado):
   - **vertice-backend**: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY` (os mesmos valores do seu `Backend/.env`)
   - **vertice-frontend**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (os mesmos valores do seu `Frontend/.env`)
4. Deixe os dois serviços subirem pela primeira vez. Cada um ganha uma URL `https://vertice-backend-xxxx.onrender.com` e `https://vertice-frontend-xxxx.onrender.com`.
5. Só então preencha as duas variáveis que dependem da URL uma da outra (elas não existem antes do passo 4):
   - **vertice-backend** → `FRONTEND_URL` = URL completa do `vertice-frontend`
   - **vertice-frontend** → `VITE_API_URL` = URL completa do `vertice-backend`
6. Redeploy manual dos dois serviços (o Render pede isso após mudar env vars em alguns casos — se não pedir automaticamente, use "Manual Deploy" → "Deploy latest commit").

No plano free, os serviços hibernam após 15 minutos de inatividade — a primeira requisição depois disso demora ~30-50s pra "acordar". Normal, não é bug.

## Status do build (fases)

- [x] **Fase 1** — Estrutura de pastas + banco de dados + identidade visual + landing page estática
- [x] **Fase 2** — Autenticação (Supabase Auth, e-mail/senha + Google, verificação de e-mail, recuperação de senha) + Onboarding de 8 perguntas
- [x] **Fase 3** — Edital em checklist + Motor Vértice (priorização por score, projeção de conclusão, Vértice Score) + Sessão de Estudo (Focus Mode) + Cronograma + Calendário de Provas + Simulados
- [x] **Fase 4** — Edital Inteligente (upload de PDF + extração por IA + revisão humana), IA com chave única do Backend + créditos por plano (BYOK removido), Desempenho (4 gráficos reais), Insights de otimização de cronograma, Simulados gerados por IA com correção automática, análise forte/fraco/atenção ligada ao Motor Vértice, Vértice IA (Tutor de Questões + Incidência em provas anteriores), Revisões adaptativas, Caderno de Erros, Metas, Recompensas
- [ ] Fase 5 — Gamificação (V-Points) + Relatório Semanal
- [ ] Fase 6 — Planos/Checkout (finalização)

Ver `PROMPT_MESTRE_VERTICE.md` para a especificação completa do produto.
