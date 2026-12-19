# 0010. Confirmação de identidade antes do registro

- Situação: Aceito
- Data: 2026-12-19

## Contexto

A ADR 0006 define a biometria nativa como forma de confirmar a identidade do funcionário, liberando o uso da chave privada do aparelho. Desde a ADR 0009, porém, as marcações feitas sem conexão são assinadas novamente no momento do envio (com `offline = true`), o que pode acontecer em segundo plano, sem o funcionário diante da tela. Uma chave que exigisse biometria a cada uso impediria esse envio.

## Decisão

- Antes de cada registro, o aplicativo pede a confirmação do sistema operacional (`expo-local-authentication`): biometria, com a senha ou o padrão do aparelho como alternativa.
- Confirmação cancelada ou recusada: o ponto não é registrado e o funcionário vê o motivo.
- Aparelho sem bloqueio de tela: o registro segue sem confirmação, porque o art. 74 da Portaria 671 não permite impedir o registro. O perfil mostra a situação e orienta a ativar o bloqueio.
- A chave privada continua no armazenamento seguro (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`), sem vínculo com a biometria, para permitir a assinatura no envio em segundo plano.
- Nenhum dado biométrico sai do sistema operacional, como na ADR 0006.

## Consequências

- Quem registra o ponto precisa desbloquear o aparelho naquele momento, não apenas estar com ele desbloqueado.
- A chave pode ser usada pelo aplicativo sem nova biometria, o que é necessário para a fila offline. A proteção da chave depende do sandbox do aplicativo e do armazenamento seguro do sistema.
- Na versão web, usada apenas em desenvolvimento, não há confirmação.
