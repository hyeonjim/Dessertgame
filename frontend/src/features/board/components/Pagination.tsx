import { useText } from '@/features/language/messages';
import { withModifier } from '@/shared/utils/className';

/** 한 번에 보여 줄 페이지 번호 수 */
const PAGE_GROUP_SIZE = 5;

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

/** 이전 · 페이지 번호 5개 · 다음 */
export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  const text = useText();
  const firstNumber = page - ((page - 1) % PAGE_GROUP_SIZE);
  const numbers = Array.from(
    { length: Math.min(PAGE_GROUP_SIZE, totalPages - firstNumber + 1) },
    (_, index) => firstNumber + index,
  );

  return (
    <nav aria-label={text.board.pagination} className="board-pagination">
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page === 1}
        aria-label={text.board.previousPage}
        className="board-page-button"
      >
        ‹
      </button>
      {numbers.map((number) => (
        <button
          key={number}
          type="button"
          onClick={() => onPageChange(number)}
          aria-current={number === page ? 'page' : undefined}
          className={withModifier('board-page-button', number === page && 'current')}
        >
          {number}
        </button>
      ))}
      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={page === totalPages}
        aria-label={text.board.nextPage}
        className="board-page-button"
      >
        ›
      </button>
    </nav>
  );
}
