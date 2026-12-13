# Redesign do Vértice Aprova: Fase 0 (auditoria)

Leitura de código feita em 13/12/2026. Nenhum arquivo de produto foi alterado.

## 1. Stack

- Frontend: React 18, Vite 5, Tailwind 3, React Router 6, Recharts (gráficos), KaTeX e react-markdown (Vértice IA), PWA (vite-plugin-pwa). Sem biblioteca de componentes nem de ícones: `components/Icone.jsx` tem cerca de 20 ícones SVG de traço, em um conjunto só.
- Backend: Node e Express, Supabase (Postgres, Auth e Storage) no VPS, Asaas para assinatura, OpenAI para a IA.
- Qualidade: `npm test` no backend (22 testes). O frontend tem o script `lint`, mas **não tem arquivo de configuração do ESLint**, então o lint não roda. Não há testes de frontend nem Playwright instalado.

## 2. Rotas

- Externas: `/`, `/pricing`, `/login`, `/signup`, `/forgot-password`, `/redefinir-senha`, `/confirme-seu-email`, `/trial-expired`, `/admin/login`.
- Internas (com login): `/onboarding`, `/hoje`, `/dashboard`, `/edital`, `/edital/revisar`, `/cronograma`, `/calendario-provas`, `/simulados`, `/estudar`, `/desempenho`, `/insights`, `/vertice-ia`, `/caderno-erros`, `/revisoes`, `/flashcards`, `/bizus`, `/metas`, `/recompensas`, `/concursos`, `/redacao`, `/configuracoes`, `/admin`.
- Não existem: `/termos`, `/privacidade`, página de contato.

## 3. Identidade atual

- Cores (`tailwind.config.js`): fundo `#0B0F14`, superfície `#151B23`, linhas `#232C38` e `#2C3644`, texto `#F4F6F8`, texto secundário `#8A93A0`, verde-limão `#B6F500` (ação), ciano `#44D7FF` (dado), âmbar `#FFB84D`, vermelho `#FF5D62`. Há um gradiente verde para ciano.
- Fontes: Sora (títulos), Inter (texto), JetBrains Mono (rótulos e números).
- Marca em `public/brand`: símbolo (gradiente, verde sólido, branco e preto) e logotipo para fundo escuro **e para fundo claro**.
- O que dá cara de IA hoje:
  - manchas de luz desfocadas (`FundoTec.jsx`, Hero);
  - malha de pontos;
  - `.glass` com desfoque;
  - `.ring-glow`;
  - título com gradiente;
  - oito cartões iguais com emoji em `Modulos.jsx`;
  - duas fotos de banco de imagens em preto e branco (Unsplash);
  - selo "SISTEMA OPERACIONAL DO CONCURSEIRO".

  Esses padrões aparecem em 15 arquivos de páginas e componentes.

## 4. Alegações e prova social exibidas

| Onde | O que diz | Situação |
|---|---|---|
| Hero e Open Graph | "Projeção de aprovação" | **Falso.** O produto projeta a conclusão do edital. O próprio texto do Vértice Score diz "nunca chance de aprovação". Remover. |
| Hero | "Priorização por IA" | **Impreciso.** O Motor Vértice é um algoritmo de regras (peso, domínio, dias sem revisar), descrito assim em `Modulos.jsx`. Trocar por "priorização pelo seu edital". |
| Hero, Planos | "Simulados com provas reais" | Existe o banco de provas reais (migração 014). A quantidade cadastrada não foi conferida: **[PREENCHER: nº de provas e questões reais no banco]**. Sem esse número, o texto fica sem quantidade. |
| Hero | "Para qualquer banca / qualquer concurso" | Aceitável se reformulado: "funciona com o edital que você enviar". |
| Modulos | Tutor IA "nunca inventa jurisprudência" | **Garantia que IA não cumpre.** Trocar por "cita a fonte e avisa quando não tem certeza", e confirmar no prompt que isso é pedido. |
| Filosofia | "Prioriza os temas de maior incidência nas bancas" | **Origem do dado não encontrada.** O peso vem do edital do aluno, não de estatística de bancas. Reformular. |
| Planos | Google Calendar, plano anual, relatório semanal, cenários "e se?", exportação de dados | **Não existem no código.** Retirar até serem feitos. |
| Pricing | Botão de plano anual, aberto por padrão, com valor menor | **A cobrança é sempre mensal.** Retirar o botão. |
| Planos e Pricing | "MAIS VENDIDO" | Sem dado de vendas. Trocar por "Recomendado". |
| Hero, Planos, Pricing | "14 dias grátis, sem cartão" | O banco concede 14 dias (`schema.sql`, `trial_expira_em`). O pedido de redesign fala em 7. **[DECISÃO]** |
| Hero | Tela de exemplo com data fixa "18 set" | Trocar por tela real com dados marcados como exemplo. |
| Prova social | Nenhuma | Não há depoimento, número de alunos nem aprovado no repositório. Fica **[PREENCHER: depoimentos reais e autorizados]**. |
| Rodapé | Nome, telefone e e-mail pessoais do desenvolvedor | Sem razão social, CNPJ, termos ou privacidade. **[PREENCHER: razão social, CNPJ, e-mail de suporte]** |

## 5. Problemas encontrados

**Landing**
- A página descreve o produto em vez de mostrá-lo.
- No celular tem cerca de 8.200 px, e o botão principal some.
- Não tem "como funciona", FAQ nem chamada final.
- O cabeçalho do celular não tem menu.
- O Open Graph usa o favicon com caminho relativo. Faltam `canonical`, `robots.txt` e `sitemap.xml`.

**Painel**
- São 19 itens de menu.
- A tela Hoje (363 linhas) não trata erro de carregamento.
- Não existe **sessão de questões com correção imediata**. As questões só são corrigidas ao finalizar o simulado (`ExecutarSimulado.jsx`). Corrigir questão por questão exige mudança no backend: hoje o gabarito só volta em `responder`. **[DECISÃO]**
- O desempenho por banca depende de a questão ter banca. As provas reais têm, as geradas por IA precisam ser conferidas.

**Técnico**
- O lint não roda.
- Não há testes de tela.
- O site é carregado em modo escuro fixo (`class="dark"` no `index.html`), e as cores estão espalhadas como classes fixas nas páginas (`bg-obsidian`, `text-offwhite`). Trocar o tema hoje significa editar página por página.

## 6. Direção visual proposta

**Recomendação: base clara editorial, com tema escuro opcional usando os mesmos tokens.**

Por quê:
- Tira o Vértice do visual escuro com brilho verde, que é exatamente o que faz parecer produto de IA.
- Combina com o objeto central do concurseiro: edital, caderno, prova em papel.
- Lê melhor em sessões longas durante o dia e no celular sob luz forte.
- A marca já tem logotipo para fundo claro.
- O tema escuro continua para quem estuda à noite. Não se perde nada, porque será a mesma paleta em tokens.

Paleta (a validar em contraste na Fase 1):
- Papel `#F7F6F2`, superfície `#FFFFFF`, tinta `#15191E`, texto secundário `#5B6470`, linha `#E3E1DA`.
- Ação e progresso em **verde escuro para texto e botão** (por volta de `#2E6B00`, AA sobre branco). O verde-limão `#B6F500` da marca fica só como preenchimento de barra de progresso e marcação, sempre com texto escuro por cima. Hoje o limão sobre branco não passa contraste.
- Ciano vira azul-petróleo só para dados de gráfico. Âmbar para revisão atrasada, vermelho para erro.
- Sem gradiente, sem desfoque, sem brilho.

Tipografia:
- Manter Inter para texto.
- Sora só em títulos grandes.
- Números de meta, tempo e percentual em fonte com algarismos tabulares (Inter com `tabular-nums`). Assim JetBrains Mono deixa de ser usada em tudo e fica só em rótulos curtos.

Protagonistas visuais: a tela real do Hoje, o edital virando checklist, o calendário da semana, o gráfico de desempenho por matéria e a fila de revisões do dia.

Fotografia: só foto real e própria. **[PREENCHER: fotos de estudo do dono ou de alunos, com autorização]**. Sem foto, a landing usa somente telas do produto.

**Alternativa:** base escura sóbria, sem brilho, gradiente nem limão em texto. Dá menos trabalho, mas continua próxima do visual genérico atual.

## 7. Plano por fase

Branch: `redesign`. Um commit por etapa.

**Fase 1: fundação**
- Tokens em variáveis CSS ligadas ao Tailwind (`bg`, `surface`, `ink`, `muted`, `line`, `action`, `progress`, `data`, `warn`, `danger`).
- Os nomes antigos (`obsidian`, `graphite`, `offwhite`...) passam a apontar para os tokens, para não quebrar nenhuma página.
- Tema claro e escuro.
- Botões, inputs, cartões, tabelas, estados vazio, carregando e erro, e estilo padrão dos gráficos Recharts.
- Remover `glass`, `ring-glow`, `text-gradient` e `FundoTec`.
- Criar a configuração do ESLint.

**Fase 2: landing**
- Estrutura pedida: hero, como funciona, funcionalidades com tela real, planos com o que acontece depois do teste e como cancelar, prova social [PREENCHER], FAQ e rodapé completo.
- Corrigir todas as alegações da seção 4.
- Criar `/termos` e `/privacidade` com texto-base marcado para revisão jurídica.
- Open Graph com imagem de 1200x630, `robots.txt` e `sitemap.xml`.

**Fase 3: painel**
- Tela Hoje: o que estudar agora, revisões vencendo, meta do dia e sequência.
- Progresso por edital e matéria.
- Desempenho por banca e assunto, com pontos fracos acionáveis.
- Simulado limpo no celular.
- Calendário e plano legíveis, e estados vazios que ensinam o próximo passo.
- Recompensa discreta ao bater a meta, só com CSS e respeitando `prefers-reduced-motion`. Sem biblioteca de confete, salvo aprovação.

**Fase 4: polimento**
- WCAG AA, desempenho e SEO.
- Capturas de tela em 360, 768 e 1280 px.
- Relatório final com os itens que ficaram [PREENCHER].

Não serão instaladas bibliotecas novas sem aprovação. A única proposta é o Playwright (licença Apache-2.0, só em desenvolvimento, cerca de 150 MB de navegadores) para as capturas de tela.
