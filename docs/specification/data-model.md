# Modelo de dados

Banco principal PostgreSQL com PostGIS. Migrações versionadas com Flyway.

## Cadastros

| Tabela | Responsabilidade |
| --- | --- |
| `companies` | Empresas |
| `establishments` | Estabelecimentos |
| `employees` | Funcionários |
| `users` | Usuários |
| `roles` | Perfis de acesso |
| `devices` | Aparelhos vinculados |
| `clients` | Clientes |
| `contracts` | Contratos |
| `work_locations` | Locais de trabalho |
| `employee_locations` | Vínculos entre funcionários e locais |
| `work_schedules` | Jornadas |

## Núcleo REP-P

| Tabela | Responsabilidade |
| --- | --- |
| `arp_events` | Registro imutável das operações obrigatórias |
| `time_punches` | Marcações originais |
| `nsr_sequences` | Sequência por estabelecimento |
| `clock_events` | Ajustes de relógio |
| `rep_sensitive_events` | Eventos sensíveis |
| `punch_receipts` | Comprovantes |
| `afd_exports` | Arquivos fiscais gerados |

## Segurança e tratamento

| Tabela | Responsabilidade |
| --- | --- |
| `punch_evidence` | Evidências complementares |
| `risk_reviews` | Análises das marcações com risco, somente inclusão |
| `sync_events` | Histórico de sincronização |
| `adjustment_requests` | Solicitações de ajuste |
| `punch_adjustments` | Tratamentos efetuados |
| `daily_timesheets` | Apuração diária |
| `monthly_timesheets` | Apuração mensal |
| `time_bank` | Banco de horas |
| `aej_exports` | Arquivos de jornada |
| `audit_logs` | Auditoria |

## Imutabilidade

Nenhum usuário, inclusive o proprietário do sistema, pode editar ou excluir uma marcação original. A proteção é feita por:

- Revogação de `UPDATE` e `DELETE` para o usuário da aplicação nas tabelas imutáveis.
- Permissões segregadas entre migração e execução.
- Triggers de proteção.
- Encadeamento por hash.
- Backup imutável.
- Auditoria das operações privilegiadas.

## NSR

O NSR é sequencial por estabelecimento, inicia em 1 e inclui as operações previstas no Anexo IX. A geração é transacional e consistente sob concorrência.
