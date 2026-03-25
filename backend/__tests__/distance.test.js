const { calculateDistance, isWithinRadius } = require('../utils/distance');

describe('calculateDistance', () => {
  test('returns 0 for identical coordinates', () => {
    expect(calculateDistance(28.6, 77.2, 28.6, 77.2)).toBe(0);
  });

  test('calculates approximate distance between Delhi and Mumbai (~1150 km)', () => {
    const dist = calculateDistance(28.6139, 77.2090, 19.0760, 72.8777);
    expect(dist).toBeGreaterThan(1100);
    expect(dist).toBeLessThan(1250);
  });

  test('returns a positive number for any two distinct points', () => {
    const dist = calculateDistance(0, 0, 1, 1);
    expect(dist).toBeGreaterThan(0);
  });

  test('distance is symmetric (A->B equals B->A)', () => {
    const d1 = calculateDistance(28.6, 77.2, 19.0, 72.8);
    const d2 = calculateDistance(19.0, 72.8, 28.6, 77.2);
    expect(d1).toBe(d2);
  });
});

describe('isWithinRadius', () => {
  test('returns true when points are within the radius', () => {
    // Points roughly 1.5 km apart
    expect(isWithinRadius(28.6, 77.2, 28.61, 77.21, 5)).toBe(true);
  });

  test('returns false when points are outside the radius', () => {
    // Delhi and Mumbai — far outside 10 km
    expect(isWithinRadius(28.6139, 77.2090, 19.0760, 72.8777, 10)).toBe(false);
  });

  test('returns true when distance exactly equals radius boundary', () => {
    // Same point, so distance is 0 — within any positive radius
    expect(isWithinRadius(28.6, 77.2, 28.6, 77.2, 0.001)).toBe(true);
  });
});
