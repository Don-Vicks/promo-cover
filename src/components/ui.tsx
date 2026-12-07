"use client";

/**
 * Keeper design system: the only place raw styling decisions live.
 * Screens compose these; they shouldn't invent new card, button or field styles.
 */
import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import Link from "next/link";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { Check, ChevronDown, X } from "lucide-react";

export const cn = (...a: Parameters<typeof clsx>) => twMerge(clsx(a));

/* ------------------------------------------------------------------ Brand */

/** Keeper's mark, "the save": the ball (in the text colour) caught by a purple arc. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 96" aria-hidden className={className}>
      <circle cx="48" cy="38" r="16" fill="currentColor" />
      <path d="M18 52 Q48 88 78 52" stroke="#8b5cf6" strokeWidth="10" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2 text-[15px] font-bold tracking-tight", className)}>
      <Mark className="size-6" />
      Keeper
    </Link>
  );
}

/** The forest band at the top of each app screen. */
export function HeroBand({ children, className }: { children: ReactNode; className?: string }) {
  return <header className={cn("hero-band on-hero", className)}>{children}</header>;
}

/* ---------------------------------------------------------------- Buttons */

type ButtonVariant = "primary" | "secondary" | "sand" | "on-hero" | "ghost" | "danger";
type ButtonSize = "md" | "lg" | "sm";

const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const buttonVariants: Record<ButtonVariant, string> = {
  primary: "bg-primary text-on-primary hover:opacity-92",
  secondary: "border border-line bg-transparent text-ink hover:bg-fill/60",
  sand: "bg-sand text-forest hover:bg-[#efe6d3]",
  "on-hero": "border border-hero-line bg-sand/6 text-on-hero hover:bg-sand/12",
  ghost: "text-ink underline-offset-4 hover:underline",
  danger: "bg-danger text-white hover:opacity-92",
};
const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-[13px]",
  md: "h-11 px-5 text-[15px]",
  lg: "h-14 px-6 text-base",
};

export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string) {
  return cn(buttonBase, buttonVariants[variant], buttonSizes[size], className);
}

export function Button({
  variant = "primary",
  size = "md",
  block,
  loading,
  className,
  children,
  ...rest
}: ComponentProps<"button"> & { variant?: ButtonVariant; size?: ButtonSize; block?: boolean; loading?: boolean }) {
  return (
    <button
      type="button"
      {...rest}
      disabled={rest.disabled || loading}
      className={buttonClass(variant, size, cn(block && "w-full", className))}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  block,
  className,
  ...rest
}: ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize; block?: boolean }) {
  return <Link {...rest} className={buttonClass(variant, size, cn(block && "w-full", className))} />;
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent", className)}
    />
  );
}

/* ------------------------------------------------------------------ Cards */

type CardTone = "default" | "forest" | "brand" | "warn" | "danger";
const cardTones: Record<CardTone, string> = {
  default: "border-line bg-card text-ink",
  forest: "hero-band border-transparent",
  brand: "border-brand border-2 bg-card text-ink",
  warn: "border-warn/40 bg-warn-wash text-ink",
  danger: "border-danger/40 bg-danger-wash text-ink",
};

export function Card({
  tone = "default",
  className,
  children,
  ...rest
}: ComponentProps<"section"> & { tone?: CardTone }) {
  return (
    <section {...rest} className={cn("rounded-card border p-5", cardTones[tone], className)}>
      {children}
    </section>
  );
}

/** Small uppercase label above a figure or a section. */
export function Kicker({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("text-[11px] font-bold uppercase tracking-[0.08em] text-muted", className)}>{children}</p>;
}

/** A big money figure with a label and a caption. */
export function Stat({
  label,
  value,
  caption,
  struck,
  size = "lg",
  className,
  onHero,
}: {
  label: ReactNode;
  value: ReactNode;
  caption?: ReactNode;
  struck?: boolean;
  size?: "md" | "lg" | "xl";
  className?: string;
  onHero?: boolean;
}) {
  return (
    <div className={className}>
      <Kicker className={onHero ? "text-on-hero-muted" : undefined}>{label}</Kicker>
      <p
        className={cn(
          "mt-1 font-bold tracking-[-0.03em] tabular-nums",
          size === "xl" ? "text-[44px] leading-none" : size === "lg" ? "text-[34px] leading-tight" : "text-2xl",
          struck && "text-muted line-through decoration-2",
        )}
      >
        {value}
      </p>
      {caption && <p className={cn("mt-1.5 text-[13px] leading-snug", onHero ? "text-on-hero-muted" : "text-muted")}>{caption}</p>}
    </div>
  );
}

/** Covered-amount bar. Purple = covered. */
export function Meter({ value, onHero, className, label }: { value: number; onHero?: boolean; className?: string; label?: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div
      role="progressbar"
      aria-label={label ?? "Covered"}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-2.5 overflow-hidden rounded-full", onHero ? "bg-sand/15" : "bg-fill", className)}
    >
      <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${pct}%` }} />
    </div>
  );
}

/* ----------------------------------------------------------------- Badges */

type BadgeTone = "covered" | "neutral" | "warn" | "danger" | "on-hero" | "live";
const badgeTones: Record<BadgeTone, string> = {
  covered: "bg-brand-wash text-brand-ink",
  neutral: "border border-line text-muted",
  warn: "bg-warn-wash text-warn",
  danger: "bg-danger-wash text-danger",
  "on-hero": "border border-hero-line text-on-hero",
  live: "bg-sand text-forest",
};

export function Badge({ tone = "neutral", children, className }: { tone?: BadgeTone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold", badgeTones[tone], className)}>
      {tone === "covered" && <Check aria-hidden className="size-3.5" strokeWidth={3} />}
      {tone === "live" && <span aria-hidden className="size-1.5 rounded-full bg-brand" />}
      {children}
    </span>
  );
}

/* ---------------------------------------------------------------- Notices */

export function Notice({
  tone = "warn",
  title,
  children,
  className,
  action,
}: {
  tone?: "warn" | "danger" | "info" | "covered";
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
  action?: ReactNode;
}) {
  const tones = {
    warn: "border-warn/35 bg-warn-wash",
    danger: "border-danger/35 bg-danger-wash",
    info: "border-line bg-card",
    covered: "border-brand/40 bg-brand-wash",
  };
  const titleTone = { warn: "text-warn", danger: "text-danger", info: "text-ink", covered: "text-brand-ink" };
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("rounded-2xl border px-4 py-3 text-sm leading-relaxed", tones[tone], className)}>
      {title && <p className={cn("font-semibold", titleTone[tone])}>{title}</p>}
      {children && <div className={cn("text-ink", title && "mt-0.5")}>{children}</div>}
      {action && <div className="mt-2.5">{action}</div>}
    </div>
  );
}

/* ----------------------------------------------------------------- Fields */

export function Field({
  label,
  hint,
  prefix,
  className,
  ...input
}: ComponentProps<"input"> & { label: ReactNode; hint?: ReactNode; prefix?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-[13px] font-medium text-muted">
        {label}
      </label>
      <div className="relative mt-1.5">
        {prefix && <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted">{prefix}</span>}
        <input
          id={id}
          {...input}
          className={cn(
            "h-12 w-full rounded-field border border-line bg-card px-3.5 text-base text-ink tabular-nums placeholder:text-muted/80",
            "focus:border-brand focus:outline-2 focus:outline-offset-1 focus:outline-brand/40",
            prefix && "pl-8",
          )}
        />
      </div>
      {hint && <p className="mt-1.5 text-[12.5px] text-muted">{hint}</p>}
    </div>
  );
}

/** A big tappable option (outcome, mode). Selected = purple ring on a purple wash. */
export function Choice({
  selected,
  onSelect,
  title,
  detail,
  className,
  disabled,
}: {
  selected: boolean;
  onSelect: () => void;
  title: ReactNode;
  detail?: ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        "rounded-2xl border px-4 py-3 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50",
        selected ? "border-2 border-brand bg-brand-wash px-[15px] py-[11px]" : "border-line bg-card hover:border-muted/50",
        className,
      )}
    >
      <span className={cn("block font-semibold", selected && "text-brand-ink")}>{title}</span>
      {detail && <span className={cn("mt-0.5 block text-[13px]", selected ? "text-brand-ink" : "text-muted")}>{detail}</span>}
    </button>
  );
}

/* ------------------------------------------------------------ Disclosure */

export function Details({ summary, children, className, defaultOpen }: { summary: ReactNode; children: ReactNode; className?: string; defaultOpen?: boolean }) {
  return (
    <details className={cn("group", className)} open={defaultOpen}>
      <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[13px] font-medium text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
        <ChevronDown aria-hidden className="size-4 transition group-open:rotate-180" />
        {summary}
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}

/** Label/value rows. */
export function Rows({ rows, className }: { rows: [ReactNode, ReactNode][]; className?: string }) {
  return (
    <dl className={cn("divide-y divide-line text-sm", className)}>
      {rows.map(([k, v], i) => (
        <div key={i} className="flex items-baseline justify-between gap-4 py-2.5">
          <dt className="text-muted">{k}</dt>
          <dd className="text-right font-semibold tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ------------------------------------------------------------------ Steps */

export function Steps({ total, current }: { total: number; current: number }) {
  return (
    <div className="flex gap-1.5" aria-label={`Step ${current} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={cn("h-1 flex-1 rounded-full transition", i < current ? "bg-sand" : "bg-sand/20")} />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------- Tabs */

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: { id: T; label: string; count?: number }[];
  value: T;
  onChange: (t: T) => void;
  className?: string;
}) {
  return (
    <div role="tablist" className={cn("flex gap-1 rounded-full border border-line bg-card p-1", className)}>
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          type="button"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={cn(
            "flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full text-sm font-semibold transition",
            value === t.id ? "bg-primary text-on-primary" : "text-muted hover:text-ink",
          )}
        >
          {t.label}
          {t.count !== undefined && t.count > 0 && (
            <span className={cn("rounded-full px-1.5 text-[11px]", value === t.id ? "bg-on-primary/20" : "bg-fill")}>{t.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ Sheet */

/** Bottom sheet on phones, centred dialog on wider screens. */
let locks = 0;
let saved = "";
function lockScroll() {
  if (locks++ === 0) {
    saved = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
  }
}
function unlockScroll() {
  if (locks > 0 && --locks === 0) document.documentElement.style.overflow = saved;
}

export function Sheet({
  open,
  onClose,
  title,
  children,
  dismissible = true,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  /** False while a transaction is in flight, so the shop can't lose track of it. */
  dismissible?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const dismissRef = useRef(dismissible);
  dismissRef.current = dismissible;

  // Lock page scroll on <html>, not <body>: the wallet adapter's modal saves and
  // restores body overflow, and sharing it could leave the page stuck unscrollable.
  useEffect(() => {
    if (!open) return;
    lockScroll();
    ref.current?.focus();
    return unlockScroll;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      // Escape belongs to the wallet modal while it's open on top of the sheet.
      if (e.key !== "Escape" || !dismissRef.current || document.querySelector(".wallet-adapter-modal")) return;
      closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div className="animate-fade absolute inset-0 bg-[#0b1710]/55 backdrop-blur-[2px]" onClick={() => dismissible && onClose()} />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        className="animate-sheet relative max-h-[92dvh] w-full overflow-y-auto rounded-t-[28px] bg-page px-5 pb-7 pt-3 text-ink shadow-2xl outline-none sm:max-w-md sm:rounded-[28px] sm:pt-5"
      >
        <div aria-hidden className="mx-auto mb-3 h-1 w-10 rounded-full bg-line sm:hidden" />
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold tracking-tight">{title}</h2>
          {dismissible && (
            <button type="button" onClick={onClose} aria-label="Close" className="grid size-9 place-items-center rounded-full text-muted hover:bg-fill">
              <X className="size-5" />
            </button>
          )}
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- Football */

/**
 * A club crest from ESPN, on a sand disc so dark crests (Spurs, Newcastle)
 * stay visible on the forest band. Falls back to the short code.
 */
export function Crest({
  logo,
  name,
  size = 28,
  className,
  fluid,
}: {
  logo?: string | null;
  name: string;
  size?: number;
  className?: string;
  /** Size comes from className (e.g. em units in a headline) instead of `size`. */
  fluid?: boolean;
}) {
  const [broken, setBroken] = useState(false);
  const code = name.replace(/[^A-Za-z ]/g, "").split(" ").map((w) => w[0]).join("").slice(0, 3).toUpperCase() || "?";
  return (
    <span
      aria-hidden
      className={cn("inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-sand", className)}
      style={fluid ? undefined : { width: size, height: size }}
    >
      {logo && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt="" width={size} height={size} loading="lazy" onError={() => setBroken(true)} className="size-[78%] object-contain" />
      ) : (
        <span className="font-bold text-forest" style={{ fontSize: size * 0.32 }}>{code}</span>
      )}
    </span>
  );
}

/** Last five results. Wins stand out; the rest stay quiet. */
export function Form({ form, onHero, className }: { form?: string | null; onHero?: boolean; className?: string }) {
  if (!form) return null;
  return (
    <span className={cn("inline-flex gap-0.5", className)} aria-label={`Form: ${form.split("").join(" ")}`}>
      {form.slice(-5).split("").map((r, i) => (
        <span
          key={i}
          className={cn(
            "grid size-4 place-items-center rounded text-[9.5px] font-extrabold",
            r === "W" ? (onHero ? "bg-sand text-forest" : "bg-primary text-on-primary") : onHero ? "bg-sand/14 text-on-hero-muted" : "bg-fill text-muted",
          )}
        >
          {r}
        </span>
      ))}
    </span>
  );
}

/** Home · draw · away chances as one bar. Neutral tones: purple is kept for "covered". */
export function ChanceBar({ chances, className }: { chances: number[]; className?: string }) {
  const tones = ["bg-primary", "bg-muted/45", "bg-muted/75"];
  return (
    <div className={className}>
      <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full">
        {chances.map((c, i) => (
          <span key={i} className={tones[i] ?? "bg-muted"} style={{ flex: Math.max(c, 1) }} />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[10.5px] tabular-nums text-muted">
        {chances.map((c, i) => (
          <span key={i}>{c}%</span>
        ))}
      </div>
    </div>
  );
}

/** Single-select filter pills (league filter). */
export function Pills<T extends string>({ options, value, onChange }: { options: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            "h-9 shrink-0 rounded-full border px-3.5 text-[13px] font-medium transition",
            value === o.id ? "border-primary bg-primary text-on-primary" : "border-line bg-card text-ink hover:border-muted/50",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* --------------------------------------------------------------- Helpers */

/** A sticky bottom action bar for phone screens. */
export function StickyBar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("sticky bottom-0 z-20 -mx-4 mt-6 bg-gradient-to-t from-page from-70% to-transparent px-4 pb-5 pt-6 sm:static sm:mx-0 sm:bg-none sm:p-0", className)}>
      {children}
    </div>
  );
}

export function ExternalLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={cn("font-medium underline decoration-line underline-offset-4 hover:decoration-ink", className)}>
      {children}
      <span aria-hidden> ↗</span>
    </a>
  );
}

/** Copies text, with a short "Copied" acknowledgement. */
export function useCopy() {
  const [copied, setCopied] = useState(false);
  return {
    copied,
    copy: (text: string) =>
      navigator.clipboard?.writeText(text).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }),
  };
}
