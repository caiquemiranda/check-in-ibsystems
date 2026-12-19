# Segurança e prevenção de fraudes

Nenhum aplicativo em aparelho pessoal impede fraudes por completo. O objetivo é dificultar tentativas, detectar inconsistências, preservar evidências e impedir alterações silenciosas.

## Camadas de proteção

| # | Proteção |
| --- | --- |
| 1 | Autenticação individual |
| 2 | Vínculo criptográfico do dispositivo |
| 3 | Biometria nativa do aparelho |
| 4 | Validação da localização |
| 5 | Detecção de localização simulada |
| 6 | Verificação da integridade do aplicativo |
| 7 | Verificação do horário |
| 8 | Assinatura criptográfica dos eventos |
| 9 | Prevenção de registros duplicados |
| 10 | Imutabilidade dos registros no servidor |
| 11 | Auditoria administrativa |
| 12 | Backup protegido contra alterações |

## Vínculo do aparelho

1. O funcionário autentica.
2. O aplicativo gera um identificador aleatório.
3. É gerado um par de chaves.
4. A chave privada permanece no armazenamento seguro do aparelho.
5. A chave pública é registrada no servidor.
6. O dispositivo é vinculado ao funcionário.
7. Cada marcação é assinada pelo dispositivo.

Tecnologias: Android Keystore, Apple Keychain e Secure Enclave, Google Play Integrity e Apple App Attest.

A troca de aparelho segue um fluxo seguro de recuperação, com contingência para não impedir o registro da jornada.

## Detecção

| Tentativa | Estratégia |
| --- | --- |
| Alterar o horário do celular | Comparação com referência temporal confiável |
| Utilizar GPS simulado | Verificação de localização simulada e integridade |
| Utilizar emulador | Verificação de integridade do ambiente |
| Compartilhar senha | Vínculo do aparelho e autenticação local |
| Modificar o aplicativo | Validação de integridade e assinatura |
| Reenviar uma marcação | Identificador único e processamento idempotente |
| Alterar dados offline | Assinatura e encadeamento de eventos |
| Alterar registro no banco | Permissões restritivas e armazenamento imutável |
| Registrar em locais distantes | Análise de deslocamento incompatível |
| Utilizar aparelho comprometido | Sinalização de root ou jailbreak |

As evidências têm graus de confiança diferentes. Uma suspeita isolada não gera punição automática.

## Classificação de risco

Mecanismo baseado em regras auditáveis, sem modelos estatísticos na primeira versão.

| Ocorrência | Alertas da marcação | Pontuação inicial |
| --- | --- | ---: |
| GPS com baixa precisão | `LOW_ACCURACY`, `NO_LOCATION` | 10 |
| Registro offline | `OFFLINE` | 5 |
| Fora do local previsto | `OUTSIDE_GEOFENCE`, `NO_ASSIGNMENT` | 20 |
| Aparelho recém-vinculado | `NEW_DEVICE`, `UNVERIFIED_DEVICE` | 15 |
| Horário inconsistente | `CLOCK_DIVERGENCE`, `CLOCK_UNTRUSTED` | 35 |
| Indício de GPS simulado | `MOCK_LOCATION` | 50 |
| Integridade comprometida | `INVALID_SIGNATURE` | 40 |
| Deslocamento incompatível | `IMPROBABLE_TRAVEL` | 35 |

Cada ocorrência conta uma única vez, mesmo quando mais de um alerta do mesmo grupo está presente.

- **Aparelho recém-vinculado:** aparelho cadastrado há menos de 7 dias que substitui outro do mesmo funcionário. O primeiro aparelho do funcionário não é considerado troca.
- **Deslocamento incompatível:** distância maior que 2 km em relação à marcação localizada anterior, percorrida a mais de 150 km/h.

| Pontuação | Classificação |
| --- | --- |
| 0–19 | Normal |
| 20–39 | Atenção |
| 40–69 | Revisão recomendada |
| 70–100 | Revisão prioritária |

A pontuação é limitada a 100 e calculada pelo banco a partir dos alertas, em uma coluna gerada (`punch_risk_score`). Assim ela vale também para marcações anteriores e não pode ser alterada. Os pesos são calibrados durante o piloto, por meio de migração. O uso offline legítimo em áreas industriais não caracteriza fraude.

### Análise das ocorrências

Marcações a partir de Atenção (20 pontos) podem ser analisadas por administradores e supervisores, que registram uma decisão e uma justificativa de no mínimo 10 caracteres:

| Decisão | Significado |
| --- | --- |
| `LEGITIMATE` | A ocorrência tem explicação e a marcação é considerada regular |
| `IRREGULAR` | A ocorrência indica irregularidade e deve ser tratada com o RH |

A análise não altera a marcação nem a pontuação. Cada análise é um novo registro na tabela `risk_reviews`, que só aceita inclusão: a mais recente prevalece e as anteriores permanecem no histórico. A pesquisa de marcações filtra por análise pendente ou realizada.
