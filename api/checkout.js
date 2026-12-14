import catalog from "../catalog.json" with { type: "json" };
const products = new Map(catalog.map((x) => [x.id, x]));
export function order(ids, origin) {
  if (
    !Array.isArray(ids) ||
    !ids.length ||
    ids.length > products.size ||
    new Set(ids).size !== ids.length ||
    ids.some((id) => !products.has(id))
  )
    throw Error("Invalid cart");
  const shipping = ids.length * 945 >= 7500 ? 0 : 490;
  const params = new URLSearchParams({
    mode: "payment",
    success_url: origin + "/?checkout=return&session_id={CHECKOUT_SESSION_ID}",
    cancel_url: origin + "/?checkout=cancel",
    "shipping_address_collection[allowed_countries][0]": "ES",
    "shipping_options[0][shipping_rate_data][type]": "fixed_amount",
    "shipping_options[0][shipping_rate_data][display_name]": "Envío peninsular",
    "shipping_options[0][shipping_rate_data][fixed_amount][currency]": "eur",
    "shipping_options[0][shipping_rate_data][fixed_amount][amount]":
      String(shipping),
  });
  ids.forEach((id, i) => {
    const prefix = "line_items[" + i + "]";
    params.set(prefix + "[quantity]", "1");
    params.set(prefix + "[price_data][currency]", "eur");
    params.set(prefix + "[price_data][unit_amount]", "945");
    params.set(
      prefix + "[price_data][product_data][name]",
      products.get(id).name,
    );
    params.set(prefix + "[price_data][product_data][metadata][sku]", id);
  });
  return params;
}
export default async function checkout(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const key = process.env.STRIPE_SECRET_KEY,
    origin = process.env.STORE_ORIGIN;
  if (
    !/^(sk|rk)_test_/.test(key || "") ||
    !/^https:\/\/[a-z0-9.-]+$/.test(origin || "")
  )
    return res
      .status(503)
      .json({ error: "Pago de prueba pendiente de configuración" });
  if (
    req.method !== "POST" ||
    req.headers.origin !== origin ||
    !req.headers["content-type"]?.startsWith("application/json")
  )
    return res.status(403).end();
  const { ids, session } = req.body || {};
  const headers = { Authorization: "Bearer " + key };
  const url = "https://api.stripe.com/v1/checkout/sessions";
  try {
    if (session) {
      if (!/^cs_test_[a-zA-Z0-9]+$/.test(session)) return res.status(400).end();
      const check = await fetch(url + "/" + session, { headers });
      const data = await check.json();
      return res.json({
        paid:
          check.ok &&
          data.livemode === false &&
          data.payment_status === "paid" &&
          data.success_url?.startsWith(origin + "/?checkout=return"),
      });
    }
    let body;
    try {
      body = order(ids, origin);
    } catch {
      return res.status(400).end();
    }
    const result = await fetch(url, { method: "POST", headers, body });
    const data = await result.json();
    if (
      !result.ok ||
      data.livemode !== false ||
      !data.url?.startsWith("https://checkout.stripe.com/")
    )
      throw Error();
    return res.json({ url: data.url });
  } catch {
    return res.status(502).json({ error: "No se pudo contactar con Stripe" });
  }
}
