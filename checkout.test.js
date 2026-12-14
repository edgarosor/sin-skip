import test from "node:test";
import assert from "node:assert/strict";
import checkout, { order } from "./api/checkout.js";
import catalog from "./catalog.json" with { type: "json" };
const ids = catalog.map((x) => x.id);
test("Precio y envío", () => {
  for (let n = 1; n <= 16; n++) {
    const params = order(ids.slice(0, n), "https://example.org");
    assert.equal(params.get("line_items[0][price_data][unit_amount]"), "945");
    assert.equal(
      params.get(
        "shipping_options[0][shipping_rate_data][fixed_amount][amount]",
      ),
      n >= 8 ? "0" : "490",
    );
  }
});
test("Carritos no válidos", () => {
  for (const bad of [[], [ids[0], ids[0]], ["falso"], null])
    assert.throws(() => order(bad, ""));
});
test("No acepta claves reales", async () => {
  process.env.STRIPE_SECRET_KEY = "sk_live_dummy";
  process.env.STORE_ORIGIN = "https://example.org";
  await checkout(
    {},
    {
      setHeader() {},
      status(code) {
        assert.equal(code, 503);
        return { json() {} };
      },
    },
  );
});
