const shop = new URL("https://sin-skip.netlify.app/");
const product = location.pathname.split("/").pop();
if (/^(bad-bunny|la-pantera|lucho-rk)-[a-z0-9-]+\.html$/.test(product)) shop.pathname = product;
if (/^#[a-z0-9-]+$/.test(location.hash)) shop.hash = location.hash;
location.replace(shop.href);
