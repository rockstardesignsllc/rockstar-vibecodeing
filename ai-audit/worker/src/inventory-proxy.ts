/**
 * Forwards every /inventory request to the inventory Worker. Customer URLs stay on callcoach.rockstarai.app.
 */
import type { Env } from './types';

export async function proxyInventory(request: Request, env: Env): Promise<Response> {
	if (!env.INVENTORY) {
		return new Response(JSON.stringify({ error: 'inventory service is not bound' }), {
			status: 503,
			headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
		});
	}
	return env.INVENTORY.fetch(request);
}
