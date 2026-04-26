# StockRush Infrastructure & Deployment Guide

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    Internet Users                            │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTPS (443)
                         ▼
┌─────────────────────────────────────────────────────────────┐
│              Nginx Reverse Proxy (443/80)                   │
│  - SSL/TLS Termination                                      │
│  - Rate Limiting (Auth, API, General)                       │
│  - Security Headers (HSTS, CSP, X-Frame-Options)           │
│  - Static Asset Caching & Compression                       │
└────────────────────────┬────────────────────────────────────┘
        ┌───────────────┴───────────────┐
        ▼                               ▼
┌─────────────────────┐       ┌──────────────────────┐
│  Frontend (React)   │       │  Backend (Node.js)   │
│  Port: 3000         │       │  Port: 3001          │
│  - SPA (Single      │       │  - Express API       │
│    Page App)        │       │  - JWT Auth          │
│  - Dist (Build)     │       │  - Business Logic    │
└─────────────────────┘       └──────────────────────┘
                                      │
                ┌─────────────────────┼─────────────────────┐
                ▼                     ▼                     ▼
        ┌──────────────┐      ┌──────────────┐    ┌─────────────────┐
        │ PostgreSQL   │      │    Redis     │    │ External APIs   │
        │ Database     │      │    Cache     │    │ - CoinGecko     │
        │ Port: 5432   │      │ Port: 6379   │    │ - Yahoo Finance │
        │              │      │              │    │ - NewsAPI       │
        └──────────────┘      └──────────────┘    └─────────────────┘
```

---

## Environment Configuration

### Overview
We use three environment templates for **staging** and **production** deployments:

| File | Purpose | Secrets Source |
|------|---------|-----------------|
| `.env.example` | Development template | Local `.env` |
| `.env.staging` | Staging environment | Bitbucket Pipelines Secrets |
| `.env.production` | Production environment | Bitbucket Pipelines Secrets |

### Environment Variables by Category

#### Server Configuration
```bash
PORT=3001                    # Backend server port
NODE_ENV=staging|production  # Environment identifier
```

#### Database
```bash
DATABASE_URL=postgresql://user:pass@host:5432/db  # PostgreSQL connection
DB_POOL_MIN=2                                      # Minimum connections
DB_POOL_MAX=20                                     # Maximum connections
DB_STATEMENT_TIMEOUT=30000                        # Query timeout (ms)
```

#### Cache & Performance
```bash
REDIS_URL=redis://host:6379              # Redis connection
REDIS_TLS=true                            # Enable TLS for Redis
REDIS_CACHE_TTL=3600                     # Cache expiration (seconds)
```

#### Authentication
```bash
JWT_SECRET=your-secret-key               # JWT signing key (min 32 chars)
JWT_EXPIRES_IN=24h                       # Token expiration
```

#### Rate Limiting
```bash
RATE_LIMIT_MAX=300                       # Requests per window
RATE_LIMIT_WINDOW_MS=900000              # 15 minutes
RATE_LIMIT_AUTH_MAX=5                    # Auth endpoints stricter
```

#### Monitoring
```bash
MONITORING_ENABLED=true
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/...
UPTIMEROBOT_API_KEY=your-api-key
```

#### Feature Flags
```bash
FEATURE_XP_SYSTEM=true
FEATURE_LEADERBOARD=true
FEATURE_PRICE_ALERTS=false
FEATURE_SOCIAL_TRADING=false
```

---

## Nginx Reverse Proxy

### Configuration File
- **Location**: `nginx/nginx.conf`
- **Purpose**: Reverse proxy, SSL/TLS, rate limiting, security headers

### Key Features

#### SSL/TLS Setup
```nginx
listen 443 ssl http2;
ssl_certificate /etc/nginx/ssl/stockrush.crt;
ssl_certificate_key /etc/nginx/ssl/stockrush.key;
ssl_protocols TLSv1.2 TLSv1.3;
```

#### HTTP to HTTPS Redirect
All HTTP (port 80) requests redirect to HTTPS (port 443).

#### Rate Limiting Zones
```nginx
# Auth endpoints: 10 requests/second
limit_req_zone $binary_remote_addr zone=auth_limit:10m rate=10r/s;

# API endpoints: 100 requests/second
limit_req_zone $binary_remote_addr zone=api_limit:10m rate=100r/s;

# General: 50 requests/second
limit_req_zone $binary_remote_addr zone=general_limit:10m rate=50r/s;
```

#### Security Headers
```nginx
X-Frame-Options: SAMEORIGIN              # Clickjacking protection
X-Content-Type-Options: nosniff          # MIME sniffing protection
Strict-Transport-Security: max-age=...   # HSTS enforcement
Content-Security-Policy: default-src...  # XSS protection
```

#### Static Asset Caching
- **Duration**: 30 days
- **Files**: `.js`, `.css`, `.png`, `.jpg`, `.svg`, etc.
- **Cache-Control**: `public, immutable`

#### Compression
- **Gzip**: Enabled for text-based assets
- **Min Length**: 1000 bytes
- **Types**: CSS, JS, JSON, HTML, XML

### Upstream Servers
```nginx
upstream backend {
    server localhost:3001;
    keepalive 32;
}

upstream frontend {
    server localhost:3000;
    keepalive 32;
}
```

---

## SSL/TLS Setup

### Let's Encrypt with Certbot

#### Initial Certificate
```bash
certbot certonly \
  --webroot \
  -w /var/www/certbot \
  -d stockrush.example.com \
  -d www.stockrush.example.com
```

#### Auto-Renewal
```bash
# Add to crontab
0 2 * * * /usr/bin/certbot renew --quiet
```

#### Nginx Configuration
```nginx
ssl_certificate /etc/letsencrypt/live/stockrush.example.com/fullchain.pem;
ssl_certificate_key /etc/letsencrypt/live/stockrush.example.com/privkey.pem;
```

### Certificate Pinning (Optional)
For added security, consider HPKP (HTTP Public Key Pinning) - but use with caution:
```nginx
add_header Public-Key-Pins 'pin-sha256="..."; max-age=2592000;' always;
```

---

## Deployment Environments

### Staging Environment
- **URL**: `https://staging.stockrush.example.com`
- **Database**: Separate staging PostgreSQL instance
- **Redis**: Separate staging Redis instance
- **Monitoring**: Enabled with staging Slack channel
- **Rate Limits**: Relaxed for testing
- **Backups**: Daily (7-day retention)

### Production Environment
- **URL**: `https://stockrush.example.com`
- **Database**: Managed PostgreSQL (AWS RDS, DigitalOcean, etc.)
- **Redis**: Managed Redis (AWS ElastiCache, DigitalOcean, etc.)
- **Monitoring**: Critical - alerts to ops team
- **Rate Limits**: Strict (Auth: 5r/s, API: 300r/s)
- **Backups**: Daily (30-day retention)
- **Logging**: Warn level only (security)

---

## Deployment Pipeline

### CI/CD Workflow (Bitbucket Pipelines)
See `bitbucket-pipelines.yml` for the full pipeline.

#### Stages
1. **Build & Test** - Compile, test, coverage
2. **Deploy to Staging** (Manual trigger)
3. **Deploy to Production** (Manual trigger)

#### Secrets Management
All sensitive values stored in Bitbucket Pipelines secrets:
- Database credentials
- JWT secret
- API keys
- Slack webhook URLs
- SSL certificates

#### Deployment Steps
1. Build Docker images
2. Push to container registry
3. Pull latest images
4. Run database migrations
5. Start services with env vars
6. Health checks
7. Smoke tests
8. Rollback on failure

---

## Database & Cache Management

### PostgreSQL
- **Connection Pooling**: Min 2, Max 20 (staging), Min 5, Max 20 (production)
- **Backups**: Daily automated
- **Retention**: 30 days
- **Restore**: Point-in-time recovery available

### Redis
- **TTL**: 3600 seconds (1 hour) for cached data
- **Persistence**: AOF (Append-Only File) enabled
- **Memory Policy**: `allkeys-lru` (evict least recently used)
- **Replication**: Master-Slave for HA (production)

### Database Migrations
```bash
# Run migrations automatically on deploy
npm run migrate:latest

# Rollback last migration
npm run migrate:rollback
```

---

## Health Checks & Monitoring

### Health Check Endpoints
- **Endpoint**: `GET /api/health`
- **Response**: `{ status: "ok", timestamp: "..." }`
- **Frequency**: Every 5 minutes (UptimeRobot)

### Monitoring Setup
See `docs/deployment/monitoring-setup.md` for UptimeRobot & Slack configuration.

### Key Metrics
- API response time (p50, p95, p99)
- Error rate (4xx, 5xx)
- Database query duration
- Redis cache hit rate
- Memory usage
- CPU usage

---

## Security Best Practices

### Application Level
- ✅ JWT token-based authentication
- ✅ Password hashing (bcrypt)
- ✅ Rate limiting on auth endpoints
- ✅ Input validation & sanitization
- ✅ SQL injection prevention (parameterized queries)
- ✅ CORS origin whitelist

### Infrastructure Level
- ✅ TLS 1.2+ only (no SSLv3, TLSv1.0, TLSv1.1)
- ✅ Strong ciphers (no weak ciphers)
- ✅ HSTS enabled (max-age=31536000)
- ✅ Security headers (CSP, X-Frame-Options, X-Content-Type-Options)
- ✅ DDoS protection via rate limiting
- ✅ Helmet.js enabled for additional security

### Secrets Management
- ❌ Never commit `.env` files
- ✅ Use CI/CD platform secrets
- ✅ Rotate secrets regularly
- ✅ Use strong, random values (min 32 chars for JWT)
- ✅ Encrypt secrets in transit

### Access Control
- ✅ Database credentials isolated per environment
- ✅ API keys scoped to least privileges
- ✅ SSH keys for deployment server
- ✅ VPN/Firewall for database access (staging/prod)

---

## Troubleshooting

### Nginx Issues

| Problem | Solution |
|---------|----------|
| SSL certificate expired | Run `certbot renew` or use auto-renewal cron |
| 502 Bad Gateway | Check backend server status, verify upstream config |
| 429 Too Many Requests | Rate limit exceeded, check client IP in logs |
| Static files not loading | Verify `location ~* \.(js\|css\|png...)` matches file types |

### Database Issues

| Problem | Solution |
|---------|----------|
| Connection pool exhausted | Increase `DB_POOL_MAX`, check for hanging queries |
| Query timeout | Increase `DB_STATEMENT_TIMEOUT`, optimize slow queries |
| Replication lag | Check network, restart slave, verify disk space |

### Cache Issues

| Problem | Solution |
|---------|----------|
| Redis connection refused | Verify Redis is running, check `REDIS_URL` |
| Cache not working | Check `MONITORING_ENABLED=true`, verify TTL |
| Memory full | Check `maxmemory-policy`, increase Redis memory |

---

## Scaling Considerations

### Horizontal Scaling
1. **Load Balancing**: Multiple Nginx instances behind cloud load balancer
2. **Backend**: Multiple Node.js instances (Docker containers)
3. **Database**: Read replicas for read-heavy workloads
4. **Redis**: Cluster mode for distributed caching

### Vertical Scaling
- Increase VM CPU/Memory
- Increase connection pool sizes
- Increase cache TTL for less frequent updates

### Caching Strategy
- Frontend assets: 30 days (Nginx)
- API responses: 1-5 minutes (Redis)
- User sessions: 24 hours (Redis)
- Portfolio snapshots: 1 hour (Redis)

---

## Rollback & Disaster Recovery

### Rollback Procedure
See `scripts/rollback.sh` for automated rollback script.

```bash
./scripts/rollback.sh --version 1.2.3
```

### Disaster Recovery
1. **Database Backup**: Point-in-time restore (30-day window)
2. **Code Rollback**: Deploy previous working version
3. **Service Recovery**: Restart services, verify health checks

---

## Monitoring & Logging

### Application Logs
- **Location**: `/var/log/stockrush/app.log`
- **Format**: Pino JSON structured logging
- **Level**: info (staging), warn (production)

### Nginx Access Logs
- **Location**: `/var/log/nginx/access.log`
- **Rotation**: Daily, 30-day retention

### Error Tracking
- **Optional**: Sentry for error reporting
- **Configuration**: `SENTRY_DSN` environment variable

---

## Team Responsibilities

| Role | Responsibility |
|------|-----------------|
| DevOps | Infrastructure, SSL certs, scaling, backups |
| Backend | Code quality, database migrations, API health |
| QA | Staging environment testing, performance validation |
| On-Call | Monitor alerts, respond to incidents, escalate |

---

## References

- [Nginx Documentation](https://nginx.org/en/docs/)
- [Let's Encrypt](https://letsencrypt.org/)
- [PostgreSQL Connection Pooling](https://wiki.postgresql.org/wiki/Number_Of_Database_Connections)
- [Redis Best Practices](https://redis.io/topics/security)
- [OWASP Security Headers](https://owasp.org/www-project-secure-headers/)

---

**Created**: 2026-04-25  
**Last Updated**: 2026-04-25  
**Status**: Production Ready  
**Version**: 1.0
