# Política de localização

O GPS é obrigatório no fluxo normal, com alternativa de contingência. O funcionário sempre consegue registrar o ponto; tentativas suspeitas são encaminhadas para análise administrativa.

| Situação | Comportamento |
| --- | --- |
| GPS autorizado e dentro do local | Registro normal |
| GPS autorizado e fora do local | Registro com alerta |
| GPS desativado | Solicitar ativação |
| Permissão negada | Registro em contingência |
| GPS com baixa precisão | Registrar e sinalizar |
| Localização possivelmente simulada | Registrar evidências e sinalizar |
| Sem internet | Registrar offline |
| Funcionário atrasado | Registrar normalmente |
| Hora extra | Registrar normalmente |
| Horário do aparelho adulterado | Registrar evidências e sinalizar |
| Aparelho desconhecido | Solicitar autenticação segura e oferecer contingência |

O bloqueio absoluto por ausência de localização depende de validação jurídica prévia, pois o art. 74 da Portaria 671/2021 proíbe ações que desvirtuem o registro fiel das marcações.

## Coleta

- A localização é capturada somente no momento da marcação.
- Não há rastreamento durante o expediente.
- A precisão informada pelo aparelho é armazenada junto à marcação.

## Cerca geográfica

Cada local de trabalho tem um ponto central (latitude e longitude) e um raio de tolerância entre 10 m e 5.000 m.

- O banco mantém a coluna `center` (`geography(Point, 4326)`), gerada a partir das coordenadas e indexada com GiST.
- A distância é calculada pelo PostGIS (`ST_Distance` sobre `geography`), em metros, considerando a curvatura da Terra.
- O resultado informa a distância, o raio e se o ponto está dentro da área. Estar fora da área gera alerta, nunca bloqueio.
- Polígonos de delimitação, recomendados para aeroportos e plantas industriais, ficam para uma entrega futura.
