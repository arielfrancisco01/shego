import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AuthLayout, Field, FormMessage } from "@/components/marketplace/auth-ui";
import { api, ApiError } from "@/lib/api";

export const Route = createFileRoute("/reset-password")({
  validateSearch: (search: Record<string, unknown>): { token: string; email: string } => ({
    token: typeof search["token"] === "string" ? search["token"] : "",
    email: typeof search["email"] === "string" ? search["email"] : "",
  }),
  head: () => ({
    meta: [
      { title: "Nova password — Shego" },
      { name: "description", content: "Defina uma nova password para a sua conta Shego." },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { token, email } = Route.useSearch();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setErrors({});
    setMessage(undefined);
    try {
      await api("/auth/reset-password", {
        method: "POST",
        body: { token, email, password, password_confirmation: confirmation },
      });
      toast.success("Password redefinida. Já pode entrar.");
      router.history.push("/login");
    } catch (error) {
      if (error instanceof ApiError) {
        const fields = error.fieldErrors();
        setErrors(fields);
        // O erro de token inválido chega no campo "email": mostra-o como mensagem geral.
        setMessage(fields["email"] ?? (error.status === 422 ? undefined : error.message));
      } else {
        setMessage("Ocorreu um erro inesperado.");
      }
      setSubmitting(false);
    }
  }

  if (!token || !email) {
    return (
      <AuthLayout
        eyebrow="Nova password"
        title="Link inválido."
        description="Este link de redefinição está incompleto ou expirou."
      >
        <Link to="/forgot-password">Pedir um novo link</Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      eyebrow="Nova password"
      title="Escolha uma nova password."
      description={`Conta: ${email}`}
    >
      <form className="auth-form" onSubmit={submit} noValidate>
        <FormMessage>{message}</FormMessage>
        <Field
          id="reset-password"
          label="Nova password"
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors["password"]}
          hint="Mínimo de 8 caracteres, com letras e números."
        />
        <Field
          id="reset-password-confirmation"
          label="Confirmar password"
          type="password"
          autoComplete="new-password"
          required
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
        />
        <Button type="submit" className="auth-submit" disabled={submitting}>
          {submitting ? "A guardar…" : "Guardar password"}
        </Button>
      </form>
    </AuthLayout>
  );
}
