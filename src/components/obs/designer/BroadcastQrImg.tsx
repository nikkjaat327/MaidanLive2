import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface BroadcastQrImgProps {
  url: string;
  sizePx?: number;
  className?: string;
}

export function BroadcastQrImg({ url, sizePx = 96, className = '' }: BroadcastQrImgProps) {
  const [dataUrl, setDataUrl] = useState<string>('');
  const cleanUrl = (url || '').trim() || 'https://maidanlive.com';

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(cleanUrl, {
      width: Math.max(64, Math.min(320, sizePx * 2)),
      margin: 1,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then((res) => {
        if (active) setDataUrl(res);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [cleanUrl, sizePx]);

  if (!dataUrl) {
    return (
      <div
        className={`flex items-center justify-center bg-white text-slate-900 text-[9px] font-bold rounded ${className}`}
      >
        QR
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt="Scan QR"
      className={`bg-white p-0.5 rounded object-contain ${className}`}
    />
  );
}
