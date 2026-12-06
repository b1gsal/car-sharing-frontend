import { addDays, billableDays, daysBetween } from './booking-date';

describe('booking dates', () => {
  it('adds days across month ends', () => expect(addDays('2026-12-30', 3)).toBe('2027-01-02'));

  it('counts days across a DST change without drift', () => expect(daysBetween('2026-03-28', '2026-03-31')).toBe(3));

  it('charges at least one day, like the backend', () => {
    expect(billableDays('2026-12-06', '2026-12-06')).toBe(1);
    expect(billableDays('2026-12-06', '2026-12-07')).toBe(1);
    expect(billableDays('2026-12-06', '2026-12-09')).toBe(3);
  });
});
