import PaginaLegal from './PaginaLegal.jsx'

// Texto-base alinhado ao que o sistema realmente coleta e com quem compartilha.
// [PREENCHER: revisão por advogado antes de vender.]
const SECOES = [
  {
    titulo: 'Quais dados coletamos',
    paragrafos: [
      'Dados de conta: nome, e-mail e senha (guardada de forma cifrada). Se você entrar com Google, recebemos nome, e-mail e foto do perfil.',
      'Dados de estudo: concursos, editais enviados, cronograma, sessões de estudo, questões respondidas, simulados, flashcards, anotações e redações.',
      'Dados de pagamento: CPF, nome e e-mail, enviados ao Asaas para gerar a cobrança. Não guardamos número de cartão.',
    ],
  },
  {
    titulo: 'Para que usamos',
    paragrafos: [
      'Para fazer o Vértice funcionar: montar seu checklist, cronograma, revisões e relatórios de desempenho.',
      'Para cobrar a assinatura e liberar o plano contratado.',
      'Para enviar e-mails da conta, como confirmação de cadastro e recuperação de senha.',
    ],
  },
  {
    titulo: 'Com quem compartilhamos',
    paragrafos: [
      'Asaas, para processar pagamentos.',
      'OpenAI, quando você usa uma função de IA: o trecho necessário (texto do edital, pergunta, questão ou redação) é enviado para gerar a resposta.',
      'Google, apenas se você escolher entrar com a conta Google.',
      'Não vendemos seus dados e não os usamos para publicidade.',
    ],
  },
  {
    titulo: 'Onde os dados ficam',
    paragrafos: [
      'Os dados ficam em servidor contratado pelo Vértice, com acesso restrito e conexão cifrada (HTTPS).',
    ],
  },
  {
    titulo: 'Seus direitos (LGPD)',
    paragrafos: [
      'Você pode pedir acesso, correção, cópia ou exclusão dos seus dados, e revogar consentimentos, escrevendo para o e-mail de suporte. Respondemos em até 15 dias.',
      'Se você pedir a exclusão da conta pelo e-mail de suporte, apagamos a conta e seus dados de estudo. Dados de cobrança podem ser mantidos pelo prazo exigido pela legislação fiscal.',
    ],
  },
  {
    titulo: 'Cookies',
    paragrafos: [
      'Usamos apenas o armazenamento necessário para manter você conectado e lembrar preferências do painel. Não usamos cookies de anúncios.',
    ],
  },
]

export default function Privacidade() {
  return <PaginaLegal titulo="Política de privacidade" atualizadoEm="dezembro de 2026" secoes={SECOES} />
}
