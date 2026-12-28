/** Ícones de linha, 24 × 24. São decorativos: o texto ao lado diz o que é. */
const PATHS = {
  home: "M3 11l9-7 9 7M5 9.5V20h5v-6h4v6h5V9.5",
  swap: "M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4",
  tag: "M4 4h8l8 8-8 8-8-8zM8 8h.01",
  pie: "M12 3v9h9A9 9 0 1 1 12 3zM16 3.9A9 9 0 0 1 20.1 8H16z",
  target: "M12 3a9 9 0 1 0 9 9M12 7.5a4.5 4.5 0 1 0 4.5 4.5M12 12l8-8M17 4v3h3",
  chart: "M4 20V11M9.3 20V5M14.7 20v-6M20 20V8",
  gear: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M5.6 18.4l2.2-2.2M16.2 7.8l2.2-2.2",
  logout: "M10 4H5v16h5M14 8l4 4-4 4M18 12H9",
  panel: "M4 5h16v14H4zM9.5 5v14M16 9.5L13.5 12l2.5 2.5",
  more: "M4 7h16M4 12h16M4 17h16",
  wallet: "M4 7h15v12H4zM4 7l11-3v3M15 13h4",
  down: "M12 4v11M7 10l5 5 5-5M5 20h14",
  up: "M12 16V5M7 10l5-5 5 5M5 20h14",
  card: "M3 6h18v12H3zM3 10h18M7 15h3",
  bell: "M6 17V11a6 6 0 0 1 12 0v6l1.5 1.5h-15zM10 21h4",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  user: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-4 3.5-6 8-6s8 2 8 6",
  trend: "M3 17l6-6 4 4 8-9M15 6h6v6",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3.5 2",
  food: "M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 1.5-4 5-4 9h4",
  car: "M4 16v-4l2-6h12l2 6v4zM4 12h16M6.5 16v3M17.5 16v3",
  heart: "M12 20S4 15 4 9a4 4 0 0 1 8-1.5A4 4 0 0 1 20 9c0 6-8 11-8 11z",
  cap: "M2 9l10-5 10 5-10 5zM6 11.5V16c3 3 9 3 12 0v-4.5",
  bank: "M3 9l9-5 9 5zM5 9v8M10 9v8M14 9v8M19 9v8M3 20h18",
  ticket: "M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v10",
  play: "M3 5h18v13H3zM10 9v5l4.5-2.5zM8 21h8",
  cart: "M2 4h3l3 11h10l3-8H6M9 20h.01M17 20h.01",
  spark: "M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z",
  dots: "M5.5 12h.01M12 12h.01M18.5 12h.01",
  plane: "M21 3L3 10l7 3 3 7zM21 3L10 13",
  shield: "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z",
};

export default function Icon({ name, size = 22 }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={name === "dots" ? 4 : 1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name] ?? PATHS.dots} />
    </svg>
  );
}

const CATEGORY_ICONS = {
  moradia: "home",
  alimentacao: "food",
  transporte: "car",
  saude: "heart",
  educacao: "cap",
  dividas: "bank",
  lazer: "ticket",
  assinaturas: "play",
  compras: "cart",
  cuidados: "spark",
};

export function CategoryIcon({ category }) {
  return (
    <span className="icon-box">
      <Icon name={CATEGORY_ICONS[category] ?? "dots"} size={20} />
    </span>
  );
}

const GOAL_ICONS = {
  reserva: "shield",
  viagem: "plane",
  casa: "home",
  carro: "car",
  estudos: "cap",
  outro: "target",
};

export function GoalIcon({ kind }) {
  return (
    <span className="icon-box blue">
      <Icon name={GOAL_ICONS[kind] ?? "target"} size={20} />
    </span>
  );
}
