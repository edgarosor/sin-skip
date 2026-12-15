import React, { useState as state, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { motion as M, AnimatePresence, MotionConfig } from "framer-motion";
import {
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  ShoppingBag,
  Heart,
  X,
  Menu,
  Maximize2,
  SlidersHorizontal,
  Trash2,
  Armchair,
  ChevronDown,
} from "lucide-react";
import "@fontsource-variable/exo";
import "./style.css";
import catalog from "./catalog.json";
const reference = 1890,
  discount = 50,
  sale = Math.round((reference * (100 - discount)) / 100) / 100;
function Price() {
  return (
    <span className="offer">
      <strong>{money(sale)}</strong>
      <s aria-label="Precio de referencia">{money(reference / 100)}</s>
      <span>−{discount} %</span>
    </span>
  );
}
const works = catalog.map((x) => ({
  ...x,
  w: 30,
  h: 40,
  p: sale,
  img: window.art?.[x.id + ".jpg"] || x.id + ".jpg",
}));
const styles = [
    "Bad Bunny",
    "La Pantera",
    "Lucho RK",
    "J Balvin",
    "Jay Wheeler",
    "Mora",
    "Morat",
    "Quevedo",
    "Rosalía",
  ],
  colors = ["#e8562a", "#417eab", "#272727", "#dbccbd", "#59704b", "#fed42a"],
  frames = ["Negro mate"],
  fees = [0],
  rooms = ["Cuadro", "Sala", "Dormitorio", "Oficina"],
  money = (n) =>
    n.toLocaleString("es-ES", { style: "currency", currency: "EUR" }),
  info = (x) => x.artist + "   ·   30 × 40 cm   ·   Marco negro";
const initial = works.find(
  (x) =>
    location.pathname.endsWith("/" + x.id + ".html") ||
    location.hash === "#" + x.id,
);
const saved = (k) =>
  JSON.parse(localStorage.getItem("aura-music-" + k) || "[]");
const normalize = (v) =>
  v
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
const logoURL = window.art?.["sinskip.png"] || "sinskip.png";
function Logo() {
  return (
    <span className="sin-logo">
      <img src={logoURL} alt="SIN SKIP" />
    </span>
  );
}
function Intro() {
  const [visible, show] = state(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const icon = document.createElement("link");
    icon.rel = "icon";
    icon.href = logoURL;
    document.head.append(icon);
    if (!visible) return;
    let alive = true;
    const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const ready = Array.from(
      document.querySelectorAll(".brand img,.hero-frame img"),
    ).map((img) => img.decode());
    Promise.race([
      Promise.all([
        delay(1650),
        Promise.allSettled([...ready, document.fonts.ready]),
      ]),
      delay(3200),
    ]).then(() => {
      if (alive) show(false);
    });
    const skip = (e) => {
      if (e.key === "Escape") show(false);
    };
    window.addEventListener("keydown", skip);
    return () => {
      alive = false;
      window.removeEventListener("keydown", skip);
    };
  }, []);
  return (
    <AnimatePresence>
      {visible && (
        <M.div
          key="intro"
          className="intro"
          exit={{
            clipPath: "inset(0 0 100% 0)",
            transition: { duration: 0.52, ease: [0.77, 0, 0.18, 1] },
          }}
          initial={{ clipPath: "inset(0 0 0% 0)" }}
          onClick={() => show(false)}
        >
          <div className="record">
            <div className="grooves" />
            <div className="labelDisc">
              <Logo />
            </div>
          </div>
          <div className="beats" aria-hidden="true">
            {Array.from({ length: 25 }, (_, j) => (
              <span
                key={j}
                style={{
                  animationDelay: -j * 0.083 + "s",
                  height: 10 + 22 * Math.sin((j * Math.PI) / 24) ** 2 + "px",
                }}
              />
            ))}
          </div>
          <button className="skip">
            Saltar intro <ArrowRight size={16} />
          </button>
        </M.div>
      )}
    </AnimatePresence>
  );
}
async function stripe(payload) {
  const response = await fetch("/api/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw Error();
  return response.json();
}
function App() {
  const [busy, setBusy] = state(false),
    [error, setError] = state("");
  const [ref, setRef] = state("");
  async function pay(event) {
    event.preventDefault();
    const address = Object.fromEntries(new FormData(event.currentTarget));
    if (
      !/^(?!07|35|38)(0[1-9]|[1-4][0-9]|50)[0-9]{3}$/.test(address.postal_code)
    ) {
      setError("Solo enviamos a España peninsular. Revisa el código postal.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const ids = cart.map((x) => x.id);
      const token = crypto.randomUUID();
      sessionStorage.setItem("order-proof", token);
      const { url } = await stripe({ ids, address, token });
      if (!url?.startsWith("https://checkout.stripe.com/")) throw Error();
      sessionStorage.setItem("checkout-items", JSON.stringify(ids));
      location.assign(url);
    } catch {
      setError("Stripe no está disponible. Conservamos tu carrito.");
      setBusy(false);
    }
  }
  useEffect(() => {
    const query = new URLSearchParams(location.search);
    if (!query.has("checkout")) return;
    history.replaceState(null, "", location.pathname);
    if (query.get("checkout") === "cancel") {
      P("Carrito");
      return;
    }
    const session = query.get("session_id");
    if (!session) return;
    P("Comprobando pago");
    stripe({ session, token: sessionStorage.getItem("order-proof") })
      .then(({ paid, reference }) => {
        if (!paid) throw Error();
        const ids = JSON.parse(
          sessionStorage.getItem("checkout-items") || "[]",
        );
        C((prev) => prev.filter((x) => !ids.includes(x.id)));
        sessionStorage.removeItem("checkout-items");
        setRef(reference);
        P("Pago confirmado");
      })
      .catch(() => P("Pago sin confirmar"));
  }, []);

  const [i, I] = state(0),
    [a, A] = state(initial || works[0]),
    [r, R] = state(0),
    [f, F] = state(0),
    [panel, P] = state(initial ? "Detalle" : ""),
    [fav, H] = state(saved("fav")),
    [cart, C] = state(
      saved("cart").map((x) => ({
        ...works.find((w) => w.id === x.id),
        f: x.f,
      })),
    ),
    [s, S] = state(-1),
    [c, B] = state(-1),
    [query, Q] = state(""),
    [filters, G] = state(false),
    [active, N] = state("Inicio");
  const hero = works[[5, 10, 15][i]],
    close = () => P(""),
    open = (x, n = 0) => {
      A(x);
      F(0);
      R(n);
      P("Detalle");
    },
    list = works.filter(
      (x) =>
        (s < 0 || x.artist.split(" x ").includes(styles[s])) &&
        (c < 0 || x.c === c) &&
        normalize(x.name).includes(normalize(query)),
    ),
    reset = () => {
      S(-1);
      Q("");
      B(-1);
    },
    total = cart.reduce((v, x) => v + x.p + fees[x.f], 0),
    shipping = total >= 75 || !total ? 0 : 4.9;
  useEffect(() => {
    localStorage.setItem(
      "aura-music-cart",
      JSON.stringify(cart.map(({ id, f }) => ({ id, f }))),
    );
    localStorage.setItem("aura-music-fav", JSON.stringify(fav));
  }, [cart, fav]);
  useEffect(() => {
    document.body.style.overflow = panel ? "hidden" : "";
    const esc = (e) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [panel]);
  useEffect(() => {
    document.title =
      panel === "Detalle"
        ? a.name + " · SIN SKIP"
        : "SIN SKIP · Cuadros de álbumes musicales";
    if (panel === "Detalle")
      history.replaceState(null, "", window.art ? "#" + a.id : a.id + ".html");
    else if (
      location.hash.slice(1) === a.id ||
      location.pathname.endsWith(a.id + ".html")
    )
      history.replaceState(
        null,
        "",
        window.art ? location.pathname : "index.html",
      );
  }, [panel, a]);
  const nav = ["Inicio", "Galería", "La colección"].map((n) => (
    <a
      key={n}
      className={active === n ? "current" : ""}
      onClick={() => {
        N(n);
        close();
      }}
      href={"#" + n.replaceAll(" ", "-")}
    >
      {n}
    </a>
  ));
  function heart(x) {
    let on = fav.includes(x.id);
    return (
      <button
        aria-label="Favorito"
        aria-pressed={on}
        onClick={() => H(on ? fav.filter((v) => v !== x.id) : [...fav, x.id])}
      >
        <Heart fill={on ? "#fff" : "none"} />
      </button>
    );
  }
  return (
    <>
      <Intro />
      <header id="Inicio" className="flex items-center justify-between">
        <a href="#Inicio" className="brand flex items-center">
          <Logo />
        </a>
        <nav className="hidden md:flex">{nav}</nav>
        <div className="flex items-center gap-6">
          <button aria-label="Favoritos" onClick={() => P("Favoritos")}>
            <Heart fill={fav.length ? "#fff" : "none"} />
          </button>
          <button
            className="flex items-center gap-2"
            onClick={() => P("Carrito")}
            aria-label="Carrito"
          >
            <ShoppingBag />
            <b>{cart.length}</b>
          </button>
          <button
            className="md:hidden"
            aria-label="Menú"
            onClick={() => P("Menú")}
          >
            <Menu />
          </button>
        </div>
      </header>
      <main>
        <section className="hero">
          <div className="copy">
            <div className="label">Álbum destacado del mes</div>
            <M.div
              key={i}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65 }}
            >
              <h1>
                {["Un Verano", "London", "Ta"][i]}{" "}
                <i>{["Sin Ti", "Blue", "Fácil"][i]}</i>
              </h1>
              <p>{info(hero)}</p>
              <div className="price">
                <Price />
              </div>
              <M.button
                className="cta"
                onPointerMove={(e) => {
                  let box = e.currentTarget.getBoundingClientRect();
                  e.currentTarget.style.translate =
                    (e.clientX - box.x - box.width / 2) * 0.09 +
                    "px " +
                    (e.clientY - box.y - box.height / 2) * 0.15 +
                    "px";
                }}
                onPointerLeave={(e) =>
                  (e.currentTarget.style.translate = "0px")
                }
                onClick={() => open(hero)}
              >
                Ver cuadro <ArrowUpRight size={20} />
              </M.button>
            </M.div>
            <div className="controls flex items-center gap-3">
              {[-1, 1].map((d) => (
                <button
                  key={d}
                  aria-label={d < 0 ? "Anterior" : "Siguiente"}
                  onClick={() => I((i + d + 3) % 3)}
                >
                  {d < 0 ? <ArrowLeft /> : <ArrowRight />}
                </button>
              ))}
              <span className="ml-5">0{i + 1}</span>
              <div className="track">
                <M.div animate={{ x: i * 100 + "%" }} />
              </div>
              <span className="text-neutral-500">03</span>
            </div>
          </div>
          <button
            className="wall"
            aria-label="Ampliar cuadro"
            onClick={() => open(hero)}
          >
            <M.span
              className="hero-frame"
              key={i}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7 }}
            >
              <img alt={hero.name} src={hero.img} />
            </M.span>
            <span>
              <Maximize2 size={19} />
            </span>
          </button>
        </section>
        <section className="pad" id="Galería">
          <div className="flex justify-between items-center">
            <h2>Galería</h2>
            <button className="pill flex gap-3" onClick={() => G(!filters)}>
              <SlidersHorizontal size={17} />
              Filtros {filters ? "−" : "+"}
            </button>
          </div>
          <div className="flex flex-wrap gap-2 my-7">
            <input
              className="pill grow min-w-0 basis-full"
              type="search"
              aria-label="Buscar álbum o artista"
              placeholder="Buscar álbum o artista"
              value={query}
              onChange={(e) => Q(e.target.value)}
            />
            {["Todo", ...styles].map((n, j) => (
              <button
                key={n}
                className={"pill " + (s === j - 1 ? "on" : "")}
                onClick={() => S(j - 1)}
              >
                {n}
              </button>
            ))}
          </div>
          {filters && (
            <M.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-wrap gap-8 pb-9 items-center"
            >
              <div className="flex gap-3">
                {colors.map((v, j) => (
                  <button
                    key={v}
                    aria-label={
                      ["Rojo", "Azul", "Negro", "Neutro", "Verde", "Amarillo"][
                        j
                      ]
                    }
                    style={{
                      background: v,
                      outline: c === j ? "2px solid white" : "",
                    }}
                    className="size-7 rounded-full border border-white/30 outline-offset-2"
                    onClick={() => B(c === j ? -1 : j)}
                  />
                ))}
              </div>
              <button onClick={reset}>Restablecer</button>
            </M.div>
          )}
          {!list.length && (
            <button onClick={reset}>Sin coincidencias · Mostrar todas</button>
          )}
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-7">
            {list.map((x) => (
              <M.article
                layout
                key={x.id}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="break-inside-avoid pb-10"
              >
                <div className="card">
                  <button className="w-full" onClick={() => open(x)}>
                    <img
                      loading="lazy"
                      alt={x.name}
                      src={x.img}
                      style={{ aspectRatio: x.w / x.h }}
                    />
                    <span>{info(x)}</span>
                  </button>
                  {heart(x)}
                  <button className="preview" onClick={() => open(x, 1)}>
                    <Armchair size={17} />
                    Vista en pared
                  </button>
                </div>
                <div className="flex flex-wrap justify-between gap-2 items-center mt-3">
                  <div>
                    <p>{x.artist}</p>
                    <h3>
                      <a
                        href={window.art ? "#" + x.id : x.id + ".html"}
                        onClick={(e) => {
                          if (!e.metaKey && !e.ctrlKey) {
                            e.preventDefault();
                            open(x);
                          }
                        }}
                      >
                        {x.title}
                      </a>
                    </h3>
                  </div>
                  <Price />
                </div>
              </M.article>
            ))}
          </div>
        </section>
        <M.section
          id="La-colección"
          initial={{ opacity: 0, y: 45 }}
          whileInView={{ opacity: 1, y: 0 }}
          className="pad grid md:grid-cols-2 items-center gap-12 bg-neutral-900"
        >
          <img src={works[7].img} alt={works[7].name} loading="lazy" />
          <div>
            <div className="label">La colección</div>
            <h2 className="my-6">
              Tu música favorita también merece un lugar en tu pared.
            </h2>
            <p>
              Elige el álbum que te recuerda a un viaje, a un verano o a alguien
              especial. Cada cuadro reúne la portada, las canciones y los
              colores del disco en un marco negro de 30 × 40 cm.
            </p>
            <h3 className="mt-6">Escanea y escucha.</h3>
            <p>
              Abre la cámara de tu móvil y escanea el código QR para escuchar el
              álbum en Spotify.
            </p>
          </div>
        </M.section>
      </main>
      <AnimatePresence>
        {panel && (
          <M.div
            className="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
          >
            <M.div
              role="dialog"
              aria-modal="true"
              aria-label={panel}
              initial={{ x: panel === "Detalle" ? 0 : 400 }}
              animate={{ x: 0 }}
              exit={{ x: panel === "Detalle" ? 0 : 400 }}
              transition={{ duration: 0.32 }}
              className={panel === "Detalle" ? "detail" : "drawer"}
              onClick={(e) => e.stopPropagation()}
            >
              <button className="close" aria-label="Cerrar" onClick={close}>
                <X />
              </button>
              {panel === "Detalle" ? (
                <>
                  <div>
                    {r ? (
                      <M.div
                        key={r}
                        initial={{ opacity: 0.75 }}
                        animate={{ opacity: 1 }}
                        className={"space scene room" + r}
                        style={{
                          backgroundImage:
                            'url("' +
                            (window.art?.[rooms[r].toLowerCase() + ".png"] ||
                              rooms[r].toLowerCase() + ".png") +
                            '")',
                        }}
                      >
                        <div className="mounted">
                          <img src={a.img} alt={a.name + " en " + rooms[r]} />
                        </div>
                      </M.div>
                    ) : (
                      <div className="space room0">
                        <img src={a.img} alt={a.name} />
                      </div>
                    )}
                    <div className="flex flex-wrap gap-1 justify-center py-4">
                      {rooms.map((v, j) => (
                        <button
                          key={v}
                          onClick={() => R(j)}
                          className={"pill " + (r === j ? "on" : "")}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="p-7 self-center product">
                    <div className="flex items-center justify-between">
                      <h3>{a.name}</h3>
                      {heart(a)}
                    </div>
                    <p className="my-4">{a.description}</p>
                    <details open>
                      <summary>Detalles del producto</summary>
                      <ul className="list-disc ml-5 my-3">
                        <li>30 × 40 cm con marco negro minimalista.</li>
                        <li>Portada del álbum y listado de canciones.</li>
                        <li>Paleta de colores inspirada en el álbum.</li>
                        <li>Código QR con acceso directo a Spotify.</li>
                        <li>Ideal para regalar a los amantes de la música.</li>
                      </ul>
                    </details>
                    <p>
                      <strong>Escanea y escucha.</strong> Abre la cámara de tu
                      móvil, escanea el código QR y disfruta de tu álbum
                      favorito directamente en Spotify.
                    </p>
                    <a
                      className="listen"
                      href={a.spotify}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Escuchar en Spotify ↗
                    </a>
                    <div className="price">
                      <Price />
                    </div>
                    <button
                      className="cta w-full mt-5"
                      onClick={() => {
                        C([...cart.filter((x) => x.id !== a.id), { ...a, f }]);
                        P("Carrito");
                      }}
                    >
                      {cart.some((x) => x.id === a.id)
                        ? "Actualizar carrito"
                        : "Añadir al carrito"}
                      <ShoppingBag size={18} />
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h3 className="mb-8">{panel}</h3>
                  {panel === "Menú" && <div className="grid gap-6">{nav}</div>}
                  {panel === "Favoritos" &&
                    !fav.length &&
                    "Todavía no has guardado obras."}
                  {panel === "Carrito" &&
                    !cart.length &&
                    "Tu carrito está vacío."}
                  {(panel === "Carrito" || panel === "Favoritos") &&
                    (panel === "Carrito"
                      ? cart
                      : works.filter((x) => fav.includes(x.id))
                    ).map((x) => (
                      <div
                        key={x.id}
                        className="flex items-center justify-between mb-6"
                      >
                        <button
                          className="flex gap-4 text-left items-center"
                          onClick={() => {
                            open(x);
                            F(x.f || 0);
                          }}
                        >
                          <img
                            alt={x.name}
                            src={x.img}
                            className="w-16 h-20 object-cover"
                          />
                          <div>
                            {x.title}
                            <p>{frames[x.f]}</p>
                            <Price />
                          </div>
                        </button>
                        {panel === "Carrito" ? (
                          <button
                            aria-label="Eliminar"
                            onClick={() => C(cart.filter((v) => v.id !== x.id))}
                          >
                            <Trash2 />
                          </button>
                        ) : (
                          heart(x)
                        )}
                      </div>
                    ))}
                  {(panel === "Carrito" || panel === "Envío") && total > 0 && (
                    <>
                      <div className="border-t border-neutral-600 py-5">
                        <p>
                          Ahorro del {discount} % ·{" "}
                          {money(cart.length * (reference / 100 - sale))}
                        </p>
                        <p>Subtotal · {money(total)}</p>
                        <p>
                          Envío peninsular ·{" "}
                          {shipping ? money(shipping) : "Gratis"}
                        </p>
                        <small>Envío gratuito desde 75 €</small>
                        <h3 className="my-4">
                          Total {money(total + shipping)}
                        </h3>
                      </div>
                      <form onSubmit={pay}>
                        <h3>Dirección de envío</h3>
                        <p>Solo España peninsular</p>
                        {[
                          ["name", "Nombre y apellidos", "name"],
                          ["line1", "Calle, número y piso", "street-address"],
                          ["city", "Localidad", "address-level2"],
                          ["postal_code", "Código postal", "postal-code"],
                        ].map(([key, title, auto]) => (
                          <input
                            key={key}
                            name={key}
                            aria-label={title}
                            autoComplete={auto}
                            placeholder={title}
                            minLength={2}
                            maxLength={key === "postal_code" ? 5 : 120}
                            required
                          />
                        ))}
                        <p className="mt-4">
                          Pago con tarjeta o Apple Pay en dispositivos
                          compatibles.
                        </p>
                        <button className="cta mt-4" disabled={busy}>
                          {busy ? "Abriendo Stripe…" : "Pagar con Stripe"}{" "}
                          <ArrowRight />
                        </button>
                      </form>
                      {error && <p role="alert">{error}</p>}
                    </>
                  )}
                  {panel === "Pago confirmado" && (
                    <p>Gracias por tu compra. Tu referencia es {ref}.</p>
                  )}
                  {panel === "Pago sin confirmar" && (
                    <p>
                      No se pudo verificar el pago. Comprueba el cargo antes de
                      volver a pagar. Conservamos tu carrito.
                    </p>
                  )}
                </>
              )}
            </M.div>
          </M.div>
        )}
      </AnimatePresence>
    </>
  );
}
createRoot(document.querySelector("#root")).render(
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>,
);
