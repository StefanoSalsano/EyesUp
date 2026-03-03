export const removeAttributesNullsHelper = <T extends Record<string, unknown>>(obj: T): Partial<T> => {
  return Object.fromEntries(
    Object.entries(obj).filter(([_, value]) => {
      if (value === null || value === undefined) return false;

      return !(typeof value === 'string' && value.trim() === '');
    }),
  ) as Partial<T>;
};
