import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface SideCanvasProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  /** Width tailwind class – defaults to 'max-w-xl' */
  width?: string;
  children: React.ReactNode;
  /** Optional slot rendered as a sticky footer bar inside the canvas */
  footer?: React.ReactNode;
}

export function SideCanvas({
  isOpen,
  onClose,
  title,
  subtitle,
  width = 'max-w-xl',
  children,
  footer,
}: SideCanvasProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  // Prevent body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (typeof window === 'undefined') return null;

  return createPortal(
    <div
      className={`fixed inset-0 z-[60] flex justify-end transition-all duration-300 ${
        isOpen ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
      aria-modal="true"
      role="dialog"
      aria-label={title}
    >
      {/* Backdrop */}
      <div
        className={`absolute inset-0 bg-black/50 backdrop-blur-[2px] transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
      />

      {/* Panel */}
      <div
        ref={panelRef}
        className={`
          relative z-10 flex flex-col h-full w-full ${width}
          bg-card border-l border-border shadow-2xl
          transition-transform duration-300 ease-out
          ${isOpen ? 'translate-x-0' : 'translate-x-full'}
        `}
      >
        {/* Sticky Header */}
        <div className="flex-shrink-0 flex items-start justify-between gap-4 px-6 py-5 border-b border-border bg-card/95 backdrop-blur-sm">
          <div className="min-w-0">
            <h2 className="text-lg font-bold font-outfit tracking-tight text-foreground truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-muted-foreground mt-0.5 truncate">{subtitle}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="flex-shrink-0 rounded-lg p-2 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors mt-0.5"
            aria-label="Close panel"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 scrollbar-thin">
          {children}
        </div>

        {/* Sticky Footer (optional) */}
        {footer && (
          <div className="flex-shrink-0 px-6 py-4 border-t border-border bg-card/95 backdrop-blur-sm">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
