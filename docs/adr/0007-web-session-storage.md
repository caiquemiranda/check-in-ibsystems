# 0007. Armazenamento de sessão no painel web

- Situação: Aceito
- Data: 2026-12-18

## Contexto

O painel administrativo autentica com token de acesso JWT de curta duração e token de renovação rotativo ([ADR 0002](0002-technology-stack.md)). Tokens acessíveis por JavaScript ficam expostos a ataques de XSS; tokens mantidos apenas em memória obrigam um novo login a cada recarga da página.

## Decisão

- O token de acesso fica apenas em memória.
- O token de renovação fica no `sessionStorage`: sobrevive à recarga da página e é descartado ao fechar a aba.
- Uma resposta 401 dispara uma única renovação compartilhada entre as requisições em andamento, seguida da repetição da requisição original.
- A falha na renovação encerra a sessão local.
- A rotação com detecção de reutilização no servidor limita o impacto de um token de renovação vazado.

## Consequências

- O administrador precisa autenticar novamente ao abrir uma nova aba.
- A migração para cookie `HttpOnly` com `SameSite=Strict` continua possível sem alterar as telas, pois a sessão é encapsulada em `SessionStore`.
- A política de segurança de conteúdo (CSP) do painel passa a ser requisito de implantação.
