import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestMethods,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
	IPollFunctions,
} from 'n8n-workflow';

export const WEIR_API_BASE = 'https://api.weirapp.io';

/** Upper bound for "Return All" so a runaway list cannot spend a whole balance in one execution. */
const MAX_PAGES = 200;

type WeirContext = IExecuteFunctions | ILoadOptionsFunctions | IPollFunctions;

/** One authenticated call to the Weir API. The key is added by the `weirApi` credential. */
export async function weirApiRequest(
	this: WeirContext,
	method: IHttpRequestMethods,
	path: string,
	body?: IDataObject,
	qs?: IDataObject,
): Promise<IDataObject> {
	const options: IHttpRequestOptions = {
		method,
		url: `${WEIR_API_BASE}${path}`,
		json: true,
		headers: { Accept: 'application/json' },
	};
	if (body !== undefined) options.body = body;
	if (qs !== undefined) options.qs = qs;
	return (await this.helpers.httpRequestWithAuthentication.call(
		this,
		'weirApi',
		options,
	)) as IDataObject;
}

/**
 * Follows `meta.nextCursor` until `wanted` items are collected (or every page when `wanted` is
 * undefined). `sendCursor` puts the cursor where the endpoint expects it: the JSON body for
 * search, the query string for timelines and replies.
 */
export async function weirApiRequestAllItems(
	this: IExecuteFunctions,
	method: IHttpRequestMethods,
	path: string,
	wanted: number | undefined,
	sendCursor: 'body' | 'qs',
	body: IDataObject = {},
	qs: IDataObject = {},
): Promise<IDataObject[]> {
	const items: IDataObject[] = [];
	let cursor: string | undefined;
	let pages = 0;
	const seenCursors = new Set<string>();
	do {
		// A repeated cursor would loop forever; X can hand one back at the end of a timeline.
		if (cursor) {
			if (seenCursors.has(cursor)) break;
			seenCursors.add(cursor);
		}
		if (++pages > MAX_PAGES) break;
		const pageBody = sendCursor === 'body' && cursor ? { ...body, cursor } : body;
		const pageQs = sendCursor === 'qs' && cursor ? { ...qs, cursor } : qs;
		const response = await weirApiRequest.call(
			this,
			method,
			path,
			method === 'GET' ? undefined : pageBody,
			pageQs,
		);
		const data = (response.data ?? []) as IDataObject[];
		items.push(...data);
		const meta = (response.meta ?? {}) as IDataObject;
		cursor = typeof meta.nextCursor === 'string' && meta.nextCursor ? meta.nextCursor : undefined;
	} while (cursor && (wanted === undefined || items.length < wanted));
	return wanted === undefined ? items : items.slice(0, wanted);
}
