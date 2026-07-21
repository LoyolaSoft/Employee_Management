import { createSlice, PayloadAction, createSelector } from '@reduxjs/toolkit';

// ============================================================
// Types
// ============================================================

export type PermissionKey =
  | 'task:read'
  | 'task:create'
  | 'task:edit'
  | 'task:delete'
  | 'sprint:read'
  | 'sprint:create'
  | 'sprint:edit'
  | 'sprint:delete';

export type RoleKey = 'SuperAdmin' | 'HRManager' | 'ProjectManager' | 'TeamLead' | 'Employee';
export type ProjectRoleKey = 'Manager' | 'Lead' | 'Developer' | 'Tester' | 'Viewer';
export type AllRoleKey = RoleKey | ProjectRoleKey;

export type PermissionMatrix = Record<AllRoleKey, Record<PermissionKey, boolean>>;

// ============================================================
// Default Permission Matrix
// ============================================================

const ALL_TRUE: Record<PermissionKey, boolean> = {
  'task:read': true,
  'task:create': true,
  'task:edit': true,
  'task:delete': true,
  'sprint:read': true,
  'sprint:create': true,
  'sprint:edit': true,
  'sprint:delete': true,
};

const ALL_FALSE: Record<PermissionKey, boolean> = {
  'task:read': false,
  'task:create': false,
  'task:edit': false,
  'task:delete': false,
  'sprint:read': false,
  'sprint:create': false,
  'sprint:edit': false,
  'sprint:delete': false,
};

export const defaultMatrix: PermissionMatrix = {
  SuperAdmin: { ...ALL_TRUE },
  HRManager: {
    ...ALL_FALSE,
    'task:read': true,
    'sprint:read': true,
  },
  ProjectManager: { ...ALL_TRUE },
  TeamLead: {
    'task:read': true,
    'task:create': true,
    'task:edit': true,
    'task:delete': false,
    'sprint:read': true,
    'sprint:create': true,
    'sprint:edit': true,
    'sprint:delete': false,
  },
  Employee: {
    'task:read': true,
    'task:create': true,
    'task:edit': true,
    'task:delete': false,
    'sprint:read': true,
    'sprint:create': false,
    'sprint:edit': false,
    'sprint:delete': false,
  },
  Manager: { ...ALL_TRUE },
  Lead: {
    'task:read': true,
    'task:create': true,
    'task:edit': true,
    'task:delete': false,
    'sprint:read': true,
    'sprint:create': true,
    'sprint:edit': true,
    'sprint:delete': false,
  },
  Developer: {
    'task:read': true,
    'task:create': true,
    'task:edit': true,
    'task:delete': false,
    'sprint:read': true,
    'sprint:create': false,
    'sprint:edit': false,
    'sprint:delete': false,
  },
  Tester: {
    'task:read': true,
    'task:create': false,
    'task:edit': true,
    'task:delete': false,
    'sprint:read': true,
    'sprint:create': false,
    'sprint:edit': false,
    'sprint:delete': false,
  },
  Viewer: {
    ...ALL_FALSE,
    'task:read': true,
  },
};

// ============================================================
// Persistence helpers
// ============================================================

const STORAGE_KEY = 'projectPermissions';

function loadFromStorage(): PermissionMatrix | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PermissionMatrix;
  } catch {
    return null;
  }
}

function saveToStorage(matrix: PermissionMatrix): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(matrix));
  } catch {
    // ignore storage errors
  }
}

// ============================================================
// Slice state
// ============================================================

interface PermissionsState {
  matrix: PermissionMatrix;
}

const stored = loadFromStorage();

const initialState: PermissionsState = {
  matrix: stored ?? defaultMatrix,
};

// ============================================================
// Slice
// ============================================================

const permissionsSlice = createSlice({
  name: 'permissions',
  initialState,
  reducers: {
    /** Toggle a single permission cell for a role */
    togglePermission(
      state,
      action: PayloadAction<{ role: AllRoleKey; permission: PermissionKey }>
    ) {
      const { role, permission } = action.payload;
      if (role === 'SuperAdmin') return; // SuperAdmin is immutable
      state.matrix[role][permission] = !state.matrix[role][permission];
      saveToStorage(state.matrix);
    },

    /** Set a specific permission value for a role */
    setPermission(
      state,
      action: PayloadAction<{ role: AllRoleKey; permission: PermissionKey; value: boolean }>
    ) {
      const { role, permission, value } = action.payload;
      if (role === 'SuperAdmin') return;
      state.matrix[role][permission] = value;
      saveToStorage(state.matrix);
    },

    /** Reset the entire matrix to hardcoded defaults */
    resetToDefaults(state) {
      state.matrix = { ...defaultMatrix };
      saveToStorage(state.matrix);
    },

    /** Set ALL permissions for a given role to a single value */
    setRoleAllPermissions(
      state,
      action: PayloadAction<{ role: AllRoleKey; value: boolean }>
    ) {
      const { role, value } = action.payload;
      if (role === 'SuperAdmin') return;
      const perms = Object.keys(state.matrix[role]) as PermissionKey[];
      perms.forEach((p) => {
        state.matrix[role][p] = value;
      });
      saveToStorage(state.matrix);
    },

    /** Set a single permission for ALL roles (except SuperAdmin) */
    setPermissionAllRoles(
      state,
      action: PayloadAction<{ permission: PermissionKey; value: boolean }>
    ) {
      const { permission, value } = action.payload;
      (Object.keys(state.matrix) as AllRoleKey[]).forEach((role) => {
        if (role === 'SuperAdmin') return;
        state.matrix[role][permission] = value;
      });
      saveToStorage(state.matrix);
    },
  },
});

export const {
  togglePermission,
  setPermission,
  resetToDefaults,
  setRoleAllPermissions,
  setPermissionAllRoles,
} = permissionsSlice.actions;

export default permissionsSlice.reducer;

// ============================================================
// Selectors
// ============================================================

/** Returns true if the given userRole has the given permission */
export const selectCanDo = (
  state: { permissions: PermissionsState },
  userRole: string,
  permission: PermissionKey
): boolean => {
  const matrix = state.permissions.matrix;
  const role = userRole as AllRoleKey;
  if (!matrix[role]) return false;
  return matrix[role][permission] === true;
};
