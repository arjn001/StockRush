/**
 * Supertest coverage for the /api/v1/groups HTTP surface. Mocks
 * groupService to keep these tests focused on the route + validation
 * + auth + error-rendering layers; service-internal SQL behaviour is
 * exercised by the leaderboard ranking suite (groupLeaderboard.test.js).
 *
 * Author: Nikola Markovic
 */

const request = require('supertest');
const jwt = require('jsonwebtoken');
const { HttpError, ErrorCodes } = require('../src/utils/errors');

jest.mock('../src/config/db');
jest.mock('../src/services/groupService');

const groupService = require('../src/services/groupService');

const USER_ID = '123e4567-e89b-12d3-a456-426614174000';
const GROUP_ID = '11111111-2222-3333-4444-555555555555';
const VALID_TOKEN_HEX = 'a'.repeat(64);

let app;
let bearer;

beforeAll(() => {
  process.env.JWT_SECRET = 'test-secret-key';
  app = require('../src/app');
  const token = jwt.sign(
    { id: USER_ID, email: 'alice@example.com' },
    process.env.JWT_SECRET,
    { expiresIn: '24h' }
  );
  bearer = `Bearer ${token}`;
});

afterEach(() => {
  jest.clearAllMocks();
});

describe('POST /api/v1/groups', () => {
  test('creates a group and returns 201', async () => {
    groupService.createGroup.mockResolvedValueOnce({
      id: GROUP_ID,
      name: 'CS3398 Spring',
      description: null,
      owner_id: USER_ID,
      starting_balance: '10000.00',
      created_at: new Date().toISOString(),
    });

    const response = await request(app)
      .post('/api/v1/groups')
      .set('Authorization', bearer)
      .send({ name: 'CS3398 Spring' });

    expect(response.status).toBe(201);
    expect(response.body.group).toMatchObject({
      id: GROUP_ID,
      name: 'CS3398 Spring',
      owner_id: USER_ID,
    });
    expect(groupService.createGroup).toHaveBeenCalledWith(USER_ID, {
      name: 'CS3398 Spring',
    });
  });

  test('returns 400 when name is too short', async () => {
    const response = await request(app)
      .post('/api/v1/groups')
      .set('Authorization', bearer)
      .send({ name: 'X' });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('VALIDATION_FAILED');
    expect(response.body.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: 'name' })])
    );
    expect(groupService.createGroup).not.toHaveBeenCalled();
  });
});

describe('GET /api/v1/groups', () => {
  test('returns the caller\'s groups', async () => {
    groupService.listMyGroups.mockResolvedValueOnce([
      { id: GROUP_ID, name: 'CS3398 Spring', role: 'owner', member_count: 1 },
    ]);

    const response = await request(app)
      .get('/api/v1/groups')
      .set('Authorization', bearer);

    expect(response.status).toBe(200);
    expect(response.body.groups).toHaveLength(1);
    expect(response.body.groups[0].id).toBe(GROUP_ID);
    expect(groupService.listMyGroups).toHaveBeenCalledWith(USER_ID);
  });
});

describe('POST /api/v1/groups/:id/invitations', () => {
  test('returns 201 with acceptUrl and mailed flag', async () => {
    groupService.inviteToGroup.mockResolvedValueOnce({
      invitationId: 'inv-1',
      acceptUrl: 'http://localhost:5173/groups/invite/' + VALID_TOKEN_HEX,
      mailed: true,
    });

    const response = await request(app)
      .post(`/api/v1/groups/${GROUP_ID}/invitations`)
      .set('Authorization', bearer)
      .send({ email: 'bob@example.com' });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      invitationId: 'inv-1',
      acceptUrl: expect.stringContaining('/groups/invite/'),
      mailed: true,
    });
    // Email is lowercased by the schema's transform — assert the service
    // was called with the normalized form.
    expect(groupService.inviteToGroup).toHaveBeenCalledWith(
      GROUP_ID,
      USER_ID,
      'bob@example.com'
    );
  });

  test('returns 400 when email is malformed', async () => {
    const response = await request(app)
      .post(`/api/v1/groups/${GROUP_ID}/invitations`)
      .set('Authorization', bearer)
      .send({ email: 'not-an-email' });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('VALIDATION_FAILED');
    expect(response.body.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: 'email' })])
    );
    expect(groupService.inviteToGroup).not.toHaveBeenCalled();
  });
});

describe('POST /api/v1/groups/invitations/:token/accept', () => {
  test('returns 200 with groupId on success', async () => {
    groupService.acceptInvitation.mockResolvedValueOnce({ groupId: GROUP_ID });

    const response = await request(app)
      .post(`/api/v1/groups/invitations/${VALID_TOKEN_HEX}/accept`)
      .set('Authorization', bearer);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ groupId: GROUP_ID });
    expect(groupService.acceptInvitation).toHaveBeenCalledWith(
      VALID_TOKEN_HEX,
      USER_ID
    );
  });

  test('renders 410 GONE when the service throws an expired-invite error', async () => {
    groupService.acceptInvitation.mockRejectedValueOnce(
      new HttpError(410, ErrorCodes.GONE, 'Invitation has expired')
    );

    const response = await request(app)
      .post(`/api/v1/groups/invitations/${VALID_TOKEN_HEX}/accept`)
      .set('Authorization', bearer);

    expect(response.status).toBe(410);
    expect(response.body.code).toBe('GONE');
    expect(response.body.error).toBe('Invitation has expired');
  });
});

describe('POST /api/v1/groups/:id/leave', () => {
  test('returns 400 when the caller is the owner', async () => {
    groupService.leaveGroup.mockRejectedValueOnce(
      new HttpError(400, ErrorCodes.FORBIDDEN, 'Owner cannot leave group')
    );

    const response = await request(app)
      .post(`/api/v1/groups/${GROUP_ID}/leave`)
      .set('Authorization', bearer);

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('FORBIDDEN');
    expect(response.body.error).toBe('Owner cannot leave group');
  });

  test('returns 200 when a member leaves', async () => {
    groupService.leaveGroup.mockResolvedValueOnce(undefined);

    const response = await request(app)
      .post(`/api/v1/groups/${GROUP_ID}/leave`)
      .set('Authorization', bearer);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true });
    expect(groupService.leaveGroup).toHaveBeenCalledWith(GROUP_ID, USER_ID);
  });
});
