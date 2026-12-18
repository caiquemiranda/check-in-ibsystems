# 0003. Monorepo

- Situação: Aceito
- Data: 2026-12-17

## Contexto

API, painel e aplicativo evoluem juntos: uma mudança de contrato costuma afetar os três.

## Decisão

Um único repositório:

```
apps/
  api/      Spring Boot
  admin/    React
  mobile/   React Native
infra/      Docker e ambiente local
docs/       especificação, ADRs e conformidade
brand/      identidade visual
```

- Cada aplicação mantém sua própria ferramenta de build (Maven ou npm).
- Os workflows de CI são filtrados por caminho e executam apenas o que mudou.
- Commits seguem Conventional Commits, com o escopo indicando a área afetada.

## Consequências

- Mudanças de contrato são revisadas em um único pull request.
- Versionamento e releases são comuns ao produto.
