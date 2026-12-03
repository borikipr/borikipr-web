"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useId, useState, type FormHTMLAttributes } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole, UserRound } from "lucide-react";
import type { LoginState } from "./actions";
import { loginAdmin } from "./actions";
import styles from "./login.module.css";

const initialState: LoginState = { error: "" };

type LoginFormViewProps = {
  action: FormHTMLAttributes<HTMLFormElement>["action"];
  pending: boolean;
  state: LoginState;
};

export function LoginFormView({ action, pending, state }: LoginFormViewProps) {
  const [showPassword, setShowPassword] = useState(false);
  const passwordId = useId();

  return (
    <main className={styles.stage} data-admin-login>
      <div className={styles.ambient} aria-hidden="true">
        <span className={`${styles.glow} ${styles.glowTop}`} />
        <span className={`${styles.glow} ${styles.glowBottom}`} />
        <span className={styles.goldAccent} />
      </div>

      <div className={styles.content}>
        <section className={styles.card} aria-labelledby="admin-login-title">
          <div className={styles.cardHighlight} aria-hidden="true" />

          <div className={styles.brand}>
            <Image
              src="/logo-erickson-light.png"
              alt="Erickson Real Estate"
              width={236}
              height={236}
              priority
              className={styles.logo}
            />
          </div>

          <div className={styles.intro}>
            <p className={styles.eyebrow}><span aria-hidden="true" /> Acceso privado</p>
            <h1 id="admin-login-title">Bienvenido</h1>
            <p className={styles.description}>Ingresa con tus credenciales para administrar Borikí.</p>
          </div>

          <form action={action} className={styles.form}>
            <div className={styles.field}>
              <label htmlFor="username">Usuario</label>
              <div className={styles.inputShell}>
                <UserRound className={styles.fieldIcon} size={19} aria-hidden="true" />
                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  placeholder="Tu usuario"
                  required
                />
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor={passwordId}>Contraseña</label>
              <div className={styles.inputShell}>
                <LockKeyhole className={styles.fieldIcon} size={19} aria-hidden="true" />
                <input
                  id={passwordId}
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Tu contraseña"
                  required
                />
                <button
                  type="button"
                  className={styles.visibilityButton}
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  aria-controls={passwordId}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
                </button>
              </div>
            </div>

            {state.error && (
              <p className={styles.error} role="alert" aria-live="assertive">
                <span className={styles.errorMark} aria-hidden="true">!</span>
                <span>{state.error}</span>
              </p>
            )}

            <button type="submit" className={styles.submit} disabled={pending} aria-busy={pending}>
              {pending ? (
                <>
                  <span className={styles.spinner} aria-hidden="true" />
                  <span>Entrando...</span>
                </>
              ) : (
                <>
                  <span>Entrar al panel</span>
                  <ArrowRight size={19} aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <div className={styles.recovery}>
            <Link href="/admin/forgot-password">¿Olvidaste tu contraseña?</Link>
          </div>
        </section>

        <p className={styles.brandCaption}>ERICKSON REAL ESTATE <span aria-hidden="true">·</span> PUERTO RICO</p>
      </div>
    </main>
  );
}

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAdmin, initialState);
  return <LoginFormView action={formAction} pending={pending} state={state} />;
}
