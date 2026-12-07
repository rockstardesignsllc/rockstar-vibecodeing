/**
 * What dealership logins may see and do, and which sub-account features stay on. Rockstar runs the AI (Conversation
 * AI, Voice AI, AI Agents, AI Studio) for every dealer, so no login gets those, and commerce stays off. HighLevel shows
 * only the menu items a user's scopes allow, so leaving a scope out also hides its menu item.
 */
import type { AccessRole } from './signup';

/** HighLevel user `permissions` flags. Everything not listed is off. */
const USER_PERMISSIONS = [
	'contactsEnabled',
	'conversationsEnabled',
	'appointmentsEnabled',
	'tagsEnabled',
	'opportunitiesEnabled',
	'dashboardStatsEnabled',
	'phoneCallEnabled',
	'leadValueEnabled'
] as const;

/** Admins also reach Settings, where the calendars are edited. */
const ADMIN_PERMISSIONS = [...USER_PERMISSIONS, 'settingsEnabled', 'bulkRequestsEnabled', 'agentReportingEnabled'] as const;

const ALL_PERMISSIONS = [
	'campaignsEnabled',
	'campaignsReadOnly',
	'contactsEnabled',
	'workflowsEnabled',
	'workflowsReadOnly',
	'triggersEnabled',
	'funnelsEnabled',
	'websitesEnabled',
	'opportunitiesEnabled',
	'dashboardStatsEnabled',
	'bulkRequestsEnabled',
	'appointmentsEnabled',
	'reviewsEnabled',
	'onlineListingsEnabled',
	'phoneCallEnabled',
	'conversationsEnabled',
	'assignedDataOnly',
	'adwordsReportingEnabled',
	'membershipEnabled',
	'facebookAdsReportingEnabled',
	'attributionsReportingEnabled',
	'settingsEnabled',
	'tagsEnabled',
	'leadValueEnabled',
	'marketingEnabled',
	'agentReportingEnabled',
	'botService',
	'socialPlanner',
	'bloggingEnabled',
	'invoiceEnabled',
	'affiliateManagerEnabled',
	'contentAiEnabled',
	'refundsEnabled',
	'recordPaymentEnabled',
	'cancelSubscriptionEnabled',
	'paymentsEnabled',
	'communitiesEnabled',
	'exportPaymentsEnabled'
] as const;

/**
 * User scopes. HighLevel enables only the scopes sent. Contacts, conversations, tags and booking appointments
 * (calendars/events.write) are in; editing calendars (calendars.write) is admin only.
 */
const USER_SCOPES = [
	'contacts.write',
	'conversations.readonly',
	'conversations.write',
	'conversations/message.readonly',
	'conversations/message.write',
	'calendars.readonly',
	'calendars/events.write',
	'locations/tags.readonly',
	'locations/tags.write',
	'opportunities.write',
	'opportunities/leadValue.readonly',
	'dashboard/stats.readonly',
	'medias.readonly',
	'medias.write',
	'askai.write'
] as const;

const ADMIN_SCOPES = [
	...USER_SCOPES,
	'calendars.write',
	'calendars/groups.write',
	'contacts/bulkActions.write',
	'opportunities/bulkActions.write',
	'reporting/phone.readonly',
	'reporting/reports.readonly',
	'reporting/agent.readonly',
	'reporting/attributions.readonly',
	'users/team-management.readonly'
] as const;

export interface UserAccess {
	permissions: Record<string, boolean>;
	scopes: string[];
}

export function accessFor(role: AccessRole): UserAccess {
	const on = new Set<string>(role === 'admin' ? ADMIN_PERMISSIONS : USER_PERMISSIONS);
	return {
		permissions: Object.fromEntries(ALL_PERMISSIONS.map(key => [key, on.has(key)])),
		scopes: [...(role === 'admin' ? ADMIN_SCOPES : USER_SCOPES)]
	};
}

/** Plain words for the review page and the summary email. */
export const ACCESS_SUMMARY: Record<AccessRole, string> = {
	user: 'Contacts, conversations, tags, opportunities, Ask AI and booking appointments. No calendar editing, no AI agents, no workflows, no payments.',
	admin: 'Everything a user has, plus editing calendars, Settings and reports. No AI agents, no workflows, no payments.'
};

/**
 * Sub-account features HighLevel's API can switch (PUT /locations/<id>/permissions). Everything here starts on;
 * the review page lists them so Mat can switch any off.
 */
export const LOCATION_FEATURES: ReadonlyArray<{ key: string; label: string }> = [
	{ key: 'crm', label: 'CRM (contacts)' },
	{ key: '2-way-text-messaging', label: 'Two-way texting' },
	{ key: 'web-chat', label: 'Web chat' },
	{ key: 'facebook-messenger', label: 'Facebook Messenger' },
	{ key: 'gmb-messaging', label: 'Google Business messaging' },
	{ key: 'gmb-call-tracking', label: 'Google Business call tracking' },
	{ key: 'missed-call-text-back', label: 'Missed call text back' },
	{ key: 'calendar', label: 'Calendars' },
	{ key: 'opportunities', label: 'Opportunities (pipelines)' },
	{ key: 'reputation-management', label: 'Reputation (reviews)' },
	{ key: 'email-marketing', label: 'Email marketing' },
	{ key: 'sms-email-templates', label: 'SMS and email templates' },
	{ key: 'campaigns', label: 'Campaigns' },
	{ key: 'workflow', label: 'Workflows' },
	{ key: 'triggers', label: 'Triggers' },
	{ key: 'trigger-links', label: 'Trigger links' },
	{ key: 'form-builder', label: 'Forms' },
	{ key: 'survey-builder', label: 'Surveys' },
	{ key: 'funnels', label: 'Funnels' },
	{ key: 'websites', label: 'Websites' },
	{ key: 'html-builder', label: 'HTML builder' },
	{ key: 'membership', label: 'Memberships' },
	{ key: 'all-reports', label: 'Reporting' },
	{ key: 'launchpad', label: 'Launchpad' },
	{ key: 'text-to-pay', label: 'Text to pay' }
];

/** Text to pay is commerce, which starts off. */
export const FEATURES_OFF_BY_DEFAULT: ReadonlySet<string> = new Set(['text-to-pay']);

export const defaultFeatures = (): string[] => LOCATION_FEATURES.map(f => f.key).filter(key => !FEATURES_OFF_BY_DEFAULT.has(key));

export const isFeature = (key: string): boolean => LOCATION_FEATURES.some(f => f.key === key);

/**
 * Sub-account switches HighLevel's API has no call for. They are set by hand (Sub-Account settings > features) and
 * listed in the summary email.
 */
export const MANUAL_FEATURES: readonly string[] = [
	'AI Studio: off',
	'WordPress: off',
	'WhatsApp: off',
	'Payments, Products and Affiliate Manager (commerce): off',
	'Ask AI: on'
];
