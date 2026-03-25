// Mock the supabase module before importing auth middleware
jest.mock('../utils/supabase', () => ({
  supabase: {},
  supabaseAdmin: {},
  createUserClient: jest.fn().mockReturnValue({}),
  verifyToken: jest.fn(),
}));

const { verifyToken: mockVerifyToken, createUserClient } = require('../utils/supabase');
const { verifyToken: authMiddleware } = require('../middleware/auth');

const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};
const mockNext = jest.fn();

describe('auth middleware (verifyToken)', () => {
  beforeEach(() => {
    mockNext.mockClear();
    mockVerifyToken.mockClear();
    createUserClient.mockClear();
  });

  test('returns 401 when Authorization header is missing', async () => {
    const req = { method: 'GET', headers: {} };
    const res = mockRes();

    await authMiddleware(req, res, mockNext);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Unauthorized - No token provided' });
    expect(mockNext).not.toHaveBeenCalled();
  });

  test('returns 401 when Authorization header does not start with Bearer', async () => {
    const req = { method: 'GET', headers: { authorization: 'Basic abc123' } };
    const res = mockRes();

    await authMiddleware(req, res, mockNext);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(mockNext).not.toHaveBeenCalled();
  });

  test('returns 401 when token is invalid', async () => {
    mockVerifyToken.mockRejectedValue(new Error('Invalid JWT'));
    const req = { method: 'GET', headers: { authorization: 'Bearer invalid-token' } };
    const res = mockRes();

    await authMiddleware(req, res, mockNext);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Unauthorized - Invalid token' });
    expect(mockNext).not.toHaveBeenCalled();
  });

  test('sets req.user and req.supabase and calls next() with valid token', async () => {
    const fakeUser = { id: 'user-123', email: 'test@example.com' };
    mockVerifyToken.mockResolvedValue(fakeUser);
    createUserClient.mockReturnValue({ from: jest.fn() });

    const req = { method: 'GET', headers: { authorization: 'Bearer valid-token' } };
    const res = mockRes();

    await authMiddleware(req, res, mockNext);

    expect(req.user).toEqual({ uid: 'user-123', id: 'user-123', email: 'test@example.com' });
    expect(req.supabase).toBeDefined();
    expect(mockNext).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  test('skips auth and calls next() for OPTIONS requests', async () => {
    const req = { method: 'OPTIONS', headers: {} };
    const res = mockRes();

    await authMiddleware(req, res, mockNext);

    expect(mockNext).toHaveBeenCalledTimes(1);
    expect(mockVerifyToken).not.toHaveBeenCalled();
  });
});
