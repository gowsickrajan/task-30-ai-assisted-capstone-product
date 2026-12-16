import { CheckCircle2, AlertTriangle, Info, XCircle, X } from "lucide-react";

const STYLES = {
  success: {
    wrap: "bg-emerald-50 border-emerald-200 text-emerald-900",
    icon: CheckCircle2,
    iconColor: "text-emerald-600",
  },
  error: {
    wrap: "bg-rose-50 border-rose-200 text-rose-900",
    icon: XCircle,
    iconColor: "text-rose-600",
  },
  warning: {
    wrap: "bg-amber-50 border-amber-200 text-amber-900",
    icon: AlertTriangle,
    iconColor: "text-amber-600",
  },
  info: {
    wrap: "bg-indigo-50 border-indigo-200 text-indigo-900",
    icon: Info,
    iconColor: "text-indigo-600",
  },
};

export default function Toast({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div
      aria-live="polite"
      className="no-print fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const cfg = STYLES[toast.type] || STYLES.info;
        const Icon = cfg.icon;
        return (
          <div
            key={toast.id}
            role="status"
            className={`flex items-start gap-3 rounded-xl border p-3.5 shadow-lg transition-all ${cfg.wrap}`}
          >
            <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${cfg.iconColor}`} />
            <p className="text-sm font-medium flex-1 leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-md p-0.5 opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
