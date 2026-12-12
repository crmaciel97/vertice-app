# Vértice: plano de evolução

Auditoria de 11/12/2026, feita por leitura de código, 22 testes do backend, build do frontend e testes externos no site. As telas internas **não** foram testadas com usuário logado, porque o login do servidor novo estava quebrado. Esse teste é a tarefa 1.9.

## Como executar

- Uma tarefa por vez, na ordem. Um commit por tarefa.
- Antes de cada commit: `npm test` em `Backend` e `npm run build` em `Frontend`.
- Mudança visual: conferir no navegador em 1366x768 e 390x844.
- Não alterar `position: fixed` do Vértice IA nem a altura `100dvh` do `LayoutApp`.
- Nunca deixar `transform` no estado final de uma animação que envolva páginas.
- Nunca tocar nos arquivos do Klinox no servidor. Nunca gravar segredos no repositório.
- Migrações novas começam em `022_` e precisam ser idempotentes.
- Parar e perguntar ao dono nos itens marcados **[DECISÃO]**.

---

## Fase 0: fazer o servidor novo funcionar

| # | Tarefa | Pronto quando |
|---|---|---|
| 0.1 | Rodar `deploy/vps/09-corrigir-chaves-e-perfil.sh` no VPS. Corrige chaves inválidas, endereço do banco no backend (`127.0.0.1` dentro do container aponta para o próprio container), CORS do `www` e o perfil que não foi importado | Os dois testes finais dão 200 e o perfil é restaurado |
| 0.2 | Analisar as tabelas listadas com contagem diferente no passo 4/5 do script | Cada diferença explicada ou corrigida |
| 0.3 | Login com e-mail e senha | Entra em `/hoje` com os dados antigos |
| 0.4 | Google OAuth. Ver no `docker-compose.yml` do Supabase como `API_EXTERNAL_URL` e as variáveis do Google são usadas **antes** de editar. Cadastrar a URL de retorno no Google Cloud | `/auth/v1/settings` mostra `google: true` e o login completa |
| 0.5 | SMTP para confirmação de conta e recuperação de senha **[DECISÃO: provedor]** | Conta nova recebe o e-mail e confirma |
| 0.6 | Criar os buckets e migrar arquivos. `migrar-storage.mjs` só lista a raiz, mas os arquivos ficam em `{user_id}/arquivo`: precisa percorrer subpastas. Depois trocar o domínio antigo nas colunas `dream_board_photos.url` e `essays.arquivo_url` | Fotos e redações antigas abrem |
| 0.7 | Endereço oficial `www`: redirecionar o domínio sem `www` no Nginx e trocar todas as URLs (backend, frontend, Supabase, Google, Asaas) de uma vez | Só um endereço em uso |
| 0.8 | Webhook do Asaas apontando para `/api/assinatura/webhook`, ativo e com a fila ligada. Os dois botões apareciam desligados | Evento de teste gravado em `payment_events` |
| 0.9 | Backup diário do Postgres e dos arquivos, com cópia fora do VPS e um teste de restauração | Restauração testada |
| 0.10 | Trocar os segredos expostos na conversa: token do GitHub, OpenAI, Asaas (chave e webhook), senha do Supabase antigo, senha do Postgres novo e do painel | Chaves antigas revogadas |
| 0.11 | Criar `.dockerignore` em Backend e Frontend (`node_modules`, `dist`, `.env*` no Backend). No Frontend, manter `.env.production`, que o build usa | Segredos fora da imagem |
| 0.12 | Enviar `index.html` e `sw.js` com `Cache-Control: no-cache` em `Frontend/nginx.conf`. Hoje `sw.js` sai com cache de 1 ano | Cabeçalho correto |

Não desligar Supabase.com e Render antes de concluir 0.1 a 0.9.

---

## Fase 1: correções

### Segurança e cobrança

**1.1 Plano e papel alteráveis pelo próprio usuário (crítico).** A regra `profiles_update_proprio` permite atualizar a linha inteira. Com o próprio login, alguém pode mudar `plano`, `role`, `trial_expira_em` e `v_points` direto pela API do banco e virar administrador. O frontend só lê `profiles`; toda escrita passa pelo backend.
Migração `022`: remover as regras de update e insert de `profiles` e revogar `insert, update, delete` de `anon` e `authenticated`. Fazer o mesmo em `subscriptions`. Verificar os demais saldos: `rewards`, `reward_redemptions`, `ai_usage_monthly`, `usage_credits`.
Pronto quando: um `PATCH` em `profiles` com token de aluno é recusado e `/configuracoes` continua salvando.

**1.2 Teste vencido só bloqueia a tela.** A API segue liberada. Criar `middlewares/verificarAcesso.js`, aplicado após `verificarSessao` em todas as rotas, exceto `profile`, `assinatura`, `onboarding` e `saude`. Retornar 402.

**1.3 Planos sem limites reais.** "1 concurso" e "até 3 concursos" não são verificados, e o Essencial acessa tudo. Criar `services/permissoesPlano.js` como fonte única e aplicar em `criarConcurso` e nas rotas de IA. O frontend lê as permissões de `/assinatura/status`.

**1.4 Propaganda sem produto correspondente.** Não existem no código: Google Calendar, plano anual, relatório semanal, cenários "e se?" e exportação de dados. A página `/pricing` abre no anual com valor menor, mas a cobrança é sempre mensal e cheia.
Imediato: esconder o anual e retirar esses itens de `data/planos.js`. Cada um volta quando for entregue (fase 4).
Também retirar "MAIS VENDIDO" (usar "RECOMENDADO") e "Projeção de aprovação" do Hero (o produto projeta **conclusão do edital**).

**1.5 Assinatura.**
- Trocar de plano cria outra assinatura sem cancelar a anterior: cobrança dupla. Cancelar a antiga quando a nova for confirmada.
- Ao cancelar, a tela promete acesso até o fim do período, mas `PAYMENT_DELETED` rebaixa na hora. Guardar `acesso_ate` e respeitar.
- O webhook não verifica repetição, e um evento antigo pode rebaixar quem já pagou. Índice único em `(payment_id, evento)` e conferência de que o evento é da assinatura atual.
- Não ignorar erro de gravação: responder 500 para o Asaas reenviar.
- Testes no backend para cada caso.

**1.6 Limite de requisições.** `limiteSensivel` existe e não é usado. Aplicar nas rotas de IA, por usuário, e no checkout. Configurar `app.set('trust proxy', 1)`, senão todos os alunos contam como um só IP. O débito de crédito lê e depois grava: trocar por função SQL atômica e devolver o crédito quando a IA falhar.

**1.7 Termos de Uso e Política de Privacidade.** Não existem, e o sistema coleta CPF e redações. Criar `/termos` e `/privacidade`, aceite no cadastro e exclusão da própria conta em Configurações. O texto precisa de revisão jurídica. **[DECISÃO: dados da empresa]**. Tornar `essay-uploads` privado, com link temporário.

### Defeitos visíveis

**1.8 Estilos e animação.**
- Em `styles/index.css`, `.eyebrow` e `.prose-vertice*` estão **dentro** de `@media print`. Movê-los para `@layer components`. Isso devolve os rótulos verdes e a formatação das respostas do Vértice IA.
- Em `tailwind.config.js`, `fade-up` termina em `marginTop: 0` e anula o `mt-8` do Hero, que cola o selo no título. Trocar por `from { opacity: 0; transform: translateY(8px) }` e `to { opacity: 1; transform: none }`. Conferir que o chat do Vértice IA mantém a altura total no celular.

**1.9 Teste com login de todas as abas.** Criar um usuário de teste e percorrer: cadastro, onboarding, Hoje, Estudar, Plano de Estudos, Edital e revisão, Revisões, Flashcards, Bizus, Vértice IA (texto, foto e PDF), Simulados (gerar, responder e ver resultado), Redação, Caderno de Erros, Calendário, Dashboard, Desempenho, Insights, Metas, Recompensas, Concursos, Configurações e Admin. Registrar o resultado por aba e corrigir.

**1.10 Carregamento infinito.** `Hoje.jsx` não trata erro: se uma chamada falha, o símbolo pisca para sempre. Usar `Promise.allSettled` e `ErroCarregamento`. Procurar o mesmo padrão nas outras páginas.

**1.11 Datas no fuso do Brasil.** Revisões usam `toISOString()`: depois das 21h, o "hoje" já virou amanhã. Criar `utils/dataBrasil.js` (America/Sao_Paulo) e usar em revisões, sequência, metas e créditos mensais. Cobrir 21h e virada do mês com testes.

**1.12 Domínio do assunto oscila demais.** Cada sessão substitui `dominio_estimado`: acertar 1 de 1 leva a 100%. Usar média ponderada pela quantidade de questões e pelo tempo, com testes.

---

## Fase 2: nova landing

### Diagnóstico

O topo é forte e a identidade é boa. O problema é que a página **descreve** o produto em vez de **mostrá-lo**:
- Oito cartões iguais com emoji, sem hierarquia.
- Duas fotos genéricas de banco de imagens. A da biblioteca nem mostra alguém estudando.
- No celular, são 8.185 px de altura, e o botão principal some do caminho.
- A única imagem do produto é uma lista com data fixa ("18 set").
- Faltam explicação de uso, respostas a dúvidas e chamada final.
- O telefone e o e-mail pessoais do desenvolvedor ocupam o rodapé.

### Direção

Uma ideia conduz a página: **do edital ao que fazer hoje**. O elemento memorável é o próprio símbolo, um vértice: linhas dispersas (edital, questões, erros, revisões) convergem para um único ponto, a próxima sessão.

Manter cores, Sora, Inter e JetBrains Mono. Verde só para ação e resultado; ciano só para dado. Sem emoji, sem manchas de luz desfocadas, sem fotos genéricas. Cartões apenas quando o conteúdo for de fato um item separado.

### Estrutura

| Ordem | Seção | Conteúdo |
|---|---|---|
| 1 | Hero | À esquerda, título, apoio e botão. À direita, a tela Hoje real. Título mantido. Apoio: "Envie o edital. O Vértice diz o que estudar agora, por quanto tempo e por quê." Botões: "Testar grátis por 14 dias" e "Ver como funciona" |
| 2 | Edital vira plano | Demonstração: trecho do edital, matérias extraídas, agenda da semana. Avança com a rolagem e fica estática com `prefers-reduced-motion` |
| 3 | Por que isto agora? | Uma sessão aberta com os motivos reais do Motor Vértice: peso no edital, dias sem revisar, domínio, data da prova. É o diferencial, então é a maior seção |
| 4 | O ciclo | Estudar, errar, revisar, dominar. Quatro recortes reais: sessão, Caderno de Erros, revisão e simulado |
| 5 | Vértice IA | Foto de uma questão e a resolução passo a passo, com fórmula |
| 6 | Seu curso continua | O Vértice complementa curso, PDF ou apostila. Lista curta de carreiras em linha |
| 7 | Planos | Só recursos que existem. No celular, o recomendado vem primeiro |
| 8 | Dúvidas | Reaproveitar e ampliar a lista de `/pricing` em `data/faq.js` |
| 9 | Chamada final e rodapé | Um botão, termos, privacidade e contato comercial |

**Prova social:** só depoimentos reais e autorizados. Até lá, a demonstração do produto faz esse papel. Não inventar números nem avaliações.

### Implementação

- Um componente por seção em `pages/Landing/sections`. Telas demonstrativas em HTML, com dados de exemplo identificados como exemplo, em `pages/Landing/demo`.
- Remover `Filosofia`, `Modulos`, `PublicoAlvo` e as imagens do Unsplash.
- Cabeçalho com menu no celular. Botão fixo no rodapé do celular depois do Hero.
- Quem já está logado vê "Abrir o Vértice" no lugar de "Entrar".
- Compartilhamento: criar `og-image.png` de 1200x630 e usar endereço completo. Hoje usa o favicon com caminho relativo. Adicionar `canonical`, `robots.txt` e `sitemap.xml`.
- Pronto quando: sem rolagem lateral em 360 px, celular com menos de 6.000 px, navegação por teclado funcionando, contraste AA e Lighthouse móvel com 90 ou mais em desempenho e acessibilidade.

---

## Fase 3: simplificar o que já existe

O produto tem muitos recursos e 19 itens de menu. O aluno gasta tempo escolhendo onde clicar, o oposto da promessa.

**3.1 Menu em 5 áreas**, com redirecionamento das rotas antigas:

| Área | Reúne |
|---|---|
| Hoje | Hoje, Estudar |
| Plano | Plano de Estudos, Edital, Calendário de Provas, Concursos |
| Praticar | Simulados, Redação, Flashcards, Revisões, Caderno de Erros, Bizus |
| Evolução | Dashboard, Desempenho, Insights, Metas, Recompensas |
| Vértice IA | Vértice IA |

Configurações vai para o menu do perfil. No celular, as 5 áreas ocupam a barra inferior.

**3.2 Hoje como fila única.** Hoje, a tela ordena por prioridade, mas ignora a agenda do dia e quanto tempo o aluno tem. Juntar bloco atual, revisões, flashcards e erros em uma fila que caiba no tempo disponível, com total de minutos e "concluir" em cada item.

**3.3 Começar em um toque.** "Começar" passa por ritual e configuração antes do cronômetro. Iniciar direto com a última técnica e deixar o ritual opcional. Recuperar o cronômetro se a página fechar.

**3.4 Revisão automática ao terminar a sessão.** Hoje depende de clicar em "Agendar revisão". Criar ao finalizar teoria, sem duplicar revisão pendente do mesmo assunto, com opção de desfazer.

**3.5 Erro vira revisão.** Questão errada em simulado entra no Caderno de Erros e gera flashcard com um toque.

**3.6 Concurso ativo único** no topo do aplicativo, no lugar de um seletor por página.

**3.7 Onboarding termina com plano pronto:** enviar edital, gerar agenda e cair em Hoje com a primeira sessão. Permitir pular o edital.

---

## Fase 4: novas funcionalidades

Em ordem de valor para o aluno em relação ao esforço:

| # | Funcionalidade | Por que importa | Esforço |
|---|---|---|---|
| 4.1 | **Replanejar a semana**: "Perdi o dia" ou "Só tenho 40 minutos" e a agenda se reorganiza, mostrando o que muda antes de aplicar | Atrasar e abandonar o plano é o principal risco. Cumpre a promessa de "plano que não quebra" | Médio |
| 4.2 | **Lembretes** por notificação e e-mail: sessão do dia, revisão vencendo, prazo de inscrição | Traz o aluno de volta. Perder inscrição é irreversível. Depende de 0.5 | Médio |
| 4.3 | **Relatório semanal**: horas, questões, evolução, ponto fraco e foco da próxima semana | Já está à venda no Elite e mostra o valor da assinatura | Baixo |
| 4.4 | **Assinatura de calendário (.ics)** com agenda e provas, compatível com Google, Apple e Outlook | Cumpre a integração anunciada sem depender de aprovação do Google | Baixo |
| 4.5 | **Modo reta final**: nos últimos 30 dias, muda a fila para revisão, erros e simulados | Momento de maior ansiedade e maior disposição de uso | Médio |
| 4.6 | **Simulador "e se?"**: mais horas, outra data ou matéria cortada, e o efeito na conclusão | Já está à venda. O cálculo de viabilidade existe | Baixo |
| 4.7 | **Mudança de edital**: comparar a retificação ou o novo edital com o atual e manter o progresso | Dor específica de concurso, sem boa solução manual | Médio |
| 4.8 | **Exportar meus dados** em CSV | Já está à venda e ajuda na LGPD | Baixo |
| 4.9 | **Plano anual** real no Asaas | Receita antecipada | Baixo |
| 4.10 | **Uso sem internet** para flashcards e revisões, com sincronização | Estudo no transporte | Alto |

Não fazer agora: comunidade, chat entre alunos, videoaulas ou aplicativo nativo. Fogem do diferencial, que é decidir o próximo passo.

---

## Sequência

1. Fase 0 completa.
2. 1.1, 1.4 e 1.5 antes de divulgar ou cobrar. Depois, o restante da fase 1.
3. Fase 2.
4. 3.2, 3.3, 3.4 e 3.1. Depois, o restante da fase 3.
5. 4.3, 4.4, 4.6 e 4.8, que recuperam o que foi prometido. Depois, 4.1 e 4.2.

Modelo mais simples executa bem: 0.11, 0.12, 1.4, 1.8, 1.10, a fase 2 seção por seção, 3.6, 4.3, 4.4 e 4.8.
Pedem modelo mais forte ou revisão: 1.1, 1.2, 1.5, 1.6, 1.11, 3.1, 3.2 e 4.1.
