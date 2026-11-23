import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { AuthLayout, Field, FormMessage } from "@/components/marketplace/auth-ui";
import { api, ApiError } from "@/lib/api";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Recuperar password — Shego" },
      {
        name: "description",
        content: "Peça um link para redefinir a password da sua conta Shego.",
      },
    ],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(undefined);
    try {
      await api("/auth/forgot-password", { method: "POST", body: { email } });
      setSent(true);
    } catch (e) {
      setError(
        e instanceof ApiError
          ? (e.fieldErrors()["email"] ?? e.message)
          : "Ocorreu um erro inesperado.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="Recuperar password"
      title="Vamos ajudá-lo a entrar."
      description="Indique o e-mail da conta. Se existir, enviamos um link para redefinir a password."
      footer={<Link to="/login">Voltar a entrar</Link>}
    >
      {sent ? (
        <p className="form-success" role="status">
          Se o e-mail existir, enviámos instruções para redefinir a password. Verifique também o
          spam.
        </p>
      ) : (
        <form className="auth-form" onSubmit={submit} noValidate>
          <FormMessage>{error}</FormMessage>
          <Field
            id="forgot-email"
            label="E-mail"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <Button type="submit" className="auth-submit" disabled={submitting}>
            {submitting ? "A enviar…" : "Enviar link"}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
