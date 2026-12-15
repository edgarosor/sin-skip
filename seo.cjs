const fs = require("fs"),
  items = require("./catalog.json"),
  base = fs.readFileSync("dist/index.html", "utf8");
function page(id, title, description, content) {
  fs.writeFileSync(
    "dist/" + id + ".html",
    base
      .replace(
        /<title>.*?<\/title>/,
        "<title>" +
          title +
          '</title><meta name="description" content="' +
          description +
          '">',
      )
      .replace('<div id="root"></div>', '<div id="root">' + content + "</div>"),
  );
}
for (let x of items)
  page(
    x.id,
    x.name,
    x.description,
    "<h1>" +
      x.name +
      "</h1><p>" +
      x.description +
      '</p><img src="' +
      x.id +
      '.jpg" alt="' +
      x.name +
      '">',
  );
page(
  "index",
  "SIN SKIP · Cuadros de álbumes musicales",
  "Cuadros de Bad Bunny, La Pantera, Lucho RK, Jay Wheeler, Mora, Morat, Quevedo y Rosalía con marco negro de 30 × 40 cm y código QR de Spotify.",
  items.map((x) => '<a href="' + x.id + '.html">' + x.name + "</a>").join(" "),
);
