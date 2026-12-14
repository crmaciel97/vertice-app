import PaginaLegal from './PaginaLegal.jsx'

// Texto-base. [PREENCHER: revisão por advogado antes de vender.]
const SECOES = [
  {
    titulo: 'O que é o Vértice',
    paragrafos: [
      'O Vértice é um software de organização de estudos para concursos públicos. Ele transforma o edital em checklist, monta cronogramas, agenda revisões, registra questões e mostra o desempenho do aluno.',
      'O Vértice não é curso preparatório, não vende material didático próprio e não garante aprovação. O resultado depende do estudo de cada aluno.',
    ],
  },
  {
    titulo: 'Conta',
    paragrafos: [
      'Para usar o Vértice é preciso criar uma conta com e-mail e senha, ou entrar com uma conta Google. Você é responsável por manter sua senha em sigilo e pelas atividades feitas na sua conta.',
    ],
  },
  {
    titulo: 'Teste grátis',
    paragrafos: [
      'Contas novas têm 7 dias de teste com os recursos do plano Performance, sem cadastro de forma de pagamento. Ao fim do teste o acesso ao painel é pausado e nada é cobrado. Os dados ficam guardados caso você assine depois.',
    ],
  },
  {
    titulo: 'Planos e pagamento',
    paragrafos: [
      'A assinatura é mensal e renova automaticamente a cada mês. O pagamento é processado pelo Asaas, por PIX, boleto ou cartão. O plano é liberado quando o pagamento é confirmado.',
      'Os planos diferem pelo número de concursos ativos e pela quantidade mensal de créditos de IA, conforme descrito na página de planos. Os créditos não usados não acumulam para o mês seguinte.',
    ],
  },
  {
    titulo: 'Cancelamento',
    paragrafos: [
      'Você pode cancelar a qualquer momento em Configurações, sem multa. O acesso continua até o fim do período já pago, e não há novas cobranças.',
      'Compras feitas pela internet podem ser desfeitas em até 7 dias, conforme o artigo 49 do Código de Defesa do Consumidor. Para isso, entre em contato pelo e-mail de suporte.',
    ],
  },
  {
    titulo: 'Recursos de inteligência artificial',
    paragrafos: [
      'Algumas funções usam inteligência artificial: extração do edital, Vértice IA, questões de treino, flashcards e correção de redação. As respostas geradas podem conter erros. Confira sempre na lei, na jurisprudência e no seu material de estudo.',
      'Questões geradas por IA são para treino e aparecem marcadas como tais. Elas não são questões de provas reais.',
    ],
  },
  {
    titulo: 'Uso aceitável',
    paragrafos: [
      'Não é permitido usar o Vértice para fins ilegais, tentar acessar dados de outros usuários, sobrecarregar o serviço de propósito ou revender o acesso.',
      'O conteúdo que você envia, como editais, anotações e redações, continua sendo seu. Você declara ter o direito de usá-lo.',
    ],
  },
  {
    titulo: 'Disponibilidade',
    paragrafos: [
      'Trabalhamos para manter o serviço no ar, mas podem ocorrer interrupções para manutenção ou por falhas técnicas. Avisaremos com antecedência sempre que possível sobre mudanças relevantes nos planos ou nestes termos.',
    ],
  },
]

export default function Termos() {
  return <PaginaLegal titulo="Termos de uso" atualizadoEm="dezembro de 2026" secoes={SECOES} />
}
