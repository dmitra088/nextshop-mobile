export const MAX_SEARCH_LENGTH = 100;

export const searchTerms = (q: string) => q.trim().toLowerCase().split(/\s+/).filter(Boolean);

export const normalizeSearch = (q: string) => q.trim().slice(0, MAX_SEARCH_LENGTH).trim().toLowerCase();

export const matchesTerms = (text: string, terms: readonly string[]) =>
  terms.every((term) => text.includes(term) || text.includes(term.replace(/s$/, "")));
