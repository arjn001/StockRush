# StockRush CD Pipeline Guide

## Overview

This document describes the Continuous Deployment (CD) pipeline for StockRush, including:
- Automated deployment to staging and production
- Health checks and verification
- Rollback procedures
- Setup instructions for various cloud platforms

## Architecture

```
Git Push to develop/main
         ↓
Bitbucket Pipelines triggered
         ↓
Step 1: Build & Test (always runs)
         ↓
Step 2: Build Docker Images
         ↓
Step 3: Deploy to Environment (staging or production)
         ↓
Step 4: Run Database Migrations
         ↓
Step 5: Run Health Checks
         ↓
         ├─ Success → Application Live ✅
         └─ Failure → Trigger Rollback ❌
```

## Current Status

**Status:** CD Pipeline Template Ready
**Version:** 1.0.0
**Last Updated:** April 2026

### What's Included

✅ `bitbucket-pipelines.yml` - Complete CD workflow definition
✅ `scripts/rollback.sh` - Automatic rollback script
✅ This guide - Setup and troubleshooting

### What's Not Yet Configured

❌ Staging environment (Railway/AWS/Render)
❌ Production environment
❌ Deployment credentials
❌ Database backup/restore

## Deployment Pipeline Stages

### Stage 1: Build & Test (Always Runs)

```yaml
- Install dependencies (npm install)
- Build server (npm run build)
- Build client (npm run build)
- Run tests (npm test)
- Generate coverage reports
```

**Branch Triggers:**
- `develop` → Run full pipeline
- `main` → Run full pipeline
- Pull requests → Run build & test only

### Stage 2: Deploy to Staging (develop → staging)

**When:** Automatically on push to `develop`

**What Happens:**
1. Build Docker images for server and client
2. Push images to container registry (if configured)
3. Deploy to staging environment
4. Run database migrations (if needed)
5. Seed test data (if configured)
6. Run health checks

**Endpoints:**
```
Server:  https://staging-api.stockrush.com
Client:  https://staging.stockrush.com
```

### Stage 3: Deploy to Production (main → production)

**When:** Manually triggered on `main` branch

**What Happens:**
1. Build optimized Docker images
2. Create database backup before deployment
3. Deploy to production environment
4. Run critical database migrations
5. Run comprehensive health checks
6. Verify API endpoints
7. Monitor system metrics

**Safety Features:**
- Manual approval required
- Automatic rollback on failure
- Database backup before migration
- Health check verification
- Smoke testing

**Endpoints:**
```
Server:  https://api.stockrush.com
Client:  https://stockrush.com
```

### Stage 4: Health Checks

**Checks Performed:**

1. **API Health Endpoint**
   ```
   GET /api/health
   Expected: 200 OK
   ```

2. **Database Connectivity**
   - Test connection to PostgreSQL
   - Verify table structure
   - Check critical indices

3. **Redis Connectivity**
   - Test Redis connection
   - Verify cache working
   - Check memory usage

4. **API Functionality**
   - Test authentication endpoints
   - Test market data endpoints
   - Test trading endpoints
   - Verify response formats

5. **System Resources**
   - Check CPU usage
   - Check memory usage
   - Check disk space
   - Check network connectivity

### Stage 5: Rollback (On Failure)

**Automatic Triggers:**
- Health check failures
- Deployment errors
- Critical API failures

**Manual Triggers:**
- Team can manually trigger rollback
- Command: `./scripts/rollback.sh [environment]`

**What Rollback Does:**
1. Detect failed deployment
2. Revert to previous stable version
3. Restore previous database state (if applicable)
4. Verify system health
5. Send notification to team
6. Create rollback report

**Rollback Process:**
```bash
# Manual rollback command
./scripts/rollback.sh staging

# Automatic during deployment
# (triggered if health checks fail)
```

## Cloud Platform Setup

### Option 1: Railway (Recommended)

**Setup Time:** 10 minutes

**Steps:**

1. **Create Railway Account**
   ```
   Visit: https://railway.app
   Sign up with GitHub/Bitbucket
   ```

2. **Create New Project**
   - Connect Bitbucket repository
   - Select `stockrush` repo
   - Railway auto-detects Node.js + React

3. **Add Services**
   - PostgreSQL (automatic)
   - Redis (automatic)
   - Environment variables setup

4. **Configure Deployment**
   ```
   Build Command: npm run build
   Start Command: npm start
   
   Environments:
   - staging (develop branch)
   - production (main branch)
   ```

5. **Get Deployment URL**
   ```
   Staging API:  https://staging-api-xxxx.railway.app
   Staging App:  https://staging-xxxx.railway.app
   Production API: https://api-xxxx.railway.app
   Production App: https://app-xxxx.railway.app
   ```

6. **Configure Bitbucket Secrets**
   ```
   Add to Bitbucket Repository Variables:
   - RAILWAY_API_TOKEN (from Railway account)
   - RAILWAY_PROJECT_ID (from Railway project)
   - STAGING_ENVIRONMENT_ID
   - PRODUCTION_ENVIRONMENT_ID
   ```

**Integration with Bitbucket Pipelines:**
```yaml
# In bitbucket-pipelines.yml
deploy-staging:
  script:
    - railway link $STAGING_ENVIRONMENT_ID
    - railway deploy --detach
    - echo "Deployed to $STAGING_API_URL"
```

### Option 2: AWS (EC2)

**Setup Time:** 30 minutes

**Steps:**

1. **Create EC2 Instances**
   - t3.small for staging
   - t3.medium for production
   - Ubuntu 22.04 LTS

2. **Configure Security Groups**
   - Allow port 22 (SSH)
   - Allow port 80 (HTTP)
   - Allow port 443 (HTTPS)
   - Allow port 3001 (API)

3. **Install Dependencies**
   ```bash
   sudo apt update
   sudo apt install -y nodejs npm postgresql redis-server
   ```

4. **Setup Application**
   ```bash
   git clone https://bitbucket.org/team/stockrush.git
   cd stockrush
   npm install
   npm run build
   ```

5. **Configure Bitbucket Secrets**
   ```
   SSH_KEY (AWS EC2 private key)
   STAGING_SERVER_IP
   PRODUCTION_SERVER_IP
   STAGING_SSH_USER (ubuntu)
   PRODUCTION_SSH_USER (ubuntu)
   ```

6. **Deploy Script**
   ```bash
   #!/bin/bash
   ssh -i $SSH_KEY $SSH_USER@$SERVER_IP "cd /app && git pull && npm install && npm run build && pm2 restart app"
   ```

### Option 3: Render.com

**Setup Time:** 15 minutes

**Steps:**

1. **Create Render Account**
   ```
   Visit: https://render.com
   Sign up with GitHub/Bitbucket
   ```

2. **Create Web Services**
   - Server: Node.js service
   - Client: Static site
   - PostgreSQL database
   - Redis cache

3. **Connect Repository**
   - Select `stockrush` repo
   - Set branch: `develop` for staging
   - Set branch: `main` for production

4. **Configure Environment**
   ```
   Build: npm run build
   Start: npm start
   ```

5. **Get Service URLs**
   - Staging API
   - Staging App
   - Production API
   - Production App

### Option 4: Heroku

**Setup Time:** 10 minutes

**Steps:**

1. **Create Heroku Account**
   ```
   Visit: https://heroku.com
   Sign up
   ```

2. **Create Apps**
   ```
   heroku create stockrush-staging
   heroku create stockrush-prod
   ```

3. **Add Addons**
   ```
   heroku addons:create heroku-postgresql:standard-0
   heroku addons:create heroku-redis:premium-0
   ```

4. **Configure Buildpacks**
   ```
   heroku buildpacks:add heroku/nodejs
   ```

5. **Deploy**
   ```
   git push heroku main
   ```

## Environment Variables

### Required Variables (All Environments)

```env
# Database
DATABASE_URL=postgresql://user:password@host:5432/stockrush
DATABASE_NAME=stockrush
DATABASE_USER=stockrush_user
DATABASE_PASSWORD=secure_password

# Redis
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=your-very-secure-random-string-here
JWT_EXPIRY=24h

# Node
NODE_ENV=production

# API Keys
COIN_GECKO_API_KEY=your-key-here
YAHOO_FINANCE_API_KEY=your-key-here

# Application
PORT=3001
FRONTEND_URL=https://stockrush.com
BACKEND_URL=https://api.stockrush.com
```

### Staging-Specific Variables

```env
LOG_LEVEL=debug
RATE_LIMIT_DISABLED=false
ENABLE_TEST_ENDPOINTS=true
```

### Production-Specific Variables

```env
LOG_LEVEL=info
RATE_LIMIT_DISABLED=false
ENABLE_TEST_ENDPOINTS=false
ENABLE_MONITORING=true
ENABLE_ALERTS=true
```

## Monitoring & Alerts

### What to Monitor

1. **Deployment Metrics**
   - Deployment frequency
   - Deployment success rate
   - Deployment duration
   - Rollback frequency

2. **Application Metrics**
   - Request latency
   - Error rate
   - CPU usage
   - Memory usage
   - Disk usage

3. **Database Metrics**
   - Query performance
   - Connection pool
   - Replication lag
   - Storage usage

4. **Cache Metrics**
   - Hit rate
   - Memory usage
   - Eviction rate

### Setting Up Alerts

**Slack Integration:**
```
Configure webhook in bitbucket-pipelines.yml
Alert on:
- Deployment failure
- Rollback triggered
- Health check failure
- Critical errors
```

**Email Notifications:**
```
Configure SMTP in deployment config
Alert on:
- Production deployment started
- Production deployment completed
- Rollback initiated
- Critical failures
```

## Troubleshooting

### Deployment Fails to Build

**Problem:** Docker build fails

**Solution:**
```bash
# Check build logs
docker build -t stockrush-server:latest -f server/Dockerfile.prod .

# Verify all dependencies are listed
npm ci --production

# Check Node version compatibility
node --version
```

### Health Checks Fail

**Problem:** API not responding

**Solution:**
```bash
# Check if service is running
curl http://localhost:3001/api/health

# Check logs
docker logs stockrush-server

# Verify database connectivity
psql $DATABASE_URL -c "SELECT 1"

# Verify Redis connectivity
redis-cli ping
```

### Database Migrations Fail

**Problem:** Migration errors during deployment

**Solution:**
```bash
# Check migration status
npm run migrate:status

# Rollback to previous migration
npm run migrate:down

# Reapply migrations
npm run migrate:up
```

### Rollback Fails

**Problem:** Rollback script errors

**Solution:**
```bash
# Check rollback logs
tail -f logs/rollback_*.log

# Verify previous version is available
git log --oneline -10

# Manual rollback
git checkout <previous-commit>
npm install
npm run build
npm start
```

## Rollback Procedures

### Automatic Rollback

Triggered automatically when:
- Health checks fail
- Critical API endpoints unresponsive
- Database migrations fail
- Memory/CPU critical

**What Happens:**
1. System detects failure
2. Initiates rollback script
3. Reverts to previous version
4. Runs health checks
5. Notifies team

### Manual Rollback

**Command:**
```bash
./scripts/rollback.sh [environment] [optional-version]

# Examples:
./scripts/rollback.sh staging              # Rollback staging to previous
./scripts/rollback.sh production           # Rollback production
./scripts/rollback.sh staging v1.2.3       # Rollback to specific version
```

**Steps:**
1. Review deployment status
2. Decide rollback is necessary
3. Run rollback script
4. Verify system health
5. Update team
6. Post-mortem analysis

## Best Practices

### Before Deploying to Production

- ✅ Test thoroughly in staging
- ✅ Review all changes
- ✅ Check deployment schedule
- ✅ Notify team members
- ✅ Ensure rollback plan is ready
- ✅ Monitor during deployment

### During Deployment

- ✅ Watch deployment logs
- ✅ Monitor system metrics
- ✅ Have team available
- ✅ Don't deploy multiple apps simultaneously
- ✅ Keep communication open

### After Deployment

- ✅ Verify all systems working
- ✅ Check error logs
- ✅ Monitor user reports
- ✅ Update deployment records
- ✅ Celebrate success! 🎉

## Deployment Checklist

### Pre-Deployment

- [ ] Code reviewed and approved
- [ ] All tests passing
- [ ] No breaking database changes
- [ ] Documentation updated
- [ ] Environment variables verified
- [ ] Deployment window scheduled
- [ ] Team notified
- [ ] Rollback plan prepared

### Deployment

- [ ] Monitor build logs
- [ ] Verify Docker builds succeed
- [ ] Check deployment progress
- [ ] Monitor health checks
- [ ] Verify database migrations
- [ ] Test critical endpoints

### Post-Deployment

- [ ] Verify all systems online
- [ ] Check error logs
- [ ] Monitor metrics
- [ ] Get team confirmation
- [ ] Document deployment
- [ ] Close related tickets

## Related Documentation

- [Logging Guide](./logging.md)
- [CI Pipeline Guide](./ci-pipeline.md)
- [Environment Setup](../setup/environment-setup.md)
- [Docker Guide](../DOCKER_GUIDE.md)
- [API Contracts](../api-contracts/)
- [Architecture](../architecture/)

## Support

For questions or issues:

1. Check this guide first
2. Review deployment logs
3. Check platform documentation (Railway/AWS/Heroku)
4. Contact DevOps team
5. Open GitHub issue with logs

## Changelog

### Version 1.0.0 (April 2026)
- Initial CD pipeline template
- Support for Railway, AWS, Render, Heroku
- Rollback script implementation
- Health check framework
- Monitoring setup guide

---

**Status:** ✅ Template Ready for Integration
**Next Steps:** Connect to your chosen cloud platform
