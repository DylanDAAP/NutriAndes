import React, { useState } from "react";
import { pantry, preferences } from "./ideas";
import { Check, Heart, Trash2 } from "lucide-react";
export type Learned = { aprendido: boolean; orden: string[]; ejemplos: number };
export const Learning = React.createContext<{
  learned: Learned;
  rate: (title: string, like: boolean) => void;
  error: boolean;
  saved: boolean;
}>({
  learned: { aprendido: false, orden: [], ejemplos: 0 },
  rate: () => {},
  error: false,
  saved: false,
});
export type Tastes = {
  opiniones?: { votos: Record<string, boolean> };
  nombre: string;
  edad?: number;
  preferencias: number[];
  favoritos: number[];
  evitar: number[];
};
export const empty: Tastes = {
  nombre: "",
  preferencias: [],
  favoritos: [],
  evitar: [],
};
export const TastesContext = React.createContext(empty);
const questions = [
  "¿Cómo le gustaría que le llame Ana?",
  "¿Cómo prefiere su comida?",
  "¿Qué alimentos le gustan más?",
  "¿Qué prefiere dejar fuera de las ideas?",
  "¿Así está bien su perfil?",
];
function names(ids: number[]) {
  return ids.map((i) => pantry[i]).join(", ") || "Sin elegir";
}
export function ProfileEditor({
  current,
  saved,
  apply,
  clear,
}: {
  current?: Tastes;
  saved: boolean;
  apply: (t: Tastes, persist: boolean) => void;
  clear: () => void;
}) {
  const [t, change] = useState(current || empty),
    [page, stage] = useState(current ? 4 : 0);
  const field =
    page === 1 ? "preferencias" : page === 2 ? "favoritos" : "evitar";
  const values = t[field];
  function toggle(n: number) {
    const other = field === "favoritos" ? "evitar" : "favoritos";
    const update = values.includes(n)
      ? values.filter((i) => i !== n)
      : [...values, n];
    change({
      ...t,
      [field]: update,
      ...(field === "preferencias"
        ? {}
        : { [other]: t[other].filter((i) => i !== n) }),
    });
  }
  function go(i: number) {
    stage(i);
    window.scrollTo(0, 0);
  }
  return (
    <>
      <h1>Mi perfil</h1>
      <div className="panel max-w-3xl mx-auto">
        <p>Paso {page + 1} de 5 · Todos los datos son opcionales.</p>
        <h2 aria-live="polite">{questions[page]}</h2>
        {page === 0 ? (
          <>
            <label>
              Nombre o apodo
              <input
                autoComplete="off"
                maxLength={35}
                value={t.nombre}
                onChange={(e) => change({ ...t, nombre: e.target.value })}
              />
            </label>
            <label className="mt-4">
              Edad en años
              <input
                inputMode="numeric"
                maxLength={3}
                value={t.edad ?? ""}
                onChange={(e) => {
                  if (/^\d{0,3}$/.test(e.target.value))
                    change({
                      ...t,
                      edad: e.target.value ? Number(e.target.value) : undefined,
                    });
                }}
              />
            </label>
            <p>
              Puede dejar la edad en blanco. Ana usa sus gustos para elegir
              ideas. La edad solo aparece en su perfil.
            </p>
            {t.edad !== undefined && (t.edad < 60 || t.edad > 125) && (
              <p role="alert">
                Esta guía es para personas de 60 años en adelante. Revise su
                edad o deje el campo vacío.
              </p>
            )}
          </>
        ) : page === 4 ? (
          <>
            <p>
              <b>Nombre</b> · {t.nombre || "Sin indicar"}
            </p>
            <p>
              <b>Edad</b> · {t.edad ?? "Sin indicar"}
            </p>
            <p>
              <b>Prefiero</b> ·{" "}
              {t.preferencias.map((i) => preferences[i]).join(", ") ||
                "Sin elegir"}
            </p>
            <p>
              <b>Me gusta</b> · {names(t.favoritos)}
            </p>
            <p>
              <b>Dejar fuera</b> · {names(t.evitar)}
            </p>
            {t.opiniones && (
              <p>
                Platos que ha valorado · {Object.keys(t.opiniones.votos).length}{" "}
                <button
                  onClick={() => {
                    if (
                      confirm("¿Quitar sus opiniones al guardar los cambios?")
                    )
                      change({ ...t, opiniones: undefined });
                  }}
                >
                  Olvidar mis opiniones
                </button>
              </p>
            )}
            <button onClick={() => go(0)}>Cambiar mis datos</button>
            <p>
              Estas preferencias se usan en «¿Qué puedo comer?». No comprueban
              alergias ni sustituyen indicaciones médicas.
            </p>
            <p>
              {saved
                ? "El guardado en este equipo ya está activo."
                : "Si elige guardar, se conservarán su perfil, comidas y tamaño de texto."}{" "}
              Quien use este equipo podrá verlos.
            </p>
            <div className="row">
              {!saved && (
                <button onClick={() => apply(t, false)}>
                  Usar solo esta vez
                </button>
              )}
              <button className="primary" onClick={() => apply(t, true)}>
                {saved ? "Guardar cambios" : "Guardar en este equipo"}
              </button>
            </div>
            {(saved || current) && (
              <button
                onClick={() => {
                  if (
                    confirm(
                      "¿Borrar el perfil, todas las comidas y el tamaño de texto guardado?",
                    )
                  )
                    clear();
                }}
              >
                <Trash2 />
                Borrar mis datos
              </button>
            )}
          </>
        ) : (
          <>
            <p>Puede elegir varias opciones o seguir sin marcar ninguna.</p>
            {page === 3 && (
              <p>Si marca un favorito aquí, saldrá de sus favoritos.</p>
            )}
            <div className="row choices">
              {Object.entries(page === 1 ? preferences : pantry).map(
                ([key, name]) => {
                  const i = Number(key);
                  return (
                    <button
                      key={key}
                      aria-pressed={values.includes(i)}
                      onClick={() => toggle(i)}
                    >
                      {values.includes(i) ? (
                        <Check />
                      ) : page === 2 ? (
                        <Heart />
                      ) : null}
                      {name}
                    </button>
                  );
                },
              )}
            </div>
          </>
        )}
        {page < 4 && (
          <div className="row">
            {page > 0 && (
              <button onClick={() => go(page - 1)}>Paso anterior</button>
            )}
            <button
              className="primary"
              disabled={
                page === 0 &&
                t.edad !== undefined &&
                (t.edad < 60 || t.edad > 125)
              }
              onClick={() => go(page + 1)}
            >
              Siguiente
            </button>
          </div>
        )}
      </div>
    </>
  );
}
