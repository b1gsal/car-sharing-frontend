/**
 * Spring Data page. Spring Data 4 may serialize Page either as the legacy PageImpl JSON
 * or as the VIA_DTO shape ({ content, page: {...} }). `toPage` normalizes both.
 */
export interface Page<T> {
  content: T[];
  size: number;
  number: number;
  totalElements: number;
  totalPages: number;
}

export interface PageRequest {
  page?: number;
  size?: number;
  /** e.g. 'dailyFee,asc' */
  sort?: string | string[];
}

type RawPage<T> =
  | { content: T[]; page: { size: number; number: number; totalElements: number; totalPages: number } }
  | { content: T[]; size: number; number: number; totalElements: number; totalPages: number };

export function toPage<T>(raw: RawPage<T>): Page<T> {
  const meta = 'page' in raw ? raw.page : raw;
  return {
    content: raw.content ?? [],
    size: meta.size,
    number: meta.number,
    totalElements: meta.totalElements,
    totalPages: meta.totalPages,
  };
}
