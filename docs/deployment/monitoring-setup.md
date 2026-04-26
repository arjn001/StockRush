# UptimeRobot & Slack Monitoring Setup

## Overview
UptimeRobot monitors critical endpoints and sends real-time Slack alerts on downtime. We monitor:
- **Health Check**: `/api/health` (general app health)
- **Auth Check**: `/api/v1/auth/me` (authentication service health)

---

## Step 1: Create Slack Webhook

### 1.1 Create a Slack App
1. Go to https://api.slack.com/apps
2. Click **"Create New App"** → **"From scratch"**
3. App Name: `StockRush-Monitoring`
4. Choose your workspace

### 1.2 Enable Incoming Webhooks
1. In left sidebar, click **"Incoming Webhooks"**
2. Toggle **"Activate Incoming Webhooks"** ON
3. Click **"Add New Webhook to Workspace"**
4. Select channel: `#alerts` (or create one)
5. Click **"Allow"**
6. Copy the **Webhook URL** (looks like: `https://hooks.slack.com/services/T.../B.../xxx`)

### 1.3 Store in Environment
Add to `server/.env`:
```
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
MONITORING_ENABLED=true
```

---

## Step 2: Set Up Health Check Endpoints

Ensure these endpoints are working (they should already exist):

### Health Check Endpoint
```
GET /api/health
Response: { status: "ok", timestamp: "2026-04-25T20:30:00Z" }
```

### Auth Check Endpoint
```
GET /api/v1/auth/me
Response: { id, email, displayName, balance, ... }
Requires: JWT token
```

**Note**: UptimeRobot will monitor the `/api/health` endpoint. For `/api/v1/auth/me`, create a test user and store the JWT token in UptimeRobot.

---

## Step 3: Set Up UptimeRobot

### 3.1 Create UptimeRobot Account
1. Go to https://uptimerobot.com
2. Sign up (free tier available)
3. Verify email

### 3.2 Add Monitor: Health Endpoint
1. Click **"Add New Monitor"**
2. **Monitor Type**: HTTP(s)
3. **Friendly Name**: `StockRush API Health`
4. **URL**: `https://stockrush.your-domain.com/api/health` (or staging URL)
5. **Monitoring Interval**: Every 5 minutes
6. **HTTP Method**: GET
7. **Expected HTTP Response Code**: 200
8. Click **"Create Monitor"**

### 3.3 Add Monitor: Auth Endpoint (Optional)
For authenticated endpoint monitoring:
1. Click **"Add New Monitor"**
2. **Monitor Type**: HTTP(s)
3. **Friendly Name**: `StockRush Auth Service`
4. **URL**: `https://stockrush.your-domain.com/api/v1/auth/me`
5. **Monitoring Interval**: Every 5 minutes
6. **HTTP Headers**: Add
   - Header Name: `Authorization`
   - Header Value: `Bearer YOUR_TEST_JWT_TOKEN`
7. **Expected Response Code**: 200
8. Click **"Create Monitor"**

**To get test JWT token**: 
```bash
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

---

## Step 4: Configure Slack Alerts

### 4.1 In UptimeRobot Dashboard
1. Go to **"Settings"** → **"Notifications"**
2. Click **"Add Notification"**
3. **Type**: Custom Webhook
4. **Friendly Name**: `Slack Alerts`
5. **Webhook URL**: [Paste your Slack Webhook URL from Step 1.2]
6. **POST Value**: Keep default
7. Click **"Create Notification"**

### 4.2 Link Alerts to Monitors
1. Click on each monitor (Health, Auth)
2. **Notification Settings**: Enable the Slack notification
3. Check: **"Alert on down"** and **"Alert on recovery"**

---

## Step 5: Test the Setup

### Test Slack Integration
1. In UptimeRobot, click monitor → **"Test"**
2. Check Slack channel for test message

### Test Actual Downtime (Optional)
1. Stop the backend server
2. Wait 5 minutes for UptimeRobot check
3. Slack alert should arrive

---

## Alert Message Format

When an endpoint goes down, Slack receives:
```
🔴 StockRush API Health is DOWN
URL: https://stockrush.your-domain.com/api/health
Status: HTTP 503
Time: 2026-04-25 20:30 UTC
Duration: 8 minutes
```

When it recovers:
```
✅ StockRush API Health is UP
Recovery Time: 2026-04-25 20:38 UTC
Down for: 8 minutes
```

---

## Monitoring Best Practices

1. **Update JWT tokens** in UptimeRobot monitors quarterly
2. **Add more endpoints** as critical services expand
3. **Escalate alerts**: Set up PagerDuty integration if on-call rotation needed
4. **Dashboard**: Create Slack channel `/alerts` for dedicated monitoring channel
5. **Response SLA**: Aim for <5 minute response time to alerts

---

## Alternative: Betterstack

If you prefer Betterstack:
1. Go to https://betterstack.com
2. Similar setup process (more UI options)
3. Better status page features
4. Same Slack webhook integration

---

## Rollback / Disable Monitoring

To disable alerts temporarily:
1. UptimeRobot → Monitor → **Pause**
2. Or remove Slack notification from monitor settings
3. Or delete webhook from Slack app

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Slack alerts not received | Verify webhook URL is correct, check Slack channel permissions |
| False positives | Increase monitoring interval, check endpoint stability |
| Auth endpoint 401 errors | JWT token expired, need to update in UptimeRobot settings |
| DNS resolution fails | Check domain DNS setup, use staging domain if production not ready |

---

**Created**: 2026-04-25  
**Last Updated**: 2026-04-25  
**Status**: Production Ready
