# PetStay

Sistema de reservas de hospedagem para cães e gatos, feito somente no front-end com Angular 17.
Os dados ficam no `localStorage` do navegador.

## Como rodar

```bash
npm install
npx ng serve -o
```

A aplicação abre em `http://localhost:4200`.

## Telas

- **Reservas**: cadastro e edição de reservas, lista com filtro por status e cancelamento com multa.
- **Pets**: cadastro, edição e exclusão de pets com os dados do tutor e a validade da vacina.

## Estrutura

```
src/app/
├── models/     interfaces de Pet e Reserva
├── pages/      telas de pets e reservas (regras de negócio nos componentes)
├── services/   leitura e gravação no localStorage
└── utils/      validador de período e descrição da espécie
```
