# 0009. Armazenamento local das marcações offline

- Situação: Aceito
- Data: 2026-12-19

## Contexto

A especificação de funcionamento offline exige persistir cada marcação no aparelho antes de transmiti-la, em armazenamento criptografado ("SQLite com criptografia, SQLCipher ou equivalente"), e enviá-la na primeira reconexão. A fila é pequena: algumas marcações por dia, quase sempre enviadas em minutos. Ela é lida e gravada por inteiro, sem consultas. O aplicativo também roda na web durante o desenvolvimento, onde o SQLCipher não está disponível.

## Decisão

- A fila é um documento JSON cifrado com XChaCha20-Poly1305 (`@noble/ciphers`), com nonce aleatório a cada gravação.
- A chave de 256 bits é gerada no aparelho e guardada no Keychain/Keystore (`AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY`, para permitir o envio em segundo plano com o aparelho bloqueado).
- O arquivo fica no diretório de documentos do aplicativo, em dois slots alternados com número de geração. Uma gravação interrompida não corrompe a fila: a criptografia autenticada descarta o slot danificado e vale a versão anterior.
- Cada marcação recebe uma sequência local e o hash SHA-256 da anterior, o que permite detectar remoções na fila local.
- Toda marcação entra na fila antes do primeiro envio. Só sai dela quando o servidor confirma ou quando o funcionário descarta uma marcação recusada.
- Uma marcação que não foi aceita na primeira tentativa é reenviada com `offline = true`, assinada novamente, com o horário de captura e a referência confiável daquele momento. O `eventId` é o mesmo, e o servidor garante a idempotência.
- Falhas de rede, 5xx, 401, 408 e 429 mantêm a marcação para nova tentativa (15 s, 30 s, 1 min, 2 min e depois a cada 5 min). Outras recusas ficam visíveis como "Recusada" no histórico.

## Consequências

- A proteção equivale à do SQLCipher para este volume de dados, sem módulo nativo adicional, e funciona igual no Android, no iOS e na web.
- Desinstalar o aplicativo ou perder o aparelho destrói marcações nunca enviadas, limitação já registrada na especificação.
- Na web, usada apenas em desenvolvimento, a fila e a chave ficam em memória e se perdem ao recarregar a página.
- Se a fila crescer a ponto de exigir consultas (por exemplo, histórico offline completo), a decisão deve ser revista em favor do SQLite com SQLCipher.
