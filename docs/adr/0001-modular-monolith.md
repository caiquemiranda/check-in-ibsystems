# 0001. Monólito modular

- Situação: Aceito
- Data: 2026-12-17

## Contexto

O sistema reúne domínios com requisitos distintos: cadastros administrativos, núcleo fiscal REP-P, sincronização de dispositivos e tratamento de jornada. A equipe é reduzida e a operação inicial atende uma única empresa.

## Decisão

A API é um único artefato Spring Boot, dividido em módulos com fronteiras explícitas:

`auth`, `company`, `employee`, `device`, `location`, `rep`, `sync`, `security`, `timesheet`, `fiscal`, `audit`, `notification`.

Regras:

- Cada módulo expõe uma API pública em seu pacote raiz; os subpacotes são internos.
- O módulo `rep` não depende de `timesheet` nem de módulos administrativos.
- Dependências entre módulos são verificadas por testes de arquitetura.

## Consequências

- Implantação e operação simples, com uma única unidade de deploy.
- Transações locais para operações críticas, como a geração do NSR.
- A extração futura de um módulo para serviço próprio continua possível graças às fronteiras definidas.
