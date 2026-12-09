import type { INodeProperties } from 'n8n-workflow';
import { simplifyOption } from '../../shared/descriptions';

const forUser = { resource: ['user'] };

export const userDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: forUser },
		options: [
			{
				name: 'Get',
				value: 'get',
				action: 'Get a profile',
				description: 'Get a public X profile',
			},
			{
				name: 'Get Posts',
				value: 'getPosts',
				action: 'Get posts by a user',
				description: "Get an account's recent posts, newest first",
			},
		],
		default: 'get',
	},
	{
		displayName: 'Username or Profile Link',
		name: 'username',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'nasa',
		description: 'A username (with or without @), a profile link, or a numeric account ID',
		displayOptions: { show: forUser },
	},
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		description: 'Whether to return all results or only up to a given limit',
		displayOptions: { show: { ...forUser, operation: ['getPosts'] } },
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: { minValue: 1 },
		default: 50,
		description: 'Max number of results to return',
		displayOptions: { show: { ...forUser, operation: ['getPosts'], returnAll: [false] } },
	},
	{
		...simplifyOption,
		displayOptions: { show: { ...forUser, operation: ['get', 'getPosts'] } },
	},
];
