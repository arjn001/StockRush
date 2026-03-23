/**
 * Error Handler Middleware - Centralizes all error responses
 * 
 * Flow:
 * 1. Receives errors passed via next(error) from any route
 * 2. Logs the error for debugging
 * 3. Returns a consistent JSON error response
 */

