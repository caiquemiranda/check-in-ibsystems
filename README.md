<p align="center">
  <img src="brand/ibsystems-logo.svg" alt="IBSystems" width="360">
</p>

<h1 align="center">Check-in IBSystems</h1>

<p align="center">
  Registro eletrônico de ponto (REP-P) para equipes técnicas em campo.
</p>

<p align="center">
  <a href="https://github.com/caiquemiranda/check-in-ibsystems/actions/workflows/api.yml"><img src="https://github.com/caiquemiranda/check-in-ibsystems/actions/workflows/api.yml/badge.svg" alt="API"></a>
  <a href="https://github.com/caiquemiranda/check-in-ibsystems/actions/workflows/admin.yml"><img src="https://github.com/caiquemiranda/check-in-ibsystems/actions/workflows/admin.yml/badge.svg" alt="Admin"></a>
  <a href="https://github.com/caiquemiranda/check-in-ibsystems/actions/workflows/mobile.yml"><img src="https://github.com/caiquemiranda/check-in-ibsystems/actions/workflows/mobile.yml/badge.svg" alt="Mobile"></a>
</p>

---

## Visão geral

O Check-in IBSystems é um sistema de ponto eletrônico do tipo REP-P, conforme a Portaria MTP nº 671/2021, voltado às equipes técnicas que atuam em aeroportos, plantas industriais, obras e instalações de clientes.

O registro deve ser simples para o funcionário. Segurança, auditoria, conformidade legal e processamento ficam no servidor.

| Componente | Descrição |
| --- | --- |
| `apps/api` | API em Java 21 e Spring Boot, organizada como monólito modular |
| `apps/admin` | Painel administrativo em React e TypeScript |
| `apps/mobile` | Aplicativo do funcionário em React Native, Expo e TypeScript |
| `infra` | Ambiente local com Docker, PostgreSQL e PostGIS |
| `docs` | Especificação, decisões de arquitetura e conformidade |

## Princípios

- Uma única ação para registrar o ponto.
- Funcionamento offline com sincronização idempotente.
- Marcações originais imutáveis, inclusive para administradores.
- Ocorrências suspeitas sinalizadas para análise, nunca bloqueadas silenciosamente.
- Coleta mínima de dados pessoais, conforme a LGPD.

## Documentação

- [Especificação funcional](docs/specification/README.md)
- [Decisões de arquitetura](docs/adr/README.md)
- [Conformidade com a Portaria 671/2021](docs/compliance/portaria-671.md)
- [LGPD e privacidade](docs/compliance/lgpd.md)
- [Roadmap](docs/roadmap.md)
- [Como contribuir](CONTRIBUTING.md)
- [Política de segurança](SECURITY.md)

## Licença

Distribuído sob a licença MIT. Consulte [LICENSE](LICENSE).
