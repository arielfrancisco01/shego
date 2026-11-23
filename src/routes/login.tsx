import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AuthLayout, Field, FormMessage } from "@/components/marketplace/auth-ui";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";

/** Só aceita caminhos internos, para evitar redireccionamentos para sites externos. */
function safeRedirect(value: unknown): string | undefined {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//")
    ? value
    : undefined;
}

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => {
    const redirect = safeRedirect(search["redirect"]);
    return redirect ? { redirect } : {};
  },
  head: () => ({
    meta: [
      { title: "Entrar — Shego" },
      { name: "description", content: "Entre na sua conta Shego." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { redirect } = Route.useSearch();
  const router = useRouter();
  const { login, status } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (status === "authenticated") router.history.push(redirect ?? "/account");
  }, [status, redirect, router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setErrors({});
    setMessage(undefined);
    try {
      await login({ email, password, remember });
      toast.success("Sessão iniciada.");
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.fieldErrors());
        if (error.status !== 422) setMessage(error.message);
      } else {
        setMessage("Ocorreu um erro inesperado.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="Entrar"
      title="Bem-vindo de volta."
      description="Entre para guardar favoritos, comprar e acompanhar as suas encomendas."
      footer={
        <>
          <Link to="/forgot-password">Esqueci-me da password</Link>
          <span>
            Ainda não tem conta? <Link to="/register">Criar conta</Link>
          </span>
        </>
      }
    >
      <form className="auth-form" onSubmit={submit} noValidate>
        <FormMessage>{message}</FormMessage>
        <Field
          id="login-email"
          label="E-mail"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors["email"]}
        />
        <Field
          id="login-password"
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors["password"]}
        />
        <label className="auth-check">
          <input
            type="checkbox"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
          />
          Manter sessão iniciada
        </label>
        <Button type="submit" className="auth-submit" disabled={submitting}>
          {submitting ? "A entrar…" : "Entrar"}
        </Button>
      </form>
    </AuthLayout>
  );
}
