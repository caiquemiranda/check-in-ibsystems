# Funcionamento offline

A Portaria 671/2021 admite o funcionamento offline em caráter excepcional, com envio das marcações na primeira reconexão do coletor ao REP-P. O cenário é recorrente na operação: subsolos, casas de máquinas, salas elétricas, áreas industriais, aeroportos e obras afastadas.

## Fluxo de registro

```mermaid
flowchart TD
    A[Funcionário registra ponto] --> B[Capturar horário e identificação]
    B --> C[Coletar localização e evidências]
    C --> D[Assinar evento no aparelho]
    D --> E[Salvar em banco local criptografado]
    E --> F{Servidor acessível?}
    F -- Não --> G[Exibir registro pendente]
    G --> H[Monitorar reconexão]
    H --> I[Enviar evento]
    F -- Sim --> I
    I --> J[Validar autenticidade e duplicidade]
    J --> K[Gravar no REP-P e atribuir NSR]
    K --> L[Gerar comprovante assinado]
    L --> M[Confirmar sincronização]
```

## Armazenamento local

SQLite com criptografia (SQLCipher ou equivalente). A implementação usa um arquivo cifrado com XChaCha20-Poly1305 e chave no Keychain/Keystore, conforme a [ADR 0009](../adr/0009-offline-punch-storage.md).

| Campo | Finalidade |
| --- | --- |
| `event_id` | Identificação única (UUID gerado no aparelho) |
| `employee_id` | Funcionário |
| `device_id` | Dispositivo |
| `captured_at` | Horário capturado |
| `timezone` | Fuso horário |
| `last_trusted_time` | Última referência temporal confiável |
| `monotonic_time` | Tempo decorrido desde a referência |
| `latitude` | Localização, se disponível |
| `longitude` | Localização, se disponível |
| `accuracy` | Precisão em metros |
| `location_status` | Situação do GPS |
| `offline` | Situação da conexão |
| `sequence_local` | Sequência local |
| `previous_hash` | Encadeamento da sequência local |
| `digital_signature` | Assinatura do dispositivo |
| `sync_status` | Situação do envio |

## Regras de sincronização

- Persistir localmente antes de transmitir.
- Sincronizar ao recuperar a conexão e ao abrir o aplicativo.
- Executar em segundo plano quando o sistema operacional permitir.
- Repetir envios com intervalos progressivos.
- Oferecer sincronização manual.
- Manter registros pendentes até a confirmação do servidor.
- Garantir idempotência pelo `event_id`.
- Preservar o horário original e registrar separadamente o horário de recebimento.

A execução em segundo plano é limitada, principalmente no iOS. O produto não promete sincronização com o aplicativo encerrado.

## Proteção do horário

- Com conexão, o aplicativo obtém uma referência temporal do servidor.
- Sem conexão, estima o horário a partir dessa referência e do relógio monotônico, detectando alterações manuais.
- Se o aparelho for reiniciado ou a referência perder confiabilidade, o evento é preservado e a inconsistência é sinalizada.

O Anexo IX exige sincronismo com a Hora Legal Brasileira com variação máxima de 30 segundos e exibição de horas, minutos e segundos no coletor conectado. O atendimento em condição offline deve ser comprovado nos testes de conformidade.

## Aparelho revogado

A revogação acontece quando o administrador revoga o aparelho, por perda ou roubo, ou quando aprova um aparelho novo do mesmo funcionário.

- As sessões do funcionário são encerradas e o aplicativo do aparelho revogado bloqueia novos registros.
- A API recusa marcações desse aparelho com `422 device_revoked`, inclusive as que estavam na fila offline.
- No aparelho, as marcações recusadas permanecem no histórico como "Recusada", com o motivo, até o funcionário descartá-las.
- O funcionário informa o horário ao RH, que registra o ajuste com justificativa (M9). A marcação recusada não recebe NSR.

## Limitação conhecida

Marcações que nunca chegaram ao servidor não podem ser recuperadas após a destruição do armazenamento local (desinstalação ou perda do aparelho).
