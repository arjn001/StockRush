/**
 * Generates the OpenAPI 3.1 document for the StockRush API.
 * Registers existing Zod request schemas under named components
 * and declares the subset of routes currently validated by Zod.
 * Consumed by app.js to mount Swagger UI and /openapi.json.
 */

const { z } = require('zod');
const {
  OpenAPIRegistry,
  OpenApiGeneratorV31,
  extendZodWithOpenApi,
} = require('@asteasolutions/zod-to-openapi');

extendZodWithOpenApi(z);

const { registerBody, loginBody } = require('../validation/authSchemas');
const { tradeBody } = require('../validation/tradeSchemas');

const buildOpenApiDocument = () => {
  const registry = new OpenAPIRegistry();

  registry.registerComponent('securitySchemes', 'bearerAuth', {
    type: 'http',
    scheme: 'bearer',
    bearerFormat: 'JWT',
  });

  const ErrorEnvelope = registry.register(
    'ErrorEnvelope',
    z.object({
      error: z.string().openapi({ example: 'Invalid request' }),
      code: z.string().openapi({ example: 'VALIDATION_FAILED' }),
      details: z
        .array(z.object({ path: z.string(), message: z.string() }))
        .optional(),
    })
  );

  const User = registry.register(
    'User',
    z.object({
      id: z.string().openapi({ format: 'uuid' }),
      username: z.string(),
      email: z.string(),
      balance: z.number(),
      xp: z.number().int(),
      level: z.number().int(),
      created_at: z.string().openapi({ format: 'date-time' }),
    })
  );

  const AuthSuccess = registry.register(
    'AuthSuccess',
    z.object({
      message: z.string(),
      user: User,
      token: z.string(),
    })
  );

  const RegisterBody = registry.register('RegisterBody', registerBody);
  const LoginBody = registry.register('LoginBody', loginBody);
  const TradeBody = registry.register('TradeBody', tradeBody);

  const Trade = registry.register(
    'Trade',
    z.object({
      id: z.string().openapi({ format: 'uuid' }),
      user_id: z.string().openapi({ format: 'uuid' }),
      symbol: z.string(),
      market_type: z.enum(['stock', 'crypto']),
      side: z.enum(['buy', 'sell']),
      quantity: z.number(),
      price: z.number(),
      total: z.number(),
      executed_at: z.string().openapi({ format: 'date-time' }),
    })
  );

  const TradeSuccess = registry.register(
    'TradeSuccess',
    z.object({
      message: z.string(),
      trade: Trade,
      balance: z.number(),
    })
  );

  const errorResponse = (description) => ({
    description,
    content: { 'application/json': { schema: ErrorEnvelope } },
  });

  registry.registerPath({
    method: 'post',
    path: '/api/v1/auth/register',
    tags: ['Auth'],
    summary: 'Register a new user',
    request: {
      body: { content: { 'application/json': { schema: RegisterBody } } },
    },
    responses: {
      201: {
        description: 'User created',
        content: { 'application/json': { schema: AuthSuccess } },
      },
      400: errorResponse('Validation failed'),
      409: errorResponse('Email or username already exists'),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/api/v1/auth/login',
    tags: ['Auth'],
    summary: 'Log in and receive a JWT',
    request: {
      body: { content: { 'application/json': { schema: LoginBody } } },
    },
    responses: {
      200: {
        description: 'Login successful',
        content: { 'application/json': { schema: AuthSuccess } },
      },
      400: errorResponse('Validation failed'),
      401: errorResponse('Invalid credentials'),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/api/v1/auth/me',
    tags: ['Auth'],
    summary: 'Get the authenticated user profile',
    security: [{ bearerAuth: [] }],
    responses: {
      200: {
        description: 'Authenticated user profile',
        content: {
          'application/json': {
            schema: z.object({ message: z.string(), user: User }),
          },
        },
      },
      401: errorResponse('Missing or invalid token'),
      404: errorResponse('User not found'),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/api/v1/trades/buy',
    tags: ['Trades'],
    summary: 'Buy an asset',
    security: [{ bearerAuth: [] }],
    request: {
      body: { content: { 'application/json': { schema: TradeBody } } },
    },
    responses: {
      201: {
        description: 'Trade executed',
        content: { 'application/json': { schema: TradeSuccess } },
      },
      400: errorResponse('Validation failed or insufficient balance'),
      401: errorResponse('Missing or invalid token'),
      404: errorResponse('User not found'),
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/api/v1/trades/sell',
    tags: ['Trades'],
    summary: 'Sell an asset',
    security: [{ bearerAuth: [] }],
    request: {
      body: { content: { 'application/json': { schema: TradeBody } } },
    },
    responses: {
      201: {
        description: 'Trade executed',
        content: { 'application/json': { schema: TradeSuccess } },
      },
      400: errorResponse('Validation failed or insufficient holdings'),
      401: errorResponse('Missing or invalid token'),
      404: errorResponse('User not found'),
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/api/v1/trades/history',
    tags: ['Trades'],
    summary: "List the authenticated user's trade history",
    security: [{ bearerAuth: [] }],
    request: {
      query: z.object({
        since: z
          .string()
          .datetime()
          .optional()
          .openapi({
            description:
              'ISO-8601 lower bound; filters trades strictly after this timestamp',
          }),
      }),
    },
    responses: {
      200: {
        description: 'Trade history',
        content: {
          'application/json': {
            schema: z.object({ trades: z.array(Trade) }),
          },
        },
      },
      401: errorResponse('Missing or invalid token'),
    },
  });

  const generator = new OpenApiGeneratorV31(registry.definitions);
  return generator.generateDocument({
    openapi: '3.1.0',
    info: {
      title: 'StockRush API',
      version: '1.0.0',
      description:
        'Interactive docs for endpoints with Zod-validated requests. ' +
        'Generated from server/src/validation/*Schemas.js via zod-to-openapi.',
    },
    servers: [{ url: 'http://localhost:3001' }],
  });
};

module.exports = { buildOpenApiDocument };
