import type { Metadata } from 'next';

import LegalPage from '@/components/LegalPage';

export const metadata: Metadata = {
  title: 'Privacidade',
  description: 'Como a ContaGorda coleta, usa e protege os seus dados.',
  alternates: { canonical: '/privacy/' },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacidade" updatedAt="21 de dezembro de 2026">
      <p>
        Esta política vale para o Conta Gorda, o app de finanças pessoais no iPhone e no navegador, também chamado de
        ContaGorda Finanças, e para o ContaGorda Pay. Os dois têm contas de acesso separadas.
      </p>

      <h2>1. Dados que coletamos no Conta Gorda</h2>
      <ul>
        <li>
          <strong>Sua conta de acesso</strong>: nome, e-mail, foto do perfil e um número de identificação. Eles vêm de
          você ou do serviço que você escolhe para entrar, como Google ou Apple.
        </li>
        <li>
          <strong>O que você registra</strong>: contas, categorias, saldos e lançamentos, com valor, data e descrição.
          O app não se conecta ao seu banco e não pede senha nem número de cartão.
        </li>
        <li>
          <strong>Dados de cada acesso</strong>: endereço IP e tipo de aparelho ou navegador, para a segurança da sua
          conta.
        </li>
      </ul>
      <p>
        O Face ID e o Touch ID são conferidos pelo próprio aparelho. Nós não recebemos nem guardamos a sua biometria.
      </p>

      <h2>2. Dados que coletamos no ContaGorda Pay</h2>
      <p>
        Coletamos os dados da sua conta de acesso, as configurações de gateway e as cobranças que passam pelo produto.
      </p>

      <h2>3. Como usamos</h2>
      <p>
        Usamos os dados para fazer os produtos funcionarem, proteger a sua conta e cumprir obrigações legais. Não
        vendemos os seus dados, não mostramos anúncios e não rastreamos você em outros apps ou sites.
      </p>

      <h2>4. Quem mais vê os seus dados</h2>
      <ul>
        <li>
          <strong>Pessoas do seu espaço</strong>: quem você convida para um espaço do Conta Gorda vê o seu nome, o seu
          e-mail e tudo o que está registrado nele. Você pode remover uma pessoa a qualquer momento.
        </li>
        <li>
          <strong>Serviços que usamos para operar</strong>: o serviço de login, a hospedagem e a rede que entrega o
          site e o app. Eles tratam os dados só para prestar esse serviço e devem protegê-los da mesma forma que nós.
        </li>
        <li>
          <strong>Gateway de pagamento, só no Pay</strong>: os dados da cobrança são enviados ao gateway que você
          configurou, pois é ele quem processa o pagamento.
        </li>
      </ul>

      <h2>5. Por quanto tempo guardamos</h2>
      <p>
        Guardamos os dados enquanto a sua conta existir. Depois da exclusão, cópias de segurança ainda podem conter
        esses dados por um período limitado, até serem substituídas por cópias novas.
      </p>

      <h2>6. Como excluir a sua conta</h2>
      <p>
        No Conta Gorda, toque na sua foto, depois em <strong>Perfil</strong> e em <strong>Excluir conta</strong>. A
        exclusão é imediata e não pode ser desfeita:
      </p>
      <ul>
        <li>o seu acesso e os espaços que são só seus são apagados, com todos os lançamentos;</li>
        <li>
          os espaços que você divide continuam com as outras pessoas. Os lançamentos que você fez neles ficam, sem o seu
          nome. Se o espaço era seu, a pessoa que está nele há mais tempo passa a ser a dona.
        </li>
      </ul>
      <p>Para excluir uma conta do ContaGorda Pay, escreva para o nosso contato.</p>

      <h2>7. Seus direitos</h2>
      <p>
        Conforme a Lei Geral de Proteção de Dados (LGPD), você pode pedir acesso, correção, cópia ou exclusão dos seus
        dados, e retirar um consentimento, a qualquer momento.
      </p>

      <h2>8. Alterações</h2>
      <p>Quando esta política mudar, a nova versão aparece nesta página, com a data no topo.</p>

      <h2>9. Contato</h2>
      <p>
        Dúvidas e pedidos sobre privacidade: <a href="mailto:contato@contagorda.com">contato@contagorda.com</a>.
      </p>
    </LegalPage>
  );
}
