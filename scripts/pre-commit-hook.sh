#!/bin/bash

# Pre-commit hook to prevent .env files from being committed
# Install with: cp scripts/pre-commit-hook.sh .git/hooks/pre-commit && chmod +x .git/hooks/pre-commit

echo "🔐 Running pre-commit security checks..."

# Check for .env files in staging area
if git diff --cached --name-only | grep -E "\.env$|\.env\.(local|development|staging|production)$"; then
    echo "❌ ERROR: Attempting to commit .env file with secrets!"
    echo ""
    echo "⚠️  .env files should NEVER be committed to git"
    echo ""
    echo "✅ What to do:"
    echo "   1. Remove .env from staging: git reset .env"
    echo "   2. Ensure .env is in .gitignore"
    echo "   3. Use .env.example as template"
    echo "   4. Try commit again"
    echo ""
    exit 1
fi

# Check for other common secret files
if git diff --cached --name-only | grep -E "\.pem$|\.key$|secret|password|token"; then
    echo "⚠️  WARNING: Possible secret files detected in commit"
    echo "   Make sure you're not committing sensitive data"
fi

echo "✅ Pre-commit checks passed"
exit 0