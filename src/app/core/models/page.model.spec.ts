import { toPage } from './page.model';

describe('toPage', () => {
  it('normalizes the VIA_DTO page shape', () => {
    const p = toPage({ content: [1], page: { size: 10, number: 0, totalElements: 1, totalPages: 1 } });
    expect(p).toEqual({ content: [1], size: 10, number: 0, totalElements: 1, totalPages: 1 });
  });

  it('normalizes the legacy PageImpl shape', () => {
    const p = toPage({ content: [1, 2], size: 2, number: 3, totalElements: 8, totalPages: 4 });
    expect(p.totalPages).toBe(4);
    expect(p.number).toBe(3);
  });
});
