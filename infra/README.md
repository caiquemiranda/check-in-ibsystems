# Infraestrutura local

## Requisitos

- Docker com Docker Compose v2.

## Banco de dados

```bash
cp infra/.env.example infra/.env
docker compose -f infra/docker-compose.yml up -d
```

| Item | Valor |
| --- | --- |
| Imagem | `postgis/postgis:17-3.5` |
| Banco | `checkin` |
| Schema | `checkin` |
| Porta | `5432` |

## Papéis de banco

| Papel | Uso | Permissões |
| --- | --- | --- |
| `postgres` | Administração local | Superusuário |
| `checkin_migration` | Flyway | Dono do schema `checkin` |
| `checkin_app` | API em execução | Recebe permissões concedidas pelas migrações |

A separação permite revogar `UPDATE` e `DELETE` do papel da aplicação nas tabelas imutáveis (ver [ADR 0004](../docs/adr/0004-immutable-punches.md)).

O script de inicialização roda apenas na criação do volume. Para recriar o banco:

```bash
docker compose -f infra/docker-compose.yml down -v
```
