/**
 * A small stateless MCP server (Streamable HTTP transport, JSON responses) for one dealer's inventory. HighLevel's
 * Conversation AI connects to it as a custom MCP server by URL; the URL carries the dealer's access token.
 */
import type { InventoryDesk } from './store';
import { INVENTORY_TOOLS, runTool } from './tools';
import type { InventoryDealer } from './types';

const SUPPORTED_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'];
const LATEST_VERSION = '2025-06-18';
const SERVER_VERSION = '1.0.0';
const MAX_BODY_BYTES = 64_000;

type JsonRpcId = string | number | null;
interface JsonRpcRequest {
	jsonrpc: '2.0';
	id?: JsonRpcId;
	method: string;
	params?: Record<string, unknown>;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

const isRequest = (value: unknown): value is JsonRpcRequest => isRecord(value) && value.jsonrpc === '2.0' && typeof value.method === 'string';

const result = (id: JsonRpcId, body: object) => ({ jsonrpc: '2.0' as const, id, result: body });
const failure = (id: JsonRpcId, code: number, message: string) => ({ jsonrpc: '2.0' as const, id, error: { code, message } });

const respond = (status: number, body: object | null): Response =>
	new Response(body === null ? null : JSON.stringify(body), {
		status,
		headers: body === null ? { 'cache-control': 'no-store' } : { 'content-type': 'application/json', 'cache-control': 'no-store' }
	});

async function handleOne(message: unknown, desk: DurableObjectStub<InventoryDesk>, dealer: InventoryDealer): Promise<object | null> {
	if (!isRequest(message)) return failure(null, -32600, 'Invalid Request');
	const id = message.id ?? null;
	const notification = message.id === undefined;
	const params = message.params ?? {};
	switch (message.method) {
		case 'initialize': {
			const asked = typeof params.protocolVersion === 'string' ? params.protocolVersion : '';
			return result(id, {
				protocolVersion: SUPPORTED_VERSIONS.includes(asked) ? asked : LATEST_VERSION,
				capabilities: { tools: { listChanged: false } },
				serverInfo: { name: `rockstar-inventory-${dealer.slug}`, title: `${dealer.name} inventory`, version: SERVER_VERSION },
				instructions: `Live inventory for ${dealer.name}, refreshed every night at 1 AM Central so sold vehicles drop off. Search it before answering any question about what's in stock or what fits a budget, and share each vehicle's link.`
			});
		}
		case 'ping':
			return notification ? null : result(id, {});
		case 'tools/list':
			return result(id, { tools: INVENTORY_TOOLS });
		case 'tools/call': {
			const name = typeof params.name === 'string' ? params.name : '';
			if (!INVENTORY_TOOLS.some(t => t.name === name)) return failure(id, -32602, `Unknown tool: ${name}`);
			const args = isRecord(params.arguments) ? params.arguments : {};
			try {
				const answer = await runTool(desk, dealer, name, args);
				return result(id, { content: [{ type: 'text', text: answer.text }], isError: answer.isError });
			} catch (error) {
				console.error('inventory tool failed', error);
				return result(id, { content: [{ type: 'text', text: `Inventory search is unavailable right now. Browse everything: ${dealer.inventory_url}` }], isError: true });
			}
		}
		default:
			if (notification) return null;
			return failure(id, -32601, `Method not found: ${message.method}`);
	}
}

export async function handleMcp(request: Request, desk: DurableObjectStub<InventoryDesk>, dealer: InventoryDealer): Promise<Response> {
	if (request.method === 'GET' || request.method === 'DELETE') return new Response(null, { status: 405, headers: { allow: 'POST' } });
	if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
	const body = await request.text();
	if (body.length > MAX_BODY_BYTES) return respond(413, failure(null, -32600, 'Request too large'));
	let parsed: unknown;
	try {
		parsed = JSON.parse(body);
	} catch {
		return respond(400, failure(null, -32700, 'Parse error'));
	}
	if (Array.isArray(parsed)) {
		const answers = (await Promise.all(parsed.map(m => handleOne(m, desk, dealer)))).filter((a): a is object => a !== null);
		return answers.length ? respond(200, answers) : respond(202, null);
	}
	const answer = await handleOne(parsed, desk, dealer);
	return answer ? respond(200, answer) : respond(202, null);
}
