# Docker Setup Guide - StockRush

## Overview
StockRush has two Docker configurations for different use cases:

### 1. **Production Stack** (`docker-compose.prod.yml`)
Full containerized environment - everything runs in Docker
- Frontend (Nginx on port 80)
- Backend (Node.js on port 3001)
- Database (Postgres on port 5432)
- Cache (Redis on port 6379)

**Use Case:** Final testing, demo, production deployment
**Live Editing:** ❌ NO (static build)

### 2. **Development Stack** (`docker-compose.yml`)
Lightweight environment - only database and cache in Docker
- Database (Postgres on port 5432)
- Cache (Redis on port 6379)
- Frontend (local npm dev server on port 5173)
- Backend (local npm dev server on port 3001)

**Use Case:** Daily development
**Live Editing:** ✅ YES (hot reload with Vite)

---

## Quick Start Commands

### Production Mode (Full Docker Stack)

```bash
# Build all Docker images
docker-compose -f docker-compose.prod.yml build

# Start all 4 services
docker-compose -f docker-compose.prod.yml up -d

# Check status (all should show "healthy")
docker-compose -f docker-compose.prod.yml ps

# Test backend
curl http://localhost:3001/api/health

# Test frontend
curl http://localhost/

# View logs
docker-compose -f docker-compose.prod.yml logs -f server
docker-compose -f docker-compose.prod.yml logs -f app

# Stop all services
docker-compose -f docker-compose.prod.yml down
```

### Development Mode (Live Editing - RECOMMENDED FOR CODING)

```bash
# Terminal 1: Start only DB + Cache
docker-compose up -d

# Terminal 2: Start Backend Dev Server
cd server
npm run dev
# Output: StockRush API running on port 3001

# Terminal 3: Start Frontend Dev Server
cd client
npm run dev
# Output: Local: http://localhost:5173/

# Visit: http://localhost:5173
# Edit code → See changes instantly (hot reload)

# To stop
docker-compose down
```

---

## Workflow Comparison

| Aspect | Production Mode | Development Mode |
|--------|-----------------|------------------|
| **Command** | `docker-compose -f docker-compose.prod.yml up` | `docker-compose up` + `npm run dev` |
| **Frontend Port** | 80 (Nginx) | 5173 (Vite dev server) |
| **Backend Port** | 3001 | 3001 |
| **DB/Cache** | Docker | Docker |
| **Frontend Code** | Static build (frozen) | Live reload ✨ |
| **Backend Code** | Node runs (no auto-restart) | Auto-restart (nodemon) |
| **Edit & See Changes** | ❌ NO | ✅ YES |
| **Use When** | Testing, demoing, deploying | Actively coding |

---

## Why Two Setups?

### Production (`docker-compose.prod.yml`)
- **Pro:** Everything containerized, production-like environment
- **Con:** Code changes require rebuild
- **Use:** Final verification, standup demo, production deployment

### Development (`docker-compose.yml`)
- **Pro:** Hot reload, instant feedback, easier debugging
- **Con:** Mixes local and Docker services
- **Use:** Daily development, feature building

---

## Common Tasks

### Task: I'm coding a new feature
```bash
docker-compose up -d              # Start DB + Cache only
cd client && npm run dev          # Frontend on port 5173
cd server && npm run dev          # Backend on port 3001
# Edit code → See changes instantly!
```

### Task: I want to demo the full stack
```bash
docker-compose -f docker-compose.prod.yml build
docker-compose -f docker-compose.prod.yml up -d
docker-compose -f docker-compose.prod.yml ps  # Verify all healthy
# Everything runs in Docker - production-like
```

### Task: I'm switching from dev to production testing
```bash
# Stop dev stack
docker-compose down

# Start production stack
docker-compose -f docker-compose.prod.yml up -d
```

### Task: Port 3001 is already in use
```bash
# Option 1: Stop the conflicting container
docker-compose -f docker-compose.prod.yml down

# Option 2: Use a different port
PORT=3002 npm run dev

# Option 3: Kill the process
lsof -ti:3001 | xargs kill -9
```

### Task: I need to see logs
```bash
# Production
docker-compose -f docker-compose.prod.yml logs -f server
docker-compose -f docker-compose.prod.yml logs -f app

# Development (Terminal where you ran npm run dev)
# Logs appear directly in terminal
```

---

## Health Checks

All services in production have health checks:

```bash
# Check status
docker-compose -f docker-compose.prod.yml ps

# Expected output (all should be healthy):
NAME                 STATUS
stockrush-app        Up (healthy)
stockrush-server     Up (healthy)
stockrush-postgres   Up (healthy)
stockrush-redis      Up (healthy)
```

---

## Troubleshooting

### "Port 3001 already in use"
```bash
# Stop production containers
docker-compose -f docker-compose.prod.yml down
```

### "Can't edit code and see changes"
You're in production mode. Switch to development:
```bash
docker-compose -f docker-compose.prod.yml down
docker-compose up -d
npm run dev  # on client & server
```

### "Containers won't start"
```bash
# Clean up old containers
docker-compose down -v
docker-compose -f docker-compose.prod.yml down -v

# Start fresh
docker-compose -f docker-compose.prod.yml up -d
```

### "Frontend shows blank page"
1. Check backend is running: `curl http://localhost:3001/api/health`
2. Check frontend in logs: `docker-compose -f docker-compose.prod.yml logs app`
3. Verify Nginx config: `cat client/nginx.conf`

---

## Summary

**For Daily Coding:**
```bash
docker-compose up -d && cd client && npm run dev && cd ../server && npm run dev
```

**For Demo/Testing:**
```bash
docker-compose -f docker-compose.prod.yml up -d
```

**To Stop Everything:**
```bash
docker-compose down
# OR
docker-compose -f docker-compose.prod.yml down
```
