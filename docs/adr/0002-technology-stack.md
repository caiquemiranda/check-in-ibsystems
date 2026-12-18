# 0002. Stack tecnológica

- Situação: Aceito
- Data: 2026-12-17

## Contexto

O núcleo REP-P exige transações confiáveis, criptografia, assinatura ICP-Brasil e geração de documentos. O aplicativo precisa de armazenamento seguro, biometria e funcionamento offline em Android e iOS.

## Decisão

| Componente | Tecnologia |
| --- | --- |
| Aplicativo móvel | React Native com Expo e TypeScript |
| Painel administrativo | React, TypeScript e Vite |
| Interface web | Tailwind CSS e shadcn/ui |
| Backend | Java 21 e Spring Boot |
| Segurança | Spring Security |
| Autenticação | OAuth 2.0 / OIDC com tokens JWT |
| Banco principal | PostgreSQL com PostGIS |
| Banco offline | SQLite criptografado |
| Migrações | Flyway |
| Documentação da API | OpenAPI |
| Testes | JUnit, Mockito e Testcontainers |
| Relatórios PDF | Apache PDFBox |
| Assinaturas digitais | BouncyCastle com certificados ICP-Brasil |
| Infraestrutura | Docker |
| CI/CD | GitHub Actions |
| Monitoramento | Prometheus e Grafana |
| Armazenamento de documentos | Object storage com retenção imutável |
| Gerenciamento de chaves | KMS ou HSM |

## Consequências

- O ecossistema Java oferece bibliotecas maduras para PAdES, CAdES e PDF.
- Duas linguagens no repositório: Java na API e TypeScript no painel e no aplicativo.
- O contrato entre API e clientes é a especificação OpenAPI, usada para gerar tipos no front-end.
- A aplicação móvel é aplicativo instalado, não PWA, pelo acesso a armazenamento seguro, biometria e atestação de integridade.
