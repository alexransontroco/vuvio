// All 4 people with admin-level Firebase/Firestore access.
// Used for Firestore rules and legacy routes that haven't been migrated yet.
export const ADMIN_EMAILS = [
  'alexandre.ranson@gmail.com',
  'doug.benchetrit@gmail.com',
  'cecilia.ranson@outlook.com',
  'christophe.ranson@gmail.com',
];

// Primary owners only — full sensitiveAdmin rights on Admin V1 and V2.
// Cécilia and Douglas access Admin V2 exclusively via workspace claims.
export const PRIMARY_ADMIN_EMAILS = [
  'alexandre.ranson@gmail.com',
  'christophe.ranson@gmail.com',
];

export const isAdminEmail = (email) => !!email && ADMIN_EMAILS.includes(email);
export const isPrimaryAdminEmail = (email) => !!email && PRIMARY_ADMIN_EMAILS.includes(email);
