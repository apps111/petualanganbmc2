import React, { useEffect, useState } from 'react';

interface SingleFileHtmlModalProps {
  onClose: () => void;
}

export const SingleFileHtmlModal: React.FC<SingleFileHtmlModalProps> = ({ onClose }) => {
  const [htmlCode, setHtmlCode] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/nusa-karya-bmc-3d.html')
      .then((res) => res.text())
      .then((text) => {
        if (active) {
          setHtmlCode(text);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCopy = async () => {
    if (!htmlCode) return;
    try {
      await navigator.clipboard.writeText(htmlCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback textarea select
      const el = document.getElementById('single-html-textarea') as HTMLTextAreaElement | null;
      if (el) {
        el.select();
        document.execCommand('copy');
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    }
  };

  const handleDownload = () => {
    if (!htmlCode) return;
    const blob = new Blob([htmlCode], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'index.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(8, 20, 32, 0.85)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-html-title"
    >
      <div
        className="w-full max-w-3xl rounded-2xl border border-slate-700 p-6 shadow-2xl flex flex-col max-h-[88vh]"
        style={{ backgroundColor: '#0f2234' }}
      >
        <div className="flex items-start justify-between gap-4 mb-3">
          <div>
            <h2 id="export-html-title" className="text-xl font-bold text-white font-display">
              Ekspor 1 File HTML Mandiri (Siap GitHub Pages)
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Salin seluruh kode di bawah atau unduh sebagai <code className="text-amber-300">index.html</code> untuk langsung di-push ke repositori GitHub tanpa perlu Node.js atau build step.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
          >
            Tutup
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 mb-3">
          <button
            type="button"
            onClick={handleCopy}
            disabled={loading || !htmlCode}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
          >
            {copied ? 'Berhasil Disalin ke Clipboard!' : 'Salin Semua Kode HTML'}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={loading || !htmlCode}
            className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
          >
            Unduh index.html
          </button>
          <a
            href="/nusa-karya-bmc-3d.html"
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs"
          >
            Buka Pratinjau File Tunggal
          </a>
        </div>

        <textarea
          id="single-html-textarea"
          readOnly
          value={loading ? 'Memuat kode 1-file HTML...' : htmlCode}
          aria-label="Kode 1 File HTML Siap GitHub"
          className="w-full flex-1 min-h-[300px] rounded-xl bg-slate-950 border border-slate-700 p-3 text-[11px] font-mono text-slate-200 focus:outline-none"
        />
      </div>
    </div>
  );
};
