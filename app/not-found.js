import Link from "next/link";
import Notice from "@/components/Notice.js";

export const metadata = { title: "Página não encontrada" };

export default function NotFound() {
  return (
    <Notice
      title="Página não encontrada"
      text="O endereço pode ter mudado ou ter sido digitado errado."
    >
      <Link className="btn primary" href="/">
        Ir para o início
      </Link>
    </Notice>
  );
}
