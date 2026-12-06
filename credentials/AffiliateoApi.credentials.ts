import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class AffiliateoApi implements ICredentialType {
	name = 'affiliateoApi';

	displayName = 'Affiliateo API';

	icon: Icon = { light: 'file:../icons/affiliateo.svg', dark: 'file:../icons/affiliateo.svg' };

	documentationUrl = 'https://affiliateo.com/docs/n8n';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			placeholder: 'e.g. afk_...',
			description:
				'Make one on affiliateo.com: open your business dashboard, then click API in the sidebar. Choose Read & write for the Affiliateo Trigger or to let n8n make changes.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://affiliateo.com/api/v1',
			url: '/businesses',
			method: 'GET',
		},
	};
}
