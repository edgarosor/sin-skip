import test from "node:test";
import assert from "node:assert/strict";
import { order, register, handler } from "./orders.js";
import catalog from "./catalog.json" with { type: "json" };
const ids = catalog.map((x) => x.id),
  address = {
    name: "Cliente Prueba",
    line1: "Calle Prueba 1",
    city: "Madrid",
    postal_code: "28001",
  },
  token = crypto.randomUUID();
test("Todos los tamaños de carrito y umbral del envío", () => {
  for (let n = 1; n <= ids.length; n++) {
    const data = order(ids.slice(0, n), address, token, "https://example.org");
    assert.equal(
      data.line_items.reduce((a, x) => a + x.price_data.unit_amount, 0),
      945 * n + (n >= 8 ? 0 : 490),
    );
    const chunks = Object.entries(data.metadata)
      .filter(([key]) => key.startsWith("items"))
      .map(([, value]) => value);
    assert.ok(chunks.every((value) => value.length <= 500));
    assert.deepEqual(chunks.join(",").split(","), ids.slice(0, n));
  }
});
test("Solo destinos peninsulares y referencias válidas", () => {
  for (const postal_code of [
    "35001",
    "38001",
    "07001",
    "51001",
    "52001",
    "00000",
    "abcde",
  ])
    assert.throws(() => order(ids, { ...address, postal_code }, token));
  for (const bad of [[], [ids[0], ids[0]], ["falso"], null])
    assert.throws(() => order(bad, address, token));
});
test("Verificación idempotente y rechazo de importes incorrectos", async () => {
  const { metadata } = order(ids, address, token, "https://example.org");
  const calls = new Set(),
    client = {
      paymentIntents: {
        update: async (id, data, opts) => calls.add(opts.idempotencyKey),
      },
    };
  const s = {
    id: "cs_live_example",
    payment_status: "paid",
    livemode: true,
    metadata,
    currency: "eur",
    amount_total: 945 * ids.length,
  };
  assert.equal(
    await register(client, { ...s, payment_status: "unpaid" }),
    false,
  );
  await assert.rejects(register(client, { ...s, amount_total: 1 }));
  await register(client, s);
  await register(client, s);
  assert.equal(calls.size, 1);
});
test("Cierre sin secretos y rechazo de webhook sin firma", async () => {
  const request = new Request("https://example.org/api/webhook", {
    method: "POST",
    body: "{}",
  });
  assert.equal((await handler(request, {})).status, 503);
  assert.equal(
    (
      await handler(request, {
        STRIPE_SECRET_KEY: "sk_live_dummy",
        STRIPE_WEBHOOK_SECRET: "whsec_dummy",
        STORE_ORIGIN: "https://example.org",
      })
    ).status,
    400,
  );
});
