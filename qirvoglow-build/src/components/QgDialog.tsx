import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

/**
 * Premium in-app dialog — replaces browser alert() everywhere.
 * Emerald + gold QirvoGlow design, works in light & dark mode.
 */
export interface QgDialogData {
  title: string;
  message: string;
  okLabel: string;
  icon?: string;
  onOk?: () => void;
}

export const QgDialog: React.FC<{ data: QgDialogData | null; onClose: () => void }> = ({ data, onClose }) => {
  useEffect(() => {
    if (!data) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key === 'Enter') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [data, onClose]);

  if (!data) return null;

  const handleOk = () => { onClose(); data.onOk?.(); };

  return createPortal(
    <div className="qg-dialog-backdrop" onClick={onClose} role="presentation">
      <div
        className="qg-dialog-card"
        role="alertdialog"
        aria-modal="true"
        aria-label={data.title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="qg-dialog-ornament" aria-hidden="true">❖&nbsp;&nbsp;☾&nbsp;&nbsp;❖</div>
        <div className="qg-dialog-icon" aria-hidden="true">
          {!data.icon || data.icon === '🔒' || data.icon.startsWith('/') ? (
            <img decoding="async" src={data.icon?.startsWith('/') ? data.icon : '/icons/lock.png'} alt="" />
          ) : data.icon}
        </div>
        <h3 className="qg-dialog-title">{data.title}</h3>
        <p className="qg-dialog-message">{data.message}</p>
        <button type="button" className="qg-dialog-ok" onClick={handleOk} autoFocus>
          {data.okLabel}
        </button>
      </div>
    </div>,
    document.body,
  );
};
