// Estático: o redirecionamento de quem já está logado é feito em proxy.js.
export default function AuthLayout({ children }) {
  return <main className="auth-page">{children}</main>;
}
