import AuthForm from "@/components/AuthForm.js";

export const metadata = { title: "Entrar" };

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
