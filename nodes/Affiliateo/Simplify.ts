import type { IDataObject, INodeProperties } from 'n8n-workflow';

/**
 * n8n asks for a Simplify switch wherever a result has more than 10 fields. These are the fields kept
 * when it is on, per resource; the operations listed are the ones that return that resource's objects.
 */
const SIMPLE: Record<string, { operations: string[]; fields: string[]; unwrap?: string }> = {
	affiliate: {
		operations: ['getAll', 'getByEmail'],
		fields: [
			'id',
			'status',
			'ref_code',
			'user',
			'commission',
			'personal_commission',
			'links',
			'stats',
			'joined_at',
		],
	},
	// Get answers with { customer, history, next_cursor }: Simplify returns the customer alone.
	customer: {
		operations: ['get'],
		unwrap: 'customer',
		fields: [
			'id',
			'app_name',
			'user_id',
			'country',
			'source',
			'total_spent_cents',
			'purchases',
			'first_seen',
			'last_seen',
			'notes',
		],
	},
	invoice: {
		operations: ['get', 'getAll'],
		fields: [
			'id',
			'number',
			'status',
			'amount_cents',
			'currency',
			'recipient',
			'due_date',
			'paid_at',
			'pay_url',
			'created_at',
		],
	},
	lead: {
		operations: ['get', 'getAll'],
		fields: [
			'id',
			'type',
			'status',
			'name',
			'email',
			'phone',
			'affiliate',
			'booking',
			'created_at',
		],
	},
	member: {
		operations: ['getAll'],
		fields: [
			'user_id',
			'username',
			'display_name',
			'email',
			'role',
			'status',
			'joined_at',
			'paid_cents',
			'country',
			'app_affiliations',
		],
	},
	post: {
		operations: ['get', 'getAll'],
		fields: [
			'id',
			'author',
			'content',
			'media',
			'is_pinned',
			'like_count',
			'view_count',
			'poll',
			'created_at',
		],
	},
	product: {
		operations: ['get', 'getAll'],
		fields: [
			'id',
			'name',
			'slug',
			'url',
			'pricing_type',
			'price_cents',
			'currency',
			'interval',
			'status',
			'created_at',
		],
	},
	sale: {
		operations: ['getAll'],
		fields: [
			'id',
			'conversion_type',
			'amount_cents',
			'commission_cents',
			'currency',
			'status',
			'ref_code',
			'product_name',
			'app',
			'created_at',
		],
	},
};

/** One Simplify switch per resource that needs it. */
export const simplifyFields: INodeProperties[] = Object.entries(SIMPLE).map(
	([resource, { operations }]) => ({
		displayName: 'Simplify',
		name: 'simplify',
		type: 'boolean',
		default: true,
		displayOptions: { show: { resource: [resource], operation: operations } },
		description: 'Whether to return a simplified version of the response instead of the raw data',
	}),
);

/** Whether this resource and operation have a Simplify switch. */
export function canSimplify(resource: string, operation: string): boolean {
	return SIMPLE[resource]?.operations.includes(operation) ?? false;
}

/** Keeps only the resource's simple fields of each object, in their order. */
export function simplifyData(
	resource: string,
	data: IDataObject | IDataObject[],
): IDataObject | IDataObject[] {
	const { fields, unwrap } = SIMPLE[resource];
	const pick = (raw: IDataObject): IDataObject => {
		const inner = unwrap ? raw[unwrap] : undefined;
		const item =
			inner && typeof inner === 'object' && !Array.isArray(inner) ? (inner as IDataObject) : raw;
		const out: IDataObject = {};
		for (const field of fields) if (field in item) out[field] = item[field];
		return out;
	};
	return Array.isArray(data) ? data.map(pick) : pick(data);
}
