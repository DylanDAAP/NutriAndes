export type Food = {
  id: number;
  nombre: string;
  categoria: string;
  referencia_g: number;
  pagina: number;
  sodio_mg: number | null;
  fuente: string;
};
export type Entry = { id: number; gramos: number };
export type Row = { alimento: Food; gramos: number; sodio_mg: number | null };
export type Comparison = {
  motivo: string;
  original: { nutrientes: { sodio_mg: number | null } };
  alternativas: { alimento: Food; sodio_mg: number; diferencia_mg: number }[];
};
export type List = { items: Food[]; total: number; categorias: string[] };
// En la versión publicada (VITE_PERFIL_NAVEGADOR=1) el perfil se guarda en el
// navegador de cada persona en lugar del servidor, que es compartido.
const browserProfile = import.meta.env.VITE_PERFIL_NAVEGADOR === "1";
const profileKey = "nutriandes-perfil";
export async function api<T>(
  url: string,
  data?: unknown,
  method = data ? "POST" : "GET",
): Promise<T> {
  if (browserProfile && url === "perfil") {
    try {
      if (method === "GET")
        return JSON.parse(localStorage.getItem(profileKey) ?? "null") as T;
      if (method === "DELETE") {
        localStorage.removeItem(profileKey);
        return { borrado: true } as T;
      }
      localStorage.setItem(profileKey, JSON.stringify(data));
      return data as T;
    } catch {
      throw Error("No se pudo usar el almacenamiento de este navegador.");
    }
  }
  const res = await fetch("/api/" + url, {
    method,
    headers: { "Content-Type": "application/json", "X-Local": "1" },
    body: JSON.stringify(data),
  });
  if (!res.ok)
    throw Error(
      (await res.json().catch(() => null))?.detail ||
        "No se pudo consultar el servidor local.",
    );
  return res.json();
}
export const fmt = (n: number) =>
  n.toLocaleString("es-EC", { maximumFractionDigits: 4 });
export const mg = (n: number | null) =>
  n === null
    ? "Sin dato de sodio"
    : (n > 0 && n < 0.0001
        ? "Menos de 0,0001"
        : n > 0 && n < 1
          ? "Menos de 1"
          : fmt(Math.round(n))) + " mg de sodio";
export const grams = (s: string) =>
  /^\d+(?:[.,]\d+)?$/.test(s.trim()) ? Number(s.replace(",", ".")) : 0;
export const valid = (s: string) => grams(s) > 0 && grams(s) <= 1000000;
export const find = (q: string, c = "", p = 1) =>
  api<List>(
    "alimentos?" + new URLSearchParams({ q, categoria: c, page: String(p) }),
  );
export const compare = (f: Food, g: number) =>
  api<Comparison>("alimentos/" + f.id + "/alternativas", { gramos: g });
export const reason =
  "Las recetas caseras pueden variar. La comparación solo considera el sodio entre alimentos similares.";
