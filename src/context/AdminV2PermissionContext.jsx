import { createContext, useContext } from 'react';

export const AdminV2PermissionContext = createContext({ role: null, sensitiveAdmin: false, modules: [] });
export const useAdminV2Permissions = () => useContext(AdminV2PermissionContext);
