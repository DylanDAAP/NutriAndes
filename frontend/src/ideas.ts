import { find, type Food, type Entry } from "./api";
import { measures } from "./portions";
export const moments = ["Desayuno", "Almuerzo", "Merienda", "Entre comidas"];
export const preferences = [
  "Menos sodio",
  "Comida blandita",
  "Sin carne ni pescado",
  "Sin lácteos",
  "Variar lo que ya comí",
];
export const pantry: Record<number, string> = {
  2: "Leche",
  4: "Queso fresco",
  8: "Pollo",
  18: "Lentejas",
  19: "Fréjol",
  20: "Papa",
  21: "Yuca",
  22: "Arroz",
  25: "Quinua",
  27: "Mote",
  28: "Pan de sal",
  30: "Brócoli",
  32: "Tomate",
  33: "Zanahoria",
  39: "Sandía",
  42: "Piña",
  44: "Manzana",
};
type Idea = {
  title: string;
  ids: number[];
  times: number[];
  soft: boolean;
  tip: string;
};
import recipes from "./recetas.json";
const ideas: Idea[] = recipes;
export const clean = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
export function interpret(text: string) {
  const s = clean(text);
  const time = [
    /desayun/,
    /almorz|almuerz/,
    /merend|merienda|cenar|cena\b/,
    /refrigerio|entre comidas|picar/,
  ].findIndex((re) => re.test(s));
  const prefs = [
    /menos (sal|sodio)|poca sal|baj[oa] en (sal|sodio)/,
    /bland|suave/,
    /sin carne|vegetarian/,
    /sin (leche|lacteos|queso)/,
    /variar|no repetir/,
  ].flatMap((re, i) => (re.test(s) ? [i] : []));
  const ingredients = Object.entries(pantry)
    .filter(([id, name]) =>
      new RegExp(
        "\\b" +
          (id === "4"
            ? "queso"
            : id === "28"
              ? "pan"
              : id === "19"
                ? "frejol|frijol"
                : clean(name).replace(/s$/, "")) +
          "s?\\b",
      ).test(s),
    )
    .map(([id]) => Number(id));
  return {
    time,
    prefs,
    ingredients: /\b(sin|evitar|no tengo|no quiero|no me gusta)\b/.test(s)
      ? []
      : ingredients,
    medical:
      /alerg|renal|rinon|dialisis|diabet|medicamento|hipertens|presion|tragar|disfagia|intoleran/.test(
        s,
      ),
    request:
      time >= 0 ||
      prefs.length > 0 ||
      /tengo|que (puedo|podria)|recomiend|preparar|cocinar|sugiere|idea para/.test(
        s,
      ),
  };
}
export function matching(
  time: number,
  prefs: number[],
  history: Entry[],
  avoid: number[],
) {
  return ideas.filter(
    (x) =>
      x.times.includes(time) &&
      !x.ids.some((i) => avoid.includes(i)) &&
      (!prefs.includes(1) || x.soft) &&
      (!prefs.includes(2) || !x.ids.includes(8)) &&
      (!prefs.includes(3) || !x.ids.some((i) => i === 2 || i === 4)) &&
      (!prefs.includes(4) || !history.some((h) => x.ids.includes(h.id))),
  );
}
export function combinations(
  time: number,
  prefs: number[],
  history: Entry[],
  gustos: { favoritos: number[]; evitar: number[] },
  have: number[],
) {
  return matching(time, prefs, history, gustos.evitar)
    .map((x) => {
      const missing = x.ids.filter((i) => !have.includes(i));
      const hits = x.ids.length - missing.length;
      const likes = x.ids.filter((i) => gustos.favoritos.includes(i)).length;
      return { ...x, missing, hits, likes };
    })
    .sort(
      (a, b) =>
        Number(!!a.missing.length) - Number(!!b.missing.length) ||
        b.hits - a.hits ||
        b.likes - a.likes ||
        a.missing.length - b.missing.length,
    );
}
export async function suggest(
  time: number,
  prefs: number[],
  have: number[],
  history: Entry[],
  gustos: {
    favoritos: number[];
    evitar: number[];
    opiniones?: { votos: Record<string, boolean> };
  },
  orden: string[] = [],
) {
  const candidates = matching(time, prefs, history, gustos.evitar).filter(
    (x) => !have.length || x.ids.every((i) => have.includes(i)),
  );
  if (!candidates.length) return [];
  const rows = await Promise.all([1, 2, 3, 4].map((p) => find("", "", p)));
  const foods = new Map(rows.flatMap((x) => x.items).map((f) => [f.id, f]));
  const rank = (x: Idea) => {
    const vote = gustos.opiniones?.votos[x.title];
    if (vote !== undefined) return vote ? -100 : 100;
    return orden.length ? orden.indexOf(x.title) : 0;
  };
  return candidates
    .map((x) => {
      const parts = x.ids.map((id) => {
        const f = foods.get(id)!;
        const g = [2, 18, 22, 33, 39, 42].includes(id)
          ? measures(f)[1][1]
          : [32, 44].includes(id)
            ? measures(f)[0][1]
            : f.referencia_g;
        return { f, g };
      });
      if (parts.some((p) => p.f.sodio_mg === null)) return null;
      const total = parts.reduce((a, p) => a + (p.g * p.f.sodio_mg!) / 100, 0);
      const density = (total * 100) / parts.reduce((a, p) => a + p.g, 0);
      return {
        ...x,
        parts,
        total,
        density,
        likes: x.ids.filter((i) => gustos.favoritos.includes(i)),
      };
    })
    .filter((x) => x !== null)
    .sort((a, b) =>
      prefs.includes(0)
        ? a.density - b.density
        : rank(a) - rank(b) || b.likes.length - a.likes.length,
    );
}
export type Result = Awaited<ReturnType<typeof suggest>>[number];
