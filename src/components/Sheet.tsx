import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cx } from './cx';

interface SheetProps {
  title: ReactNode;
  subtitle?: ReactNode;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Modal built on <dialog>: focus trap, Esc and inert background for free.
 * Bottom sheet on phones, centred card from 640px.
 */
export function Sheet({ title, subtitle, closeLabel, onClose, children, footer, size = 'md', className }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    const onCancel = (event: Event) => {
      event.preventDefault();
      onCloseRef.current();
    };
    dialog.addEventListener('cancel', onCancel);
    return () => {
      dialog.removeEventListener('cancel', onCancel);
      if (dialog.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className={cx('sheet', `sheet--${size}`, className)}
      aria-labelledby={titleId}
      onClick={(event) => {
        // A click on the dialog box itself (not its content) is a click on the backdrop.
        if (event.target === ref.current) onCloseRef.current();
      }}
    >
      <div className="sheet__panel">
        <span className="sheet__grabber" aria-hidden="true" />
        <header className="sheet__head">
          <div>
            <h2 id={titleId} className="sheet__title">
              {title}
            </h2>
            {subtitle && <p className="sheet__sub">{subtitle}</p>}
          </div>
          <button type="button" className="icon-btn sheet__close" onClick={() => onCloseRef.current()} aria-label={closeLabel}>
            <X aria-hidden="true" />
          </button>
        </header>
        <div className="sheet__body" tabIndex={0}>{children}</div>
        {footer && <footer className="sheet__foot">{footer}</footer>}
      </div>
    </dialog>
  );
}
