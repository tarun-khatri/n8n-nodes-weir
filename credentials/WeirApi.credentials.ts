import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class WeirApi implements ICredentialType {
	name = 'weirApi';

	displayName = 'Weir API';

	icon: Icon = { light: 'file:../icons/weir.svg', dark: 'file:../icons/weir.dark.svg' };

	documentationUrl = 'https://github.com/tarun-khatri/n8n-nodes-weir#credentials';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description: 'Create a key at https://weirapp.io/dashboard/keys. It starts with weir_live_.',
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

	// Free call: it only identifies the account behind the key and spends no credits.
	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://api.weirapp.io',
			url: '/v1/whoami',
			method: 'GET',
		},
	};
}
