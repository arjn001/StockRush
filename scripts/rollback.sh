#!/bin/bash

##############################################################################
# StockRush Rollback Script
# Purpose: Automatically rollback to previous deployment version
# Usage: ./scripts/rollback.sh [environment] [optional-version]
# 
# Features:
#   - Detect failed deployment
#   - Restore previous working version
#   - Verify system health after rollback
#   - Send notifications to team
#   - Create rollback report
#
# Author: StockRush DevOps Team
# Date: April 2026
##############################################################################

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
ENVIRONMENT=${1:-staging}
ROLLBACK_VERSION=${2:-previous}
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
ROLLBACK_LOG="logs/rollback_${ENVIRONMENT}_${TIMESTAMP}.log"
MAX_ROLLBACK_HISTORY=10

##############################################################################
# Functions
##############################################################################

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1" | tee -a "$ROLLBACK_LOG"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1" | tee -a "$ROLLBACK_LOG"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1" | tee -a "$ROLLBACK_LOG"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1" | tee -a "$ROLLBACK_LOG"
}

##############################################################################
# Validation
##############################################################################

validate_environment() {
    log_info "Validating environment: $ENVIRONMENT"
    
    if [[ ! "$ENVIRONMENT" =~ ^(staging|production)$ ]]; then
        log_error "Invalid environment: $ENVIRONMENT"
        echo "Usage: $0 [staging|production] [optional-version]"
        exit 1
    fi
    
    log_success "Environment validation passed"
}

validate_deployment_setup() {
    log_info "Checking deployment configuration..."
    
    # Check if deployment files exist
    if [[ ! -f "bitbucket-pipelines.yml" ]]; then
        log_error "bitbucket-pipelines.yml not found"
        exit 1
    fi
    
    # Check if rollback history exists
    if [[ ! -d "logs" ]]; then
        mkdir -p logs
        log_info "Created logs directory"
    fi
    
    log_success "Deployment setup validation passed"
}

##############################################################################
# Rollback Detection & Execution
##############################################################################

get_deployment_history() {
    log_info "Retrieving deployment history..."
    
    # This would typically read from:
    # - Deployment service API (Railway/AWS/Heroku)
    # - Local deployment manifest
    # - Git tags
    # - Environment variable tracking
    
    # Template: Read from environment variable or config file
    if [[ -f "deployment/DEPLOYMENT_HISTORY.json" ]]; then
        cat deployment/DEPLOYMENT_HISTORY.json
    else
        log_warning "No deployment history file found"
        echo "[]"
    fi
}

get_previous_version() {
    log_info "Identifying previous stable version..."
    
    # Get the previous git tag or commit
    PREVIOUS_VERSION=$(git describe --tags --abbrev=0 HEAD^ 2>/dev/null || echo "HEAD~1")
    
    if [[ -z "$PREVIOUS_VERSION" ]]; then
        log_error "Could not identify previous version"
        exit 1
    fi
    
    log_success "Previous version: $PREVIOUS_VERSION"
    echo "$PREVIOUS_VERSION"
}

backup_current_deployment() {
    log_info "Backing up current deployment state..."
    
    # Create backup directory
    BACKUP_DIR="backups/deployment_${ENVIRONMENT}_${TIMESTAMP}"
    mkdir -p "$BACKUP_DIR"
    
    # Backup current environment variables
    if [[ -f ".env.${ENVIRONMENT}" ]]; then
        cp ".env.${ENVIRONMENT}" "$BACKUP_DIR/.env.${ENVIRONMENT}.backup"
        log_success "Backed up environment variables"
    fi
    
    # Backup current git state
    git rev-parse HEAD > "$BACKUP_DIR/current_commit.txt"
    git describe --tags --always > "$BACKUP_DIR/current_version.txt"
    log_success "Backup created at: $BACKUP_DIR"
    
    echo "$BACKUP_DIR"
}

restore_previous_version() {
    local PREVIOUS_VERSION=$1
    
    log_info "Restoring previous version: $PREVIOUS_VERSION"
    
    # Checkout previous version
    git checkout "$PREVIOUS_VERSION" 2>&1 | tee -a "$ROLLBACK_LOG"
    
    if [[ $? -eq 0 ]]; then
        log_success "Successfully checked out previous version"
    else
        log_error "Failed to checkout previous version"
        exit 1
    fi
}

rebuild_application() {
    log_info "Rebuilding application from previous version..."
    
    # Install dependencies
    log_info "Installing dependencies..."
    npm install --production 2>&1 | tee -a "$ROLLBACK_LOG"
    
    # Build server
    log_info "Building server..."
    cd server
    npm install --production 2>&1 | tee -a "$ROLLBACK_LOG"
    npm run build 2>&1 | tee -a "$ROLLBACK_LOG"
    cd ..
    
    # Build client
    log_info "Building client..."
    cd client
    npm install --production 2>&1 | tee -a "$ROLLBACK_LOG"
    npm run build 2>&1 | tee -a "$ROLLBACK_LOG"
    cd ..
    
    log_success "Application rebuild completed"
}

##############################################################################
# Health Checks
##############################################################################

health_check_api() {
    log_info "Running API health checks..."
    
    # Determine API endpoint based on environment
    if [[ "$ENVIRONMENT" == "staging" ]]; then
        API_URL="http://localhost:3001"  # Local or staging URL
    else
        API_URL="https://api.stockrush.com"  # Production URL
    fi
    
    # Check health endpoint
    HEALTH_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$API_URL/api/health" 2>/dev/null || echo "000")
    
    if [[ "$HEALTH_STATUS" == "200" ]]; then
        log_success "API health check passed (HTTP $HEALTH_STATUS)"
        return 0
    else
        log_error "API health check failed (HTTP $HEALTH_STATUS)"
        return 1
    fi
}

health_check_database() {
    log_info "Checking database connectivity..."
    
    # This would connect to the actual database
    # Template: Check if database is responsive
    
    # For now, we check if connection string is valid
    if [[ -n "$DATABASE_URL" ]]; then
        log_success "Database connection string is configured"
        return 0
    else
        log_warning "DATABASE_URL not configured - skipping database check"
        return 1
    fi
}

health_check_redis() {
    log_info "Checking Redis connectivity..."
    
    # This would connect to Redis
    if [[ -n "$REDIS_URL" ]]; then
        log_success "Redis connection string is configured"
        return 0
    else
        log_warning "REDIS_URL not configured - skipping Redis check"
        return 1
    fi
}

run_health_checks() {
    log_info "=== Running Comprehensive Health Checks ==="
    
    HEALTH_PASSED=0
    
    health_check_api && ((HEALTH_PASSED++)) || true
    health_check_database && ((HEALTH_PASSED++)) || true
    health_check_redis && ((HEALTH_PASSED++)) || true
    
    if [[ $HEALTH_PASSED -lt 1 ]]; then
        log_error "Critical health checks failed"
        return 1
    fi
    
    log_success "Health checks completed: $HEALTH_PASSED/3 passed"
    return 0
}

##############################################################################
# Notifications
##############################################################################

send_notification() {
    local STATUS=$1
    local MESSAGE=$2
    
    log_info "Sending notifications..."
    
    # Template for sending to Slack/email
    NOTIFICATION_BODY="
[StockRush Rollback Report]
Environment: $ENVIRONMENT
Status: $STATUS
Timestamp: $(date)
Message: $MESSAGE
Previous Version: $PREVIOUS_VERSION
Rollback Log: logs/rollback_${ENVIRONMENT}_${TIMESTAMP}.log
"
    
    log_info "Notification would be sent:"
    echo "$NOTIFICATION_BODY" | tee -a "$ROLLBACK_LOG"
    
    # TODO: Integrate with actual notification service
    # - Slack webhook
    # - Email notification
    # - PagerDuty alert
    # - CloudWatch event
}

##############################################################################
# Main Rollback Flow
##############################################################################

main() {
    log_info "=== Starting Rollback Procedure ==="
    log_info "Environment: $ENVIRONMENT"
    log_info "Timestamp: $TIMESTAMP"
    
    # Step 1: Validate
    validate_environment
    validate_deployment_setup
    
    # Step 2: Backup current state
    BACKUP_DIR=$(backup_current_deployment)
    
    # Step 3: Get previous version
    PREVIOUS_VERSION=$(get_previous_version)
    
    # Step 4: Restore previous version
    restore_previous_version "$PREVIOUS_VERSION"
    
    # Step 5: Rebuild application
    rebuild_application
    
    # Step 6: Health checks
    if run_health_checks; then
        log_success "=== Rollback Completed Successfully ==="
        log_success "Backup preserved at: $BACKUP_DIR"
        send_notification "SUCCESS" "Rollback completed successfully. Previous version restored."
        exit 0
    else
        log_error "=== Rollback Failed Health Checks ==="
        log_error "Review logs at: $ROLLBACK_LOG"
        send_notification "FAILED" "Rollback completed but health checks failed. Manual intervention required."
        exit 1
    fi
}

# Run main function
main "$@"