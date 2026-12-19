# Painel administrativo

Aplicação web do Check-in IBSystems para gestão de funcionários, locais, jornadas e marcações.

## Stack

| Item      | Tecnologia                          |
| --------- | ----------------------------------- |
| Build     | Vite                                |
| Interface | React e TypeScript                  |
| Estilo    | Tailwind CSS e shadcn/ui            |
| Testes    | Vitest, Testing Library e happy-dom |
| Qualidade | oxlint e Prettier                   |

## Requisitos

- Node.js 22 ou superior.

## Execução

```bash
cd apps/admin
npm install
npm run dev
```

## Scripts

| Script           | Descrição                                |
| ---------------- | ---------------------------------------- |
| `npm run dev`    | Servidor de desenvolvimento              |
| `npm run build`  | Verificação de tipos e build de produção |
| `npm test`       | Testes                                   |
| `npm run lint`   | Análise estática                         |
| `npm run format` | Formatação                               |

## Estrutura

```
src/
├── components/ui   componentes base do shadcn/ui
├── lib/api         cliente HTTP tipado e tipos gerados
├── lib/auth        sessão do usuário
└── test            configuração dos testes
```

## Integração com a API

Em desenvolvimento, as requisições para `/api` são encaminhadas para `http://localhost:8080`. Para outro endereço, defina `CHECKIN_API_URL` em `apps/admin/.env.local`.

Os tipos em `src/lib/api/schema.d.ts` são gerados a partir do contrato OpenAPI. Após alterar a API, execute `npm run api:types` com a API em execução.

A sessão segue o [ADR 0007](../../docs/adr/0007-web-session-storage.md).

Os arquivos de identidade visual são importados de `brand/` pelo alias `@brand`.
