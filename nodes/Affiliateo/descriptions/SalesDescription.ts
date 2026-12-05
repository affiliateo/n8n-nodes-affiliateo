import type { INodeProperties } from 'n8n-workflow';
import { idField, limitFields } from './Shared';

// ── Customer ─────────────────────────────────────────────────────────────

export const customerOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['customer'] } },
		options: [
			{
				name: 'Find by ID',
				value: 'search',
				description:
					"Find customers by any ID they are known by: Affiliateo's, your app's user ID, or a RevenueCat, Stripe or store ID",
				action: 'Find customers by ID',
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Get a customer with their subscriptions, spend and history',
				action: 'Get a customer',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get the customers, newest seen first',
				action: 'Get many customers',
			},
			{
				name: 'Update Note',
				value: 'updateNote',
				description: 'Set or clear your private note on a customer',
				action: 'Update a customer note',
			},
		],
		default: 'getAll',
	},
];

export const customerFields: INodeProperties[] = [
	{
		displayName: 'ID to Find',
		name: 'query',
		type: 'string',
		required: true,
		default: '',
		displayOptions: { show: { resource: ['customer'], operation: ['search'] } },
		description: 'Any ID the customer is known by, 3 to 255 characters',
	},
	idField('Customer ID', 'customerId', 'customer', ['get', 'updateNote']),
	{
		displayName: 'Note',
		name: 'notes',
		type: 'string',
		typeOptions: { rows: 4 },
		default: '',
		displayOptions: { show: { resource: ['customer'], operation: ['updateNote'] } },
		description: 'Up to 5,000 characters. Leave empty to clear the note.',
	},
	...limitFields('customer', 'getAll'),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { resource: ['customer'], operation: ['getAll'] } },
		options: [
			{
				displayName: 'App IDs',
				name: 'app',
				type: 'string',
				default: '',
				description: 'Only customers of these apps, separated by commas',
			},
			{
				displayName: 'Audience',
				name: 'audience',
				type: 'options',
				options: [
					{ name: 'Active Subscribers', value: 'active' },
					{ name: 'All', value: 'all' },
					{ name: 'Expired', value: 'expired' },
					{ name: 'Never Subscribed', value: 'non_subscription' },
				],
				default: 'all',
			},
		],
	},
];

// ── Invoice ──────────────────────────────────────────────────────────────

export const invoiceOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['invoice'] } },
		options: [
			{
				name: 'Create',
				value: 'create',
				description: 'Make a bill for one person and email it to them',
				action: 'Create an invoice',
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Get an invoice',
				action: 'Get an invoice',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get the invoices you sent, newest first',
				action: 'Get many invoices',
			},
			{
				name: 'Resend',
				value: 'resend',
				description: 'Email an open invoice again (three times an hour at most)',
				action: 'Resend an invoice',
			},
			{
				name: 'Void',
				value: 'void',
				description: 'Cancel an open invoice. Its pay link stops working and nobody is emailed.',
				action: 'Void an invoice',
			},
		],
		default: 'create',
	},
];

const forInvoiceCreate = { show: { resource: ['invoice'], operation: ['create'] } };

export const invoiceFields: INodeProperties[] = [
	{
		displayName: 'Recipient Name',
		name: 'recipientName',
		type: 'string',
		required: true,
		default: '',
		displayOptions: forInvoiceCreate,
	},
	{
		displayName: 'Recipient Email',
		name: 'recipientEmail',
		type: 'string',
		placeholder: 'e.g. name@email.com',
		required: true,
		default: '',
		displayOptions: forInvoiceCreate,
	},
	{
		displayName: 'Amount (USD)',
		name: 'amount',
		type: 'number',
		typeOptions: { minValue: 0, numberPrecision: 2 },
		required: true,
		default: 0,
		displayOptions: forInvoiceCreate,
		description: 'What the person pays, in dollars',
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: forInvoiceCreate,
		options: [
			{
				displayName: 'Description',
				name: 'description',
				type: 'string',
				default: '',
				description: 'What the bill is for',
			},
			{
				displayName: 'Due Date',
				name: 'dueDate',
				type: 'dateTime',
				default: '',
				description: 'Today or later, up to a year ahead. Due in Days wins when both are set.',
			},
			{
				displayName: 'Due in Days',
				name: 'dueInDays',
				type: 'number',
				typeOptions: { minValue: 0 },
				default: 7,
				description: 'Days from today. Without a due date, 7.',
			},
			{
				displayName: 'Lead ID',
				name: 'leadId',
				type: 'string',
				default: '',
				description: 'The lead this bill is for, so their affiliate gets credit',
			},
			{
				displayName: 'Product ID',
				name: 'productId',
				type: 'string',
				default: '',
			},
			{
				displayName: 'Product Name',
				name: 'productName',
				type: 'string',
				default: '',
			},
			{
				displayName: 'Repeat Amount (USD)',
				name: 'recurringAmount',
				type: 'number',
				typeOptions: { minValue: 0, numberPrecision: 2 },
				default: 0,
				description: 'Makes the bill a subscription: what each renewal costs, in dollars',
			},
			{
				displayName: 'Repeat Every',
				name: 'recurringInterval',
				type: 'options',
				options: [
					{ name: '3 Months', value: '3m' },
					{ name: '6 Months', value: '6m' },
					{ name: 'Month', value: 'monthly' },
					{ name: 'Week', value: '7d' },
					{ name: 'Year', value: 'yearly' },
				],
				default: 'monthly',
				description: 'How often a subscription bill renews. Use with Repeat Amount.',
			},
		],
	},
	idField('Invoice ID', 'invoiceId', 'invoice', ['get', 'resend', 'void'], 'e.g. inv_...'),
	...limitFields('invoice', 'getAll', 500),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { resource: ['invoice'], operation: ['getAll'] } },
		options: [
			{
				displayName: 'Search',
				name: 'q',
				type: 'string',
				default: '',
				description: "The recipient's name or email, or the invoice number",
			},
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Open', value: 'open' },
					{ name: 'Overdue', value: 'overdue' },
					{ name: 'Paid', value: 'paid' },
					{ name: 'Void', value: 'void' },
				],
				default: 'open',
			},
		],
	},
];

// ── Lead ─────────────────────────────────────────────────────────────────

export const leadOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['lead'] } },
		options: [
			{
				name: 'Cancel Booking',
				value: 'cancelBooking',
				description: 'Cancel a booked call and email the person',
				action: 'Cancel a booking',
			},
			{
				name: 'Delete',
				value: 'delete',
				description:
					'Erase a lead for good. A booked call goes with it, and the person is not emailed.',
				action: 'Delete a lead',
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Get a form entry or booked call',
				action: 'Get a lead',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: "Get the form entries and booked calls from the business's pages",
				action: 'Get many leads',
			},
			{
				name: 'Reschedule Booking',
				value: 'rescheduleBooking',
				description: 'Move a booked call to another open time and email the person',
				action: 'Reschedule a booking',
			},
		],
		default: 'getAll',
	},
];

export const leadFields: INodeProperties[] = [
	idField('Lead ID', 'leadId', 'lead', ['cancelBooking', 'delete', 'get', 'rescheduleBooking']),
	{
		displayName: 'New Start Time',
		name: 'startsAt',
		type: 'dateTime',
		required: true,
		default: '',
		displayOptions: { show: { resource: ['lead'], operation: ['rescheduleBooking'] } },
		description:
			"An open time on the booking calendar. A time without its own offset is read in the workflow's time zone.",
	},
	...limitFields('lead', 'getAll', 500),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { resource: ['lead'], operation: ['getAll'] } },
		options: [
			{
				displayName: 'Booking Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Cancelled', value: 'cancelled' },
					{ name: 'No-Show', value: 'no_show' },
					{ name: 'Past', value: 'past' },
					{ name: 'Upcoming', value: 'upcoming' },
				],
				default: 'upcoming',
				description: 'Booked calls only',
			},
			{
				displayName: 'Created After',
				name: 'createdFrom',
				type: 'dateTime',
				default: '',
			},
			{
				displayName: 'Created Before',
				name: 'createdTo',
				type: 'dateTime',
				default: '',
			},
			{
				displayName: 'Email',
				name: 'email',
				type: 'string',
				placeholder: 'e.g. name@email.com',
				default: '',
				description: 'Everything one person sent, by their exact email',
			},
			{
				displayName: 'Search',
				name: 'q',
				type: 'string',
				default: '',
				description: 'Part of an email, name or phone number',
			},
			{
				displayName: 'Type',
				name: 'type',
				type: 'options',
				options: [
					{ name: 'Booked Call', value: 'booking' },
					{ name: 'Form Entry', value: 'form' },
				],
				default: 'form',
			},
		],
	},
];
