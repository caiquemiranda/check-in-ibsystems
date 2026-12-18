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
├── lib             utilitários compartilhados
└── test            configuração dos testes
```

Os arquivos de identidade visual são importados de `brand/` pelo alias `@brand`.
