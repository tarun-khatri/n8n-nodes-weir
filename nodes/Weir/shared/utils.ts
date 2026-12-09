import type { IDataObject } from 'n8n-workflow';

/**
 * Turns a post link (x.com or twitter.com, with or without trailing parts) or a bare id into the
 * numeric id the API expects. Anything else is passed through unchanged, so the API's own
 * validation message reaches the user.
 */
export function extractPostId(value: unknown): string {
	const text = String(value ?? '').trim();
	const match = text.match(/status(?:es)?\/(\d{1,19})/);
	return match ? match[1] : text;
}

/** Turns a profile link or "@name" into the bare username the API expects. */
export function extractUsername(value: unknown): string {
	const text = String(value ?? '').trim();
	const match = text.match(/(?:x|twitter)\.com\/(?:#!\/)?@?([A-Za-z0-9_]{1,50})/);
	return (match ? match[1] : text).replace(/^@/, '');
}

/** Turns "nasa, @esa" into ["nasa", "esa"]. */
export function splitUsernames(value: unknown): string[] {
	return String(value ?? '')
		.split(/[\s,]+/)
		.map((part) => part.trim().replace(/^@/, ''))
		.filter((part) => part.length > 0);
}

/** The fields most workflows use from a post. */
export function simplifyPost(post: IDataObject): IDataObject {
	const author = (post.author ?? {}) as IDataObject;
	return {
		id: post.id,
		url: post.url,
		text: post.text,
		createdAt: post.createdAt,
		lang: post.lang,
		authorUsername: author.username,
		authorName: author.name,
		likeCount: post.likeCount,
		retweetCount: post.retweetCount,
		replyCount: post.replyCount,
		quoteCount: post.quoteCount,
		viewCount: post.viewCount,
	};
}

/** The fields most workflows use from a profile. */
export function simplifyUser(user: IDataObject): IDataObject {
	return {
		id: user.id,
		username: user.username,
		name: user.name,
		description: user.description,
		location: user.location,
		url: user.url,
		verified: user.verified,
		followersCount: user.followersCount,
		followingCount: user.followingCount,
		statusesCount: user.statusesCount,
		createdAt: user.createdAt,
	};
}
