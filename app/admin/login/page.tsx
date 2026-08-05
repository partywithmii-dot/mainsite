"use client";

import { useActionState } from "react";
import { login } from "./actions";
import styles from "./login.module.css";

export default function LoginPage() {
  const [error, formAction, pending] = useActionState(login, undefined);

  return (
    <div className={styles.wrap}>
      <form className={styles.card} action={formAction}>
        <h1>Party with Mi — Admin</h1>
        <label>
          E-mail
          <input type="email" name="email" required autoFocus />
        </label>
        <label>
          Senha
          <input type="password" name="password" required />
        </label>
        {error && <p className={styles.error}>{error}</p>}
        <button type="submit" disabled={pending}>
          {pending ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </div>
  );
}
