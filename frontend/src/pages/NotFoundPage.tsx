import { Link } from "react-router";
import AuthLayout from "@/components/layouts/AuthLayout";

export default function NotFoundPage() {
  return (
    <AuthLayout title="Página não encontrada">
      <Link to="/" className="block text-center font-medium text-brand-600">Voltar ao início</Link>
    </AuthLayout>
  );
}
