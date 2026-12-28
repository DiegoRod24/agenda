import worker from '../../src/worker.js';

// Cloudflare Pages routes every /api/* request here. Static files stay in public/.
export function onRequest(context) {
  return worker.fetch(context.request, context.env);
}
