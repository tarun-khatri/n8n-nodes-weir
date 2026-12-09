import {
	NodeApiError,
	NodeConnectionTypes,
	NodeOperationError,
	type IDataObject,
	type IExecuteFunctions,
	type INodeExecutionData,
	type INodeType,
	type INodeTypeDescription,
	type JsonObject,
} from 'n8n-workflow';
import { postDescription } from './resources/post';
import { userDescription } from './resources/user';
import { weirApiRequest, weirApiRequestAllItems } from './shared/transport';
import {
	extractPostId,
	extractUsername,
	simplifyPost,
	simplifyUser,
	splitUsernames,
} from './shared/utils';

/**
 * Programmatic style, not declarative: lists page with `meta.nextCursor`, which search takes back
 * in its POST body together with every filter, and "Limit" has to stop across pages at exactly the
 * requested number of posts (each post costs a credit). Links are also turned into ids before the
 * call.
 */
export class Weir implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Weir',
		name: 'weir',
		icon: { light: 'file:../../icons/weir.svg', dark: 'file:../../icons/weir.dark.svg' },
		group: ['input'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Read public X (Twitter) posts and profiles with the Weir API',
		defaults: {
			name: 'Weir',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'weirApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Post', value: 'post' },
					{ name: 'User', value: 'user' },
				],
				default: 'post',
			},
			...postDescription,
			...userDescription,
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const resource = this.getNodeParameter('resource', i) as string;
				const operation = this.getNodeParameter('operation', i) as string;
				const simplify = this.getNodeParameter('simplify', i, true) as boolean;
				let results: IDataObject[] = [];
				let kind: 'post' | 'user' = 'post';

				if (resource === 'post') {
					if (operation === 'get') {
						const id = extractPostId(this.getNodeParameter('postId', i));
						const response = await weirApiRequest.call(
							this,
							'GET',
							`/v1/x/posts/${encodeURIComponent(id)}`,
						);
						results = [response.data as IDataObject];
					} else if (operation === 'getReplies') {
						const id = extractPostId(this.getNodeParameter('postId', i));
						const returnAll = this.getNodeParameter('returnAll', i) as boolean;
						const limit = returnAll ? undefined : (this.getNodeParameter('limit', i) as number);
						const sort = this.getNodeParameter('replySort', i) as string;
						results = await weirApiRequestAllItems.call(
							this,
							'GET',
							`/v1/x/posts/${encodeURIComponent(id)}/replies`,
							limit,
							'qs',
							{},
							{ sort, limit: Math.min(limit ?? 100, 100) },
						);
					} else if (operation === 'search') {
						const returnAll = this.getNodeParameter('returnAll', i) as boolean;
						const limit = returnAll ? undefined : (this.getNodeParameter('limit', i) as number);
						const filters = this.getNodeParameter('filters', i, {}) as IDataObject;
						const body: IDataObject = {
							query: this.getNodeParameter('query', i) as string,
							sort: this.getNodeParameter('sort', i) as string,
							limit: Math.min(limit ?? 100, 100),
						};
						if (filters.fromUsers) body.fromUsers = splitUsernames(filters.fromUsers);
						if (filters.language) body.language = filters.language;
						if (filters.minLikes) body.minLikes = filters.minLikes;
						if (filters.minReplies) body.minReplies = filters.minReplies;
						if (filters.minReposts) body.minReposts = filters.minReposts;
						if (filters.onlyOriginal) body.onlyOriginal = true;
						if (filters.onlyLinks) body.onlyLinks = true;
						if (filters.sinceId) body.sinceId = filters.sinceId;
						if (filters.since) body.since = new Date(filters.since as string).toISOString();
						if (filters.until) body.until = new Date(filters.until as string).toISOString();
						results = await weirApiRequestAllItems.call(
							this,
							'POST',
							'/v1/x/search',
							limit,
							'body',
							body,
						);
					} else {
						throw new NodeOperationError(
							this.getNode(),
							`The operation "${operation}" is not known for posts`,
							{ itemIndex: i },
						);
					}
				} else if (resource === 'user') {
					const user = encodeURIComponent(extractUsername(this.getNodeParameter('username', i)));
					if (operation === 'get') {
						kind = 'user';
						const response = await weirApiRequest.call(this, 'GET', `/v1/x/users/${user}`);
						results = [response.data as IDataObject];
					} else if (operation === 'getPosts') {
						const returnAll = this.getNodeParameter('returnAll', i) as boolean;
						const limit = returnAll ? undefined : (this.getNodeParameter('limit', i) as number);
						results = await weirApiRequestAllItems.call(
							this,
							'GET',
							`/v1/x/users/${user}/posts`,
							limit,
							'qs',
							{},
							{ limit: Math.min(limit ?? 20, 20) },
						);
					} else {
						throw new NodeOperationError(
							this.getNode(),
							`The operation "${operation}" is not known for users`,
							{ itemIndex: i },
						);
					}
				} else {
					throw new NodeOperationError(this.getNode(), `The resource "${resource}" is not known`, {
						itemIndex: i,
					});
				}

				for (const result of results) {
					const json = simplify
						? kind === 'user'
							? simplifyUser(result)
							: simplifyPost(result)
						: result;
					returnData.push({ json, pairedItem: { item: i } });
				}
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: (error as Error).message },
						pairedItem: { item: i },
					});
					continue;
				}
				if (error instanceof NodeOperationError) {
					throw new NodeOperationError(this.getNode(), error, { itemIndex: i });
				}
				throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex: i });
			}
		}

		return [returnData];
	}
}
