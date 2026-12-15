# SIN SKIP
Producción en Netlify, Node 24. Ejecutar npm ci, npm test y npm run build.
La función /api/checkout requiere STRIPE_SECRET_KEY de producción y STRIPE_WEBHOOK_SECRET del endpoint /api/webhook. Guardar ambos solo en Netlify. Suscribir checkout.session.completed y checkout.session.async_payment_succeeded. El dominio se obtiene de URL de Netlify.
Procesar manualmente en Stripe los pagos confirmados con metadata store sin-skip-v1 y payment_verified yes. La referencia y los identificadores de cuadros están en reference e items. En pedidos grandes hay que incluir también items_2, items_3 y los siguientes en orden numérico. La dirección figura en shipping. No enviar pedidos dos veces. No hay automatización logística.
