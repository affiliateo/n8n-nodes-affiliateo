import type { INodeProperties } from 'n8n-workflow';

/** Return All and Limit for a Get Many operation. */
export const limitFields = (
	resource: string,
	operation: string,
	maxValue?: number,
): INodeProperties[] => [
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		displayOptions: { show: { resource: [resource], operation: [operation] } },
		description: 'Whether to return all results or only up to a given limit',
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: { minValue: 1, ...(maxValue ? { maxValue } : {}) },
		default: 50,
		displayOptions: { show: { resource: [resource], operation: [operation], returnAll: [false] } },
		description: 'Max number of results to return',
	},
];

/** The storefront or one affiliate app, for affiliates and sales. */
export const programField = (resource: string): INodeProperties => ({
	displayName: 'Program Name or ID',
	name: 'program',
	type: 'options',
	typeOptions: {
		loadOptionsMethod: 'getPrograms',
		loadOptionsDependsOn: ['business.value'],
	},
	required: true,
	default: 'storefront',
	displayOptions: { show: { resource: [resource] } },
	description:
		'The storefront (people who promote the business page) or one affiliate app. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
});

export const idField = (
	displayName: string,
	name: string,
	resource: string,
	operations: string[],
	placeholder = 'e.g. 3f2b8c1e-7a4d-4e9b-9c2a-1b2c3d4e5f60',
): INodeProperties => ({
	displayName,
	name,
	type: 'string',
	required: true,
	default: '',
	placeholder,
	displayOptions: { show: { resource: [resource], operation: operations } },
});
