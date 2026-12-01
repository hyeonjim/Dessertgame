import { useRef, useState } from 'react';

import cakeIcon from '@/assets/icons/cake.webp';

import { useText } from '@/features/language/messages';
import { Icon } from '@/shared/components/Icon';
import { useCloseOnOutside } from '@/shared/hooks/useCloseOnOutside';
import { withModifier } from '@/shared/utils/className';

import { PATCH_NOTES } from '../notes';

/** 목록 한 페이지에 보여 줄 글 수 */
const NOTES_PER_PAGE = 5;
const PAGE_COUNT = Math.ceil(PATCH_NOTES.length / NOTES_PER_PAGE);

/**
 * 로비 게임 방법 창 위의 패치노트 버튼과, 버튼 아래에 뜨는 창.
 * 열 때마다 가장 최근 글을 보여 주고, #번호 양옆 화살표로 이전·다음 글로 넘긴다.
 * 목록 버튼을 누르면 한 페이지에 5개씩 글 목록을 보여 준다. 바깥을 누르거나 Esc를 누르면 닫힌다.
 */
export function PatchNotes() {
  const text = useText();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'note' | 'list'>('note');
  /** 보고 있는 글 (0 = 최신) */
  const [noteIndex, setNoteIndex] = useState(0);
  /** 목록 페이지 (0부터) */
  const [page, setPage] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  useCloseOnOutside(open, setOpen, rootRef);

  const note = PATCH_NOTES[noteIndex];
  if (!note) return null;

  const toggleOpen = () => {
    if (open) {
      setOpen(false);
      return;
    }
    // 열 때마다 가장 최근 글부터 보여 준다
    setNoteIndex(0);
    setView('note');
    setOpen(true);
  };

  const toggleList = () => {
    if (view === 'list') {
      setView('note');
      return;
    }
    // 지금 보던 글이 있는 페이지를 연다
    setPage(Math.floor(noteIndex / NOTES_PER_PAGE));
    setView('list');
  };

  const openNote = (index: number) => {
    setNoteIndex(index);
    setView('note');
  };

  const pageStart = page * NOTES_PER_PAGE;
  const pageNotes = PATCH_NOTES.slice(pageStart, pageStart + NOTES_PER_PAGE);

  return (
    <div ref={rootRef} className="patch-notes">
      <button
        type="button"
        onClick={toggleOpen}
        aria-expanded={open}
        className="patch-notes-button"
      >
        <img src={cakeIcon} alt="" className="patch-notes-button-icon" />
        <span className="patch-notes-button-text">{text.patchNotes.title}</span>
      </button>

      {open && (
        <div role="dialog" aria-label={text.patchNotes.title} className="patch-notes-panel">
          <div className="patch-notes-head">
            <button
              type="button"
              onClick={toggleList}
              aria-pressed={view === 'list'}
              aria-label={text.patchNotes.list}
              title={text.patchNotes.list}
              className="patch-notes-icon-button"
            >
              <ListIcon />
            </button>

            {view === 'note' ? (
              <div className="patch-notes-nav">
                <ArrowButton
                  direction="left"
                  label={text.patchNotes.older}
                  disabled={noteIndex >= PATCH_NOTES.length - 1}
                  onClick={() => setNoteIndex(noteIndex + 1)}
                />
                <h3 className="patch-notes-number">#{note.no}</h3>
                <ArrowButton
                  direction="right"
                  label={text.patchNotes.newer}
                  disabled={noteIndex <= 0}
                  onClick={() => setNoteIndex(noteIndex - 1)}
                />
              </div>
            ) : (
              <h3 className="patch-notes-head-label">{text.patchNotes.list}</h3>
            )}

            {/* 가운데 내용이 정확히 가운데 오도록 목록 버튼과 같은 폭을 비워 둔다 */}
            <span className="patch-notes-icon-spacer" aria-hidden />
          </div>

          {view === 'note' ? (
            <div className="patch-notes-body">
              <ul className="patch-notes-lines">
                {note.lines.map((line) => (
                  <li key={line} className="patch-notes-line">
                    <StarIcon className="patch-notes-line-icon" />
                    {line}
                  </li>
                ))}
              </ul>
              <time dateTime={note.date} className="patch-notes-date">
                {note.date}
              </time>
            </div>
          ) : (
            <div className="patch-notes-body patch-notes-body--list">
              <ol className="patch-notes-list">
                {pageNotes.map((item, offset) => {
                  const index = pageStart + offset;
                  return (
                    <li key={item.no}>
                      <button
                        type="button"
                        onClick={() => openNote(index)}
                        className={withModifier(
                          'patch-notes-list-item',
                          index === noteIndex && 'current',
                        )}
                      >
                        <span className="patch-notes-list-number">#{item.no}</span>
                        <time dateTime={item.date} className="patch-notes-list-date">
                          {item.date}
                        </time>
                      </button>
                    </li>
                  );
                })}
              </ol>
              {PAGE_COUNT > 1 && (
                <div className="patch-notes-pages">
                  <ArrowButton
                    direction="left"
                    label={text.patchNotes.prevPage}
                    disabled={page <= 0}
                    onClick={() => setPage(page - 1)}
                  />
                  <div className="patch-notes-page-dots">
                    {Array.from({ length: PAGE_COUNT }, (_, pageIndex) => (
                      <button
                        key={pageIndex}
                        type="button"
                        onClick={() => setPage(pageIndex)}
                        aria-label={text.patchNotes.page(pageIndex + 1)}
                        aria-current={pageIndex === page ? 'page' : undefined}
                        className={withModifier(
                          'patch-notes-page',
                          pageIndex === page && 'current',
                        )}
                      >
                        {pageIndex + 1}
                      </button>
                    ))}
                  </div>
                  <ArrowButton
                    direction="right"
                    label={text.patchNotes.nextPage}
                    disabled={page >= PAGE_COUNT - 1}
                    onClick={() => setPage(page + 1)}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface ArrowButtonProps {
  direction: 'left' | 'right';
  label: string;
  disabled: boolean;
  onClick: () => void;
}

/** 얇은 선 동그라미 안의 꺾쇠 화살표 */
function ArrowButton({ direction, label, disabled, onClick }: ArrowButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="patch-notes-arrow"
    >
      <Icon className="patch-notes-arrow-icon">
        <path d={direction === 'left' ? 'm14 7-5 5 5 5' : 'm10 7 5 5-5 5'} strokeWidth="2" />
      </Icon>
    </button>
  );
}

function StarIcon({ className }: { className: string }) {
  return (
    <Icon className={className}>
      <path
        d="m12 3.8 2.4 5 5.4.7-4 3.8 1 5.4L12 16.1l-4.8 2.6 1-5.4-4-3.8 5.4-.7z"
        strokeWidth="1.8"
      />
    </Icon>
  );
}

function ListIcon() {
  return (
    <Icon className="patch-notes-icon">
      <path d="M9.5 7h10M9.5 12h10M9.5 17h10" strokeWidth="2" />
      <circle cx="5" cy="7" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="5" cy="12" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="5" cy="17" r="1.1" fill="currentColor" stroke="none" />
    </Icon>
  );
}
