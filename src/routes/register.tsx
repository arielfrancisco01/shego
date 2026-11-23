import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AuthLayout, Field, FormMessage } from "@/components/marketplace/auth-ui";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Criar conta — Shego" },
      {
        name: "description",
        content: "Crie a sua conta Shego para comprar e acompanhar encomendas.",
      },
    ],
  }),
  component: RegisterPage,
});

function RegisterPage() {
  const router = useRouter();
  const { register, status } = useAuth();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    password_confirmation: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (status === "authenticated" && !submitting) router.history.push("/account");
  }, [status, submitting, router]);

  const set = (field: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setErrors({});
    setMessage(undefined);
    try {
      await register({
        name: form.name,
        email: form.email,
        password: form.password,
        password_confirmation: form.password_confirmation,
        ...(form.phone.trim() ? { phone: form.phone } : {}),
      });
      toast.success("Conta criada. Enviámos um e-mail para confirmar o seu endereço.");
      router.history.push("/account");
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.fieldErrors());
        if (error.status !== 422) setMessage(error.message);
      } else {
        setMessage("Ocorreu um erro inesperado.");
      }
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="Criar conta"
      title="Comece a comprar na Shego."
      description="A conta permite guardar favoritos, comprar e acompanhar as entregas."
      footer={
        <span>
          Já tem conta? <Link to="/login">Entrar</Link>
        </span>
      }
    >
      <form className="auth-form" onSubmit={submit} noValidate>
        <FormMessage>{message}</FormMessage>
        <Field
          id="register-name"
          label="Nome completo"
          autoComplete="name"
          required
          value={form.name}
          onChange={set("name")}
          error={errors["name"]}
        />
        <Field
          id="register-email"
          label="E-mail"
          type="email"
          autoComplete="email"
          required
          value={form.email}
          onChange={set("email")}
          error={errors["email"]}
        />
        <Field
          id="register-phone"
          label="Telefone (opcional)"
          type="tel"
          autoComplete="tel"
          placeholder="9xx xxx xxx"
          value={form.phone}
          onChange={set("phone")}
          error={errors["phone"]}
          hint="Usado para contactos sobre entregas."
        />
        <Field
          id="register-password"
          label="Password"
          type="password"
          autoComplete="new-password"
          required
          value={form.password}
          onChange={set("password")}
          error={errors["password"]}
          hint="Mínimo de 8 caracteres, com letras e números."
        />
        <Field
          id="register-password-confirmation"
          label="Confirmar password"
          type="password"
          autoComplete="new-password"
          required
          value={form.password_confirmation}
          onChange={set("password_confirmation")}
          error={errors["password_confirmation"]}
        />
        <Button type="submit" className="auth-submit" disabled={submitting}>
          {submitting ? "A criar conta…" : "Criar conta"}
        </Button>
      </form>
    </AuthLayout>
  );
}
