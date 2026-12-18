import { Portions, Salt, amount, equivalent } from "./portions";
import React, { useState, useEffect } from "react";
import {
  api,
  compare,
  fmt,
  mg,
  valid,
  grams,
  find,
  reason,
  type Food,
  type List,
  type Entry,
  type Comparison,
  type Row,
} from "./api";
import {
  Search,
  ArrowRight,
  Trash2,
  Plus,
  Scale,
  Utensils,
  Milk,
  Beef,
  Fish,
  Apple,
  Wheat,
  Carrot,
  Soup,
  Coffee,
} from "lucide-react";
export function Picture({ f }: { f: Food }) {
  const Icon =
    [Milk, Beef, Fish, Apple, Wheat, Carrot, Coffee, Soup][
      [
        "Huevos",
        "Cárnicos",
        "Pescados",
        "Frutas",
        "Legumbres",
        "Verduras",
        "Bebidas",
      ].findIndex((x) => f.categoria.startsWith(x))
    ] || Utensils;
  return (
    <span className="pic">
      <Icon size={32} />
    </span>
  );
}
export function useQuery<T>(fn: () => Promise<T>, key: string) {
  const [data, set] = useState<T>(),
    [error, fail] = useState("");
  useEffect(() => {
    let live = true;
    set(undefined);
    fail("");
    fn()
      .then((v) => live && set(v))
      .catch(
        () => live && fail("No pude abrir la lista. Vuelva a intentarlo."),
      );
    return () => {
      live = false;
    };
  }, [key]);
  return { data, loading: <p role="status">{error || "Consultando…"}</p> };
}
type Select = (f: Food, g?: number) => void;
export function Catalog({
  mode,
  choose,
  state,
  change,
}: {
  mode: string;
  choose: Select;
  state: [string, string, number];
  change: (s: [string, string, number]) => void;
}) {
  const [q, c, p] = state;
  const { data, loading } = useQuery<List>(
    () => find(q, c, p),
    JSON.stringify(state),
  );
  const cats = React.useRef<string[]>([]);
  if (data) cats.current = data.categorias;
  function page(n: number) {
    change([q, c, n]);
    window.scrollTo(0, 0);
  }
  return (
    <>
      <h1>{mode}</h1>
      <p>Paso 1 de 2 · Elija un alimento.</p>
      <div className="grid md:grid-cols-2 gap-4">
        <label>
          Nombre del alimento
          <input
            type="search"
            maxLength={120}
            placeholder="Por ejemplo, queso"
            value={q}
            onChange={(e) => change([e.target.value, c, 1])}
          />
        </label>
        <label>
          Categoría
          <select value={c} onChange={(e) => change([q, e.target.value, 1])}>
            <option value="">Todas las categorías</option>
            {cats.current.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
      </div>
      {!data ? (
        loading
      ) : (
        <>
          <p role="status">
            {data.total
              ? data.total + " resultados · Sodio por 100 g"
              : "Sin coincidencias. Pruebe otra palabra o categoría."}
          </p>
          <div className="cards">
            {data.items.map((f) => (
              <button className="card" key={f.id} onClick={() => choose(f)}>
                <Picture f={f} />
                <strong>{f.nombre}</strong>
                <span>{mg(f.sodio_mg)} por 100 g</span>
                <small>
                  {f.fuente} · pág. {f.pagina}
                </small>
                <span className="link">
                  Elegir <ArrowRight />
                </span>
              </button>
            ))}
          </div>
          {data.total > 12 && (
            <div className="row">
              <button disabled={p === 1} onClick={() => page(p - 1)}>
                Anterior
              </button>
              Página {p} de {Math.ceil(data.total / 12)}
              <button
                disabled={12 * p >= data.total}
                onClick={() => page(p + 1)}
              >
                Siguiente
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}
export function Options({
  result,
  g,
  choose,
}: {
  result: Comparison;
  g: number;
  choose: Select;
}) {
  return (
    <>
      <p>
        {result.alternativas.length
          ? "Estas opciones tienen menos sodio para el mismo peso."
          : result.motivo.includes("tipo de alimento") ||
              result.motivo.includes("excluye")
            ? "No hacemos cambios para este tipo de alimento."
            : result.original.nutrientes.sodio_mg === null
              ? "Falta el dato de sodio para comparar."
              : "No encontré algo parecido con menos sodio."}
      </p>
      <div className="cards">
        {result.alternativas.map((a) => (
          <button
            className="card"
            key={a.alimento.id}
            onClick={() => choose(a.alimento, g)}
          >
            <Picture f={a.alimento} />
            <strong>{a.alimento.nombre}</strong>
            {equivalent(a.sodio_mg)}
            <span>
              {mg(a.sodio_mg)} en {fmt(g)} g
            </span>
            <b>{fmt(a.diferencia_mg)} mg menos</b>
            <span className="link">
              Ver ficha <ArrowRight />
            </span>
          </button>
        ))}
      </div>
      <p>{reason}</p>
    </>
  );
}
const names: Record<string, string> = {
  energia: "Energía",
  proteina: "Proteína",
  saturadas: "Grasas saturadas",
};
export function Detail({
  f,
  initial,
  comparing,
  choose,
  add,
  toggle,
}: {
  f: Food;
  initial: number;
  comparing: boolean;
  choose: Select;
  add: (x: Entry) => void;
  toggle: Select;
}) {
  const [s, set] = useState(String(initial)),
    g = grams(s);
  const { data, loading } = useQuery(
    async () =>
      valid(s)
        ? comparing
          ? await compare(f, g)
          : await api<{ nutrientes: Record<string, number | null> }>(
              "alimentos/" + f.id + "/porcion",
              { gramos: g },
            )
        : null,
    [s, f.id, comparing].join("|"),
  );
  const n =
    data && ("original" in data ? data.original.nutrientes : data.nutrientes);
  return (
    <>
      <p>
        Paso 2 de 2 · {comparing ? "Comparar alimentos" : "Calcular mi porción"}
      </p>
      <h1>{f.nombre}</h1>
      <p>
        {f.categoria} · {f.fuente}, página {f.pagina}
      </p>
      <div className="panel">
        <Portions food={f} g={g} pick={(w) => set(String(w))} />
        <details>
          <summary>Elegir otro peso en gramos</summary>
          <label>
            Cantidad en gramos
            <input
              inputMode="decimal"
              value={s}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <div className="row">
            <button onClick={() => set(String(f.referencia_g))}>
              Porción del libro ({fmt(f.referencia_g)} g)
            </button>
            <button onClick={() => set("100")}>100 g</button>
          </div>
        </details>
        {!valid(s) ? (
          <p role="alert">
            Escriba una cantidad mayor que 0 y hasta 1 000 000 g.
          </p>
        ) : n && data ? (
          <>
            <div role="status">
              <h2>{amount(f, g)}</h2>
              <Salt n={n.sodio_mg} />
            </div>
            {"original" in data ? (
              <Options result={data} g={g} choose={choose} />
            ) : (
              <>
                <p>Su receta casera puede variar.</p>
                <details>
                  <summary>Ver qué más contiene</summary>
                  <dl className="grid sm:grid-cols-2 gap-x-8">
                    {Object.entries(n)
                      .filter(([k]) => k !== "sodio_mg")
                      .map(([k, v]) => {
                        let [name, u] = k.split("_");
                        return (
                          <div
                            key={k}
                            className="flex flex-wrap justify-between border-b py-2 gap-2"
                          >
                            <dt className="capitalize">
                              {names[name] || name}
                            </dt>
                            <dd>
                              {v === null ? "Sin dato" : fmt(v) + " " + u}
                            </dd>
                          </div>
                        );
                      })}
                  </dl>
                </details>
              </>
            )}
            <div className="row">
              <button
                className="primary"
                onClick={() => add({ id: f.id, gramos: g })}
              >
                <Plus />
                Agregar a mis comidas
              </button>
              <button onClick={() => toggle(f, g)}>
                <Scale />
                {comparing ? "Ver qué contiene" : "Comparar alimentos"}
              </button>
            </div>
          </>
        ) : (
          loading
        )}
      </div>
    </>
  );
}
export function Meals({
  ideas,
  entries,
  saved,
  save,
  clear,
  remove,
  choose,
  start,
}: {
  ideas: () => void;
  entries: Entry[];
  saved: boolean;
  save: () => void;
  clear: () => void;
  remove: (i: number) => void;
  choose: Select;
  start: () => void;
}) {
  const { data, loading } = useQuery(
    () =>
      api<{ items: Row[]; sodio_mg: number | null; faltantes: number }>(
        "comidas/total",
        { comidas: entries },
      ),
    JSON.stringify(entries),
  );
  return (
    <>
      <h1>Mis comidas</h1>
      <button className="primary" onClick={start}>
        <Search />
        Buscar para agregar
      </button>
      <button className="ml-2" onClick={ideas}>
        ¿Qué puedo comer?
      </button>
      {!data ? (
        loading
      ) : !entries.length ? (
        <p>Todavía no hay comidas registradas.</p>
      ) : (
        <>
          <div className="panel" role="status">
            <h2>{data.faltantes ? "Suma parcial" : "Total estimado"} · </h2>
            <Salt n={data.sodio_mg} />
            {(() => {
              const byFood = new Map<string, number>();
              for (const r of data.items)
                if (r.sodio_mg !== null)
                  byFood.set(
                    r.alimento.nombre,
                    (byFood.get(r.alimento.nombre) || 0) + r.sodio_mg,
                  );
              const max = Math.max(...byFood.values());
              const top = [...byFood]
                .filter(([, n]) => n === max)
                .map(([name]) => name);
              return max > 0 && byFood.size > 1 ? (
                <p>
                  De lo que pude sumar, lo que más sodio aportó fue{" "}
                  <b>{top.join(", ")}</b>. Pulse Comparar para buscar otras
                  opciones.
                </p>
              ) : null;
            })()}
            {!!data.faltantes && (
              <b>
                Falta el dato de sodio en {data.faltantes} de sus registros.
              </b>
            )}
            <p>
              Solo suma lo registrado del Atlas. Puede faltar parte de lo que
              consumió en el día.
            </p>
          </div>
          {data.items.map((r, i) => (
            <div className="panel" key={i}>
              <strong>
                {r.alimento.nombre} · {amount(r.alimento, r.gramos)}
              </strong>
              <p>
                {equivalent(r.sodio_mg)} · {mg(r.sodio_mg)}
              </p>
              <div className="row">
                <button onClick={() => choose(r.alimento, r.gramos)}>
                  Comparar
                </button>
                <button
                  onClick={() => confirm("¿Quitar esta porción?") && remove(i)}
                >
                  Quitar
                </button>
              </div>
            </div>
          ))}
        </>
      )}
      <h2>Privacidad</h2>
      <p>
        {saved
          ? "Guardado automático activo en este equipo. Quien use esta instalación podrá ver sus comidas."
          : "Sin cuenta. Al recargar se pierde la lista, salvo que elija guardar el perfil, sus comidas y el tamaño de texto en este equipo compartido."}
      </p>
      <div className="row">
        {!saved && <button onClick={save}>Guardar en este equipo</button>}
        <button
          onClick={() =>
            confirm(
              "¿Borrar el perfil, todas las comidas y preferencias y desactivar el guardado?",
            ) && clear()
          }
        >
          <Trash2 />
          Borrar mis datos
        </button>
      </div>
    </>
  );
}
export function Demo() {
  const { data, loading } = useQuery(
    () =>
      Promise.all([
        api<string[]>("demo/casos"),
        api<{
          historicas: Record<string, number>;
          locales: Record<string, number>;
        }>("modelos/metricas"),
      ]),
    "",
  );
  const [id, set] = useState("D001"),
    [msg, show] = useState("");
  async function run() {
    show("Calculando…");
    try {
      const r = await api<{
        puntuacion: number;
        clase: number;
        sodio_mg_dia: number;
      }>("demo/evaluar", { id });
      show(
        id +
          " · XGBoost obtuvo " +
          fmt(r.puntuacion) +
          " (clase " +
          r.clase +
          "). La regresión lineal estimó " +
          fmt(r.sodio_mg_dia) +
          " mg de sodio en el día del recordatorio.",
      );
    } catch {
      show("No se pudo evaluar la muestra.");
    }
  }
  return (
    <>
      <h1>Demostración de IA</h1>
      <p>
        Solo se evalúan muestras anónimas de prueba de NHANES, Estados Unidos.
        No se utilizan sus comidas.
      </p>
      {!data ? (
        loading
      ) : (
        <>
          <label>
            Muestra del estudio
            <select
              disabled={msg === "Calculando…"}
              value={id}
              onChange={(e) => {
                set(e.target.value);
                show("");
              }}
            >
              {data[0].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <button
            className="primary mt-4"
            disabled={msg === "Calculando…"}
            onClick={run}
          >
            Evaluar muestra
          </button>
          <p role="status">{msg}</p>
          <p>
            XGBoost separa dos clases del experimento de hipertensión. Desde
            0,425 asigna la clase 1. La puntuación sin calibrar no indica
            probabilidad clínica, riesgo futuro ni diagnóstico.
          </p>
          <p>
            La regresión estima el sodio reportado en 24 horas. El registro de
            comidas usa una suma independiente.
          </p>
          <details>
            <summary>Métricas y limitaciones</summary>
            <p>
              3.396 participantes para entrenamiento con validación de cinco
              pliegues y 850 para prueba. Silueta sobre 130 alimentos. MAE y
              RMSE en mg/día.
            </p>
            {Object.keys(data[1].historicas).map((k) => (
              <p key={k}>
                <b>{k}</b> · Histórico {fmt(data[1].historicas[k])} · Local{" "}
                {fmt(data[1].locales[k])}
              </p>
            ))}
            <p>
              No se alcanzaron las metas de F1 (0,75), sensibilidad o recall
              (0,80) ni silueta (0,40). AUC y especificidad bajas, grupos poco
              separados y sin validación en Ecuador. El clasificador local
              difiere del histórico.
            </p>
          </details>
        </>
      )}
    </>
  );
}
