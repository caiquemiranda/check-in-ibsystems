# Check-in IBSystems API

API REST do REP-P em Java 21 e Spring Boot, organizada como monólito modular ([ADR 0001](../../docs/adr/0001-modular-monolith.md)).

## Requisitos

- JDK 21.
- Docker, para o banco local e para os testes de integração.

## Execução

```bash
docker compose -f infra/docker-compose.yml up -d
cd apps/api
./mvnw spring-boot:run
```

| Recurso | Endereço |
| --- | --- |
| Health check | `http://localhost:8080/actuator/health` |
| OpenAPI | `http://localhost:8080/api/docs` |
| Swagger UI | `http://localhost:8080/api/docs/ui` |

## Configuração

| Variável | Padrão |
| --- | --- |
| `DATABASE_URL` | `jdbc:postgresql://localhost:5432/checkin` |
| `DATABASE_APP_USER` | `checkin_app` |
| `DATABASE_APP_PASSWORD` | `checkin_app` |
| `DATABASE_MIGRATION_USER` | `checkin_migration` |
| `DATABASE_MIGRATION_PASSWORD` | `checkin_migration` |
| `CHECKIN_BOOTSTRAP_ADMIN_CPF` | CPF do administrador inicial |
| `CHECKIN_BOOTSTRAP_ADMIN_NAME` | Nome do administrador inicial |
| `CHECKIN_BOOTSTRAP_ADMIN_PASSWORD` | Senha do administrador inicial |

O administrador inicial é criado apenas quando não existe nenhum usuário cadastrado.

## Testes e qualidade

```bash
./mvnw verify
./mvnw spotless:apply
```

Os testes de integração sobem um PostgreSQL com PostGIS via Testcontainers. As regras de dependência entre módulos são verificadas com ArchUnit.

## Estrutura

```
br.com.ibsystems.checkin
├── shared      configuração e componentes transversais
├── auth        autenticação e usuários
├── company     empresas e estabelecimentos
├── employee    funcionários
├── device      vínculo de aparelhos
├── location    clientes e locais de trabalho
├── rep         núcleo REP-P
├── sync        sincronização de marcações
├── security    análise de risco
├── timesheet   tratamento de jornada
├── fiscal      AFD, AEJ e comprovantes
└── audit       auditoria
```
