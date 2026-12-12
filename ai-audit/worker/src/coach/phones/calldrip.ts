/**
 * Calldrip (owned by CallRevu): the dealership adds a webhook in Calldrip (Integrations, Webhook) that posts the
 * "After the Call" event, which carries the call's recording_url, to our address. Nothing to sign in to and nothing
 * charged to us. Docs: app.calldrip.com/developer/1.0/sending/webhooks.
 */
import { PhoneError, audioFrom, callId, isRecord, num, str, type Audio, type ExternalCall } from './types';

const flag = (value: unknown): boolean => value === true || value === 1 || value === '1' || value === 'true';

const name = (value: unknown): string => (isRecord(value) ? [str(value.first_name), str(value.last_name)].filter(Boolean).join(' ') : '');

/** Calldrip's time: origination_time (UTC), else the received date and time, else now. */
function startedAt(call: Record<string, unknown>): string {
	const origination = str(call.origination_time);
	const parsed = Date.parse(origination.includes('T') || origination.endsWith('Z') ? origination : origination ? `${origination.replace(' ', 'T')}Z` : '');
	if (Number.isFinite(parsed)) return new Date(parsed).toISOString();
	const received = Date.parse(`${str(call.date_received)}T${str(call.time_received) || '00:00:00'}Z`);
	return new Date(Number.isFinite(received) ? received : Date.now()).toISOString();
}

/** An "After the Call" webhook body as an ExternalCall, or null for any other event or a call with no recording. */
export function fromWebhook(body: unknown): ExternalCall | null {
	const root = isRecord(body) && isRecord(body.data) && !isRecord(body.call) ? body.data : body;
	if (!isRecord(root) || !isRecord(root.call)) return null;
	const call = root.call;
	const audio = str(call.recording_url);
	const id = str(call.id);
	if (!audio || !id || !/^https:\/\//i.test(audio)) return null;
	const lead = isRecord(root.lead) ? root.lead : {};
	const agent = isRecord(root.agent) ? root.agent : {};
	const outbound = flag(call.outbound) || flag(call.clicktocall);
	const leadPhone = str(lead.phone_number);
	const agentPhone = str(agent.phone_number);
	return {
		id: callId('cd', id),
		source: 'calldrip',
		at: startedAt(call),
		direction: outbound && !flag(call.inbound) ? 'outbound' : 'inbound',
		from: leadPhone,
		to: agentPhone,
		duration: num(call.duration),
		staff_name: name(agent),
		staff_email: str(agent.email).toLowerCase(),
		customer_name: name(lead),
		audio
	};
}

/** The recording, from the address Calldrip sent. Only https addresses are accepted. */
export async function audio(url: string): Promise<Audio> {
	if (!/^https:\/\//i.test(url)) throw new PhoneError(400, 'Calldrip recording address is not https');
	return audioFrom(await fetch(url), 'Calldrip');
}
