import React, { useEffect, useState, useRef, lazy, Suspense } from "react";
import { Mic, Square, Volume2 } from "lucide-react";
import {
  find,
  compare,
  grams,
  valid,
  fmt,
  mg,
  type Food,
  type Comparison,
} from "./api";
import { Options, Picture } from "./Views";
import { TastesContext } from "./Profile";
import Planner from "./Planner";
import { interpret, clean, pantry } from "./ideas";
import { Portions, measures, equivalent, amount } from "./portions";
import type { Entry } from "./api";
const Avatar = lazy(() => import("./Avatar"));
const greeting =
  "Hola, soy Ana. ¿Qué quiere comer? Puede pedirme una idea o decirme un alimento.";
const Speech =
  (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
const synth = window.speechSynthesis;
export default function Assistant({
  choose,
  planning,
  entries,
  add,
  exit,
}: {
  planning: boolean;
  entries: Entry[];
  add: (rows: Entry[]) => void;
  choose: (f: Food, g?: number) => void;
  exit: () => void;
}) {
  const { nombre } = React.useContext(TastesContext);
  const hello = nombre
    ? greeting.replace("Hola,", "Hola, " + nombre + ",")
    : greeting;
  const [plan, open] = useState<string | null>(planning ? "" : null);
  const [step, stage] = useState(1),
    [value, set] = useState(""),
    [question, ask] = useState(hello),
    [pending, check] = useState(""),
    [items, list] = useState<Food[]>([]),
    [food, pick] = useState<Food>(),
    [answer, show] = useState<Comparison>(),
    [status, state] = useState("Descansando"),
    [volume, vol] = useState(0.85),
    [rate, speed] = useState(0.9),
    [visible, toggle] = useState(true),
    [notice, warn] = useState("");
  const rec = useRef<any>(null),
    beat = useRef(0),
    token = useRef(0);
  function stop() {
    token.current++;
    rec.current?.abort();
    rec.current = null;
    synth?.cancel();
    state("Descansando");
  }
  function say(text: string) {
    stop();
    ask(text);
    warn("");
    if (!synth || !volume) return;
    const u = new SpeechSynthesisUtterance(text),
      id = token.current;
    u.lang = "es-EC";
    u.rate = rate;
    u.volume = volume;
    u.voice =
      synth
        .getVoices()
        .find((v) => v.localService && v.lang.startsWith("es")) || null;
    u.onstart = () => {
      if (id === token.current) state("Hablando");
    };
    u.onboundary = () => (beat.current = performance.now());
    u.onend = () => {
      if (id === token.current) state("Descansando");
    };
    u.onerror = () => {
      if (id === token.current) {
        state("Descansando");
        warn("Voz no disponible. Continúe con el texto.");
      }
    };
    synth.speak(u);
  }
  useEffect(() => {
    if (!planning) say(hello);
    return stop;
  }, []);
  function listen() {
    if (
      !confirm(
        "¿Permite usar el micrófono para esta respuesta? El navegador puede enviar audio a su proveedor. NutriAndes no guarda grabaciones.",
      )
    )
      return;
    stop();
    warn("");
    const r = (rec.current = new Speech()),
      id = token.current;
    r.lang = "es-EC";
    r.onresult = (e: any) => {
      if (token.current === id)
        set(
          e.results[0][0].transcript
            .trim()
            .replace(/[.?!]$/, "")
            .replace(/\s*(gramos|g)$/i, ""),
        );
    };
    r.onerror = () => {
      if (token.current === id)
        warn("No se pudo escuchar. Puede escribir su respuesta.");
    };
    r.onend = () => {
      if (token.current === id) state("Descansando");
    };
    try {
      state("Escuchando");
      r.start();
    } catch {
      stop();
      warn("Use el teclado para responder.");
    }
  }
  function review(s: string, label?: string) {
    if (step === 3 && !valid(s)) {
      const normalized = clean(s)
        .replace(/^1 /, "una ")
        .replace(/^2 /, "dos ")
        .replace(/^media cucharita/, "media cucharadita")
        .replace("cucharita", "cucharadita");
      const match = measures(food!).find(
        ([name]) =>
          clean(name) === normalized ||
          clean(name).startsWith(normalized + " "),
      );
      if (match) {
        s = String(match[1]);
        label = match[0];
      }
    }
    if (step === 2) {
      const found = items.find((f) => clean(f.nombre) === clean(s.trim()));
      if (!found) {
        warn("Elija uno de los nombres que aparecen en la lista.");
        return;
      }
      pick(found);
    }
    if (!s.trim() || (step === 3 && !valid(s))) {
      warn(
        step === 3
          ? "Elija una medida o escriba el peso en gramos."
          : "Escriba un alimento.",
      );
      return;
    }
    set(s);
    check(s);
    say("¿Confirma " + (label ?? s + (step === 3 ? " gramos" : "")) + "?");
  }
  async function submit() {
    stop();
    state("Pensando");
    const id = token.current;
    try {
      if (step === 1) {
        const input = interpret(pending);
        if (input.request || input.medical || input.ingredients.length > 1) {
          check("");
          set("");
          state("Descansando");
          open(pending);
          return;
        }
        const query = pending
          .trim()
          .replace(/[?.!]+$/, "")
          .replace(/^¿/, "")
          .replace(
            /^(cuánto sodio tiene |cuanto sodio tiene |quiero comparar |quiero comer |comparar |en lugar de |buscar )(el |la |los |las )?/i,
            "",
          )
          .trim();
        const r = await find(query);
        if (id !== token.current) return;
        const exact = r.items.find((f) => clean(f.nombre) === clean(query));
        const match = exact ?? (r.total === 1 ? r.items[0] : undefined);
        if (match) {
          pick(match);
          check("");
          set("");
          stage(3);
          say(
            "¿Cuánto va a servir de " +
              match.nombre +
              "? Elija una medida o escriba el peso.",
          );
          return;
        }
        list(r.items);
        check("");
        set("");
        if (!r.total) {
          say("No encontré ese nombre. ¿Puede probar otra palabra?");
          return;
        }
        stage(2);
        say(
          "¿Cuál de estos alimentos desea consultar?" +
            (r.total > 12
              ? " Muestro los primeros doce. Puede precisar su búsqueda."
              : ""),
        );
      } else if (step === 2) {
        check("");
        set("");
        stage(3);
        say(
          "¿Cuánto va a servir de " +
            food!.nombre +
            "? Elija una medida o escriba el peso.",
        );
      } else {
        const g = grams(pending),
          r = await compare(food!, g);
        if (id !== token.current) return;
        show(r);
        check("");
        stage(4);
        const a = r.alternativas[0];
        say(
          food!.nombre +
            ". " +
            equivalent(r.original.nutrientes.sodio_mg) +
            ". " +
            (a
              ? "Si desea menos sodio, podría elegir " +
                a.alimento.nombre +
                " para la misma cantidad."
              : r.original.nutrientes.sodio_mg === null
                ? "No puedo comparar este alimento."
                : "No encontré una alternativa con menos sodio."),
        );
      }
    } catch {
      if (id === token.current) {
        state("Descansando");
        warn("No se pudo consultar. Intente confirmar nuevamente.");
      }
    }
  }
  function reset() {
    open(null);
    pick(undefined);
    list([]);
    stage(1);
    set("");
    show(undefined);
    check("");
    say(hello);
  }
  const busy = status === "Pensando";
  return (
    <>
      <h1>{plan !== null ? "¿Qué puedo comer?" : "Consultar con Ana"}</h1>
      <div className="grid gap-6 md:grid-cols-[minmax(260px,34%)_1fr]">
        <section>
          {visible && (
            <Suspense fallback={<p>Preparando vista 3D…</p>}>
              <Avatar state={status} beat={beat} />
            </Suspense>
          )}
          <p role="status">Ana · {status}</p>
          <div className="row">
            <button onClick={() => toggle(!visible)}>
              {visible ? "Ocultar" : "Mostrar"} avatar
            </button>
            <button onClick={exit}>Usar sin asistente</button>
          </div>
          {synth && (
            <details>
              <summary>Ajustar voz</summary>
              <label>
                Volumen {Math.round(volume * 100)} %
                <input
                  type="range"
                  min="0"
                  max="1"
                  step=".05"
                  value={volume}
                  onChange={(e) => vol(+e.target.value)}
                />
              </label>
              <label>
                Velocidad {fmt(rate)}
                <input
                  type="range"
                  min=".5"
                  max="1.4"
                  step=".1"
                  value={rate}
                  onChange={(e) => speed(+e.target.value)}
                />
              </label>
              Pulse Repetir para oír el cambio.
            </details>
          )}
        </section>
        <section className="panel">
          {plan === null && (
            <b>
              {step === 4
                ? "Resultado"
                : step === 3
                  ? "Paso 2 de 2 · Cantidad"
                  : "Paso 1 de 2 · Alimento"}
            </b>
          )}
          <h2 aria-live="polite">{question}</h2>
          <div className="row">
            {synth && (
              <button disabled={busy} onClick={() => say(question)}>
                <Volume2 />
                Repetir
              </button>
            )}
            <button disabled={busy} onClick={stop}>
              <Square />
              Detener
            </button>
          </div>
          {notice && <p role="alert">{notice}</p>}
          {plan !== null ? (
            <Planner
              initial={plan}
              entries={entries}
              choose={choose}
              add={add}
              say={say}
              listen={Speech ? listen : undefined}
              value={value}
              set={set}
              again={reset}
            />
          ) : pending ? (
            <div className="row">
              <button disabled={busy} className="primary" onClick={submit}>
                Sí, confirmar
              </button>
              <button
                disabled={busy}
                onClick={() => {
                  check("");
                  say(
                    step === 1
                      ? hello
                      : step === 2
                        ? "¿Cuál desea consultar?"
                        : "¿Qué cantidad desea comparar?",
                  );
                }}
              >
                Corregir
              </button>
            </div>
          ) : answer ? (
            <>
              <Options result={answer} g={grams(value)} choose={choose} />
              <div className="row">
                <button onClick={() => choose(food!, grams(value))}>
                  Ver ficha de {food!.nombre}
                </button>
                <button className="primary" onClick={reset}>
                  Nueva consulta
                </button>
              </div>
            </>
          ) : (
            <>
              {
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    review(value);
                  }}
                >
                  {step === 1 && (
                    <button
                      type="button"
                      className="primary mb-4"
                      onClick={() => open("")}
                    >
                      ¿Qué puedo comer?
                    </button>
                  )}
                  {step === 3 && food && pantry[food.id] && (
                    <button
                      type="button"
                      className="mb-4"
                      onClick={() => open("Tengo " + food.nombre)}
                    >
                      ¿Qué puedo preparar con {food.nombre.toLowerCase()}?
                    </button>
                  )}
                  {step === 3 && (
                    <Portions
                      food={food!}
                      g={grams(value)}
                      pick={(g, label) => review(String(g), label)}
                    />
                  )}
                  <label>
                    {step !== 3
                      ? step === 1
                        ? "Escriba su pregunta o un alimento"
                        : "Nombre del alimento"
                      : "Otra cantidad o peso en gramos"}
                    <input
                      maxLength={120}
                      inputMode="text"
                      value={value}
                      onChange={(e) => set(e.target.value)}
                    />
                  </label>
                  <div className="row">
                    {Speech && (
                      <button type="button" onClick={listen}>
                        <Mic />
                        Hablar
                      </button>
                    )}
                    <button className="primary">Continuar</button>
                  </div>
                </form>
              }
              <div className="row">
                {step === 2
                  ? items.map((f) => (
                      <button
                        key={f.id}
                        onClick={() => {
                          review(f.nombre);
                        }}
                      >
                        <Picture f={f} />
                        {f.nombre}
                      </button>
                    ))
                  : (step === 1 ? ["Queso", "Arroz", "Pollo"] : ["100"]).map(
                      (s) => (
                        <button key={s} onClick={() => review(s)}>
                          {s}
                          {step === 3 ? " g" : ""}
                        </button>
                      ),
                    )}
              </div>
              {step > 1 && <button onClick={reset}>Cambiar búsqueda</button>}
            </>
          )}
        </section>
      </div>
    </>
  );
}
