import { fmt, mg, type Food } from "./api";
import { Utensils, Coffee } from "lucide-react";
type Measure = [string, number];
const cup = (weight: number, description = ""): Measure[] =>
  [
    ["¼ de taza", weight / 4],
    ["Media taza", weight / 2],
    ["Una taza", weight],
  ].map(([name, g]) => [name + description, Number(g)]);
const spoon = (tsp: number, tbsp = tsp * 3): Measure[] => [
  ["Media cucharadita", tsp / 2],
  ["Una cucharadita", tsp],
  ["Dos cucharaditas", tsp * 2],
  ["Una cucharada", tbsp],
];
// Pesos aproximados específicos de la preparación. Véase docs/medidas.md.
const common: Record<number, Measure[]> = {
  2: cup(244),
  6: spoon(5),
  7: spoon(5, 14),
  18: cup(198, " de lentejas cocidas"),
  22: cup(158, " de arroz cocido"),
  31: cup(70, " de repollo crudo picado"),
  32: [
    ["Medio tomate", 61.5],
    ["Un tomate mediano", 123],
  ],
  33: cup(156, " en rodajas cocidas"),
  39: cup(152, " en cubitos"),
  42: cup(155, " en cubitos"),
  44: [
    ["Media manzana", 69],
    ["Una manzana pequeña", 138],
  ],
  46: spoon(20 / 3),
  53: spoon(14 / 3),
  56: spoon(4.2),
  58: spoon(7),
};
export function measures(f: Food): Measure[] {
  const r = f.referencia_g;
  return (
    common[f.id] ?? [
      ["Media porción", r / 2],
      ["Una porción", r],
      ["Dos porciones", 2 * r],
    ]
  );
}
export function amount(f: Food, g: number) {
  const m = measures(f).find(([, w]) => Math.abs(w - g) < 0.00001);
  return m
    ? m[0] + " (" + fmt(Math.round(g * 100) / 100) + " g)"
    : fmt(g) + " g";
}
export function Portions({
  food,
  g,
  pick,
}: {
  food: Food;
  g: number;
  pick: (g: number, label: string) => void;
}) {
  const Icon = common[food.id]?.[0][0].includes("taza") ? Coffee : Utensils;
  return (
    <>
      <strong>¿Cuánto va a servir?</strong>
      <div className="row">
        {measures(food).map(([label, w]) => (
          <button
            type="button"
            key={label}
            aria-pressed={w === g}
            onClick={() => pick(w, label)}
          >
            <Icon />
            {label}
          </button>
        ))}
      </div>
      <p>
        {[32, 44].includes(food.id)
          ? "El tamaño de cada pieza puede variar."
          : common[food.id]
            ? "Son medidas aproximadas. Use una taza o cuchara de medir, al ras."
            : "Aquí una porción es la cantidad del libro de alimentos"}
        {!common[food.id] &&
          " (" + fmt(food.referencia_g) + " g). Puede cambiarla."}
      </p>
    </>
  );
}
export function equivalent(n: number | null) {
  if (n === null) return "Falta el dato de sodio.";
  if (n === 0) return "El libro indica cero sodio.";
  const spoons = n / 2300;
  if (spoons < 1 / 16) return "Menos de una pizca de sal";
  if (spoons < 0.22)
    return (
      "Aproximadamente " +
      (spoons < 1.5 / 16 ? "una pizca" : Math.round(spoons * 16) + " pizcas") +
      " de sal"
    );
  const quarters = Math.round(spoons * 4);
  const whole = Math.floor(quarters / 4),
    fraction = ["", "¼", "½", "¾"][quarters % 4];
  return (
    "Aproximadamente " +
    (whole || "") +
    fraction +
    " cucharadita" +
    (quarters > 4 ? "s" : "") +
    " de sal"
  );
}
export function Salt({ n }: { n: number | null }) {
  return (
    <div className="salt">
      <strong>{equivalent(n)}</strong>
      {n !== null && n > 0 && (
        <p>
          Es una forma de imaginar el sodio que ya contiene la comida. No
          agregue esa cantidad.
        </p>
      )}
      <span>{n !== null && mg(n)}</span>
    </div>
  );
}
