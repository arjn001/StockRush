# Redis Setup (Docker)

StockRush uses Redis to cache external API responses (Alpha Vantage & CoinGecko) so we don't hit rate limits.

## Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running

## Start Redis

From the repo root:

```bash
docker compose up -d
```

Verify it's running:

```bash
docker exec stockrush-redis redis-cli ping
# Expected output: PONG
```

No config changes needed — `server/.env` already has `REDIS_URL=redis://localhost:6379`.

## Stop Redis

```bash
docker compose down
```

## Useful Commands

| Command | Description |
|---------|-------------|
| `docker compose logs redis` | View Redis logs |
| `docker exec stockrush-redis redis-cli KEYS '*'` | List all cached keys |
| `docker exec stockrush-redis redis-cli FLUSHALL` | Clear cache |
