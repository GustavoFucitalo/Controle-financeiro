import AuthForm from "@/components/AuthForm.js";

export const metadata = { title: "Criar conta" };

export default function SignupPage() {
  return <AuthForm mode="cadastro" />;
}
