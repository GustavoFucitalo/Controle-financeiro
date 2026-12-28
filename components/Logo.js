/** Marca: símbolo, nome e subtítulo. */
export default function Logo() {
  return (
    <span className="brand">
      {/* eslint-disable-next-line @next/next/no-img-element -- SVG pequeno, sem o que otimizar */}
      <img src="/icons/logo.svg" alt="" width="40" height="40" />
      <span className="brand-text">
        <span className="brand-name">
          Fucítalo<span className="brand-dot">.</span>
        </span>
        <span className="brand-sub">Finance</span>
      </span>
    </span>
  );
}
