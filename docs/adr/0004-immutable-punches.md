# 0004. Marcações originais imutáveis

- Situação: Aceito
- Data: 2026-12-17

## Contexto

A Portaria 671/2021 exige o registro fiel das marcações. Correções de jornada pertencem ao programa de tratamento e não podem alterar o registro original.

## Decisão

- `time_punches`, `arp_events` e demais tabelas do núcleo REP-P são somente inserção.
- O usuário de banco da aplicação não possui `UPDATE` nem `DELETE` nessas tabelas; migrações usam um usuário distinto.
- Triggers rejeitam alterações mesmo para usuários privilegiados, registrando a tentativa.
- Cada marcação guarda o hash da anterior no mesmo estabelecimento, formando uma cadeia verificável.
- Ajustes são registros próprios em `punch_adjustments`, sempre referenciando a marcação original.
- A API não expõe rota de edição ou exclusão de marcações.

## Consequências

- Qualquer adulteração direta no banco é detectável pela verificação da cadeia.
- Erros operacionais só são corrigidos por novos registros, o que exige interfaces de tratamento claras.
