# 0008. Vínculo do aparelho do funcionário

- Situação: Aceito
- Data: 2026-12-19

## Contexto

O aplicativo de ponto roda no celular do próprio funcionário. É preciso saber de qual aparelho veio cada marcação e assinar as marcações feitas sem conexão (M7). Ao mesmo tempo, a troca de celular é comum, e o art. 74 da Portaria 671 não permite impedir o registro do ponto por falta de confirmação administrativa.

## Decisão

- Cada instalação gera um identificador e um par de chaves Ed25519. A chave privada fica no armazenamento seguro do sistema operacional (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`) e nunca sai do aparelho; a pública é enviada no vínculo.
- O primeiro aparelho do funcionário é confirmado automaticamente. Os seguintes ficam pendentes até a confirmação do administrador.
- Um aparelho pendente registra o ponto normalmente, com o alerta `UNVERIFIED_DEVICE` para análise.
- Há no máximo um aparelho confirmado por funcionário: confirmar um novo revoga o anterior.
- Um aparelho revogado não registra marcações, e a revogação encerra as sessões do funcionário.
- O mesmo identificador de instalação com outra chave é recusado (`device_key_mismatch`).

## Consequências

- A perda ou troca do celular é resolvida pelo administrador no painel, sem bloquear o funcionário no dia da troca.
- A chave pública já registrada permite verificar no servidor as assinaturas das marcações offline.
- Reinstalar o aplicativo gera um novo aparelho pendente.
- No navegador, usado apenas em desenvolvimento, a chave fica no `localStorage`, sem a proteção do armazenamento seguro.
