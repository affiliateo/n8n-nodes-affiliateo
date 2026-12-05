import type { INodeProperties } from 'n8n-workflow';
import { idField, limitFields, programField } from './Shared';

// ── Affiliate ────────────────────────────────────────────────────────────

export const affiliateOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['affiliate'] } },
		options: [
			{
				name: 'Find by Email',
				value: 'getByEmail',
				description: "Find an app's affiliate by their email",
				action: 'Find an affiliate by email',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get the affiliates with their numbers',
				action: 'Get many affiliates',
			},
			{
				name: 'Reactivate',
				value: 'reactivate',
				description: 'Add back a removed affiliate, or approve one waiting',
				action: 'Reactivate an affiliate',
			},
			{
				name: 'Remove',
				value: 'remove',
				description: 'Take an affiliate off the program. What they earned stays theirs.',
				action: 'Remove an affiliate',
			},
			{
				name: 'Update Commission',
				value: 'updateCommission',
				description:
					"Give an affiliate a deal of their own, or put them back on the program's rates",
				action: 'Update an affiliate commission',
			},
		],
		default: 'getAll',
	},
];

export const affiliateFields: INodeProperties[] = [
	programField('affiliate'),
	{
		displayName: 'Email',
		name: 'email',
		type: 'string',
		placeholder: 'e.g. name@email.com',
		required: true,
		default: '',
		displayOptions: { show: { resource: ['affiliate'], operation: ['getByEmail'] } },
		description: 'Works for app affiliates only',
	},
	idField('Affiliate ID', 'affiliateId', 'affiliate', ['reactivate', 'remove', 'updateCommission']),
	{
		displayName: 'Use Program Rates',
		name: 'useProgramRates',
		type: 'boolean',
		default: false,
		displayOptions: { show: { resource: ['affiliate'], operation: ['updateCommission'] } },
		description:
			"Whether to drop the affiliate's own deal and put them back on the program's rates",
	},
	{
		displayName: 'Commission Type',
		name: 'commissionType',
		type: 'options',
		options: [
			{ name: 'Fixed Amount per Sale', value: 'fixed' },
			{ name: 'Percent of Each Sale', value: 'percent' },
		],
		default: 'percent',
		displayOptions: {
			show: { resource: ['affiliate'], operation: ['updateCommission'], useProgramRates: [false] },
		},
	},
	{
		displayName: 'Commission',
		name: 'commissionRate',
		type: 'number',
		typeOptions: { minValue: 0, numberPrecision: 2 },
		required: true,
		default: 0,
		displayOptions: {
			show: { resource: ['affiliate'], operation: ['updateCommission'], useProgramRates: [false] },
		},
		description:
			'A percent (up to 70 on apps, 90 on the storefront) or a dollar amount per sale (up to 50). Applies to new customers.',
	},
	...limitFields('affiliate', 'getAll', 500),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { resource: ['affiliate'], operation: ['getAll'] } },
		options: [
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Active', value: 'active' },
					{ name: 'All', value: 'all' },
					{ name: 'Banned', value: 'banned' },
					{ name: 'Inactive', value: 'inactive' },
					{ name: 'Left', value: 'left' },
					{ name: 'Removed', value: 'removed' },
				],
				default: 'all',
				description: 'App affiliates only',
			},
		],
	},
];

// ── Sale ─────────────────────────────────────────────────────────────────

export const saleOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['sale'] } },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get sales, renewals, trials and refunds credited to affiliates',
				action: 'Get many sales',
			},
		],
		default: 'getAll',
	},
];

export const saleFields: INodeProperties[] = [
	programField('sale'),
	...limitFields('sale', 'getAll', 500),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { resource: ['sale'], operation: ['getAll'] } },
		options: [
			{
				displayName: 'Affiliate Email',
				name: 'email',
				type: 'string',
				placeholder: 'e.g. name@email.com',
				default: '',
				description: "Only this affiliate's sales. App affiliates only.",
			},
			{
				displayName: 'From',
				name: 'from',
				type: 'dateTime',
				default: '',
				description: 'First day, in the workflow time zone',
			},
			{
				displayName: 'Ref Code',
				name: 'refCode',
				type: 'string',
				default: '',
				description: "Only this affiliate's sales, by their ref code",
			},
			{
				displayName: 'To',
				name: 'to',
				type: 'dateTime',
				default: '',
				description: 'Last day, in the workflow time zone',
			},
			{
				displayName: 'Types',
				name: 'types',
				type: 'multiOptions',
				options: [
					{ name: 'Chargeback', value: 'chargeback' },
					{ name: 'One-Time Purchase', value: 'one_time' },
					{ name: 'Refund', value: 'refund' },
					{ name: 'Renewal', value: 'renewal' },
					{ name: 'Restored', value: 'restore' },
					{ name: 'Subscription', value: 'subscription' },
					{ name: 'Trial', value: 'trial' },
					{ name: 'Trial Converted', value: 'converted' },
				],
				default: [],
			},
		],
	},
];
