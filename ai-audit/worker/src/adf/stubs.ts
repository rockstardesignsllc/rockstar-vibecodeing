import type { Env } from '../types';
import type { AdfRouter } from './router';
import type { CrmSync } from './crm';

/** The one router that holds every dealer's lead address, log and stored leads. */
export const routerStub = (env: Env): DurableObjectStub<AdfRouter> => env.ADF_ROUTER.get(env.ADF_ROUTER.idFromName('router'));

/** The CRM sender for one HighLevel contact. */
export const crmStub = (env: Env, locationId: string, contactId: string): DurableObjectStub<CrmSync> =>
	env.CRM_SYNC.get(env.CRM_SYNC.idFromName(`${locationId}:${contactId}`));
