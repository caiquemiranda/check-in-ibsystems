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

| Ocorrência | Pontuação inicial |
| --- | ---: |
| GPS com baixa precisão | 10 |
| Registro offline | 5 |
| Fora do local previsto | 20 |
| Aparelho recém-vinculado | 15 |
| Horário inconsistente | 35 |
| Indício de GPS simulado | 50 |
| Integridade comprometida | 40 |
| Deslocamento incompatível | 35 |

| Pontuação | Classificação |
| --- | --- |
| 0–19 | Normal |
| 20–39 | Atenção |
| 40–69 | Revisão recomendada |
| 70–100 | Revisão prioritária |

A pontuação é limitada a 100. Os pesos são calibrados durante o piloto. O uso offline legítimo em áreas industriais não caracteriza fraude.
