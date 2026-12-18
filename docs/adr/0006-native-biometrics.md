# 0006. Biometria nativa do aparelho

- Situação: Aceito
- Data: 2026-12-17

## Contexto

Reconhecimento facial próprio implica tratamento de dado pessoal sensível, custo de infraestrutura e responsabilidade adicional perante a LGPD.

## Decisão

A confirmação de identidade usa a biometria nativa do sistema operacional, que libera o uso da chave privada do dispositivo. Nenhuma imagem ou modelo biométrico é enviado ao servidor.

## Consequências

- Nenhum dado biométrico é armazenado pela IBSystems.
- A garantia de identidade depende do vínculo entre aparelho e funcionário.
- Reconhecimento facial permanece fora do escopo inicial.
