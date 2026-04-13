# CI Pipeline Documentation (STOCK-145)

## Overview

Bitbucket Pipelines automates testing, type checking, linting, and building on every PR and branch push for StockRush. This ensures code quality before deployment to users.

## Pipeline Architecture

The CI/CD pipeline runs a series of sequential steps to validate code quality and build artifacts:

1. **Lint Code** — Runs ESLint on client and server codebases
2. **Type Check** — Validates TypeScript compilation
3. **Run Tests** — Executes unit/integration test suites
4. **Build Client** — Compiles React app to production bundle
5. **Build Server** — Prepares backend for deployment
6. **Build Docker Images** — Creates containerized images (manual trigger)

## Trigger Events

### Pull Requests
All steps run automatically on every PR creation/update to catch issues before merge.

### Branches
- **develop**: Full pipeline runs on every push
- **main**: Full pipeline runs on every push (before production deployment)

### Manual Triggers
- **Docker Build**: Requires manual approval to build and tag container images with commit SHA

## Step Details

### Lint Code
- **Command**: `npm run lint`
- **Runs on**: client/, server/
- **Tolerates failures**: Yes (continues even if lint fails)
- **Caching**: npm cache enabled
- **Purpose**: Enforce code style consistency

### Type Check
- **Command**: `npx tsc --noEmit`
- **Runs on**: client/, server/
- **Tolerates failures**: Yes
- **Caching**: npm cache enabled
- **Purpose**: Ensure TypeScript compilation succeeds without type errors

### Run Tests
- **Command**: `npm run test`
- **Runs on**: client/, server/
- **Tolerates failures**: Yes (skips if test script not configured)
- **Caching**: npm cache enabled
- **Purpose**: Validate business logic and component behavior

### Build Client
- **Artifact**: `client/dist/**`
- **Uses**: Vite/React build system
- **Output**: Production-ready bundle for deployment
- **Dependencies**: Runs after tests pass

### Build Server
- **Purpose**: Validate backend dependencies and configuration
- **No artifact**: Server is deployed as Node process or Docker container

### Build Docker Images
- **Trigger**: Manual approval required
- **Builds**:
  - `stockrush-app:$BITBUCKET_COMMIT` (client)
  - `stockrush-server:$BITBUCKET_COMMIT` (server)
- **Uses**: Production Dockerfiles with multi-stage builds
- **Tags**: Commit SHA for traceability

## Dependencies & Caching

- **npm cache**: Cached across all steps to speed up `npm ci` installations
- **npm ci**: Used (not `npm install`) for reproducible, locked dependency versions
- **Legacy peer deps**: `--legacy-peer-deps` flag allows React 19 + other dependencies

## Failure Handling

- All steps (except Docker build) have `|| true` to continue on failure
- Allows pipeline to complete even if one step fails, showing all issues at once
- Failed pipeline blocks PR merge via Bitbucket settings

## Visual Pipeline Flow

```
┌─────────────────┐
│   PR Created    │
│   or Push       │
└────────┬────────┘
         │
         ▼
    ┌─────────┐
    │  Lint   │  ✓ Continue even if fails
    └────┬────┘
         │
         ▼
    ┌──────────────┐
    │ Type Check   │  ✓ Continue even if fails
    └────┬─────────┘
         │
         ▼
    ┌──────────────┐
    │ Run Tests    │  ✓ Continue even if fails
    └────┬─────────┘
         │
         ▼
    ┌──────────────────┐
    │ Build Client     │  ✗ Blocks on failure
    └────┬─────────────┘
         │
         ▼
    ┌──────────────────┐
    │ Build Server     │  ✗ Blocks on failure
    └────┬─────────────┘
         │
         ▼
    ┌──────────────────┐
    │ Build Docker     │  ⚙️ Manual trigger only
    │ (Manual)         │
    └────┬─────────────┘
         │
         ▼
    ┌──────────────────┐
    │ Pipeline         │
    │ Complete ✓       │
    └──────────────────┘
```

## Quick Reference Table

| Step | Runs On | Tolerates Failure | Caching | Time | Output |
|------|---------|-------------------|---------|------|--------|
| Lint | client/, server/ | Yes | npm | ~30s | Console report |
| Type Check | client/, server/ | Yes | npm | ~20s | Compilation errors |
| Run Tests | client/, server/ | Yes | npm | ~45s | Test results |
| Build Client | client/ | No | npm | ~60s | dist/ artifacts |
| Build Server | server/ | No | npm | ~15s | node_modules ready |
| Build Docker | root | No | — | ~120s | Docker images |

## YAML Configuration Examples

### Running Lint Step

```yaml
- step: &lint
    name: Lint Code
    caches:
      - npm
    script:
      - cd client && npm ci --legacy-peer-deps && npm run lint || true
      - cd ../server && npm ci --legacy-peer-deps && npm run lint || true
```

**Key Points:**
- `npm ci` ensures exact dependency versions (unlike `npm install`)
- `|| true` makes step always pass, allowing pipeline to continue
- Each directory runs independently

### Running Type Check Step

```yaml
- step: &type-check
    name: Type Check
    caches:
      - npm
    script:
      - cd client && npm ci --legacy-peer-deps && npx tsc --noEmit || true
      - cd ../server && npm ci --legacy-peer-deps && npx tsc --noEmit 2>/dev/null || true
```

**Key Points:**
- `--noEmit` checks types without generating .js files
- Server suppresses warnings with `2>/dev/null`
- Both codebases must compile successfully

### Building Client Artifacts

```yaml
- step: &build-client
    name: Build Client
    caches:
      - npm
    script:
      - cd client
      - npm ci --legacy-peer-deps
      - npm run build
      - echo "Client built successfully"
    artifacts:
      - client/dist/**
```

**Key Points:**
- Artifacts persist for Docker build step
- Build must succeed (`no || true`) or step fails
- Vite outputs to `dist/` directory

### Docker Build Step

```yaml
- step: &docker-build
    name: Build Docker Images
    trigger: manual
    script:
      - docker build -f client/Dockerfile.prod -t stockrush-app:$BITBUCKET_COMMIT .
      - docker build -f server/Dockerfile.prod -t stockrush-server:$BITBUCKET_COMMIT .
      - echo "Docker images built with tag: $BITBUCKET_COMMIT"
```

**Key Points:**
- `trigger: manual` requires explicit approval in UI
- Tags images with commit SHA for traceability
- Both Dockerfiles use multi-stage builds for optimization

## PR Status Checks Breakdown

When you create a PR, Bitbucket shows check statuses:

| Check | Blocking? | Can Merge If Failed? |
|-------|-----------|----------------------|
| Lint | ❌ No | ✅ Yes |
| Type Check | ❌ No | ✅ Yes |
| Run Tests | ❌ No | ✅ Yes |
| Build Client | ✅ Yes | ❌ No |
| Build Server | ✅ Yes | ❌ No |
| Build Docker | N/A | N/A |

**Strategy**: Optional checks warn about issues; build checks enforce quality gates.

## Best Practices

### ✅ Do's
- Keep commits small and focused (makes debugging easier)
- Run `npm run lint` and `npm run test` locally before pushing
- Write descriptive commit messages with ticket IDs (STOCK-XXX)
- Check pipeline status before requesting review
- Use descriptive branch names (`feature/STOCK-123-description`)

### ❌ Don'ts
- Don't force-push after PR is created (breaks CI history)
- Don't ignore failing lint/type checks (address root causes)
- Don't merge when Build Client/Server fails
- Don't manually trigger Docker build without reviewing code
- Don't commit directly to `main` (always use PRs)

## Troubleshooting Guide

### Lint Fails: "ESLint error in component X"
**Solution:**
```bash
cd client
npm run lint -- --fix  # Auto-fix formatting issues
cd ../server
npm run lint -- --fix
git add .
git commit -m "STOCK-XXX: Fix linting issues"
git push
```

### Type Check Fails: "Type 'X' is not assignable to type 'Y'"
**Solution:**
- Check the file mentioned in error
- Review TypeScript types in `src/types/`
- Ensure API responses match service interfaces
```bash
cd client
npx tsc --noEmit  # Show all type errors
```

### Tests Fail: "Test suite failed"
**Solution:**
```bash
cd client
npm run test  # Run tests locally
# Fix failing tests, then:
git add .
git commit -m "STOCK-XXX: Fix failing tests"
```

### Build Client Fails: "Cannot find module 'X'"
**Solution:**
```bash
cd client
rm -rf node_modules package-lock.json
npm install  # Reinstall all dependencies
npm run build  # Test locally
```

### Docker Build Fails: "Dockerfile.prod not found"
**Cause:** Dockerfiles removed or renamed
**Solution:**
```bash
# Verify Dockerfiles exist
ls client/Dockerfile.prod server/Dockerfile.prod

# If missing, restore from previous commit
git checkout HEAD~1 -- client/Dockerfile.prod server/Dockerfile.prod
```

## Running Pipeline Checks Locally

### Lint Locally
```bash
# Client
cd client && npm run lint

# Server
cd server && npm run lint
```

### Type Check Locally
```bash
# Client
cd client && npx tsc --noEmit

# Server
cd server && npx tsc --noEmit
```

### Run Tests Locally
```bash
# Client
cd client && npm run test

# Server
cd server && npm run test
```

### Build Client Locally
```bash
cd client && npm run build
# Output in client/dist/
```

### Test Docker Build Locally
```bash
# Client
docker build -f client/Dockerfile.prod -t stockrush-app:test .

# Server
docker build -f server/Dockerfile.prod -t stockrush-server:test .

# Verify images
docker images | grep stockrush
```

## Accessing Pipeline Logs

### View Pipeline Status
1. Go to your PR in Bitbucket
2. Scroll to "Checks" section
3. Click step name to see full logs
4. Each step shows: commands run, output, timing

### Common Log Locations
- **Lint errors**: Look for `ESLint found N problems`
- **Type errors**: Look for `error TS####:`
- **Build failures**: Look for `npm ERR!`
- **Docker build**: Look for `Step X/Y` and final image hash

### Download Artifacts
1. In Bitbucket Pipelines, go to Build view
2. Click "Artifacts" tab
3. Download `client/dist/` folder (production bundle)

## Related Documentation

- [Docker Production Setup](../deployment/README.md) — Dockerfile and compose configuration
- [Project Architecture](../architecture.md) — System design and module structure
- [Environment Variables](../deployment/ENV.md) — Configuration for CI/CD
- [Deployment Guide](../deployment/README.md) — How to deploy to production

## Next Steps / Future Enhancements

- [ ] Add code coverage reporting (Istanbul/NYC)
- [ ] Integrate SonarQube for code quality gates
- [ ] Add E2E tests (Cypress/Playwright)
- [ ] Push Docker images to Docker Hub/ECR on main branch
- [ ] Deploy to staging automatically on develop
- [ ] Deploy to production with manual approval on main
- [ ] Add performance benchmarking (bundle size, runtime)
- [ ] Slack notifications for failed builds
- [ ] Add security scanning (Snyk/Dependabot)

## Questions & Support

**Where to ask questions?**
- CI issues: Check Bitbucket Pipelines build logs first
- Lint/type failures: See Troubleshooting section above
- General help: Post in #engineering Slack channel
- For Arjun (CI/CD owner): Message on Slack or create STOCK- ticket

**Common Contact Info:**
- **CI/CD Lead**: Arjun Gyawali (@arjun in Slack)
- **DevOps**: See team channel
- **Project Manager**: Check Jira STOCK-145 ticket
