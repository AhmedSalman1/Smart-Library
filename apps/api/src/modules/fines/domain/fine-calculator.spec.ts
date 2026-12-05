import { describe, expect, it } from 'vitest';
import { calculateFineAmountEgp } from './fine-calculator.js';

describe('calculateFineAmountEgp', () => {
  it('returns 0 when lateDays is 0 or negative', () => {
    expect(calculateFineAmountEgp(0)).toBe(0);
    expect(calculateFineAmountEgp(-1)).toBe(0);
    expect(calculateFineAmountEgp(-15)).toBe(0);
    expect(calculateFineAmountEgp(Number.NaN)).toBe(0);
  });

  it('charges 5 EGP per late day with no grace period', () => {
    expect(calculateFineAmountEgp(1)).toBe(5);
    expect(calculateFineAmountEgp(2)).toBe(10);
    expect(calculateFineAmountEgp(7)).toBe(35);
  });

  it('applies no maximum cap for large late day counts', () => {
    expect(calculateFineAmountEgp(30)).toBe(150);
    expect(calculateFineAmountEgp(365)).toBe(1825);
    expect(calculateFineAmountEgp(1000)).toBe(5000);
  });
});
