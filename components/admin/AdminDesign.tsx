import type { ComponentPropsWithRef, ReactNode } from "react";
import { AlertCircle, Check, LoaderCircle } from "lucide-react";
import styles from "./AdminDesign.module.css";

export type AdminTone = "neutral" | "info" | "positive" | "success" | "pending" | "warning" | "error" | "danger" | "disabled";

export function AdminDesignScope({ children }: { children: ReactNode }) {
  return <div className={styles.workspace} data-admin-design>{children}</div>;
}

export type AdminButtonProps = ComponentPropsWithRef<"button"> & {
  variant?: "primary" | "secondary" | "outline" | "subtle" | "danger";
  busy?: boolean;
  busyLabel?: string;
  icon?: ReactNode;
};

export function AdminButton({
  type = "button", variant = "primary", disabled, busy, busyLabel, icon, children, className, ...props
}: AdminButtonProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      data-variant={variant}
      data-icon-only={children == null}
      className={className ? `${styles.button} ${className}` : styles.button}
    >
      {busy ? <LoaderCircle className={styles.spin} aria-hidden="true" /> : icon && <span aria-hidden="true">{icon}</span>}
      {children != null && <span>{busy ? busyLabel ?? children : children}</span>}
    </button>
  );
}

export function AdminIconButton(props: Omit<AdminButtonProps, "children" | "aria-label"> & {
  icon: ReactNode;
  "aria-label": string;
}) {
  return <AdminButton variant="outline" {...props} />;
}

type FieldControl = {
  id: string;
  className: string;
  required?: boolean;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
};

export function AdminField({ id, label, help, error, required, leading, children }: {
  id: string;
  label: string;
  help?: string;
  error?: string;
  required?: boolean;
  leading?: ReactNode;
  children: (control: FieldControl) => ReactNode;
}) {
  const helpId = help ? `${id}-help` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const control = children({
    id, className: styles.control, required,
    "aria-describedby": [helpId, errorId].filter(Boolean).join(" ") || undefined,
    "aria-invalid": error ? true : undefined,
  });
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}{required && <span data-required aria-hidden="true"> *</span>}</label>
      {leading ? <div className={styles.controlLeading}><span aria-hidden="true">{leading}</span>{control}</div> : control}
      {help && <small id={helpId}>{help}</small>}
      {error && <small id={errorId} data-field-error>{error}</small>}
    </div>
  );
}

export function AdminChoice({ children, type = "checkbox", ...props }: Omit<ComponentPropsWithRef<"input">, "type"> & {
  type?: "checkbox" | "radio";
  children: ReactNode;
}) {
  return <label className={styles.choice}><input {...props} type={type} /><span>{children}</span></label>;
}

export function AdminMetricGroup({ label, children }: { label: string; children: ReactNode }) {
  return <div className={styles.metricGroup} role="group" aria-label={label}>{children}</div>;
}

export function AdminMetricCard({ label, value, icon, detail }: {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  detail?: string;
}) {
  return (
    <dl className={styles.metricCard}>
      <dt>{label}<span className={styles.metricIcon} aria-hidden="true">{icon}</span></dt>
      <dd>{value}{detail && <span>{detail}</span>}</dd>
    </dl>
  );
}

export function AdminSectionNav({ label, variant = "underline", children }: {
  label: string;
  variant?: "underline" | "segmented";
  children: ReactNode;
}) {
  return <nav className={styles.sectionNav} aria-label={label} data-variant={variant}>{children}</nav>;
}

type StepState = "complete" | "pending" | "invalid" | "disabled";

const stepDescription: Record<StepState, string> = {
  complete: "Completado",
  pending: "Pendiente",
  invalid: "Requiere revisión",
  disabled: "No disponible",
};

export function AdminStepper({ label, steps, current }: {
  label: string;
  steps: readonly { id: string; label: string; state: StepState }[];
  current: string;
}) {
  return (
    <div className={styles.stepFrame}>
      <ol aria-label={label} className={styles.stepper} role="list">
        {steps.map((step, index) => (
          <li key={step.id} aria-current={step.id === current ? "step" : undefined} data-state={step.state}>
            <span className={styles.stepIndicator} aria-hidden="true">
              {step.state === "complete" ? <Check size={14} /> : step.state === "invalid" ? <AlertCircle size={14} /> : index + 1}
            </span>
            <span className={styles.stepLabel}>
              <strong>{step.label}</strong>
              <span>{step.id === current && step.state === "pending" ? "En curso" : stepDescription[step.state]}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function AdminProgress({ label, value, max }: { label: string; value?: number; max: number }) {
  return <progress className={styles.progress} aria-label={label} value={value} max={max} />;
}

export function AdminTableFrame({ label, children }: { label: string; children: ReactNode }) {
  return <div className={styles.tableScroll} role="region" aria-label={label} tabIndex={0}>{children}</div>;
}
