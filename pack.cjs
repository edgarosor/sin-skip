const fs = require("fs"),
  read = (p) => fs.readFileSync(p, "utf8"),
  data = (p) =>
    "data:" +
    (p.endsWith("jpg")
      ? "image/jpeg"
      : p.endsWith("png")
        ? "image/png"
        : "font/woff2") +
    ";base64," +
    fs.readFileSync(p).toString("base64");
let assets = fs.readdirSync("dist/assets"),
  get = (ext) => read("dist/assets/" + assets.find((x) => x.endsWith(ext)));
let css = get(".css").replace(
  /url\(["']?\.\/([^"')]+)["']?\)/g,
  (m, f) => "url(" + data("dist/assets/" + f) + ")",
);
let js = get(".js").replaceAll("</script", "<\\/script");
let map = Object.fromEntries(
  fs.readdirSync("public").map((f) => [f, data("public/" + f)]),
);
fs.writeFileSync(
  "AURA.html",
  '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>SIN SKIP</title><style>' +
    css +
    '</style><div id="root"></div><script type=module>window.art=' +
    JSON.stringify(map) +
    ";" +
    js +
    "</script></html>",
);
