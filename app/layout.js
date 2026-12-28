import PwaSetup from "@/components/PwaSetup.js";
import "./globals.css";

export const metadata = {
  title: {
    default: "Fucítalo Finance",
    template: "%s · Fucítalo Finance",
  },
  description:
    "Organize seu salário, seus gastos e comece a investir com segurança.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/logo.svg", apple: "/icons/icon-192.png" },
};

export const viewport = {
  themeColor: "#070a11",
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
