const { validate, Joi } = require('../middleware/validate');

// Mock Express request/response/next
const mockReq = (data, source = 'body') => ({ [source]: data });
const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};
const mockNext = jest.fn();

describe('validate middleware', () => {
  beforeEach(() => {
    mockNext.mockClear();
  });

  test('calls next() with valid data and strips unknown fields', () => {
    const schema = Joi.object({ name: Joi.string().required() });
    const middleware = validate(schema, 'body');
    const req = mockReq({ name: 'Alice', unknown: 'field' });
    const res = mockRes();

    middleware(req, res, mockNext);

    expect(mockNext).toHaveBeenCalledTimes(1);
    expect(req.body).toEqual({ name: 'Alice' }); // unknown stripped
    expect(res.status).not.toHaveBeenCalled();
  });

  test('returns 400 with details when required field is missing', () => {
    const schema = Joi.object({ name: Joi.string().required() });
    const middleware = validate(schema, 'body');
    const req = mockReq({});
    const res = mockRes();

    middleware(req, res, mockNext);

    expect(mockNext).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: 'Validation failed', details: expect.any(Array) })
    );
  });

  test('validates query parameters when source is "query"', () => {
    const schema = Joi.object({
      lat: Joi.number().min(-90).max(90).required(),
      lng: Joi.number().min(-180).max(180).required(),
    });
    const middleware = validate(schema, 'query');
    const req = mockReq({ lat: '28.6', lng: '77.2' }, 'query');
    const res = mockRes();

    middleware(req, res, mockNext);

    expect(mockNext).toHaveBeenCalledTimes(1);
    // Joi coerces string to number with convert:true
    expect(req.query.lat).toBe(28.6);
    expect(req.query.lng).toBe(77.2);
  });

  test('returns 400 for out-of-range coordinate', () => {
    const schema = Joi.object({
      lat: Joi.number().min(-90).max(90).required(),
      lng: Joi.number().min(-180).max(180).required(),
    });
    const middleware = validate(schema, 'query');
    const req = mockReq({ lat: '999', lng: '77.2' }, 'query');
    const res = mockRes();

    middleware(req, res, mockNext);

    expect(mockNext).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('reports all validation errors (abortEarly:false)', () => {
    const schema = Joi.object({
      lat: Joi.number().required(),
      lng: Joi.number().required(),
    });
    const middleware = validate(schema, 'body');
    const req = mockReq({});
    const res = mockRes();

    middleware(req, res, mockNext);

    const call = res.json.mock.calls[0][0];
    expect(call.details.length).toBeGreaterThanOrEqual(2);
  });
});
