import type { INodeProperties } from 'n8n-workflow';
import { simplifyOption } from '../../shared/descriptions';

const forPost = { resource: ['post'] };

export const postDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: forPost },
		options: [
			{
				name: 'Get',
				value: 'get',
				action: 'Get a post',
				description: 'Get one public X post by its link or ID',
			},
			{
				name: 'Get Replies',
				value: 'getReplies',
				action: 'Get replies to a post',
				description: 'Get the replies to a public X post',
			},
			{
				name: 'Search',
				value: 'search',
				action: 'Search posts',
				description: "Search public X posts, with X's own search operators",
			},
		],
		default: 'search',
	},

	// ---------- post: get, getReplies ----------
	{
		displayName: 'Post Link or ID',
		name: 'postId',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'https://x.com/nasa/status/1878432157392445440',
		description: 'A link to the post (x.com or twitter.com) or its numeric ID',
		displayOptions: { show: { ...forPost, operation: ['get', 'getReplies'] } },
	},

	// ---------- post: search ----------
	{
		displayName: 'Search Query',
		name: 'query',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'weir mcp -filter:replies',
		description:
			"Words to find. X's own search operators work as typed, such as from:nasa, since:2026-12-01, filter:media or -filter:nativeretweets.",
		displayOptions: { show: { ...forPost, operation: ['search'] } },
	},
	{
		displayName: 'Sort',
		name: 'sort',
		type: 'options',
		options: [
			{ name: 'Latest', value: 'latest', description: 'Newest first' },
			{ name: 'Top', value: 'top', description: "X's own engagement ranking" },
		],
		default: 'latest',
		displayOptions: { show: { ...forPost, operation: ['search'] } },
	},
	{
		displayName: 'Reply Sort',
		name: 'replySort',
		type: 'options',
		options: [
			{ name: 'Latest', value: 'latest', description: 'Newest first' },
			{ name: 'Likes', value: 'likes', description: 'Most liked first (X ranking)' },
			{ name: 'Relevance', value: 'relevance', description: "X's own relevance ranking" },
		],
		default: 'latest',
		displayOptions: { show: { ...forPost, operation: ['getReplies'] } },
	},
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		description: 'Whether to return all results or only up to a given limit',
		displayOptions: { show: { ...forPost, operation: ['search', 'getReplies'] } },
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: { minValue: 1 },
		default: 50,
		description: 'Max number of results to return',
		displayOptions: {
			show: { ...forPost, operation: ['search', 'getReplies'], returnAll: [false] },
		},
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { ...forPost, operation: ['search'] } },
		options: [
			{
				displayName: 'Exclude Replies',
				name: 'onlyOriginal',
				type: 'boolean',
				default: false,
				description: 'Whether to leave out replies and keep only original posts',
			},
			{
				displayName: 'From Usernames',
				name: 'fromUsers',
				type: 'string',
				default: '',
				placeholder: 'nasa, esa',
				description: 'Only posts by these accounts, separated by commas (up to 10)',
			},
			{
				displayName: 'Language',
				name: 'language',
				type: 'string',
				default: '',
				placeholder: 'en',
				description: 'Language X detected, as a code such as en, ja or es',
			},
			{
				displayName: 'Minimum Likes',
				name: 'minLikes',
				type: 'number',
				typeOptions: { minValue: 0 },
				default: 0,
			},
			{
				displayName: 'Minimum Replies',
				name: 'minReplies',
				type: 'number',
				typeOptions: { minValue: 0 },
				default: 0,
			},
			{
				displayName: 'Minimum Reposts',
				name: 'minReposts',
				type: 'number',
				typeOptions: { minValue: 0 },
				default: 0,
			},
			{
				displayName: 'Newer Than Post ID',
				name: 'sinceId',
				type: 'string',
				default: '',
				description: 'Only posts newer than this post ID',
			},
			{
				displayName: 'Only Posts With Links',
				name: 'onlyLinks',
				type: 'boolean',
				default: false,
			},
			{
				displayName: 'Posted After',
				name: 'since',
				type: 'dateTime',
				default: '',
				description: 'Only posts made at or after this time',
			},
			{
				displayName: 'Posted Before',
				name: 'until',
				type: 'dateTime',
				default: '',
				description: 'Only posts made before this time',
			},
		],
	},
	{
		...simplifyOption,
		displayOptions: { show: { ...forPost, operation: ['get', 'getReplies', 'search'] } },
	},
];
