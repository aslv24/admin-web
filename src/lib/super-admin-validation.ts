export function parseNameAndSlug(value: unknown) {
  if (!value || typeof value !== "object") return null;
  const input = value as { name?: unknown; slug?: unknown };
  if (typeof input.name !== "string" || typeof input.slug !== "string") return null;

  const name = input.name.trim();
  const slug = input.slug.trim().toLowerCase();
  if (!name || name.length > 120 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 80) {
    return null;
  }

  return { name, slug };
}

export function isDuplicateKeyError(error: { code?: string }) {
  return error.code === "23505";
}
