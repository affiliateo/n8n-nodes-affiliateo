import type { INodeProperties } from 'n8n-workflow';
import { idField, limitFields } from './Shared';

// ── Feed Post ────────────────────────────────────────────────────────────

export const postOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['post'] } },
		options: [
			{
				name: 'Create',
				value: 'create',
				description: "Post text or a poll to the business's feed",
				action: 'Create a feed post',
			},
			{
				name: 'Delete',
				value: 'delete',
				description: 'Delete a feed post and its media',
				action: 'Delete a feed post',
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Get a feed post',
				action: 'Get a feed post',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: "Get the business's feed posts, newest first",
				action: 'Get many feed posts',
			},
		],
		default: 'create',
	},
];

export const postFields: INodeProperties[] = [
	{
		displayName: 'Text',
		name: 'content',
		type: 'string',
		typeOptions: { rows: 4 },
		required: true,
		default: '',
		displayOptions: { show: { resource: ['post'], operation: ['create'] } },
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: { resource: ['post'], operation: ['create'] } },
		options: [
			{
				displayName: 'Pin to Top',
				name: 'pinned',
				type: 'boolean',
				default: false,
				description: 'Whether to pin the post to the top of the feed',
			},
			{
				displayName: 'Poll Choices',
				name: 'pollOptions',
				type: 'string',
				default: '',
				placeholder: 'e.g. Yes, No, Maybe',
				description: 'Makes the post a poll with these choices, separated by commas',
			},
		],
	},
	idField('Post ID', 'postId', 'post', ['delete', 'get']),
	...limitFields('post', 'getAll'),
];

// ── Member ───────────────────────────────────────────────────────────────

export const memberOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['member'] } },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				description: "Get the business's members with their role, status and what each paid",
				action: 'Get many members',
			},
		],
		default: 'getAll',
	},
];

export const memberFields: INodeProperties[] = [
	...limitFields('member', 'getAll'),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { resource: ['member'], operation: ['getAll'] } },
		options: [
			{
				displayName: 'Role',
				name: 'role',
				type: 'options',
				options: [
					{ name: 'Co-Founder', value: 'co-founder' },
					{ name: 'Manager', value: 'manager' },
					{ name: 'Member', value: 'member' },
					{ name: 'Moderator', value: 'moderator' },
				],
				default: 'member',
			},
			{
				displayName: 'Search',
				name: 'q',
				type: 'string',
				default: '',
				description: 'Part of a username or name',
			},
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
					{ name: 'Paused', value: 'paused' },
					{ name: 'Pending', value: 'pending' },
				],
				default: 'active',
			},
		],
	},
];

// ── Review ───────────────────────────────────────────────────────────────

export const reviewOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['review'] } },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get the reviews with their stars',
				action: 'Get many reviews',
			},
		],
		default: 'getAll',
	},
];

export const reviewFields: INodeProperties[] = [
	...limitFields('review', 'getAll'),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { resource: ['review'], operation: ['getAll'] } },
		options: [
			{
				displayName: 'Stars',
				name: 'rating',
				type: 'options',
				options: [
					{ name: '1', value: '1' },
					{ name: '2', value: '2' },
					{ name: '3', value: '3' },
					{ name: '4', value: '4' },
					{ name: '5', value: '5' },
				],
				default: '5',
			},
		],
	},
];

// ── Support Ticket ───────────────────────────────────────────────────────

export const supportTicketOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['supportTicket'] } },
		options: [
			{
				name: 'Close',
				value: 'close',
				description: 'Close a ticket',
				action: 'Close a support ticket',
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Get a ticket and its messages',
				action: 'Get a support ticket',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get the support tickets, newest first',
				action: 'Get many support tickets',
			},
			{
				name: 'Reopen',
				value: 'reopen',
				description: 'Reopen a closed ticket',
				action: 'Reopen a support ticket',
			},
			{
				name: 'Reply',
				value: 'reply',
				description: 'Answer a ticket, sent as the inbox sends it',
				action: 'Reply to a support ticket',
			},
		],
		default: 'getAll',
	},
];

export const supportTicketFields: INodeProperties[] = [
	idField('Ticket ID', 'ticketId', 'supportTicket', ['close', 'get', 'reopen', 'reply']),
	{
		displayName: 'Message',
		name: 'content',
		type: 'string',
		typeOptions: { rows: 4 },
		required: true,
		default: '',
		displayOptions: { show: { resource: ['supportTicket'], operation: ['reply'] } },
	},
	...limitFields('supportTicket', 'getAll'),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { resource: ['supportTicket'], operation: ['getAll'] } },
		options: [
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Closed', value: 'closed' },
					{ name: 'Open', value: 'open' },
				],
				default: 'open',
			},
		],
	},
];

// ── Product ──────────────────────────────────────────────────────────────

export const productOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['product'] } },
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get a product with its plans and numbers',
				action: 'Get a product',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get every product on the business',
				action: 'Get many products',
			},
		],
		default: 'getAll',
	},
];

export const productFields: INodeProperties[] = [
	idField('Product ID', 'productId', 'product', ['get']),
	...limitFields('product', 'getAll'),
];

// ── Business ─────────────────────────────────────────────────────────────

export const businessOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['business'] } },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get the businesses the API key can use',
				action: 'Get many businesses',
			},
		],
		default: 'getAll',
	},
];

export const businessFields: INodeProperties[] = [...limitFields('business', 'getAll')];
