import Logo from "./Logo.js";

/** Página com um só recado, como "página não encontrada". */
export default function Notice({ title, text, children }) {
  return (
    <main className="auth-page">
      <section className="card auth-card center">
        <Logo />
        <h1>{title}</h1>
        <p className="muted">{text}</p>
        {children}
      </section>
    </main>
  );
}
