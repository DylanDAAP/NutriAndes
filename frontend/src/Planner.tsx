import { Learning, TastesContext } from "./Profile";
import { useContext, useState, useEffect, useRef } from "react";
import { ArrowRight, Check, Mic } from "lucide-react";
import {
  matching,
  combinations,
  interpret,
  pantry,
  moments,
  preferences,
  suggest,
  type Result,
} from "./ideas";
import { amount, Salt, Portions, equivalent } from "./portions";
import { type Food, type Entry } from "./api";
import { Picture } from "./Views";
export const prompts = [
  "¿Para qué comida quiere ideas?",
  "¿Qué prefiere? Puede marcar varias opciones.",
  "¿Qué tiene en casa? Marque lo que puede usar.",
  "¿Le parece bien buscar con estas opciones?",
];
const flip = (list: number[], n: number) =>
  list.includes(n) ? list.filter((x) => x !== n) : [...list, n];
export default function Planner({
  initial,
  entries,
  choose,
  add,
  say,
  listen,
  value,
  set,
  again,
}: {
  initial: string;
  entries: Entry[];
  choose: (f: Food, g?: number) => void;
  add: (rows: Entry[]) => void;
  say: (s: string) => void;
  listen?: () => void;
  value: string;
  set: (s: string) => void;
  again: () => void;
}) {
  const gustos = useContext(TastesContext);
  const { learned, rate, error, saved } = useContext(Learning);
  const [selected, pin] = useState("");
  const votes = gustos.opiniones?.votos || {};
  const parsed = interpret(initial);
  const [time, moment] = useState(parsed.time),
    [prefs, prefer] = useState(
      [...new Set([...gustos.preferencias, ...parsed.prefs])].filter(
        (i) => i !== 4 || entries.length > 0,
      ),
    ),
    [have, select] = useState(
      parsed.ingredients.filter((i) => !gustos.evitar.includes(i)),
    ),
    [step, stage] = useState(parsed.time >= 0 ? 1 : 0),
    [results, show] = useState<Result[]>([]),
    [index, move] = useState(0),
    [busy, wait] = useState(false),
    [caution, alert] = useState(parsed.medical);
  const [all, more] = useState(false);
  const options = combinations(time, prefs, entries, gustos, have);
  const ready = options.filter((x) => !x.missing.length);
  const incomplete = have.length > 0 && !ready.length;
  const usable = new Set(options.flatMap((x) => x.ids));
  const available = have.filter((i) => usable.has(i));
  const ignored = have.filter((i) => !usable.has(i));
  const labels = (ids: number[]) =>
    new Intl.ListFormat("es").format(ids.map((i) => pantry[i].toLowerCase()));
  function hint(chosen: number[]) {
    const items = combinations(time, prefs, entries, gustos, chosen);
    if (!items.length)
      return "No tengo recetas para esta comida con esas preferencias. Puede elegir otra comida o revisar sus respuestas.";
    const first = items[0];
    if (!chosen.length)
      return "¿Qué tiene en casa? Marque los alimentos o elija una combinación de ejemplo.";
    if (!first.missing.length)
      return (
        "Ya puede preparar " +
        first.title.toLowerCase() +
        ". Pulse Continuar para revisar su elección."
      );
    if (!first.hits)
      return (
        "Con lo marcado no tengo una receta para esta comida. Si tiene " +
        labels(first.ids) +
        ", puede preparar " +
        first.title.toLowerCase() +
        "."
      );
    return (
      "Para preparar " +
      first.title.toLowerCase() +
      ", ¿también tiene " +
      labels(first.missing) +
      "?"
    );
  }
  function pantryChange(chosen: number[]) {
    select(chosen);
    more(false);
    set("");
    say(hint(chosen));
  }
  const live = useRef(true);
  const result = results[index];
  const [changing, expand] = useState<number>();
  function adjust(id: number, grams: number) {
    const parts = result.parts.map((p) =>
      p.f.id === id ? { ...p, g: grams } : p,
    );
    const total = parts.reduce((n, p) => n + (p.g * p.f.sodio_mg!) / 100, 0);
    show(results.map((r, i) => (i === index ? { ...r, parts, total } : r)));
    say(
      result.title +
        ". Con el cambio, el sodio equivale a " +
        equivalent(total).toLowerCase() +
        ". Esa sal ya está incluida.",
    );
  }
  useEffect(() => {
    live.current = true;
    set("");
    say(prompts[step]);
    return () => {
      live.current = false;
    };
  }, []);
  function next(i: number) {
    expand(undefined);
    stage(i);
    if (i !== 3) pin("");
    set("");
    more(false);
    say(i === 2 ? hint(have) : prompts[i]);
  }
  function describe(r: Result) {
    say(
      r.title +
        ". " +
        r.tip +
        " Como ejemplo, puede usar " +
        r.parts
          .map(
            (p) =>
              amount(p.f, p.g).split(" (")[0].toLowerCase() +
              (amount(p.f, p.g).toLowerCase().includes(p.f.nombre.toLowerCase())
                ? ""
                : " de " + p.f.nombre.toLowerCase()),
          )
          .join(" y ") +
        ". " +
        (prefs.includes(0) && results.length > 1
          ? " Las ideas están ordenadas desde la que tiene menos sodio al comparar el mismo peso."
          : ""),
    );
  }
  async function confirm() {
    wait(true);
    say("Estoy buscando una idea para usted.");
    try {
      const candidates = await suggest(
        time,
        prefs,
        have,
        entries,
        gustos,
        learned.orden,
      );
      const rows = selected
        ? candidates.filter((r) => r.title === selected)
        : candidates;
      if (!live.current) return;
      show(rows);
      move(0);
      stage(4);
      if (!rows.length) {
        stage(2);
        say(hint(have));
      } else describe(rows[0]);
    } catch {
      if (live.current) say("No pude buscar las ideas. Inténtelo de nuevo.");
    } finally {
      if (live.current) wait(false);
    }
  }
  function read() {
    const p = interpret(value);
    if (p.medical) alert(true);
    if (
      (step === 0 && p.time < 0) ||
      (step === 1 && !p.prefs.length) ||
      (step === 2 && !p.ingredients.length)
    ) {
      say("No entendí la respuesta. Puede marcar una opción en pantalla.");
      return;
    }
    if (step === 0) moment(p.time);
    if (step === 1) prefer(p.prefs);
    if (step === 2) {
      const accepted = p.ingredients.filter((i) => !gustos.evitar.includes(i));
      if (!accepted.length) {
        say(
          "Esos ingredientes están entre los que prefiere evitar. Puede elegir otros.",
        );
        set("");
        return;
      }
      pantryChange(accepted);
      return;
    }
    set("");
    say("Revise lo que marqué. Puede cambiarlo antes de continuar.");
  }
  return (
    <div>
      {caution && (
        <p role="alert">
          Solo puedo dar ideas por gustos e ingredientes. Para alergias,
          dificultad al tragar o una dieta por su salud, consulte con su
          profesional de salud.
        </p>
      )}
      {step >= 2 && gustos.evitar.length > 0 && (
        <p>
          Dejé fuera por su perfil ·{" "}
          {gustos.evitar.map((i) => pantry[i]).join(", ")}
        </p>
      )}
      {step < 4 && <p>Paso {step + 1} de 4</p>}
      {step < 3 && (
        <>
          {step === 2 && (
            <div className="kitchen">
              {ignored.length > 0 && (
                <p>
                  Dejé aparte {labels(ignored)} porque no aparece en las ideas
                  que coinciden con sus preferencias para esta comida.
                </p>
              )}
              {options.length === 0 ? (
                <>
                  <div className="row">
                    {moments.map((label, i) =>
                      matching(i, prefs, entries, gustos.evitar).length ? (
                        <button
                          key={label}
                          onClick={() => {
                            moment(i);
                            next(1);
                          }}
                        >
                          Probar {label.toLowerCase()}
                        </button>
                      ) : null,
                    )}
                    <button onClick={() => next(1)}>
                      Revisar preferencias
                    </button>
                  </div>
                  {gustos.evitar.length > 0 && (
                    <p>
                      Puede revisar los alimentos que dejó fuera en Mi perfil.
                    </p>
                  )}
                </>
              ) : (
                <>
                  <strong>
                    {ready.length
                      ? "Ya tiene lo necesario"
                      : have.length
                        ? "Si también tiene…"
                        : "Combinaciones que funcionan"}
                  </strong>
                  {options.slice(0, all ? undefined : 3).map((x) => (
                    <div className="combo" key={x.title}>
                      <div>
                        <b>{x.title}</b>
                        <div>
                          {!x.missing.length
                            ? "Tiene " + labels(x.ids)
                            : x.hits
                              ? "Falta " + labels(x.missing)
                              : "Necesita " + labels(x.ids)}
                        </div>
                      </div>
                      {x.missing.length ? (
                        <button
                          onClick={() => pantryChange([...have, ...x.missing])}
                        >
                          Tengo {labels(x.missing)}
                        </button>
                      ) : (
                        <button
                          className="primary"
                          onClick={() => {
                            select(x.ids);
                            pin(x.title);
                            next(3);
                          }}
                        >
                          Elegir este plato
                        </button>
                      )}
                    </div>
                  ))}
                  {options.length > 3 && (
                    <button onClick={() => more(!all)}>
                      {all ? "Ver menos" : "Ver todas las combinaciones"}
                    </button>
                  )}
                  {ready.length > 0 && (
                    <button className="primary" onClick={() => next(3)}>
                      Revisar mi lista
                    </button>
                  )}
                  <h2>¿Qué tiene en casa?</h2>
                  {available.length > 0 && <p>Marcó {labels(available)}.</p>}
                </>
              )}
            </div>
          )}
          <div className="row choices">
            {Object.entries(
              step === 0 ? moments : step === 1 ? preferences : pantry,
            ).map(([key, label]) => {
              const n = Number(key),
                active =
                  step === 0
                    ? time === n
                    : (step === 1 ? prefs : have).includes(n);
              if (step === 2 && !usable.has(n)) return null;
              if (step === 1 && n === 4 && !entries.length) return null;
              return (
                <button
                  key={key}
                  aria-pressed={active}
                  onClick={() => {
                    if (step === 0) moment(n);
                    else if (step === 1) prefer(flip(prefs, n));
                    else pantryChange(flip(have, n));
                  }}
                >
                  {active && <Check />}
                  {label}
                </button>
              );
            })}
          </div>
          {step === 1 && (
            <p>
              Si quiere variar, puede dejar fuera los alimentos que ya anotó en
              Mis comidas.
            </p>
          )}
          {step === 2 && have.length > 0 && (
            <button onClick={() => pantryChange([])}>
              Limpiar mi selección
            </button>
          )}
          {step === 2 && options.length > 0 && (
            <p>
              Solo usaré lo que marque. Si deja todo en blanco, buscaré entre
              todas las ideas.
            </p>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              read();
            }}
          >
            <label>
              También puede escribir aquí
              <input
                maxLength={180}
                value={value}
                onChange={(e) => set(e.target.value)}
                placeholder={
                  ["Quiero desayunar", "Algo blandito", "Tengo arroz y pollo"][
                    step
                  ]
                }
              />
            </label>
            <div className="row">
              {listen && (
                <button type="button" onClick={listen}>
                  <Mic />
                  Hablar
                </button>
              )}
              {value && <button>Marcar mi respuesta</button>}
            </div>
          </form>
          {step === 2 && (incomplete || !options.length) ? (
            <p role="status">{hint(have)}</p>
          ) : (
            <button
              className="primary"
              disabled={!!value || (step === 0 && time < 0)}
              onClick={() => next(step + 1)}
            >
              {step === 1 && !prefs.length
                ? "Sin preferencia"
                : step === 2 && !have.length
                  ? "Usar cualquier ingrediente"
                  : "Continuar"}
              <ArrowRight />
            </button>
          )}
        </>
      )}
      {step === 3 && (
        <>
          <h2>{moments[time]}</h2>
          <p>
            {prefs.map((i) => preferences[i]).join(" · ") || "Sin preferencias"}
          </p>
          <p>
            {have.length
              ? "Solo con " + labels(available)
              : "Cualquier ingrediente de la lista"}
          </p>
          {selected ? (
            <p>Eligió {selected}</p>
          ) : (
            ready.length > 0 && (
              <p>
                Puede preparar{" "}
                {ready.map((x) => x.title.toLowerCase()).join(" o ")}.
              </p>
            )
          )}
          <p>
            Compruebe los ingredientes si tiene alergias o indicaciones de
            salud. Las ideas no tienen en cuenta enfermedades.
          </p>
          <button disabled={busy} className="primary" onClick={confirm}>
            Sí, buscar ideas
          </button>
        </>
      )}
      {step === 4 && result && (
        <>
          <b>
            Idea {index + 1} de {results.length} para{" "}
            {moments[time].toLowerCase()}
          </b>
          <p>
            {prefs.includes(0) && results.length > 1
              ? "Las ideas se ordenaron de menor a mayor sodio según el mismo peso de las recetas originales. "
              : ""}
            {prefs.includes(4) && "Dejé fuera los alimentos que ya anotó. "}
            {prefs.includes(1) &&
              "Elegí preparaciones que puede servir blanditas. "}
            {have.length > 0 && "Usé solo alimentos de su lista."}
          </p>
          {results.length === 1 && prefs.includes(0) && (
            <p>
              Solo encontré una idea. No puedo comparar su sodio con otra
              opción.
            </p>
          )}
          <p>
            Estas cantidades son un ejemplo. Pulse un alimento para cambiar su
            porción o compararlo.
          </p>
          {result.parts.map(({ f, g }) => (
            <div key={f.id}>
              <button
                className="ingredient"
                aria-expanded={changing === f.id}
                onClick={() => expand(changing === f.id ? undefined : f.id)}
              >
                <Picture f={f} />
                <span>
                  {f.nombre}
                  <br />
                  {amount(f, g)}
                </span>
                <ArrowRight />
              </button>
              {changing === f.id && (
                <div className="panel">
                  <Portions food={f} g={g} pick={(w) => adjust(f.id, w)} />
                  <div className="row">
                    <button onClick={() => expand(undefined)}>Listo</button>
                    <button onClick={() => choose(f, g)}>
                      Ver alimento y comparar
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
          {result.likes.length > 0 && (
            <p>
              Incluye sus favoritos ·{" "}
              {result.likes.map((i) => pantry[i]).join(", ")}
            </p>
          )}
          <Salt n={result.total} />
          <div className="kitchen">
            <strong>¿Le gusta esta idea?</strong>
            <div className="row">
              <button
                aria-pressed={votes[result.title] === true}
                onClick={() => rate(result.title, true)}
              >
                Me gusta
              </button>
              <button
                aria-pressed={votes[result.title] === false}
                onClick={() => rate(result.title, false)}
              >
                No me gusta
              </button>
            </div>
            <p role="status">
              {error
                ? "No pude actualizar sus sugerencias."
                : learned.aprendido
                  ? "Ana ya puede usar sus respuestas para ordenar las próximas ideas."
                  : learned.ejemplos
                    ? "Gracias. Con cuatro platos distintos y opiniones de ambos tipos, Ana podrá buscar ideas parecidas a sus favoritas."
                    : "Su respuesta ayuda a elegir las próximas ideas."}
            </p>
            <p>
              {saved
                ? "Sus respuestas se guardan en este equipo."
                : "Sus respuestas se olvidarán al recargar si no guarda su perfil."}
            </p>
          </div>
          <p>
            La receta de casa puede variar. Solo se suman los ingredientes de la
            lista.
          </p>
          <div className="row">
            {results.length > 1 && (
              <button
                className="primary"
                onClick={() => {
                  const j = (index + 1) % results.length;
                  expand(undefined);
                  move(j);
                  describe(results[j]);
                }}
              >
                Otra idea
              </button>
            )}
            <button
              onClick={() => {
                if (
                  window.confirm(
                    "¿Ya comió estas cantidades y desea anotarlas?",
                  )
                )
                  add(
                    result.parts.map(({ f, g }) => ({ id: f.id, gramos: g })),
                  );
              }}
            >
              Ya lo comí · Anotar
            </button>
          </div>
        </>
      )}
      <div className="row">
        {step > 0 && (
          <button
            disabled={busy}
            onClick={() => next(step === 4 ? 2 : step - 1)}
          >
            {step === 4 ? "Cambiar ingredientes" : "Paso anterior"}
          </button>
        )}
        {step >= 3 && (
          <button disabled={busy} onClick={() => next(0)}>
            Cambiar mis respuestas
          </button>
        )}
        <button onClick={again}>Consultar un alimento</button>
      </div>
    </div>
  );
}
