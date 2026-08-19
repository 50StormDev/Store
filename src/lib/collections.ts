/**
 * Firestore collection path helpers.
 * All tenant data is isolated under tenants/{tenantId}/...
 */

export const TENANTS = "tenants";

export const tenantDoc = (tenantId: string) => `${TENANTS}/${tenantId}`;

export const servicesCol = (tenantId: string) =>
  `${tenantDoc(tenantId)}/services`;

export const workersCol = (tenantId: string) =>
  `${tenantDoc(tenantId)}/workers`;

export const usersCol = (tenantId: string) =>
  `${tenantDoc(tenantId)}/users`;

export const appointmentsCol = (tenantId: string) =>
  `${tenantDoc(tenantId)}/appointments`;

export const receiptsCol = (tenantId: string) =>
  `${tenantDoc(tenantId)}/receipts`;

export const referralsCol = (tenantId: string) =>
  `${tenantDoc(tenantId)}/referrals`;

export const nfcTagsCol = (tenantId: string) =>
  `${tenantDoc(tenantId)}/nfcTags`;

export const loyaltyTransactionsCol = (tenantId: string) =>
  `${tenantDoc(tenantId)}/loyaltyTransactions`;

export const availabilityExceptionsCol = (tenantId: string) =>
  `${tenantDoc(tenantId)}/availabilityExceptions`;

export const landingConfigDoc = (tenantId: string) =>
  `${tenantDoc(tenantId)}/config/landing`;

export const loyaltyConfigDoc = (tenantId: string) =>
  `${tenantDoc(tenantId)}/config/loyalty`;

export const referralConfigDoc = (tenantId: string) =>
  `${tenantDoc(tenantId)}/config/referral`;
