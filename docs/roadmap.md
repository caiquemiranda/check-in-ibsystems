# Roadmap

Cada entrega corresponde a um milestone no GitHub. O trabalho é dividido em pull requests pequenos e revisáveis.

| Milestone | Entrega | Resultado |
| --- | --- | --- |
| M0 | Fundação do repositório | Documentação, padrões e fluxo de contribuição |
| M1 | Infraestrutura e API base | API executando com PostgreSQL, PostGIS, Flyway e CI |
| M2 | Autenticação e permissões | Login por CPF ou matrícula, tokens e perfis de acesso |
| M3 | Painel administrativo base | Painel autenticado com layout e identidade visual |
| M4 | Aplicativo móvel base | Aplicativo autenticado com navegação principal |
| M5 | Cadastros | Empresas, estabelecimentos, funcionários, clientes e locais |
| M6 | Primeira marcação online | Vínculo do aparelho, marcação imutável, NSR e histórico |
| M7 | Offline e segurança | Banco local criptografado, assinatura, sincronização e risco |
| M8 | Núcleo REP-P | ARP, AFD, comprovantes e assinatura ICP-Brasil |
| M9 | Tratamento e gestão | Jornadas, cálculo, ajustes, espelho, AEJ e relatórios |
| M10 | Validação e implantação | Testes de conformidade, backup e operação paralela |

## Prioridades

| Funcionalidade | Prioridade |
| --- | --- |
| Login, registro de ponto, GPS, offline, sincronização | P0 |
| Segurança, integridade e histórico | P0 |
| REP-P, comprovantes, AFD, AEJ e espelho | P0 para produção |
| Painel administrativo e relatórios por cliente | P1 |
| Banco de horas | P1 conforme necessidade |
| Notificações e integração com folha | P2 |
| Reconhecimento facial e análise preditiva | P3 |
| Comercialização SaaS | Futuro |

## Testes obrigatórios antes da implantação

| Cenário | Resultado esperado |
| --- | --- |
| Registrar sem internet | Salvar localmente |
| Ficar 48 horas offline | Preservar todas as marcações |
| Reiniciar o celular | Preservar registros e verificar referência temporal |
| Alterar o relógio | Detectar inconsistência |
| Alterar o fuso horário | Preservar informação temporal |
| Utilizar GPS simulado | Sinalizar quando detectável |
| Negar localização | Oferecer contingência |
| Registrar fora do cliente | Registrar e sinalizar |
| Toques repetidos acidentais | Evitar duplicação técnica sem impedir nova marcação legítima |
| Servidor indisponível | Manter fila local |
| Perder resposta após envio | Reenviar sem duplicar |
| Trocar de aparelho | Recuperar acesso com segurança |
| Perder o aparelho | Revogar acesso e tratar pendências |
| Registrar durante hora extra | Permitir normalmente |
| Administrador tentar editar original | Impedir e auditar |
| 100 funcionários simultâneos | Preservar sequência de NSR |
| Restaurar backup | Recuperar registros e verificar integridade |
| Certificado próximo do vencimento | Alertar antecipadamente |
| Exportar AFD e AEJ | Validar contra leiautes oficiais |
| Baixar comprovante | Validar assinatura digital |

## Módulos futuros

Mantidos separados do núcleo fiscal: ordens de serviço, contratos, produtividade, deslocamentos, despesas, DDS, documentação e manutenção.
