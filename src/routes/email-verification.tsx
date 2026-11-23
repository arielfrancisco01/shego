import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { AuthLayout } from "@/components/marketplace/auth-ui";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/email-verification")({
  validateSearch: (search: Record<string, unknown>): { status: "verified" | "invalid" } => ({
    status: search["status"] === "verified" ? "verified" : "invalid",
  }),
  head: () => ({
    meta: [
      { title: "Verificação de e-mail — Shego" },
      { name: "description", content: "Resultado da verificação do seu e-mail na Shego." },
    ],
  }),
  component: EmailVerificationPage,
});

function EmailVerificationPage() {
  const { status } = Route.useSearch();
  const auth = useAuth();
  const verified = status === "verified";

  return (
    <AuthLayout
      eyebrow="Verificação de e-mail"
      title={verified ? "E-mail confirmado." : "Link inválido ou expirado."}
      description={
        verified
          ? "Obrigado. O seu endereço está confirmado e a conta está pronta."
          : "Não foi possível confirmar o e-mail com este link. Peça um novo na sua conta."
      }
    >
      <Button asChild className="auth-submit">
        {auth.status === "authenticated" ? (
          <Link to="/account">Ir para a minha conta</Link>
        ) : (
          <Link to="/login" search={{}}>
            Entrar
          </Link>
        )}
      </Button>
    </AuthLayout>
  );
}
