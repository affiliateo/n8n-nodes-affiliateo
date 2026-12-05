// Programmatic rather than declarative: affiliates and sales go to the storefront or an app path
// with different field names, list pages come in three styles, and dates turn into the days or
// UTC times each endpoint takes in the workflow's time zone.
import type {
	IDataObject,
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import {
	affiliateoApiRequest,
	affiliateoApiRequestAllItems,
	affiliateoErrorMessage,
	businessLocator,
	getPrograms,
	searchBusinesses,
	toDay,
	toUtcIso,
	type PageStyle,
} from './GenericFunctions';
import {
	affiliateFields,
	affiliateOperations,
	saleFields,
	saleOperations,
} from './descriptions/AffiliateDescription';
import {
	businessFields,
	businessOperations,
	memberFields,
	memberOperations,
	postFields,
	postOperations,
	productFields,
	productOperations,
	reviewFields,
	reviewOperations,
	supportTicketFields,
	supportTicketOperations,
} from './descriptions/CommunityDescription';
import {
	customerFields,
	customerOperations,
	invoiceFields,
	invoiceOperations,
	leadFields,
	leadOperations,
} from './descriptions/SalesDescription';
import { canSimplify, simplifyData, simplifyFields } from './Simplify';

const seg = (value: unknown) => encodeURIComponent(String(value ?? '').trim());
const cents = (dollars: unknown) => Math.round(Number(dollars) * 100);

export class Affiliateo implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Affiliateo',
		name: 'affiliateo',
		icon: { light: 'file:../../icons/affiliateo.svg', dark: 'file:../../icons/affiliateo.svg' },
		group: ['output'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Work with affiliates, sales, customers, invoices, leads and support tickets in Affiliateo',
		defaults: {
			name: 'Affiliateo',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'affiliateoApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Affiliate', value: 'affiliate' },
					{ name: 'Business', value: 'business' },
					{ name: 'Customer', value: 'customer' },
					{ name: 'Feed Post', value: 'post' },
					{ name: 'Invoice', value: 'invoice' },
					{ name: 'Lead', value: 'lead' },
					{ name: 'Member', value: 'member' },
					{ name: 'Product', value: 'product' },
					{ name: 'Review', value: 'review' },
					{ name: 'Sale', value: 'sale' },
					{ name: 'Support Ticket', value: 'supportTicket' },
				],
				default: 'affiliate',
			},
			...affiliateOperations,
			...businessOperations,
			...customerOperations,
			...postOperations,
			...invoiceOperations,
			...leadOperations,
			...memberOperations,
			...productOperations,
			...reviewOperations,
			...saleOperations,
			...supportTicketOperations,
			{
				...businessLocator,
				displayOptions: { hide: { resource: ['business'] } },
			},
			...affiliateFields,
			...businessFields,
			...customerFields,
			...postFields,
			...invoiceFields,
			...leadFields,
			...memberFields,
			...productFields,
			...reviewFields,
			...saleFields,
			...supportTicketFields,
			...simplifyFields,
		],
	};

	methods = {
		listSearch: {
			searchBusinesses,
		},
		loadOptions: {
			getPrograms,
		},
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];
		const timeZone = this.getTimezone();

		for (let i = 0; i < items.length; i++) {
			try {
				const resource = this.getNodeParameter('resource', i) as string;
				const operation = this.getNodeParameter('operation', i) as string;
				const slug =
					resource === 'business'
						? ''
						: (this.getNodeParameter('business', i, '', { extractValue: true }) as string);
				const base = `/businesses/${seg(slug)}`;

				const ctx: RunContext = { i, operation, base, timeZone };
				let data: IDataObject | IDataObject[];

				switch (resource) {
					case 'affiliate':
						data = await runAffiliate.call(this, ctx);
						break;
					case 'sale':
						data = await runSale.call(this, ctx);
						break;
					case 'customer':
						data = await runCustomer.call(this, ctx);
						break;
					case 'invoice':
						data = await runInvoice.call(this, ctx);
						break;
					case 'lead':
						data = await runLead.call(this, ctx);
						break;
					case 'post':
						data = await runPost.call(this, ctx);
						break;
					case 'supportTicket':
						data = await runSupportTicket.call(this, ctx);
						break;
					case 'member': {
						const filters = this.getNodeParameter('filters', i, {}) as IDataObject;
						data = await getMany.call(
							this,
							i,
							`${base}/members`,
							'members',
							'cursor',
							200,
							filters,
						);
						break;
					}
					case 'review': {
						const filters = this.getNodeParameter('filters', i, {}) as IDataObject;
						data = await getMany.call(
							this,
							i,
							`${base}/reviews`,
							'reviews',
							'cursor',
							100,
							filters,
						);
						break;
					}
					case 'product':
						if (operation === 'get') {
							const productId = this.getNodeParameter('productId', i) as string;
							const response = await affiliateoApiRequest.call(
								this,
								'GET',
								`${base}/products/${seg(productId)}`,
							);
							data = (response.product as IDataObject) ?? response;
						} else {
							const response = await affiliateoApiRequest.call(this, 'GET', `${base}/products`);
							data = sliceToLimit.call(this, i, (response.products as IDataObject[]) ?? []);
						}
						break;
					case 'business': {
						const response = await affiliateoApiRequest.call(this, 'GET', '/businesses');
						data = sliceToLimit.call(this, i, (response.businesses as IDataObject[]) ?? []);
						break;
					}
					default:
						throw new NodeOperationError(this.getNode(), `Unknown resource: ${resource}`, {
							itemIndex: i,
						});
				}

				if (
					canSimplify(resource, operation) &&
					(this.getNodeParameter('simplify', i, true) as boolean)
				) {
					data = simplifyData(resource, data);
				}

				returnData.push(
					...this.helpers.constructExecutionMetaData(this.helpers.returnJsonArray(data), {
						itemData: { item: i },
					}),
				);
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: affiliateoErrorMessage(error) ?? (error as Error).message },
						pairedItem: { item: i },
					});
					continue;
				}
				// Both error classes hand back the same error when given one of their own.
				const apiMessage = affiliateoErrorMessage(error);
				if (error instanceof NodeApiError && apiMessage) error.message = apiMessage;
				if (
					error instanceof NodeApiError ||
					apiMessage ||
					(error as { response?: unknown }).response
				) {
					throw new NodeApiError(this.getNode(), error as JsonObject, {
						itemIndex: i,
						message: apiMessage,
					});
				}
				throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
			}
		}

		return [returnData];
	}
}

interface RunContext {
	i: number;
	operation: string;
	base: string;
	timeZone: string;
}

function sliceToLimit(this: IExecuteFunctions, i: number, rows: IDataObject[]): IDataObject[] {
	if (this.getNodeParameter('returnAll', i, false) as boolean) return rows;
	return rows.slice(0, this.getNodeParameter('limit', i, 50) as number);
}

/** A Get Many: every page with Return All, otherwise up to Limit rows. Empty filters are left out. */
async function getMany(
	this: IExecuteFunctions,
	i: number,
	path: string,
	listKey: string,
	style: PageStyle,
	pageSize: number,
	qs: IDataObject = {},
): Promise<IDataObject[]> {
	const query: IDataObject = {};
	for (const [key, value] of Object.entries(qs)) {
		if (value !== undefined && value !== null && value !== '') query[key] = value;
	}
	const returnAll = this.getNodeParameter('returnAll', i, false) as boolean;
	const limit = returnAll ? undefined : (this.getNodeParameter('limit', i, 50) as number);
	return await affiliateoApiRequestAllItems.call(
		this,
		path,
		listKey,
		style,
		query,
		limit,
		pageSize,
	);
}

function programPath(this: IExecuteFunctions, ctx: RunContext): { program: string; path: string } {
	const program = this.getNodeParameter('program', ctx.i) as string;
	const path =
		program === 'storefront'
			? `${ctx.base}/affiliates`
			: `${ctx.base}/apps/${seg(program)}/affiliates`;
	return { program, path };
}

async function runAffiliate(this: IExecuteFunctions, ctx: RunContext) {
	const { i, operation } = ctx;
	const { program, path } = programPath.call(this, ctx);
	const isStorefront = program === 'storefront';

	if (operation === 'getAll') {
		const filters = this.getNodeParameter('filters', i, {}) as IDataObject;
		const qs: IDataObject = isStorefront ? {} : { status: filters.status };
		return await getMany.call(this, i, path, 'affiliates', 'startingAfter', 500, qs);
	}

	if (operation === 'getByEmail') {
		if (isStorefront) {
			throw new NodeOperationError(
				this.getNode(),
				'Find by Email works on app affiliates. Choose an app as the Program.',
				{ itemIndex: i },
			);
		}
		const email = this.getNodeParameter('email', i) as string;
		const response = await affiliateoApiRequest.call(this, 'GET', path, undefined, { email });
		return (response.affiliate as IDataObject) ?? response;
	}

	const affiliatePath = `${path}/${seg(this.getNodeParameter('affiliateId', i))}`;

	if (operation === 'remove') {
		if (isStorefront) return await affiliateoApiRequest.call(this, 'DELETE', affiliatePath);
		return await affiliateoApiRequest.call(this, 'PATCH', affiliatePath, { status: 'removed' });
	}
	if (operation === 'reactivate') {
		return await affiliateoApiRequest.call(this, 'PATCH', affiliatePath, { status: 'active' });
	}
	if (operation === 'updateCommission') {
		const useProgramRates = this.getNodeParameter('useProgramRates', i, false) as boolean;
		let body: IDataObject;
		if (useProgramRates) {
			body = { commission_rate: null };
		} else {
			const type = this.getNodeParameter('commissionType', i) as string;
			const rate = this.getNodeParameter('commissionRate', i) as number;
			const apiType = isStorefront
				? type === 'fixed'
					? 'fixed'
					: 'percentage'
				: type === 'fixed'
					? 'flat'
					: 'percent';
			body = { commission_rate: rate, commission_type: apiType };
		}
		const response = await affiliateoApiRequest.call(this, 'PATCH', affiliatePath, body);
		return (response.affiliate as IDataObject) ?? response;
	}
	throw new NodeOperationError(this.getNode(), `Unknown operation: ${operation}`, { itemIndex: i });
}

async function runSale(this: IExecuteFunctions, ctx: RunContext) {
	const { i, timeZone } = ctx;
	const { program, path } = programPath.call(this, ctx);
	const filters = this.getNodeParameter('filters', i, {}) as IDataObject;
	const qs: IDataObject = {
		ref_code: filters.refCode,
		from: filters.from ? toDay(filters.from, timeZone) : undefined,
		to: filters.to ? toDay(filters.to, timeZone) : undefined,
		type:
			Array.isArray(filters.types) && filters.types.length ? filters.types.join(',') : undefined,
	};
	if (program !== 'storefront') qs.email = filters.email;
	return await getMany.call(
		this,
		i,
		`${path}/conversions`,
		'conversions',
		'startingAfter',
		500,
		qs,
	);
}

async function runCustomer(this: IExecuteFunctions, ctx: RunContext) {
	const { i, operation, base } = ctx;
	const path = `${base}/revenue/customers`;
	if (operation === 'getAll') {
		const filters = this.getNodeParameter('filters', i, {}) as IDataObject;
		return await getMany.call(this, i, path, 'customers', 'before', 50, {
			audience: filters.audience,
			app: filters.app ? String(filters.app).replace(/\s+/g, '') : undefined,
		});
	}
	if (operation === 'search') {
		const q = this.getNodeParameter('query', i) as string;
		const response = await affiliateoApiRequest.call(this, 'GET', path, undefined, { q });
		return (response.customers as IDataObject[]) ?? [];
	}
	const customerPath = `${path}/${seg(this.getNodeParameter('customerId', i))}`;
	if (operation === 'get') {
		return await affiliateoApiRequest.call(this, 'GET', customerPath);
	}
	if (operation === 'updateNote') {
		const notes = this.getNodeParameter('notes', i, '') as string;
		const response = await affiliateoApiRequest.call(this, 'PATCH', customerPath, {
			notes: notes === '' ? null : notes,
		});
		return (response.customer as IDataObject) ?? response;
	}
	throw new NodeOperationError(this.getNode(), `Unknown operation: ${operation}`, { itemIndex: i });
}

async function runInvoice(this: IExecuteFunctions, ctx: RunContext) {
	const { i, operation, base, timeZone } = ctx;
	const path = `${base}/invoices`;

	if (operation === 'create') {
		const fields = this.getNodeParameter('additionalFields', i, {}) as IDataObject;
		const body: IDataObject = {
			recipient_name: this.getNodeParameter('recipientName', i) as string,
			recipient_email: this.getNodeParameter('recipientEmail', i) as string,
			amount_cents: cents(this.getNodeParameter('amount', i)),
		};
		if (fields.description) body.description = fields.description;
		if (fields.dueInDays !== undefined) body.due_in_days = fields.dueInDays;
		if (fields.dueDate) body.due_date = toDay(fields.dueDate, timeZone);
		if (fields.productId) body.product_id = fields.productId;
		if (fields.productName) body.product_name = fields.productName;
		if (fields.leadId) body.lead_id = fields.leadId;
		if (fields.recurringAmount) {
			body.pricing_type = 'subscription';
			body.recurring_amount_cents = cents(fields.recurringAmount);
			if (fields.recurringInterval) body.recurring_interval = fields.recurringInterval;
		}
		const response = await affiliateoApiRequest.call(this, 'POST', path, body);
		return (response.invoice as IDataObject) ?? response;
	}

	if (operation === 'getAll') {
		const filters = this.getNodeParameter('filters', i, {}) as IDataObject;
		return await getMany.call(this, i, path, 'invoices', 'startingAfter', 500, {
			status: filters.status,
			q: filters.q,
		});
	}

	const invoicePath = `${path}/${seg(this.getNodeParameter('invoiceId', i))}`;
	let response: IDataObject;
	if (operation === 'get') response = await affiliateoApiRequest.call(this, 'GET', invoicePath);
	else if (operation === 'resend')
		response = await affiliateoApiRequest.call(this, 'POST', `${invoicePath}/resend`, {});
	else if (operation === 'void')
		response = await affiliateoApiRequest.call(this, 'POST', `${invoicePath}/void`, {});
	else
		throw new NodeOperationError(this.getNode(), `Unknown operation: ${operation}`, {
			itemIndex: i,
		});
	return (response.invoice as IDataObject) ?? response;
}

async function runLead(this: IExecuteFunctions, ctx: RunContext) {
	const { i, operation, base, timeZone } = ctx;
	const path = `${base}/leads`;

	if (operation === 'getAll') {
		const filters = this.getNodeParameter('filters', i, {}) as IDataObject;
		return await getMany.call(this, i, path, 'leads', 'startingAfter', 500, {
			type: filters.type,
			status: filters.status,
			email: filters.email,
			q: filters.q,
			created_from: filters.createdFrom ? toUtcIso(filters.createdFrom, timeZone) : undefined,
			created_to: filters.createdTo ? toUtcIso(filters.createdTo, timeZone) : undefined,
		});
	}

	const leadPath = `${path}/${seg(this.getNodeParameter('leadId', i))}`;
	let response: IDataObject;
	if (operation === 'get') {
		response = await affiliateoApiRequest.call(this, 'GET', leadPath);
	} else if (operation === 'delete') {
		return await affiliateoApiRequest.call(this, 'DELETE', leadPath);
	} else if (operation === 'cancelBooking') {
		response = await affiliateoApiRequest.call(this, 'POST', `${leadPath}/cancel`, {});
	} else if (operation === 'rescheduleBooking') {
		const startsAt = toUtcIso(this.getNodeParameter('startsAt', i), timeZone);
		response = await affiliateoApiRequest.call(this, 'POST', `${leadPath}/reschedule`, {
			starts_at: startsAt,
		});
	} else {
		throw new NodeOperationError(this.getNode(), `Unknown operation: ${operation}`, {
			itemIndex: i,
		});
	}
	return (response.lead as IDataObject) ?? response;
}

async function runPost(this: IExecuteFunctions, ctx: RunContext) {
	const { i, operation, base } = ctx;
	const path = `${base}/posts`;

	if (operation === 'create') {
		const fields = this.getNodeParameter('additionalFields', i, {}) as IDataObject;
		const body: IDataObject = { content: this.getNodeParameter('content', i) as string };
		if (fields.pinned !== undefined) body.pinned = fields.pinned;
		const choices = String(fields.pollOptions ?? '')
			.split(',')
			.map((choice) => choice.trim())
			.filter(Boolean);
		if (choices.length) body.poll_options = choices;
		const response = await affiliateoApiRequest.call(this, 'POST', path, body);
		return (response.post as IDataObject) ?? response;
	}
	if (operation === 'getAll') {
		return await getMany.call(this, i, path, 'posts', 'cursor', 50);
	}

	const postPath = `${path}/${seg(this.getNodeParameter('postId', i))}`;
	if (operation === 'get') {
		const response = await affiliateoApiRequest.call(this, 'GET', postPath);
		return (response.post as IDataObject) ?? response;
	}
	if (operation === 'delete') {
		return await affiliateoApiRequest.call(this, 'DELETE', postPath);
	}
	throw new NodeOperationError(this.getNode(), `Unknown operation: ${operation}`, { itemIndex: i });
}

async function runSupportTicket(this: IExecuteFunctions, ctx: RunContext) {
	const { i, operation, base } = ctx;
	const path = `${base}/support-tickets`;

	if (operation === 'getAll') {
		const filters = this.getNodeParameter('filters', i, {}) as IDataObject;
		return await getMany.call(this, i, path, 'tickets', 'cursor', 100, { status: filters.status });
	}

	const ticketPath = `${path}/${seg(this.getNodeParameter('ticketId', i))}`;
	if (operation === 'get') {
		return await affiliateoApiRequest.call(this, 'GET', ticketPath);
	}
	if (operation === 'reply') {
		const content = this.getNodeParameter('content', i) as string;
		const response = await affiliateoApiRequest.call(this, 'POST', `${ticketPath}/replies`, {
			content,
		});
		return (response.message as IDataObject) ?? response;
	}
	if (operation === 'close' || operation === 'reopen') {
		const response = await affiliateoApiRequest.call(this, 'PATCH', ticketPath, {
			status: operation === 'close' ? 'closed' : 'open',
		});
		return (response.ticket as IDataObject) ?? response;
	}
	throw new NodeOperationError(this.getNode(), `Unknown operation: ${operation}`, { itemIndex: i });
}
