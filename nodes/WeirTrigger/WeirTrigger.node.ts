import {
	NodeApiError,
	NodeConnectionTypes,
	type IDataObject,
	type ILoadOptionsFunctions,
	type INodeExecutionData,
	type INodePropertyOptions,
	type INodeType,
	type INodeTypeDescription,
	type IPollFunctions,
	type JsonObject,
} from 'n8n-workflow';
import { weirApiRequest } from '../Weir/shared/transport';

const MISSING_SCOPE_HINT =
	'This Weir API key cannot read monitors. Create a key with monitor read access (the default for new keys) at https://weirapp.io/dashboard/keys.';

function isMissingScope(error: unknown): boolean {
	const text = JSON.stringify(error ?? {}) + String((error as Error)?.message ?? '');
	return text.includes('insufficient_scope') || text.includes('monitors:read');
}

interface TriggerState {
	monitorId?: string;
	lastSeenAt?: string;
	idsAtLastSeen?: string[];
}

/**
 * Polls the results a Weir monitor has already stored. Reading results costs no credits and makes
 * no call to X: the monitor itself checks the account or search on its own schedule (daily on a
 * free account, hourly or every 15 minutes with a credit pack) and is charged for what it finds.
 */
export class WeirTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Weir Trigger',
		name: 'weirTrigger',
		icon: { light: 'file:../../icons/weir.svg', dark: 'file:../../icons/weir.dark.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: '=Monitor: {{$parameter["monitorId"]}}',
		description: 'Starts the workflow when a Weir monitor finds new X (Twitter) posts',
		defaults: {
			name: 'Weir Trigger',
		},
		polling: true,
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'weirApi',
				required: true,
			},
		],
		properties: [
			{
				displayName:
					'Create a monitor for an X account or search in the Weir dashboard (weirapp.io/dashboard/monitors) first. This trigger reads what the monitor finds, which costs no credits.',
				name: 'notice',
				type: 'notice',
				default: '',
			},
			{
				displayName: 'Monitor Name or ID',
				name: 'monitorId',
				type: 'options',
				required: true,
				typeOptions: {
					loadOptionsMethod: 'getMonitors',
				},
				default: '',
				description:
					'The monitor whose new results start the workflow. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
		],
	};

	methods = {
		loadOptions: {
			async getMonitors(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				let response: IDataObject;
				try {
					response = await weirApiRequest.call(this, 'GET', '/v1/monitors', undefined, {
						limit: 100,
					});
				} catch (error) {
					if (isMissingScope(error)) {
						throw new NodeApiError(this.getNode(), error as JsonObject, {
							message: MISSING_SCOPE_HINT,
						});
					}
					throw new NodeApiError(this.getNode(), error as JsonObject);
				}
				const monitors = (response.data ?? []) as IDataObject[];
				return monitors
					.filter((monitor) => monitor.status !== 'archived')
					.map((monitor) => ({
						name:
							monitor.status === 'paused'
								? `${String(monitor.name)} (paused)`
								: String(monitor.name),
						value: String(monitor.id),
					}))
					.sort((a, b) => a.name.localeCompare(b.name));
			},
		},
	};

	async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
		const monitorId = this.getNodeParameter('monitorId') as string;
		const state = this.getWorkflowStaticData('node') as TriggerState;

		let results: IDataObject[];
		try {
			const response = await weirApiRequest.call(
				this,
				'GET',
				`/v1/monitors/${encodeURIComponent(monitorId)}/results`,
				undefined,
				{ limit: 100 },
			);
			// Newest first.
			results = (response.data ?? []) as IDataObject[];
		} catch (error) {
			throw new NodeApiError(
				this.getNode(),
				error as JsonObject,
				isMissingScope(error) ? { message: MISSING_SCOPE_HINT } : {},
			);
		}

		// A manual test shows the latest results so the fields can be mapped.
		if (this.getMode() === 'manual') {
			return results.length ? [this.helpers.returnJsonArray(results.slice(0, 5))] : null;
		}

		// First run, or the monitor was changed: remember where we are and send nothing old.
		if (state.monitorId !== monitorId || state.lastSeenAt === undefined) {
			state.monitorId = monitorId;
			state.lastSeenAt = results.length ? String(results[0].firstSeenAt) : new Date().toISOString();
			const firstSeen = results.length ? Date.parse(String(results[0].firstSeenAt)) : NaN;
			state.idsAtLastSeen = results
				.filter((result) => Date.parse(String(result.firstSeenAt)) === firstSeen)
				.map((result) => String(result.id));
			return null;
		}

		const lastSeen = Date.parse(state.lastSeenAt);
		const seenIds = new Set(state.idsAtLastSeen ?? []);
		const fresh = results.filter((result) => {
			const seen = Date.parse(String(result.firstSeenAt));
			return seen > lastSeen || (seen === lastSeen && !seenIds.has(String(result.id)));
		});
		if (!fresh.length) return null;

		const newest = Date.parse(String(fresh[0].firstSeenAt));
		state.lastSeenAt = String(fresh[0].firstSeenAt);
		state.idsAtLastSeen = results
			.filter((result) => Date.parse(String(result.firstSeenAt)) === newest)
			.map((result) => String(result.id));

		// Oldest first, so the workflow handles them in the order they were found.
		return [this.helpers.returnJsonArray(fresh.reverse())];
	}
}
