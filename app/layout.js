import PwaSetup from "@/components/PwaSetup.js";
import "./globals.css";

export const metadata = {
  title: {
    default: "Controle Financeiro",
    template: "%s · Controle Financeiro",
  },
  description:
    "Organize seu salário, seus gastos e comece a investir com segurança.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/icon-192.png" },
};

export const viewport = {
  themeColor: "#0f766e",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>
        {children}
        <div className="install-slot">
          <PwaSetup />
        </div>
      </body>
    </html>
  );
}
