# Aplicativo do funcionário

Aplicativo Android e iOS do Check-in IBSystems para registro de ponto, consulta de marcações e solicitações de ajuste.

## Stack

| Item       | Tecnologia                         |
| ---------- | ---------------------------------- |
| Plataforma | React Native com Expo              |
| Navegação  | Expo Router                        |
| Linguagem  | TypeScript                         |
| Testes     | Jest (jest-expo) e Testing Library |
| Qualidade  | oxlint e Prettier                  |

## Requisitos

- Node.js 22 ou superior.
- Expo Go ou um build de desenvolvimento no aparelho, ou ainda um emulador Android ou simulador iOS.

## Execução

```bash
cd apps/mobile
npm install
npm start
```

Use `a` para Android, `i` para iOS ou `w` para a versão web de desenvolvimento.

## Scripts

| Script              | Descrição                   |
| ------------------- | --------------------------- |
| `npm start`         | Servidor de desenvolvimento |
| `npm test`          | Testes                      |
| `npm run typecheck` | Verificação de tipos        |
| `npm run lint`      | Análise estática            |
| `npm run format`    | Formatação                  |

## Estrutura

```
src/
├── app      rotas do Expo Router
└── theme    cores, espaçamentos e tipografia da marca
assets/      ícones, splash e logo gerados a partir de brand/
```
