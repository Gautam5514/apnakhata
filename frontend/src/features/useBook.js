import { useQuery } from '../db/client';
import { listBooks } from '../db/repos';
import { useSettings } from '../store/settings';

/** All books and the active one (falls back to the oldest). */
export function useBook() {
  const activeId = useSettings((s) => s.activeBookId);
  const { data: books, loading } = useQuery(listBooks, [], []);
  const book = books.find((b) => b.id === activeId) || books[0] || null;
  return { books, book, loading };
}
