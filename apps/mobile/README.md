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

## Configuração

| Variável              | Descrição       | Padrão                  |
| --------------------- | --------------- | ----------------------- |
| `EXPO_PUBLIC_API_URL` | Endereço da API | `http://localhost:8080` |

No emulador Android, use `http://10.0.2.2:8080`. Em um aparelho físico, use o IP da máquina na rede local. Defina a variável em `apps/mobile/.env.local`.

## Sessão

O token de renovação fica no armazenamento seguro do aparelho (Keychain no iOS e Keystore no Android), acessível somente neste aparelho após o primeiro desbloqueio. O token de acesso fica apenas em memória. Sem conexão, a sessão é preservada até ser possível renová-la.

Os tipos da API são gerados a partir do contrato OpenAPI com `npm run api:types`, com a API em execução.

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
├── lib/api  cliente HTTP tipado e tipos gerados
├── lib/auth sessão e armazenamento seguro de tokens
└── theme    cores, espaçamentos e tipografia da marca
assets/      ícones, splash e logo gerados a partir de brand/
```
