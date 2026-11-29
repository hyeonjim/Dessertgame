/** 모달 오른쪽 위 X 닫기 버튼. 부모 <dialog>를 닫는다. */
export function ModalCloseButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={(e) => e.currentTarget.closest('dialog')?.close()}
      className="macaron-close"
      aria-label={label}
    >
      <svg viewBox="0 0 24 24" className="macaron-close-icon" aria-hidden="true">
        <path
          d="M6 6l12 12M18 6L6 18"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}
