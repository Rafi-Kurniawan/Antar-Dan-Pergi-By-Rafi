import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, MessageCircle, TriangleAlert, X } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

export const ToastAndWaDrawer: React.FC = () => {
  const toast = useAppStore((s) => s.toast);
  const clearToast = useAppStore((s) => s.clearToast);
  const waDrawerOpen = useAppStore((s) => s.waDrawerOpen);
  const setWaDrawerOpen = useAppStore((s) => s.setWaDrawerOpen);
  const waLogs = useAppStore((s) => s.waLogs);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => clearToast(), 4200);
    return () => window.clearTimeout(t);
  }, [toast, clearToast]);

  return (
    <>
      {/* Live Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.96 }}
            className="no-print fixed top-16 right-4 left-4 sm:left-auto sm:w-96 z-50"
            role="status"
            aria-live="polite"
          >
            <div
              className={`rounded-[18px] p-4 shadow-daun-lg border flex items-start gap-3 ${
                toast.variant === 'warning'
                  ? 'bg-cabai-muda border-cabai/30 text-tanah'
                  : toast.variant === 'info'
                    ? 'bg-kunyit-muda border-kunyit/40 text-tanah'
                    : 'bg-white border-daun/25 text-tanah'
              }`}
            >
              {toast.variant === 'warning' ? (
                <TriangleAlert className="w-5 h-5 text-cabai shrink-0 mt-0.5" />
              ) : toast.variant === 'info' ? (
                <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-daun shrink-0 mt-0.5" />
              )}
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm leading-snug">{toast.title}</p>
                {toast.description && (
                  <p className="text-xs text-tanah-muda mt-0.5 leading-relaxed">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                onClick={clearToast}
                className="p-1 rounded-full hover:bg-black/5"
                aria-label="Tutup notifikasi"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Simulated WhatsApp Gateway Drawer (PRD F-S7) */}
      <AnimatePresence>
        {waDrawerOpen && (
          <div className="no-print fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setWaDrawerOpen(false)}
              className="fixed inset-0 bg-tanah/40 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="relative z-10 w-full max-w-md bg-krem h-full shadow-2xl flex flex-col"
            >
              <div className="bg-daun text-white px-5 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <MessageCircle className="w-6 h-6" />
                  <div>
                    <h2 className="font-extrabold text-base">Log Notifikasi WhatsApp</h2>
                    <p className="text-xs text-white/85">
                      Simulasi real-time gateway WA (PRD F-S7 · &lt; 10 detik)
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setWaDrawerOpen(false)}
                  className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center hover:bg-white/25"
                  aria-label="Tutup log WhatsApp"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {waLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-[18px] bg-white p-3.5 shadow-sm border border-daun/15"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-extrabold text-daun">
                        {log.tujuan}
                      </span>
                      <span className="text-[11px] font-semibold text-tanah-muda bg-krem px-2 py-0.5 rounded-full">
                        {log.waktu} · {log.role}
                      </span>
                    </div>
                    <p className="text-sm text-tanah leading-relaxed">{log.pesan}</p>
                  </div>
                ))}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
