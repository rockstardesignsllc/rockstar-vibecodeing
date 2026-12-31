/**
 * The three inventory tools, shared by the MCP server (HighLevel Conversation AI "MCP Servers") and the plain HTTP
 * search for custom actions. Arguments come from an LLM, so numbers may arrive as text ("20k", "$25,000").
 */
import { DEFAULT_LIMIT, MAX_LIMIT, bodyTypesFrom, findVehicle, overviewText, resultText, searchVehicles, vehicleLine, type SearchParams, type SortOrder } from './search';
import type { InventoryDesk } from './store';
import type { Condition, InventoryDealer } from './types';

export interface ToolDefinition {
	name: string;
	description: string;
	inputSchema: Record<string, unknown>;
}

export const INVENTORY_TOOLS: ToolDefinition[] = [
	{
		name: 'search_inventory',
		description:
			"Search the dealership's live inventory (refreshed every night, sold units removed). Use it for any question about what's in stock, a body type, make, model, price range, budget or mileage. Every result has a link to the vehicle's page: share the link. Use the price shown; when a vehicle shows no price listed, don't make one up. Never promise a vehicle is still on the lot.",
		inputSchema: {
			type: 'object',
			properties: {
				query: { type: 'string', description: 'What the shopper asked for in their words, e.g. "F-150 4x4", "red Tahoe", "third row".' },
				condition: { type: 'string', enum: ['any', 'new', 'used', 'certified'], description: 'Default any. "used" includes certified.' },
				body_type: { type: 'string', description: 'truck, suv, sedan, car, coupe, convertible, hatchback, wagon or van. Several can be comma separated.' },
				make: { type: 'string', description: 'e.g. Ford, Chevrolet, Toyota' },
				model: { type: 'string', description: 'e.g. F-150, Silverado, Camry' },
				year_min: { type: 'number' },
				year_max: { type: 'number' },
				price_min: { type: 'number', description: 'Dollars' },
				price_max: { type: 'number', description: 'Dollars. "Under 20k" is 20000.' },
				miles_max: { type: 'number' },
				sort: { type: 'string', enum: ['price_low', 'price_high', 'miles_low', 'year_new', 'newest_arrivals'], description: 'Default price_low.' },
				limit: { type: 'number', description: `How many to show, 1 to ${MAX_LIMIT}. Default ${DEFAULT_LIMIT}.` }
			}
		}
	},
	{
		name: 'inventory_overview',
		description: "A summary of everything on the lot: how many vehicles, counts by body type and make, and the price range. Use it for broad questions like \"what do you have?\" before searching.",
		inputSchema: { type: 'object', properties: {} }
	},
	{
		name: 'get_vehicle',
		description: 'Look up one vehicle by stock number or VIN (the last 6 or more characters of the VIN work too). Answers whether it is still listed, with price, miles and link.',
		inputSchema: { type: 'object', properties: { stock_or_vin: { type: 'string' } }, required: ['stock_or_vin'] }
	}
];

const text = (value: unknown): string => (typeof value === 'string' ? value.trim().slice(0, 300) : typeof value === 'number' ? String(value) : '');

/** A number from an LLM argument: 20000, "20000", "$20,000", "20k". */
export function amount(value: unknown): number | null {
	if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : null;
	if (typeof value !== 'string') return null;
	const m = value.toLowerCase().replace(/[$,\s]/g, '').match(/^(\d+(?:\.\d+)?)(k)?$/);
	if (!m?.[1]) return null;
	const n = Number(m[1]) * (m[2] ? 1000 : 1);
	return n > 0 ? n : null;
}

const SORT_ORDERS: SortOrder[] = ['price_low', 'price_high', 'miles_low', 'year_new', 'newest_arrivals'];
const CONDITIONS: (Condition | 'any')[] = ['any', 'new', 'used', 'certified'];

export function readParams(args: Record<string, unknown>): SearchParams {
	const sort = text(args.sort).toLowerCase() as SortOrder;
	const condition = text(args.condition).toLowerCase() as Condition | 'any';
	const limit = amount(args.limit);
	return {
		query: text(args.query),
		condition: CONDITIONS.includes(condition) ? condition : 'any',
		body_types: bodyTypesFrom(text(args.body_type)),
		make: text(args.make),
		model: text(args.model),
		year_min: amount(args.year_min),
		year_max: amount(args.year_max),
		price_min: amount(args.price_min),
		price_max: amount(args.price_max),
		miles_max: amount(args.miles_max),
		sort: SORT_ORDERS.includes(sort) ? sort : 'price_low',
		limit: Math.min(MAX_LIMIT, Math.max(1, Math.round(limit ?? DEFAULT_LIMIT)))
	};
}

export interface ToolAnswer {
	text: string;
	isError: boolean;
}

export async function runTool(desk: DurableObjectStub<InventoryDesk>, dealer: InventoryDealer, name: string, args: Record<string, unknown>): Promise<ToolAnswer> {
	const { vehicles, updated_at } = await desk.vehicles(dealer.slug);
	if (name === 'search_inventory') {
		const params = readParams(args);
		return { text: resultText(searchVehicles(vehicles, params), params, dealer.name, dealer.inventory_url, updated_at), isError: false };
	}
	if (name === 'inventory_overview') return { text: overviewText(vehicles, dealer.name, dealer.inventory_url, updated_at), isError: false };
	if (name === 'get_vehicle') {
		const key = text(args.stock_or_vin);
		if (!key) return { text: 'Send stock_or_vin.', isError: true };
		const found = findVehicle(vehicles, key);
		return {
			text: found
				? `Still listed on the website:\n${vehicleLine(found)}`
				: `No vehicle with stock number or VIN "${key}" is listed right now. It may have sold. Browse everything: ${dealer.inventory_url}`,
			isError: false
		};
	}
	return { text: `Unknown tool ${name}.`, isError: true };
}
