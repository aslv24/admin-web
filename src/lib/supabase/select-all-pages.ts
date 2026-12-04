import "server-only";

const PAGE_SIZE = 500;

export async function selectAllPages<T>(
  fetchPage: (from: number, to: number) => Promise<{
    data: T[] | null;
    error: { message: string } | null;
  }>
): Promise<{ data: T[] | null; error: { message: string } | null }> {
  const rows: T[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const result = await fetchPage(offset, offset + PAGE_SIZE - 1);
    if (result.error) return { data: null, error: result.error };
    const page = result.data ?? [];
    rows.push(...page);
    if (page.length < PAGE_SIZE) return { data: rows, error: null };
  }
}
