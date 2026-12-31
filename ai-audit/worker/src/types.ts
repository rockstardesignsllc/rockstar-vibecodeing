import type Anthropic from '@anthropic-ai/sdk';
import type { DealerCoach } from './coach/dealer';
import type { CoachDirectory } from './coach/directory';
import type { DemoSession } from './demo/session';
import type { OnboardDesk } from './onboard/desk';
import type { AuditSession } from './session';
import type { AdfRouter } from './adf/router';
import type { CrmSync } from './adf/crm';
import type { InventoryFetcher } from './inventory/fetcher';
import type { InventoryDesk } from './inventory/store';

export interface Env {
	AUDIT_SESSIONS: DurableObjectNamespace<AuditSession>;
	DEMO_SESSIONS: DurableObjectNamespace<DemoSession>;
	DEALER_COACH: DurableObjectNamespace<DealerCoach>;
	COACH_DIRECTORY: DurableObjectNamespace<CoachDirectory>;
	ONBOARD_DESK: DurableObjectNamespace<OnboardDesk>;
	ADF_ROUTER: DurableObjectNamespace<AdfRouter>;
	CRM_SYNC: DurableObjectNamespace<CrmSync>;
	/** Every dealer's live inventory and the nightly crawls (one instance, named "us"). */
	INVENTORY_DESK: DurableObjectNamespace<InventoryDesk>;
	/** This Worker's InventoryFetcher entrypoint, which makes the crawl's page requests. */
	INVENTORY_FETCHER: Service<InventoryFetcher>;
	/** Cloudflare Email Service, which sends ADF leads to dealers' own CRMs from their lead address. */
	ADF_EMAIL: SendEmail;
	START_LIMITER: RateLimit;
	MESSAGE_LIMITER: RateLimit;
	ALLOWED_ORIGINS: string;
	BOOKING_URL: string;
	HIGHLEVEL_LOCATION_ID: string;
	MODEL: string;
	/** Public address of this Worker, used in Call Coach email and note links. */
	COACH_BASE_URL: string;
	/** The HighLevel app address dealers log in at, used for "open this call in HighLevel" links. */
	COACH_APP_URL: string;
	/** Comma separated phone numbers (E.164) answered by Rex, the practice call coach. Calls to them are scored as practice. */
	COACH_PRACTICE_LINES?: string;
	/** Bearer token Rex's HighLevel custom action sends to look up a practice code. Lookups are refused while it is unset. */
	COACH_PRACTICE_KEY?: string;
	ANTHROPIC_API_KEY: string;
	/** Optional, for example a Cloudflare AI Gateway URL for request logs and cost tracking. */
	ANTHROPIC_BASE_URL?: string;
	HIGHLEVEL_TOKEN?: string;
	ADMIN_KEY?: string;
	/** Key HighLevel's lead safety net webhook sends in x-leadwatch-key. The route refuses every call while it is unset. */
	LEAD_WATCH_KEY?: string;
	/** Agency-level HighLevel Private Integration token, used to create sub-accounts and users. */
	GHL_AGENCY_TOKEN?: string;
	/** The HighLevel agency (company) id the sub-accounts are created under. */
	GHL_COMPANY_ID?: string;
	/** Path secret in the SendGrid Inbound Parse URL, /adf/inbound/<key>. The route refuses every post while it is unset. */
	ADF_INBOUND_KEY?: string;
	/** Key the dealers' HighLevel workflows send in x-adf-key to ping the CRM sender. Pings are refused while it is unset. */
	ADF_KEY?: string;
	/** The old AWS intake's Inbound Parse URL. Lead emails for addresses this Worker does not handle yet are relayed there unchanged. */
	ADF_AWS_RELAY_URL?: string;
	/** Auto.dev API key (free plan) for the daily inventory count check in inventory/autodev.ts. Unset = no check. */
	AUTODEV_API_KEY?: string;
	/** Workers AI, which transcribes recordings from phone systems other than HighLevel (Whisper). */
	AI: Ai;
	/** RingCentral OAuth app (developers.ringcentral.com). Unset = the RingCentral connection is not offered. */
	RINGCENTRAL_CLIENT_ID?: string;
	RINGCENTRAL_CLIENT_SECRET?: string;
	/** RingCentral API server. Defaults to production; https://platform.devtest.ringcentral.com for the sandbox. */
	RINGCENTRAL_SERVER?: string;
	/** GoTo Connect OAuth client (developer.goto.com). Unset = the GoTo connection is not offered. */
	GOTO_CLIENT_ID?: string;
	GOTO_CLIENT_SECRET?: string;
	/** Signing secret of the Stripe webhook that posts to /billing/stripe. The route refuses every post while it is unset. */
	STRIPE_WEBHOOK_SECRET?: string;
}

export type MessageParam = Anthropic.Beta.Messages.BetaMessageParam;

export type Speaker = 'rex' | 'prospect';

export interface TranscriptLine {
	speaker: Speaker;
	text: string;
	at: string;
}

export interface ProspectContact {
	first_name: string;
	last_name: string;
	business_name: string;
	website: string;
	mobile: string;
	email: string;
}

export const PRODUCT_LINES = ['RockstarAI for Dealers', 'RockstarAI for Powersports', 'RockstarAI for Business'] as const;
export type ProductLine = (typeof PRODUCT_LINES)[number];

export interface AuditAnswers {
	business_type: string;
	product_line: ProductLine;
	lead_sources: string;
	after_hours_leads: string;
	lead_response_time: string;
	monthly_leads: string;
	monthly_closes: string;
	average_customer_value: string;
	follow_up_process: string;
	reviews: string;
	biggest_time_drain: string;
	current_tools_and_crm: string;
	first_thing_to_hand_off: string;
	what_has_held_them_back: string;
	go_live_timeline: string;
	website_findings: string;
	wants_strategy_call: boolean;
}

export interface RecommendedTool {
	tool: string;
	why: string;
}

export interface AuditReport {
	summary: string;
	estimated_monthly_revenue_leak: string;
	revenue_leak_math: string;
	opportunity_score: number;
	recommended_path: string;
	recommended_tools: RecommendedTool[];
	next_steps_for_mat: string;
	prospect_email_subject: string;
	prospect_email_body: string;
}

export type SessionStatus = 'chatting' | 'complete' | 'reported' | 'failed';

/** Which HighLevel writes have already succeeded, so a retried alarm never repeats one. */
export interface HighLevelProgress {
	contact_id?: string;
	started_tagged?: boolean;
	fields_saved?: boolean;
	note_added?: boolean;
	complete_tagged?: boolean;
}

export interface SessionState {
	id: string;
	created_at: string;
	updated_at: string;
	status: SessionStatus;
	messages: MessageParam[];
	transcript: TranscriptLine[];
	prospect_turns: number;
	contact?: ProspectContact;
	answers?: AuditAnswers;
	completed_at?: string;
	report?: AuditReport;
	highlevel: HighLevelProgress;
	last_error?: string;
}

export interface ChatReply {
	session_id: string;
	messages: string[];
	done: boolean;
	wants_call: boolean;
	/** The Strategy Call booking link, prefilled with the prospect's details. Set once the audit is done. */
	booking_url: string | null;
	first_name: string | null;
}

export interface SessionView extends ChatReply {
	transcript: Array<Pick<TranscriptLine, 'speaker' | 'text'>>;
}
