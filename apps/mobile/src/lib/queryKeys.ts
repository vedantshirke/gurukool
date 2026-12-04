/** TanStack Query keys shared across features. One place, so invalidation after a mutation can't miss a key. */
export const qk = {
  session: ['session'] as const,
  tutor: ['tutor'] as const,
  batches: ['batches'] as const,
};
