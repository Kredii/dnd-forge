import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

export type RpgTabItem<T extends string> = {
  id: T;
  label: string;
  icon?: string;
};

export function RpgPanel({
  children,
  className = "",
  innerClassName = "",
}: {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
}) {
  return (
    <section className={`rpg-panel ${className}`}>
      <div className={`rpg-panel-inner ${innerClassName}`}>{children}</div>
    </section>
  );
}

export function RpgPanelTitle({
  icon,
  title,
  subtitle,
  action,
}: {
  icon?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3">
        {icon && <div className="rpg-icon-box">{icon}</div>}

        <div className="min-w-0">
          <h2 className="rpg-heading truncate text-xl">{title}</h2>
          {subtitle && <p className="rpg-subtitle mt-1">{subtitle}</p>}
        </div>
      </div>

      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function RpgCard({
  children,
  className = "",
  strong = false,
}: {
  children: ReactNode;
  className?: string;
  strong?: boolean;
}) {
  return (
    <div className={`${strong ? "rpg-card-strong" : "rpg-card"} ${className}`}>
      {children}
    </div>
  );
}

export function RpgFieldCard({
  label,
  value,
  icon,
  danger = false,
  className = "",
}: {
  label: string;
  value: ReactNode;
  icon?: string;
  danger?: boolean;
  className?: string;
}) {
  return (
    <div
      className={
        danger
          ? `rounded-2xl border border-red-900 bg-red-950/30 px-4 py-3 ${className}`
          : `rpg-card px-4 py-3 ${className}`
      }
    >
      <div className="flex items-center gap-2">
        {icon && <span className="text-base leading-none">{icon}</span>}
        <p className="text-[11px] font-black uppercase tracking-[0.2em] text-zinc-500">
          {label}
        </p>
      </div>

      <div
        className={
          danger
            ? "mt-1 text-base font-black text-red-300"
            : "mt-1 text-base font-black text-white"
        }
      >
        {value}
      </div>
    </div>
  );
}

export function RpgStatRow({
  icon,
  label,
  value,
  helper,
  className = "",
}: {
  icon?: string;
  label: string;
  value: ReactNode;
  helper?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`rpg-stat-row ${className}`}>
      <span className="flex min-w-0 items-center gap-3 font-semibold text-zinc-100">
        {icon && <span className="shrink-0 text-xl leading-none">{icon}</span>}
        <span className="truncate">{label}</span>
      </span>

      <span className="shrink-0 text-right text-lg font-black text-white">
        {value}
        {helper && (
          <span className="ml-2 text-xs font-semibold text-zinc-500">
            {helper}
          </span>
        )}
      </span>
    </div>
  );
}

export function RpgButton({
  children,
  variant = "default",
  className = "",
  disabled,
  type = "button",
  ...props
}: {
  children: ReactNode;
  variant?: "default" | "primary" | "danger";
  className?: string;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  const variantClass =
    variant === "primary"
      ? "rpg-button-primary"
      : variant === "danger"
        ? "rpg-button-danger"
        : "";

  return (
    <button
      type={type}
      disabled={disabled}
      className={`rpg-button ${variantClass} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function RpgBadge({
  children,
  variant = "default",
  className = "",
}: {
  children: ReactNode;
  variant?: "default" | "gold" | "red" | "blue";
  className?: string;
}) {
  const variantClass =
    variant === "gold"
      ? "rpg-badge-gold"
      : variant === "red"
        ? "rpg-badge-red"
        : variant === "blue"
          ? "rpg-badge-blue"
          : "";

  return (
    <span className={`rpg-badge ${variantClass} ${className}`}>
      {children}
    </span>
  );
}

export function RpgTabs<T extends string>({
  tabs,
  activeTab,
  onChange,
}: {
  tabs: readonly RpgTabItem<T>[];
  activeTab: T;
  onChange: (tabId: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2 border-b border-amber-700/20 pb-3">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={
            activeTab === tab.id ? "rpg-tab rpg-tab-active" : "rpg-tab"
          }
        >
          {tab.icon && <span>{tab.icon}</span>}
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export function RpgProgressBar({
  value,
  max,
  className = "",
}: {
  value: number;
  max: number;
  className?: string;
}) {
  const safeMax = Math.max(1, max);
  const percent = Math.min(100, Math.max(0, (value / safeMax) * 100));

  return (
    <div className={`rpg-progress h-4 ${className}`}>
      <div className="rpg-progress-fill" style={{ width: `${percent}%` }} />
    </div>
  );
}

export function RpgSectionHeader({
  kicker,
  title,
  subtitle,
  action,
}: {
  kicker?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 border-b border-amber-700/20 pb-6 sm:flex-row sm:items-start sm:justify-between">
      <div>
        {kicker && <p className="rpg-kicker">{kicker}</p>}
        <h1 className="rpg-heading mt-2 text-4xl">{title}</h1>
        {subtitle && <p className="rpg-subtitle mt-2 max-w-2xl">{subtitle}</p>}
      </div>

      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function RpgFieldLabel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <label
      className={`text-xs font-black uppercase tracking-[0.16em] text-zinc-500 ${className}`}
    >
      {children}
    </label>
  );
}

export function RpgInput({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`rpg-input mt-1 w-full rounded-xl px-3 py-2 outline-none transition ${className}`}
    />
  );
}

export function RpgTextarea({
  className = "",
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`rpg-input mt-1 w-full rounded-xl px-3 py-2 outline-none transition ${className}`}
    />
  );
}

export function RpgSelect({
  className = "",
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={`rpg-input mt-1 w-full rounded-xl px-3 py-2 outline-none transition ${className}`}
    >
      {children}
    </select>
  );
}

export function RpgEmptyState({
  icon,
  title,
  subtitle,
  action,
  children,
  className = "",
}: {
  icon?: string;
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  if (title) {
    return (
      <div
        className={`rounded-[2rem] border border-dashed border-amber-900/45 bg-zinc-950/50 p-10 text-center ${className}`}
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-700/40 bg-amber-500/10 text-3xl">
          {icon ?? "🐉"}
        </div>

        <h2 className="mt-5 text-3xl font-black tracking-tight text-zinc-100">
          {title}
        </h2>

        {subtitle && (
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-zinc-400">
            {subtitle}
          </p>
        )}

        {action && <div className="mt-7 flex justify-center">{action}</div>}
      </div>
    );
  }

  return (
    <p
      className={`rounded-2xl border border-dashed border-amber-900/40 p-4 text-sm text-zinc-500 ${className}`}
    >
      {children}
    </p>
  );
}

export function RpgErrorMessage({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p
      className={`mt-5 rounded-xl border border-red-900/70 bg-red-950/30 px-4 py-3 text-sm text-red-300 ${className}`}
    >
      {children}
    </p>
  );
}