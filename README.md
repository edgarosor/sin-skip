# SIN SKIP · Stripe Checkout en pruebas

Usa Node 24, npm ci, node --test checkout.test.js y npm run build. Despliega este directorio completo en Vercel. El sitio y la función /api/checkout deben compartir dominio. Configura STRIPE_SECRET_KEY como secreto de prueba en el alojamiento y STORE_ORIGIN con la URL HTTPS del sitio sin barra final. Vuelve a desplegar. No incluyas secretos en Git ni en variables VITE_.

Solo admite modo de prueba. Comprueba el pago y la cancelación en Stripe. Antes de vender hay que implementar la gestión de pedidos con webhooks verificados, validar la cobertura de envío peninsular (actualmente permite toda España) y confirmar los permisos de las portadas. GitHub Pages por sí solo no ejecuta la función.
