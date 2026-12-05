import type {
	IDataObject,
	IExecuteFunctions,
	IHookFunctions,
	IHttpRequestMethods,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
	INodeListSearchResult,
	INodePropertyOptions,
	IWebhookFunctions,
} from 'n8n-workflow';

export const BASE_URL = 'https://affiliateo.com/api/v1';

type AffiliateoContext =
	| IExecuteFunctions
	| ILoadOptionsFunctions
	| IHookFunctions
	| IWebhookFunctions;

/** One call to the Affiliateo API. */
export async function affiliateoApiRequest(
	this: AffiliateoContext,
	method: IHttpRequestMethods,
	path: string,
	body?: IDataObject,
	qs?: IDataObject,
): Promise<IDataObject> {
	const options: IHttpRequestOptions = {
		method,
		baseURL: BASE_URL,
		url: path,
		headers: { Accept: 'application/json' },
		qs,
		json: true,
	};
	if (body !== undefined) options.body = body;
	return (await this.helpers.httpRequestWithAuthentication.call(
		this,
		'affiliateoApi',
		options,
	)) as IDataObject;
}

/**
 * How a list endpoint pages: `startingAfter` sends the last row's id as starting_after and stops
 * when has_more is false; `cursor` and `before` send next_cursor back and stop when it is null.
 */
export type PageStyle = 'startingAfter' | 'cursor' | 'before';

/** Reads pages of a list until it ends or `limit` rows are in. */
export async function affiliateoApiRequestAllItems(
	this: IExecuteFunctions,
	path: string,
	listKey: string,
	style: PageStyle,
	qs: IDataObject,
	limit: number | undefined,
	pageSize: number,
): Promise<IDataObject[]> {
	const results: IDataObject[] = [];
	const query: IDataObject = { ...qs };
	if (style !== 'before') query.limit = limit === undefined ? pageSize : Math.min(limit, pageSize);

	for (;;) {
		const response = await affiliateoApiRequest.call(this, 'GET', path, undefined, query);
		const rows = (response[listKey] as IDataObject[]) ?? [];
		results.push(...rows);
		if (limit !== undefined && results.length >= limit) return results.slice(0, limit);

		if (style === 'startingAfter') {
			const last = rows[rows.length - 1];
			if (!response.has_more || !last?.id) break;
			query.starting_after = last.id;
		} else {
			const next = response.next_cursor;
			if (!next || !rows.length) break;
			query[style] = next;
		}
	}
	return results;
}

/** The Affiliateo error message inside a failed request, when there is one. */
/** The HTTP status of a failed request, wherever n8n put it. */
export function errorStatus(error: unknown): number | undefined {
	const e = error as {
		httpCode?: unknown;
		response?: { status?: unknown; statusCode?: unknown };
		cause?: { httpCode?: unknown; response?: { status?: unknown; statusCode?: unknown } };
	};
	for (const candidate of [
		e?.httpCode,
		e?.response?.status,
		e?.response?.statusCode,
		e?.cause?.httpCode,
		e?.cause?.response?.status,
		e?.cause?.response?.statusCode,
	]) {
		const status = Number(candidate);
		if (Number.isInteger(status) && status > 0) return status;
	}
	return undefined;
}

export function affiliateoErrorMessage(error: unknown): string | undefined {
	const e = error as {
		response?: { body?: unknown; data?: unknown };
		cause?: { response?: { body?: unknown; data?: unknown } };
	};
	for (const candidate of [
		e?.response?.body,
		e?.response?.data,
		e?.cause?.response?.body,
		e?.cause?.response?.data,
	]) {
		let value = candidate;
		if (typeof value === 'string') {
			try {
				value = JSON.parse(value);
			} catch {
				continue;
			}
		}
		const inner = (value as { error?: { message?: unknown } | string })?.error;
		if (typeof inner === 'string') return inner;
		if (inner && typeof inner.message === 'string') return inner.message;
	}
	return undefined;
}

/** Offset of `timeZone` from UTC at the instant `utcMs`, in milliseconds. */
function timeZoneOffsetMs(utcMs: number, timeZone: string): number {
	const format = new Intl.DateTimeFormat('en-US', {
		timeZone,
		hourCycle: 'h23',
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit',
	});
	const parts: Record<string, number> = {};
	for (const part of format.formatToParts(new Date(utcMs))) {
		if (part.type !== 'literal') parts[part.type] = Number(part.value);
	}
	const asUtc = Date.UTC(
		parts.year,
		parts.month - 1,
		parts.day,
		parts.hour,
		parts.minute,
		parts.second,
	);
	return asUtc - Math.floor(utcMs / 1000) * 1000;
}

/**
 * Turns a date from n8n into the ISO 8601 UTC time Affiliateo takes. A time without its own offset
 * (what n8n's date picker gives) is read in the workflow's time zone.
 */
export function toUtcIso(value: unknown, timeZone: string): string {
	if (value instanceof Date) return value.toISOString();
	if (value && typeof value === 'object') {
		const luxon = value as { toUTC?: () => { toISO: () => string } };
		if (typeof luxon.toUTC === 'function') return luxon.toUTC().toISO();
	}
	const text = String(value ?? '').trim();
	if (!text) throw new Error('A date is required');

	const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(text);
	const wall =
		/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?$/.exec(text);
	if (!hasZone && wall) {
		const [, y, mo, d, h = '0', mi = '0', s = '0', ms = '0'] = wall;
		const guess = Date.UTC(
			Number(y),
			Number(mo) - 1,
			Number(d),
			Number(h),
			Number(mi),
			Number(s),
			Number(ms.padEnd(3, '0')),
		);
		const firstOffset = timeZoneOffsetMs(guess, timeZone);
		let utc = guess - firstOffset;
		const secondOffset = timeZoneOffsetMs(utc, timeZone);
		if (secondOffset !== firstOffset) utc = guess - secondOffset;
		return new Date(utc).toISOString();
	}

	const parsed = new Date(text);
	if (Number.isNaN(parsed.getTime())) throw new Error(`"${text}" is not a date`);
	return parsed.toISOString();
}

/** A date from n8n as the YYYY-MM-DD day Affiliateo's ranges take, in the workflow's time zone. */
export function toDay(value: unknown, timeZone: string): string {
	if (value && typeof value === 'object' && 'toFormat' in value) {
		return (value as { toFormat: (f: string) => string }).toFormat('yyyy-MM-dd');
	}
	const text = String(value ?? '').trim();
	const plain = /^(\d{4}-\d{2}-\d{2})(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)?$/.exec(text);
	if (plain) return plain[1];
	const parsed = value instanceof Date ? value : new Date(text);
	if (Number.isNaN(parsed.getTime())) throw new Error(`"${text}" is not a date`);
	const parts: Record<string, string> = {};
	for (const part of new Intl.DateTimeFormat('en-CA', {
		timeZone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
	}).formatToParts(parsed)) {
		parts[part.type] = part.value;
	}
	return `${parts.year}-${parts.month}-${parts.day}`;
}

/** The businesses the key can use, for the Business picker. */
export async function searchBusinesses(
	this: ILoadOptionsFunctions,
	filter?: string,
): Promise<INodeListSearchResult> {
	const response = await affiliateoApiRequest.call(this, 'GET', '/businesses');
	const needle = (filter ?? '').toLowerCase();
	return {
		results: ((response.businesses as IDataObject[]) ?? [])
			.filter(
				(b) =>
					!needle ||
					String(b.name).toLowerCase().includes(needle) ||
					String(b.slug).toLowerCase().includes(needle),
			)
			.map((b) => ({
				name: String(b.name ?? b.slug),
				value: String(b.slug),
				url: `https://affiliateo.com/${b.slug as string}`,
			})),
	};
}

/** The businesses for an options list, with "All Businesses" first (used by the trigger). */
export async function getBusinessesWithAll(
	this: ILoadOptionsFunctions,
): Promise<INodePropertyOptions[]> {
	const response = await affiliateoApiRequest.call(this, 'GET', '/businesses');
	return [
		{ name: 'All My Businesses', value: '' },
		...((response.businesses as IDataObject[]) ?? []).map((b) => ({
			name: String(b.name ?? b.slug),
			value: String(b.slug),
		})),
	];
}

const NON_AFFILIATE_APP_TYPES = ['clipping', 'collab', 'tools_app', 'ads'];

/** The storefront plus the business's affiliate apps, for the Program picker. */
export async function getPrograms(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
	const slug = String(this.getCurrentNodeParameter('business', { extractValue: true }) ?? '');
	const options: INodePropertyOptions[] = [{ name: 'Storefront', value: 'storefront' }];
	if (!slug) return options;
	const response = await affiliateoApiRequest.call(
		this,
		'GET',
		`/businesses/${encodeURIComponent(slug)}/apps`,
	);
	for (const app of (response.apps as IDataObject[]) ?? []) {
		if (NON_AFFILIATE_APP_TYPES.includes(String(app.content_type))) continue;
		options.push({ name: `App: ${String(app.name ?? app.slug)}`, value: String(app.id) });
	}
	return options;
}

/** The business field every resource but Business shows. */
export const businessLocator = {
	displayName: 'Business',
	name: 'business',
	type: 'resourceLocator' as const,
	default: { mode: 'list', value: '' },
	required: true,
	description: 'The Affiliateo business to work in',
	modes: [
		{
			displayName: 'From List',
			name: 'list',
			type: 'list' as const,
			typeOptions: {
				searchListMethod: 'searchBusinesses',
				searchable: true,
			},
		},
		{
			displayName: 'Slug',
			name: 'slug',
			type: 'string' as const,
			placeholder: 'e.g. my-business',
			url: '=https://affiliateo.com/{{$value}}',
		},
	],
};
