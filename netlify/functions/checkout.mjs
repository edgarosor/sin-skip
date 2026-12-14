import {handler} from '../../orders.js'
export default request => handler(request,{STRIPE_SECRET_KEY:Netlify.env.get('STRIPE_SECRET_KEY'), STRIPE_WEBHOOK_SECRET:Netlify.env.get('STRIPE_WEBHOOK_SECRET'), STORE_ORIGIN:Netlify.env.get('URL')})
export const config={path:'/api/checkout'}
