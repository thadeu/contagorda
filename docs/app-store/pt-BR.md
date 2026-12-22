# The store page in Portuguese (Brazil)

The texts for App Store Connect. `make ios:store` compares the page with this file, and
`make ios:store YES=1` sends it. Portuguese (Brazil) is the primary language of the app record.

| Field | Limit | Text |
|---|---|---|
| Name | 30 | Conta Gorda |
| Subtitle | 30 | Controle de gastos do mês |
| Keywords | 100 | despesas,receitas,orcamento,dinheiro,planilha,casal,familia,boleto,salario,mensal,parcela,financas |
| Support URL | | https://contagorda.com/support/ |
| Marketing URL | | https://contagorda.com/ |
| Privacy Policy URL | | https://contagorda.com/privacy/ |
| Category | | Finance |

The keywords have no accents on purpose, and do not repeat the words of the name and the
subtitle: the store already searches those.

## Promotional text (170)

Veja quanto ainda falta pagar no mês. Lance o que entra e o que sai, marque o que já pagou e divida as contas com quem mora com você.

## Description

Conta Gorda é um caderno de contas para o seu mês. Você lança o que entra e o que sai, marca o que já pagou e vê na hora quanto ainda falta.

O MÊS EM UMA TELA
Quanto falta pagar, quanto já foi pago, quanto entrou e quanto sobra.

CONTAS QUE SE REPETEM
Aluguel, internet, escola: lance uma vez e elas aparecem todo mês. Compras parceladas também.

PARA ONDE FOI O DINHEIRO
Compare um mês com o outro e veja os gastos por categoria.

DIVIDA COM QUEM MORA COM VOCÊ
Convide outra pessoa por um link. As duas veem e lançam no mesmo espaço.

SÓ VOCÊ ABRE
Proteja o app com o Face ID. Você liga e desliga quando quiser.

Suas finanças no app são só o que você digita. O Conta Gorda não se conecta ao seu banco, não movimenta dinheiro, não mostra anúncios e não rastreia você.

## Screenshots

`screenshots/iphone-6.9` (1320 x 2868), in the order of their names. The data is invented.

## What to test (TestFlight)

Entre com a sua conta, lance uma despesa, marque uma conta como paga, ligue o Face ID em Preferências e abra os links de Privacidade, Termos e Ajuda no fim do menu.
