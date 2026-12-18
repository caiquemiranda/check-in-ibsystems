# Painel administrativo

Aplicação web responsiva, acessível pelo computador ou pelo celular.

## Dashboard

| Indicador | Descrição |
| --- | --- |
| Funcionários ativos | Total de funcionários com situação ativa |
| Entrada registrada | Funcionários com marcação de entrada no dia |
| Sem marcação de entrada | Funcionários esperados sem marcação |
| Em intervalo | Funcionários em intervalo no momento |
| Registros fora do local | Marcações fora da área prevista |
| Ocorrências para análise | Eventos com classificação de risco relevante |
| Solicitações de ajuste | Solicitações pendentes de decisão |

Também apresenta:

- Marcações em tempo real.
- Horas trabalhadas, horas extras, atrasos e faltas.
- Inconsistências.
- Distribuição por contrato.
- Última comunicação de cada dispositivo.
- Pendências de sincronização conhecidas pelo servidor.

O servidor não tem conhecimento de marcações feitas em um aparelho que ainda não se conectou. O dashboard deve deixar essa limitação explícita.

## Funcionários

Nome completo, CPF, matrícula, cargo, departamento, data de admissão, empresa, estabelecimento, supervisor, contrato, jornada de trabalho, locais de trabalho, dispositivos vinculados e situação cadastral.

## Clientes e locais

| Cliente | Local | Raio inicial |
| --- | --- | --- |
| Aeroporto de Salvador | Área operacional | 300 m |
| Cliente industrial A | Planta industrial | 200 m |
| Cliente industrial B | Área de manutenção | 150 m |
| Escritório | Sede administrativa | 50 m |
| Obra temporária | Local cadastrado | 100 m |

Os raios são valores de referência e devem ser calibrados em campo.

Atributos de um local:

- Latitude e longitude.
- Endereço.
- Raio de tolerância.
- Polígono de delimitação, recomendado para aeroportos e plantas industriais.
- Funcionários associados.
- Contrato vinculado.
- Período de validade.
- Supervisor responsável.

## Jornadas

Jornada fixa, jornada flexível, escalas, trabalho noturno, plantões, feriados, banco de horas, horas extras, intervalos, trabalho aos domingos e jornadas que atravessam a meia-noite.

As regras de cálculo são parametrizáveis conforme a legislação e os instrumentos coletivos aplicáveis.

## Relatórios

- Espelho de ponto.
- Horas trabalhadas por funcionário, cliente e contrato.
- Horas extras, atrasos, faltas e banco de horas.
- Registro de ocorrências.
- Auditoria de alterações.
- Exportação em PDF e Excel.
- AFD e AEJ.
