# Conformidade com a Portaria MTP nº 671/2021

Referências de implementação: leiautes oficiais do AFD e do AEJ publicados pelo Ministério do Trabalho e Emprego, versão de 31/07/2026.

## Checklist

| Requisito | Referência | Implementação | Situação |
| --- | --- | --- | --- |
| Registro no INPI | Art. 91 | Registro do programa antes da operação oficial | Pendente |
| Identificação do REP-P | Art. 78 | Identificação no comprovante e nos arquivos fiscais | Pendente |
| Atestado Técnico e Termo de Responsabilidade | Art. 89 | PDF com assinatura qualificada dos responsáveis | Pendente |
| Hora Legal Brasileira | Anexo IX | Variação máxima de 30 segundos | Pendente |
| Relógio digital | Anexo IX | Exibição em HH:mm:ss | Pendente |
| Registro offline excepcional | Portaria 671/2021 | Sincronização na primeira reconexão | Pendente |
| ARP | Portaria 671/2021 | Armazenamento redundante e protegido | Pendente |
| NSR | Anexo IX | Sequência individual por estabelecimento | Pendente |
| Hash das marcações | Leiaute AFD | SHA-256 no registro tipo 7 | Pendente |
| AFD | Leiaute oficial | Gerador validado campo a campo | Pendente |
| AEJ | Leiaute oficial | Gerador validado campo a campo | Pendente |
| Comprovante eletrônico | Portaria 671/2021 | PDF assinado (PAdES) | Pendente |
| Espelho de ponto | Programa de tratamento | Disponível mensalmente | Pendente |
| Alterações de jornada | Programa de tratamento | Somente no tratamento, sem alterar o original | Pendente |
| Auditoria | Art. 74 | Registro de todas as operações | Pendente |
| Alta disponibilidade | Portaria 671/2021 | Infraestrutura redundante | Pendente |

## Assinaturas digitais

| Documento | Formato | Assinatura |
| --- | --- | --- |
| Comprovante de ponto | PDF | PAdES |
| AFD | TXT + `.p7s` | CAdES destacada |
| AEJ | TXT + `.p7s` | CAdES destacada |
| Atestado técnico e termo | PDF | PAdES |

As assinaturas seguem as exigências da ICP-Brasil. O atestado exige assinaturas qualificadas das pessoas físicas responsáveis técnica e legalmente, inclusive quando a própria IBSystems desenvolve e utiliza o sistema.

## Comprovante eletrônico

Campos obrigatórios aplicáveis:

- Título oficial do comprovante.
- NSR.
- Identificação do empregador, com CNPJ ou CPF.
- Local da prestação do serviço, quando aplicável.
- Nome e CPF do funcionário.
- Data e hora da marcação.
- Número de registro no INPI.
- Hash SHA-256.
- Assinatura digital.

O funcionário acessa o comprovante após cada marcação, sem depender de autorização, e consegue extrair ao menos os comprovantes das últimas 48 horas. O histórico completo fica disponível durante o período de retenção.

## Arquivos fiscais

O AFD utiliza o algoritmo e o leiaute correspondentes a cada tipo de registro. A marcação do REP-P (registro tipo 7) utiliza SHA-256; o CRC-16 é aplicado aos demais tipos previstos no leiaute.

O gerador é testado campo a campo: formatação, sequências, codificação, assinatura e integridade.
