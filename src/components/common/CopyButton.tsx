import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CopyButtonProps {
  value: string;
  label?: string;
  copiedLabel?: string;
  size?: 'xs' | 'sm';
  className?: string;
  showText?: boolean;
}

export function CopyButton({
  value,
  label = 'Copy',
  copiedLabel = 'Copied',
  size = 'xs',
  className = '',
  showText = false,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = useCallback(
    async (e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      const text = value.trim();
      if (!text) return;

      let success = false;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
          success = true;
        }
      } catch {
        success = false;
      }

      if (!success) {
        try {
          const area = document.createElement('textarea');
          area.value = text;
          area.setAttribute('readonly', 'true');
          area.style.position = 'fixed';
          area.style.opacity = '0';
          document.body.appendChild(area);
          area.select();
          success = document.execCommand('copy');
          document.body.removeChild(area);
        } catch {
          success = false;
        }
      }

      if (success) {
        setCopied(true);
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
        }
        timerRef.current = window.setTimeout(() => {
          setCopied(false);
          timerRef.current = null;
        }, 1800);
      }
    },
    [value]
  );

  const iconCls = size === 'sm' ? 'w-3.5 h-3.5' : 'w-3 h-3';
  const baseCls =
    size === 'sm'
      ? 'h-7 px-2 text-xs gap-1'
      : 'h-6 px-1.5 text-[11px] gap-1';

  return (
    <button
      type="button"
      onClick={(e) => void handleCopy(e)}
      aria-label={copied ? copiedLabel : label}
      title={copied ? copiedLabel : label}
      className={`inline-flex items-center justify-center rounded-md border font-medium transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00]/40 ${
        copied
          ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
          : 'border-slate-200 bg-white text-slate-500 hover:text-slate-900 hover:border-slate-300 hover:bg-slate-50'
      } ${baseCls} ${className}`}
    >
      {copied ? (
        <Check className={`${iconCls} text-emerald-600 shrink-0`} />
      ) : (
        <Copy className={`${iconCls} shrink-0`} />
      )}
      {showText && <span>{copied ? copiedLabel : label}</span>}
    </button>
  );
}
