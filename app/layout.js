import PwaSetup from "@/components/PwaSetup.js";
import { MENU_SCRIPT } from "@/lib/menu.js";
import "./globals.css";

export const metadata = {
  title: {
    default: "Fucítalo Finance",
    template: "%s · Fucítalo Finance",
  },
  description:
    "Organize seu salário, seus gastos e comece a investir com segurança.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/logo.svg", apple: "/icons/fucitalo-192.png" },
};

export const viewport = {
  themeColor: "#080707",
};

export default function RootLayout({ children }) {
  return (
    // O script do <head> muda um atributo do <html> antes de o React iniciar.
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: MENU_SCRIPT }} />
      </head>
      <body>
        {children}
        <div className="install-slot">
          <PwaSetup />
        </div>
      </body>
    </html>
  );
}
