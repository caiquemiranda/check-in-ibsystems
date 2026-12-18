# Aplicativo do funcionário

Meta de usabilidade: registrar o ponto em cerca de três segundos com o funcionário autenticado e os serviços do aparelho disponíveis.

## Login

- Logo da IBSystems.
- CPF ou matrícula.
- Senha.
- Recuperação de senha.
- Sessão persistente e segura.
- Autenticação pela biometria nativa do aparelho.
- Identificação do dispositivo.

O cadastro é feito exclusivamente pelo administrador. Não existe cadastro público de funcionários.

## Tela principal

| Elemento | Exemplo |
| --- | --- |
| Logo | IBSystems |
| Saudação | Bom dia, Carlos! |
| Data | Quinta-feira, 17 de dezembro |
| Relógio digital | 07:58:32 |
| Local identificado | Aeroporto de Salvador |
| Precisão da localização | 12 metros |
| Conexão | Online |
| GPS | Localização confirmada |
| Ação principal | **REGISTRAR PONTO** |
| Última marcação | Ontem às 17:03 |
| Sincronização | Todos os registros enviados |

Há um único botão de registro. A interpretação como entrada, saída ou intervalo é feita pelo módulo de tratamento, preservando a marcação original.

### Histórico do dia

| Evento interpretado | Horário | Situação |
| --- | --- | --- |
| Entrada | 07:58 | Confirmado |
| Saída para almoço | 12:02 | Confirmado |
| Retorno | 13:01 | Confirmado |
| Saída | — | Aguardando |

## Confirmação

Após o registro:

- Mensagem de sucesso.
- Data e hora da marcação.
- Localização identificada.
- Situação da sincronização.
- NSR, quando confirmado pelo servidor.
- Acesso ao comprovante.
- Botão para retornar.

### Registro offline

```
Marcação salva neste aparelho
17/12/2026 às 07:58:32
Aguardando conexão para sincronização.
Você possui 1 registro pendente.
```

A confirmação local é provisória. O comprovante assinado é emitido após o processamento pelo REP-P.

## Navegação

| Aba | Funcionalidade |
| --- | --- |
| Início | Registrar ponto |
| Histórico | Consultar marcações |
| Espelho | Consultar jornada mensal |
| Perfil | Dados pessoais e configurações |

## Solicitação de correções

Motivos disponíveis:

- Esquecimento de marcação.
- Erro de registro.
- Atendimento externo.
- Falha de localização.
- Problemas com o aparelho.
- Atestado.
- Ausência justificada.
- Outros motivos.

Cada solicitação mantém data, responsável, justificativa, situação e histórico da decisão.
