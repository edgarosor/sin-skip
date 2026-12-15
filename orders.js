import Stripe from "stripe";
import catalog from "./catalog.json" with { type: "json" };
import { randomInt, createHash } from "node:crypto";
const products = new Map(catalog.map((x) => [x.id, x]));
const store = "sin-skip-v1";
const account = "acct_1UQQPXAiO5NYKHX8";
const hash = (v) => createHash("sha256").update(v).digest("hex");
const amount = (n) => n * 945 + (n < 8 ? 490 : 0);
export function order(ids, address, token, origin) {
  if (
    !Array.isArray(ids) ||
    !ids.length ||
    ids.length > products.size ||
    new Set(ids).size !== ids.length ||
    ids.some((id) => !products.has(id))
  )
    throw Error("cart");
  if (!/^[a-f0-9-]{36}$/.test(token) || typeof token !== "string")
    throw Error("token");
  for (const field of ["name", "city", "line1", "postal_code"])
    if (
      typeof address?.[field] !== "string" ||
      address[field].trim().length < 2 ||
      address[field].length > 120
    )
      throw Error("address");
  const { name, city, line1, postal_code } = address;
  if (!/^(?!07|35|38)(0[1-9]|[1-4][0-9]|50)[0-9]{3}$/.test(postal_code))
    throw Error("postcode");
  const metadata = {
    store,

    reference: token.slice(0, 8).toUpperCase(),
  };
  let part = 1,
    field = "items";
  for (const id of ids) {
    if ((metadata[field]?.length ?? 0) + id.length + 1 > 500)
      field = "items_" + ++part;
    metadata[field] = metadata[field] ? metadata[field] + "," + id : id;
  }
  return {
    mode: "payment",
    allowed_payment_method_types: ["card"],
    adaptive_pricing: { enabled: false },
    locale: "es",
    integration_identifier:
      "sin_skip_" +
      Array.from(hash(token).slice(0, 8), (c) =>
        String.fromCharCode(97 + parseInt(c, 16)),
      ).join(""),
    success_url: origin + "/?checkout=return&session_id={CHECKOUT_SESSION_ID}",
    cancel_url: origin + "/?checkout=cancel",
    metadata: { ...metadata, proof: hash(token) },
    payment_intent_data: {
      description: "SIN SKIP · " + metadata.reference,
      metadata,
      shipping: { name, address: { line1, city, postal_code, country: "ES" } },
    },
    line_items: [
      ...ids.map((id) => ({
        quantity: 1,
        price_data: {
          currency: "eur",
          unit_amount: 945,
          product_data: { name: products.get(id).name, metadata: { sku: id } },
        },
      })),
      ...(ids.length < 8
        ? [
            {
              quantity: 1,
              price_data: {
                currency: "eur",
                unit_amount: 490,
                product_data: { name: "Envío peninsular" },
              },
            },
          ]
        : []),
    ],
  };
}
export async function register(client, s) {
  if (
    !s.livemode ||
    s.metadata?.store !== store ||
    s.payment_status !== "paid" ||
    s.currency !== "eur"
  )
    return false;
  const ids = s.metadata.items.split(",");
  for (let i = 2; s.metadata["items_" + i]; i++) {
    ids.push(...s.metadata["items_" + i].split(","));
  }
  if (
    !ids.length ||
    new Set(ids).size !== ids.length ||
    !ids.every((id) => products.has(id)) ||
    s.amount_total !== amount(ids.length)
  )
    throw Error("mismatch");
  await client.paymentIntents.update(
    s.payment_intent,
    { metadata: { payment_verified: "yes", checkout: s.id } },
    { idempotencyKey: "paid-" + s.id },
  );
  return true;
}
export async function handler(req, env) {
  const reply = (data, status = 200) =>
    Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
  const key = env.STRIPE_SECRET_KEY?.trim(),
    secret = env.STRIPE_WEBHOOK_SECRET?.trim(),
    origin = env.STORE_ORIGIN || "https://sin-skip.netlify.app";
  const pending = [];
  if (!/^(sk|rk)_live_/.test(key || ""))
    pending.push(
      !key
        ? "missing-key"
        : /^(sk|rk)_test_/.test(key)
          ? "test-mode"
          : "key-format",
    );
  if (!secret?.startsWith("whsec_"))
    pending.push(secret ? "signature-format" : "missing-signature");
  if (!/^https:\/\/[a-z0-9.-]+$/.test(origin)) pending.push("origin");
  const webhook = new URL(req.url).pathname.endsWith("/webhook");
  if (req.method !== "POST") return reply({}, 405);
  if (pending.length) return reply({ error: "Pendiente de activación" }, 503);
  const stripe = new Stripe(key, {
    stripeAccount: account,
    timeout: 8000,
    maxNetworkRetries: 1,
    appInfo: { name: "SIN SKIP", version: "1.0.0" },
  });
  if (webhook) {
    let event;
    try {
      event = stripe.webhooks.constructEvent(
        await req.text(),
        req.headers.get("stripe-signature"),
        secret,
      );
    } catch (error) {
      return reply({}, 400);
    }
    if (
      event.livemode &&
      [
        "checkout.session.completed",
        "checkout.session.async_payment_succeeded",
      ].includes(event.type)
    )
      await register(stripe, event.data.object);
    return reply({ received: true });
  }
  if (
    req.headers.get("origin") !== origin ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return reply({}, 403);
  try {
    const { ids, address, token, session } = await req.json();
    if (session) {
      if (!/^cs_live_[a-zA-Z0-9]+$/.test(session) || typeof token !== "string")
        return reply({}, 400);
      const s = await stripe.checkout.sessions.retrieve(session);
      if (s.metadata?.proof !== hash(token)) return reply({}, 403);
      return reply({
        paid: await register(stripe, s),
        reference: s.metadata.reference,
      });
    }
    let body;
    try {
      body = order(ids, address, token, origin);
    } catch (error) {
      return reply(
        { error: "Revisa la dirección y el código postal peninsular." },
        400,
      );
    }
    const s = await stripe.checkout.sessions.create(body, {
      idempotencyKey: "order-" + token,
    });
    if (!s.livemode || !s.url?.startsWith("https://checkout.stripe.com/"))
      throw Error();
    return reply({ url: s.url });
  } catch (error) {
    console.error(
      "checkout",
      error.type,
      error.code,
      error.param,
      error.statusCode,
    );
    return reply({}, 502);
  }
}
