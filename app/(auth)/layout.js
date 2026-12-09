import { redirect } from "next/navigation";
import { getCurrentUser } from "@/models/authentication.js";

export default async function AuthLayout({ children }) {
  if (await getCurrentUser()) redirect("/painel");
  return <main className="auth-page">{children}</main>;
}
