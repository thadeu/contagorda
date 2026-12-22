import type { Metadata } from 'next';

import LegalPage from '@/components/LegalPage';

export const metadata: Metadata = {
  title: 'Ajuda',
  description: 'Ajuda e contato do Conta Gorda, o app de finanças pessoais.',
  alternates: { canonical: '/support/' },
};

export default function SupportPage() {
  return (
    <LegalPage title="Ajuda" updatedAt="21 de dezembro de 2026">
      <p>
        Escreva para <a href="mailto:contato@contagorda.com">contato@contagorda.com</a>. Conte o que aconteceu, em qual
        aparelho, e envie uma imagem da tela se puder.
      </p>

      <h2>Como divido as contas com outra pessoa?</h2>
      <p>
        Toque na sua foto e em <strong>Convidar alguém</strong>. Envie o link: quem entrar por ele passa a ver e a
        registrar lançamentos no mesmo espaço. O link vale por sete dias.
      </p>

      <h2>Como ligo o Face ID?</h2>
      <p>
        Toque na sua foto, depois em <strong>Preferências</strong>, e ligue a <strong>Biometria</strong>. O app passa a
        pedir o seu rosto toda vez que for aberto.
      </p>

      <h2>O app acessa o meu banco?</h2>
      <p>Não. O Conta Gorda guarda só o que você digita, e não movimenta dinheiro.</p>

      <h2>Como excluo a minha conta?</h2>
      <p>
        Toque na sua foto, depois em <strong>Perfil</strong> e em <strong>Excluir conta</strong>. A exclusão é imediata
        e não pode ser desfeita.
      </p>
    </LegalPage>
  );
}
