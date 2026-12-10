import { createHmac, timingSafeEqual } from 'crypto';
import type {
	IDataObject,
	IHookFunctions,
	INodeType,
	INodeTypeDescription,
	IWebhookFunctions,
	IWebhookResponseData,
} from 'n8n-workflow';
import { NodeConnectionTypes } from 'n8n-workflow';

import {
	affiliateoApiRequest,
	affiliateoErrorMessage,
	errorStatus,
	getBusinessesWithAll,
} from '../Affiliateo/GenericFunctions';

// Affiliateo signs each delivery when it sends it; older ones are refused to block replays.
const SIGNATURE_TOLERANCE_SECONDS = 5 * 60;

interface WebhookState {
	webhookId?: string;
	secret?: string;
}

/** Checks `Affiliateo-Signature: t={unix},v1={hex}`, an HMAC-SHA256 of "{t}.{raw body}". */
export function verifySignature(
	header: string | undefined,
	rawBody: string,
	secret: string,
	nowSeconds: number,
): boolean {
	if (!header) return false;
	const parts: Record<string, string> = {};
	for (const piece of header.split(',')) {
		const at = piece.indexOf('=');
		if (at > 0) parts[piece.slice(0, at).trim()] = piece.slice(at + 1).trim();
	}
	const timestamp = Number(parts.t);
	if (!Number.isFinite(timestamp) || !parts.v1) return false;
	if (Math.abs(nowSeconds - timestamp) > SIGNATURE_TOLERANCE_SECONDS) return false;
	const expected = createHmac('sha256', secret).update(`${parts.t}.${rawBody}`).digest('hex');
	const given = Buffer.from(parts.v1, 'utf8');
	const wanted = Buffer.from(expected, 'utf8');
	return given.length === wanted.length && timingSafeEqual(given, wanted);
}

export class AffiliateoTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Affiliateo Trigger',
		name: 'affiliateoTrigger',
		icon: { light: 'file:../../icons/affiliateo.svg', dark: 'file:../../icons/affiliateo.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["events"].join(", ")}}',
		description:
			'Starts the workflow on new affiliates, sales, refunds, leads, bookings, invoices, reviews and more',
		defaults: {
			name: 'Affiliateo Trigger',
		},
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'affiliateoApi',
				required: true,
			},
		],
		webhooks: [
			{
				name: 'default',
				httpMethod: 'POST',
				responseMode: 'onReceived',
				path: 'webhook',
			},
		],
		properties: [
			{
				displayName: 'Trigger On',
				name: 'events',
				type: 'multiOptions',
				required: true,
				options: [
					{
						name: 'Affiliate Verified',
						value: 'affiliate.verified',
						description: 'An affiliate passed identity verification',
					},
					{
						name: 'Booking Cancelled',
						value: 'booking.cancelled',
						description: 'A booked call was cancelled, by the visitor or by you',
					},
					{
						name: 'Booking Rescheduled',
						value: 'booking.rescheduled',
						description: 'A booked call was moved to another time',
					},
					{
						name: 'Invoice Created',
						value: 'invoice.created',
						description: 'A bill was sent, from the dashboard or the API',
					},
					{
						name: 'Invoice Paid',
						value: 'invoice.paid',
						description: 'A bill was paid',
					},
					{
						name: 'New Affiliate',
						value: 'affiliate.created',
						description: 'Someone became an affiliate',
					},
					{
						name: 'New Clip Submission',
						value: 'submission.created',
						description: 'A clip was submitted to a clipping app',
					},
					{
						name: 'New Collab Request',
						value: 'request.created',
						description: 'A request came in to a collab or placement app',
					},
					{
						name: 'New Lead',
						value: 'lead.created',
						description: "A form entry or booked call came in from one of the business's pages",
					},
					{
						name: 'New Review',
						value: 'review.created',
						description: 'Someone left a review',
					},
					{
						name: 'New RSVP',
						value: 'rsvp.created',
						description: 'Someone RSVPed to an event',
					},
					{
						name: 'New Sale',
						value: 'conversion.created',
						description: 'A sale, renewal or trial was credited to an affiliate',
					},
					{
						name: 'Sale Dispute Released',
						value: 'conversion.dispute_released',
						description: 'A disputed sale ended without a loss',
					},
					{
						name: 'Sale Disputed',
						value: 'conversion.disputed',
						description: 'A sale was disputed, so its commission is on hold until the bank decides',
					},
					{
						name: 'Sale Refunded or Charged Back',
						value: 'conversion.reversed',
						description: 'A sale was refunded or charged back, in full or in part',
					},
					{
						name: 'Sale Restored',
						value: 'conversion.restored',
						description: 'A refund or chargeback was undone',
					},
				],
				default: ['conversion.created'],
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				options: [
					{
						displayName: 'Business Name or ID',
						name: 'businessSlug',
						type: 'options',
						typeOptions: { loadOptionsMethod: 'getBusinessesWithAll' },
						default: '',
						description:
							'Only events of this business. Leave it out for events of every business you own. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
					},
				],
			},
		],
	};

	methods = {
		loadOptions: {
			getBusinessesWithAll,
		},
	};

	webhookMethods = {
		default: {
			async checkExists(this: IHookFunctions): Promise<boolean> {
				const state = this.getWorkflowStaticData('node') as WebhookState;
				if (!state.webhookId) return false;
				const response = await affiliateoApiRequest.call(this, 'GET', '/webhooks');
				const webhookUrl = this.getNodeWebhookUrl('default');
				const found = ((response.webhooks as IDataObject[]) ?? []).some(
					(hook) => hook.id === state.webhookId && hook.url === webhookUrl,
				);
				if (!found) {
					delete state.webhookId;
					delete state.secret;
				}
				return found;
			},

			async create(this: IHookFunctions): Promise<boolean> {
				const state = this.getWorkflowStaticData('node') as WebhookState;
				const options = this.getNodeParameter('options', {}) as IDataObject;
				const businessSlug = (options.businessSlug as string | undefined) ?? '';
				const body: IDataObject = {
					url: this.getNodeWebhookUrl('default'),
					events: this.getNodeParameter('events', []) as string[],
				};
				if (businessSlug) body.business_slug = businessSlug;
				const response = await affiliateoApiRequest.call(this, 'POST', '/webhooks', body);
				const webhook = response.webhook as IDataObject | undefined;
				if (!webhook?.id || typeof response.secret !== 'string') return false;
				state.webhookId = String(webhook.id);
				state.secret = response.secret;
				return true;
			},

			async delete(this: IHookFunctions): Promise<boolean> {
				const state = this.getWorkflowStaticData('node') as WebhookState;
				if (state.webhookId) {
					try {
						await affiliateoApiRequest.call(
							this,
							'DELETE',
							`/webhooks/${encodeURIComponent(state.webhookId)}`,
						);
					} catch (error) {
						// A 404 means it is already gone (deleted in the dashboard, say). Anything else
						// keeps its ID, so the next activation finds and reuses it.
						if (errorStatus(error) !== 404) {
							this.logger.warn(
								`Could not remove the Affiliateo webhook: ${
									affiliateoErrorMessage(error) ?? (error as Error).message
								}`,
							);
							return false;
						}
					}
				}
				delete state.webhookId;
				delete state.secret;
				return true;
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const state = this.getWorkflowStaticData('node') as WebhookState;
		const request = this.getRequestObject() as unknown as {
			rawBody?: Buffer | string;
			body?: unknown;
		};
		const headers = this.getHeaderData() as IDataObject;
		const rawBody =
			request.rawBody !== undefined ? request.rawBody.toString() : JSON.stringify(request.body);

		if (
			!state.secret ||
			!verifySignature(
				headers['affiliateo-signature'] as string | undefined,
				rawBody,
				state.secret,
				Math.floor(Date.now() / 1000),
			)
		) {
			const response = this.getResponseObject();
			response.status(401).json({ error: 'Invalid signature' });
			return { noWebhookResponse: true };
		}

		const event = this.getBodyData();
		return { workflowData: [this.helpers.returnJsonArray([event])] };
	}
}
