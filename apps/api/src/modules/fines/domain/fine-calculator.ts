import { FINE_PER_DAY_EGP } from '@mini-library/shared/common';

export function calculateFineAmountEgp(lateDays: number): number {
  if (!Number.isFinite(lateDays) || lateDays <= 0) {
    return 0;
  }

  return lateDays * FINE_PER_DAY_EGP;
}
