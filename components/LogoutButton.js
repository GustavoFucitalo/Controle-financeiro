"use client";

import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api.js";

export default function LogoutButton() {
  const router = useRouter();

  async function logout() {
    await apiRequest("/api/v1/sessions", { method: "DELETE" }).catch(() => {});
    router.replace("/login");
    router.refresh();
  }

  return (
    <button className="btn ghost small" onClick={logout}>
      Sair
    </button>
  );
}
