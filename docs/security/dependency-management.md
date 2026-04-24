# Dependency Management and Vulnerability Scanning

## Overview

StockRush implements automated dependency scanning and vulnerability management to ensure all server and client dependencies are secure and up-to-date. This document outlines our process and tools.

## Current Status

**Last Audit:** April 23, 2026
- Server: 0 vulnerabilities ✅
- Client: 0 vulnerabilities ✅

## Tools and Processes

### 1. npm audit

All dependencies are regularly scanned using npm audit to identify known security vulnerabilities.

#### Running Audits Locally

**Server:**
```bash
cd server
npm audit
```

**Client:**
```bash
cd client
npm audit
```

#### Audit Levels

- **critical** - Security vulnerability with severe impact
- **high** - Security vulnerability with significant impact
- **moderate** - Potential security issue
- **low** - Minor issue or informational

### 2. Dependabot (GitHub)

When migrated to GitHub, Dependabot will automatically:

- Scan dependencies weekly (every Monday at 3 AM UTC)
- Create pull requests for available updates
- Check security advisories
- Limit open PRs to prevent overwhelming the team

#### Dependabot Configuration

**File:** `dependabot.yml`

- Server updates: Monday 3:00 AM UTC
- Client updates: Monday 3:30 AM UTC
- GitHub Actions: Monday 4:00 AM UTC
- Max open PRs: 5 (server/client), 3 (actions)

### 3. GitHub Actions Workflow

**File:** `npm-audit.yml`

Runs weekly npm audits and:

- Generates audit reports
- Uploads reports as artifacts (30-day retention)
- Comments on PRs if vulnerabilities are found
- Can be manually triggered via `workflow_dispatch`

## Handling Vulnerabilities

### If Vulnerabilities Are Found

#### 1. Assess Severity

- **Critical/High:** Fix immediately
- **Moderate:** Fix within sprint
- **Low:** Fix when convenient

#### 2. Update Dependencies

#### 3. Test Changes

#### 4. Verify Fix

#### 5. Commit and Push

### If npm audit Fix Doesn't Work

Some vulnerabilities require manual updates or cannot be auto-fixed:

1. Check the vulnerability details
2. Review the package's GitHub/npm page
3. Update manually to a patched version
4. If no fix is available, consider alternatives or open an issue

## Best Practices

### DO ✅

- Run npm audit regularly (at least weekly)
- Review and merge Dependabot PRs promptly
- Keep dependencies up-to-date
- Test after updating dependencies
- Document why you're ignoring any vulnerabilities
- Use exact versions for critical packages

### DON'T ❌

- Ignore critical/high vulnerabilities
- Merge unreviewed dependency updates
- Use wildcard versions (*) in production
- Skip testing after dependency updates
- Force push over Dependabot PRs

## Dependency Update Strategy

### Patch Updates (e.g., 1.0.0 → 1.0.1)

- Security fixes and bug fixes
- Safe to merge immediately
- Merge on same day as created

### Minor Updates (e.g., 1.0.0 → 1.1.0)

- New features, backwards compatible
- Review changelog before merging
- Test thoroughly
- Merge after 1-2 day review

### Major Updates (e.g., 1.0.0 → 2.0.0)

- Breaking changes
- May require code updates
- Careful review required
- Consider impact before updating
- Update in dedicated PR, not auto-merge

## Monitoring and Alerts

### What We Monitor

- npm packages (server and client)
- GitHub Actions versions
- Package.json changes
- Security advisories

### Alert Channels

- Dependabot PRs (GitHub)
- GitHub Actions workflow notifications
- Manual npm audit runs

## Common Vulnerabilities and Fixes

### Dependency Conflicts

If npm audit shows conflicts:

### Transitive Dependencies

Vulnerabilities in sub-dependencies:

## Migration Timeline

### Current (Bitbucket)

- Manual npm audit runs
- Documented process
- Ready for GitHub

### After GitHub Migration

- Automated Dependabot scanning
- Weekly pull requests for updates
- GitHub Actions workflows
- Automated security reporting

## Team Responsibilities

### Security Team

- Review Dependabot PRs
- Verify fixes don't break functionality
- Merge approved updates

### Developers

- Don't ignore security warnings
- Test before committing dependency changes
- Report unknown vulnerabilities

### DevOps

- Monitor workflow runs
- Ensure GitHub Actions quotas are sufficient
- Archive audit reports

## Resources

- [npm audit documentation](https://docs.npmjs.com/cli/audit)
- [Dependabot documentation](https://docs.github.com/en/code-security/dependabot)
- [GitHub Security Advisories](https://github.com/advisories)
- [OWASP Dependency Check](https://owasp.org/www-project-dependency-check/)

## Questions?

If you have questions about dependency management:

- Check the audit report in GitHub Actions
- Review the Dependabot PR description
- Ask in #security Slack channel
- Check GitHub Security Advisories for CVE details