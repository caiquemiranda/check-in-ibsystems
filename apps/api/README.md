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
| `CHECKIN_CORS_ALLOWED_ORIGINS` | Origens web autorizadas, separadas por vírgula (vazio por padrão) |

O administrador inicial é criado apenas quando não existe nenhum usuário cadastrado.

O painel usa o proxy do Vite e os aplicativos nativos não dependem de CORS. Configure `CHECKIN_CORS_ALLOWED_ORIGINS` apenas para clientes web servidos em outra origem, como a versão web de desenvolvimento do aplicativo (`http://localhost:8081`).

## Autenticação

| Rota | Descrição |
| --- | --- |
| `POST /api/v1/auth/login` | Autentica por CPF (com ou sem formatação) ou matrícula |
| `POST /api/v1/auth/refresh` | Emite novo par de tokens e invalida o token de renovação utilizado |
| `POST /api/v1/auth/logout` | Revoga a sessão |
| `GET /api/v1/auth/me` | Dados e perfis do usuário autenticado |
| `POST /api/v1/auth/password` | Altera a senha e encerra as demais sessões |

- Token de acesso JWT assinado com RS256, validade de 15 minutos.
- Token de renovação opaco, armazenado apenas como hash SHA-256, validade de 30 dias e rotação a cada uso. A reutilização de um token já substituído revoga toda a sessão.
- Bloqueio temporário de 15 minutos após 5 tentativas consecutivas sem sucesso.
- Senhas com no mínimo 8 caracteres, letras e números, sem conter CPF ou matrícula.
- Perfis `ADMIN`, `SUPERVISOR` e `EMPLOYEE`, verificados por `@PreAuthorize`.
- Erros 401 e 403 retornados em `application/problem+json` com o campo `code`.

| Variável | Descrição |
| --- | --- |
| `CHECKIN_SECURITY_JWT_PRIVATE_KEY` | Chave privada RSA em PKCS#8 PEM, ex.: `file:/run/secrets/jwt.key` |
| `CHECKIN_SECURITY_JWT_PUBLIC_KEY` | Chave pública RSA em X.509 PEM |
| `CHECKIN_SECURITY_JWT_ACCESS_TOKEN_TTL` | Validade do token de acesso |
| `CHECKIN_SECURITY_JWT_REFRESH_TOKEN_TTL` | Validade do token de renovação |
| `CHECKIN_SECURITY_LOGIN_MAX_ATTEMPTS` | Tentativas antes do bloqueio |
| `CHECKIN_SECURITY_LOGIN_LOCK_DURATION` | Duração do bloqueio |

Sem chaves configuradas, a API gera um par efêmero a cada inicialização, adequado apenas para desenvolvimento.

```bash
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out jwt.key
openssl pkey -in jwt.key -pubout -out jwt.pub
```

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
