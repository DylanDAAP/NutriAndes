import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  UserRound,
  House,
  ArrowLeft,
  ArrowRight,
  Search,
  Scale,
  NotebookPen,
  CircleHelp,
  Info,
  AudioLines,
  ChevronRight,
  Leaf,
} from "lucide-react";
import { api, type Food, type Entry } from "./api";
import { Catalog, Meals, Demo, Detail } from "./Views";
import { Andes, Mark } from "./Art";
import {
  Learning,
  type Learned,
  ProfileEditor,
  empty,
  TastesContext,
  type Tastes,
} from "./Profile";
import Assistant from "./Assistant";
import "./style.css";

const ideas = "¿Qué puedo comer?",
  search = "Buscar un alimento",
  compare = "Comparar alimentos",
  meals = "Mis comidas",
  how = "Cómo funciona",
  help = "Ayuda",
  home = "Inicio",
  assistant = "Asistente virtual",
  demo = "Ver demostración de IA";
const tasks = [
  {
    title: search,
    icon: Search,
    desc: "Elija cuánto come con medidas de casa.",
    to: search,
  },
  {
    title: compare,
    icon: Scale,
    desc: "Encuentre opciones similares con menos sodio.",
    to: compare,
  },
  {
    title: "Registrar mis comidas",
    icon: NotebookPen,
    desc: "Anote lo que comió y revise la suma de sodio.",
    to: meals,
  },
];
function Home({ go }: { go: (s: string) => void }) {
  const { nombre } = React.useContext(TastesContext);
  return (
    <>
      <section className="hero">
        <Andes />
        <div>
          <span className="eyebrow">
            <Leaf /> Alimentos del Ecuador
          </span>
          <h1>{nombre ? "Hola, " + nombre : "¿Qué desea hacer hoy?"}</h1>
          <p>
            Elija ideas para su comida según sus gustos y lo que tiene en casa.
          </p>
          <button className="primary mt-4" onClick={() => go(ideas)}>
            {ideas}
            <ArrowRight />
          </button>
        </div>
      </section>
      <div className="cards actions">
        {tasks.map(({ icon: Icon, title, to, desc }) => (
          <button key={title} className="card" onClick={() => go(to)}>
            <span className="bubble">
              <Icon size={38} strokeWidth={2.2} />
            </span>
            <strong>{title}</strong>
            <span>{desc}</span>
            <span className="next">
              <ArrowRight size={28} />
            </span>
          </button>
        ))}
      </div>
      <button className="guide" onClick={() => go(assistant)}>
        <span className="bubble">
          <AudioLines size={35} />
        </span>
        <span>
          <strong>Consultar con Ana</strong>Pida ideas para comer o compare
          alimentos por voz o por escrito.
        </span>
        <span className="link">
          Iniciar consulta <ChevronRight />
        </span>
      </button>
    </>
  );
}
type Profile = { gustos?: Tastes; grande: boolean; comidas: Entry[] };
type Route = { name: string; f?: Food; g?: number };
function App() {
  const [stack, nav] = useState<Route[]>([{ name: home }]),
    [filters, change] = useState<[string, string, number]>(["", "", 1]);
  const [profile, update] = useState<Profile>({ grande: false, comidas: [] }),
    [saved, save] = useState(false),
    [ready, start] = useState(false),
    [error, fail] = useState("");
  const { grande, comidas } = profile,
    { name, f, g } = stack.at(-1)!;
  const [learned, setLearned] = useState<Learned>({
    aprendido: false,
    orden: [],
    ejemplos: 0,
  });
  const [learnError, setLearnError] = useState(false);
  const opinions = profile.gustos?.opiniones;
  useEffect(() => {
    let active = true;
    setLearnError(false);
    setLearned({ aprendido: false, orden: [], ejemplos: 0 });
    if (opinions && Object.keys(opinions.votos).length)
      api<Learned>("ideas/aprender", opinions)
        .then((x) => {
          if (active) setLearned(x);
        })
        .catch(() => {
          if (active) setLearnError(true);
        });
    return () => {
      active = false;
    };
  }, [opinions]);
  function rate(title: string, like: boolean) {
    const gustos = profile.gustos || empty;
    const votos = { ...gustos.opiniones?.votos };
    if (votos[title] === like) delete votos[title];
    else votos[title] = like;
    edit({ ...profile, gustos: { ...gustos, opiniones: { votos } } });
  }
  const main = useRef<HTMLElement>(null),
    queue = useRef(Promise.resolve());
  useEffect(() => {
    api<Profile | null>("perfil")
      .then((p) => {
        if (p) {
          update(p);
          save(true);
        }
        start(true);
      })
      .catch(() =>
        fail(
          "No se pudo abrir NutriAndes. Abra el programa y vuelva a cargar esta página.",
        ),
      );
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("large", grande);
  }, [grande]);
  useEffect(() => {
    window.scrollTo(0, 0);
    main.current?.focus();
    document.title = name + " · NutriAndes";
  }, [stack]);
  function edit(p: Profile, persist = saved, erase = false) {
    update(p);
    save(persist);
    if (persist || erase)
      queue.current = queue.current.then(async () => {
        try {
          await api("perfil", erase ? undefined : p, erase ? "DELETE" : "PUT");
          fail("");
        } catch {
          fail(
            "No se pudo actualizar el almacenamiento. Compruebe la conexión y vuelva a intentarlo.",
          );
          save(false);
        }
      });
  }
  function go(name: string, f?: Food, g?: number) {
    if (!f) change(["", "", 1]);
    nav(
      name === home
        ? [{ name }]
        : [...stack, { name, f, g: g ?? f?.referencia_g }],
    );
  }
  function back() {
    nav(stack.slice(0, -1));
  }
  const choose = (f: Food, g?: number) => go(search, f, g);
  const add = (entry: Entry | Entry[]) => {
    const rows = Array.isArray(entry) ? entry : [entry];
    if (comidas.length + rows.length > 500) {
      alert(
        "No hay espacio para más porciones. Quite alguna antes de agregar más.",
      );
      return;
    }
    edit({ ...profile, comidas: [...comidas, ...rows] });
    nav([{ name: home }, { name: meals }]);
  };
  return (
    <>
      <header>
        <nav>
          <button
            className="brand"
            onClick={() => go(home)}
            aria-label="NutriAndes, inicio"
          >
            <Mark />
            NutriAndes
          </button>
          <button disabled={!ready} onClick={() => go("Mi perfil")}>
            <UserRound />
            Mi perfil
          </button>
          <button onClick={() => go(how)}>
            <Info />
            {how}
          </button>
          <button onClick={() => go(help)}>
            <CircleHelp />
            {help}
          </button>
          <button
            disabled={!ready}
            className="size"
            aria-pressed={grande}
            onClick={() => edit({ ...profile, grande: !grande })}
          >
            <b>{grande ? "A−" : "A+"}</b>
            {grande ? "Texto normal" : "Aumentar texto"}
          </button>
        </nav>
      </header>
      <Learning.Provider value={{ learned, rate, error: learnError, saved }}>
        <TastesContext.Provider value={profile.gustos || empty}>
          <main ref={main} tabIndex={-1}>
            {error && <p role="alert">{error}</p>}
            {name !== home && (
              <div className="row">
                <button onClick={back}>
                  <ArrowLeft />
                  Volver
                </button>
                <button onClick={() => go(home)}>
                  <House />
                  Inicio
                </button>
              </div>
            )}
            {!ready ? (
              !error && <p>Cargando…</p>
            ) : name === home ? (
              <Home go={go} />
            ) : name === "Mi perfil" ? (
              <ProfileEditor
                saved={saved}
                current={profile.gustos}
                apply={(gustos, persist) => {
                  edit({ ...profile, gustos }, persist);
                  go(home);
                }}
                clear={() => {
                  edit({ grande: false, comidas: [] }, false, true);
                  go(home);
                }}
              />
            ) : name === assistant || name === ideas ? (
              <Assistant
                key={name}
                planning={name === ideas}
                entries={comidas}
                add={add}
                choose={choose}
                exit={() => go(home)}
              />
            ) : name === meals ? (
              <Meals
                ideas={() => go(ideas)}
                entries={comidas}
                saved={saved}
                save={() => edit(profile, true)}
                clear={() => edit({ grande: false, comidas: [] }, false, true)}
                remove={(i) =>
                  edit({
                    ...profile,
                    comidas: comidas.filter((_, j) => i !== j),
                  })
                }
                choose={(f, g) => go(compare, f, g)}
                start={() => go(search)}
              />
            ) : name === demo ? (
              <Demo />
            ) : name === how ? (
              <>
                <h1>{how}</h1>
                <p>
                  Puede buscar un alimento, elegir cuánto va a comer y ver
                  cuánto sodio contiene. El sodio es parte de la sal. Usamos
                  pizcas y cucharaditas para ayudarle a imaginar la cantidad que
                  ya hay en la comida.
                </p>
                <h2>¿Cómo elijo qué comer?</h2>
                <p>
                  Pulse «¿Qué puedo comer?». Marque sus gustos y lo que tiene en
                  casa. Ana le mostrará ideas y cómo prepararlas. Puede cambiar
                  de idea sin guardar nada.
                </p>
                <h2>¿Cómo comparo dos alimentos?</h2>
                <p>
                  Elija una porción. Buscaremos alimentos parecidos que tengan
                  menos sodio para el mismo peso. Las recetas de casa pueden
                  variar.
                </p>
                <details>
                  <summary>Información del proyecto para estudiantes</summary>
                  <p>
                    El Atlas reúne 130 fichas. K-Means las organiza en ocho
                    grupos. Para comparar se exige misma categoría, mismo grupo
                    y menos sodio. Se excluyen bebidas, condimentos, dulces y
                    postres. Las ideas de comidas combinan ingredientes del
                    Atlas según sus respuestas.
                  </p>
                  <h2>Experimento académico</h2>
                  <p>
                    Grupo 2 · ESPE. El trabajo de Colab estudió 4.246 adultos de
                    60 años o más con datos de Estados Unidos de 2015–2016 y
                    2017 a marzo de 2020.
                  </p>
                  <button className="primary" onClick={() => go(demo)}>
                    {demo}
                  </button>
                </details>
              </>
            ) : name === help ? (
              <>
                <h1>Ayuda</h1>
                <h2>¿Qué significan las cantidades?</h2>
                <p>
                  Una pizca es lo que toma entre dos dedos y puede variar. Para
                  comparar, usamos unas 16 pizcas por cucharadita de sal de
                  mesa. Es una ayuda visual, no una cantidad que deba añadir.
                </p>
                <p>
                  La porción se pesa en gramos (g). El sodio se expresa en
                  miligramos (mg). Un gramo equivale a mil miligramos. «Sin
                  dato» significa que falta información. Un cero es un valor
                  registrado.
                </p>
                <h2>Fuentes</h2>
                <p>
                  Usamos el{" "}
                  <a href="https://doi.org/10.21071/000039">
                    Atlas de Ecuador 2025
                  </a>
                  .
                </p>
                <details>
                  <summary>Más sobre las fuentes</summary>
                  <a href="https://www.heart.org/en/health-topics/high-blood-pressure/changes-you-can-make-to-manage-high-blood-pressure/shaking-the-salt-habit-to-lower-high-blood-pressure">
                    Sal y sodio
                  </a>{" "}
                  ·{" "}
                  <a href="https://extension.illinois.edu/blogs/simply-nutritious-quick-and-delicious/2018-01-17-just-pinch">
                    Medida de una pizca
                  </a>
                  . Las ocho referencias de Bitácora USFQ se mantienen aparte.
                  La demostración usa{" "}
                  <a href="https://wwwn.cdc.gov/nchs/nhanes/">
                    NHANES de Estados Unidos
                  </a>
                  .
                </details>
                <h2>¿Qué se guarda?</h2>
                <p>
                  Puede usar todo sin cuenta. En Mi perfil o Mis comidas puede
                  activar o borrar el perfil, las comidas y el tamaño de texto.
                  No guardamos audio. El navegador puede procesar la voz en
                  línea. Puede escribir o usar botones.
                </p>
                <h2>Orientación para mayores de 60 años</h2>
                <p>
                  Si necesita orientación individual por hipertensión,
                  medicamentos, problemas renales u otras condiciones, consulte
                  con un profesional de salud. Ana es una guía virtual.
                </p>
              </>
            ) : f ? (
              <Detail
                key={stack.length}
                initial={g!}
                f={f}
                comparing={name === compare}
                choose={choose}
                add={add}
                toggle={(f, g) => go(name === compare ? search : compare, f, g)}
              />
            ) : (
              <Catalog
                mode={name}
                choose={(f) => go(name, f)}
                state={filters}
                change={change}
              />
            )}
          </main>
        </TastesContext.Provider>
      </Learning.Provider>
      <footer>
        NutriAndes · Grupo 2 ESPE{" "}
        <span>
          Estas ideas no reemplazan la orientación de un profesional de salud.
        </span>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
