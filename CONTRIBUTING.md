# Como contribuir

## Fluxo de trabalho

1. Toda mudança parte de uma issue vinculada a um milestone.
2. Crie uma branch a partir de `main` seguindo o padrão `tipo/descricao-curta`.
3. Faça commits pequenos e coesos.
4. Abra um pull request para `main` usando o modelo do repositório.
5. O merge exige CI aprovado e é feito com merge commit, preservando o histórico da branch.
6. A branch é removida após o merge.

## Branches

| Prefixo | Uso |
| --- | --- |
| `feat/` | Nova funcionalidade |
| `fix/` | Correção de defeito |
| `docs/` | Documentação |
| `chore/` | Manutenção, configuração e ferramentas |
| `refactor/` | Mudança interna sem alteração de comportamento |
| `test/` | Testes |
| `ci/` | Pipelines de integração e entrega |

## Commits

O projeto segue [Conventional Commits](https://www.conventionalcommits.org/pt-br/v1.0.0/).

```
tipo(escopo): descrição no imperativo e em letras minúsculas
```

Escopos: `api`, `admin`, `mobile`, `infra`, `ci`, `docs`, `spec`, `adr`, `compliance`, `brand`, e os módulos da API (`auth`, `employee`, `device`, `rep` e demais).

Exemplos:

```
feat(auth): issue access tokens for cpf or registration login
fix(sync): ignore duplicated punch events by event id
docs(adr): record immutable punches decision
```

Mudanças incompatíveis usam `!` após o escopo e descrevem o impacto no corpo do commit.

## Padrões de código

- Java: formatação verificada pelo Spotless no build.
- TypeScript: oxlint e Prettier.
- Nomes de código, tabelas e commits em inglês; documentação e interface em português.
- Código autoexplicativo; comentários apenas para regras de negócio ou legais não evidentes.

## Testes

- Toda regra de negócio possui teste unitário.
- Integrações com banco usam Testcontainers.
- Pull requests não reduzem a cobertura dos módulos alterados.

## Ambiente local

Consulte o README de cada aplicação em `apps/` e o guia de infraestrutura em `infra/`.
