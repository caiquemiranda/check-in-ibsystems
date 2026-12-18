# 0005. GPS obrigatório com contingência

- Situação: Aceito
- Data: 2026-12-17

## Contexto

Impedir uma marcação por ausência de localização gera risco trabalhista. Ao mesmo tempo, a localização é a principal evidência de presença no cliente.

## Decisão

- O fluxo normal solicita a localização.
- Na falta de localização, o registro é aceito em contingência e recebe pontuação de risco.
- Localização fora da área, imprecisa ou possivelmente simulada não bloqueia o registro; gera evidência e sinalização.
- O bloqueio absoluto somente será implementado após validação jurídica, por meio de novo ADR.

## Consequências

- O funcionário nunca fica impedido de registrar a jornada.
- A análise de ocorrências passa a ser responsabilidade do painel administrativo.
