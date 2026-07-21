import Head from 'next/head';
import React, { useState, useEffect, useCallback } from 'react';
import Layout from '@/components/Layout';
import { useSelector } from 'react-redux';
import { RootState } from '@/store';
import api from '@/services/api';
import {
  Shield,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Lock,
  Unlock,
  Info,
  Users,
  Key,
} from 'lucide-react';

// ─── Constants ─────────────────────────────────────────────────────────────────

const ROLE_COLORS: Record<string, { bg: string; text: string; ring: string; dot: string }> = {
  SuperAdmin:     { bg: 'bg-purple-500/15',  text: 'text-purple-400',  ring: 'ring-purple-500/30',  dot: 'bg-purple-400' },
  HRManager:      { bg: 'bg-pink-500/15',    text: 'text-pink-400',    ring: 'ring-pink-500/30',    dot: 'bg-pink-400' },
  ProjectManager: { bg: 'bg-blue-500/15',    text: 'text-blue-400',    ring: 'ring-blue-500/30',    dot: 'bg-blue-400' },
  TeamLead:       { bg: 'bg-indigo-500/15',  text: 'text-indigo-400',  ring: 'ring-indigo-500/30',  dot: 'bg-indigo-400' },
  Employee:       { bg: 'bg-slate-500/15',   text: 'text-slate-400',   ring: 'ring-slate-500/30',   dot: 'bg-slate-400' },
  Manager:        { bg: 'bg-cyan-500/15',    text: 'text-cyan-400',    ring: 'ring-cyan-500/30',    dot: 'bg-cyan-400' },
  Lead:           { bg: 'bg-violet-500/15',  text: 'text-violet-400',  ring: 'ring-violet-500/30',  dot: 'bg-violet-400' },
  Developer:      { bg: 'bg-emerald-500/15', text: 'text-emerald-400', ring: 'ring-emerald-500/30', dot: 'bg-emerald-400' },
  Tester:         { bg: 'bg-amber-500/15',   text: 'text-amber-400',   ring: 'ring-amber-500/30',   dot: 'bg-amber-400' },
  Viewer:         { bg: 'bg-rose-500/15',    text: 'text-rose-400',    ring: 'ring-rose-500/30',    dot: 'bg-rose-400' },
};

// ─── Toast Component ────────────────────────────────────────────────────────────

function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2500);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div className="fixed bottom-8 right-8 z-50 animate-slideUp">
      <div className="flex items-center gap-3 bg-emerald-500 text-white px-5 py-3 rounded-2xl shadow-xl shadow-emerald-500/25 font-semibold text-sm">
        <CheckCircle className="h-4 w-4 shrink-0" />
        {message}
      </div>
    </div>
  );
}

// ─── Toggle Switch ──────────────────────────────────────────────────────────────

function ToggleSwitch({
  checked,
  onChange,
  disabled = false,
  size = 'md',
}: {
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  size?: 'sm' | 'md';
}) {
  const track = size === 'sm' ? 'w-8 h-4' : 'w-10 h-5';
  const knob = size === 'sm' ? 'w-3 h-3 translate-x-0.5' : 'w-3.5 h-3.5 translate-x-0.5';
  const knobOn = size === 'sm' ? 'translate-x-4' : 'translate-x-5';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={onChange}
      className={`relative inline-flex items-center rounded-full transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${track} ${
        disabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer'
      } ${
        checked ? 'bg-emerald-500 shadow-md shadow-emerald-500/30' : 'bg-muted-foreground/25'
      }`}
    >
      <span
        className={`inline-block rounded-full bg-white shadow-sm transition-transform duration-300 ${knob} ${
          checked ? knobOn : ''
        }`}
      />
    </button>
  );
}

// ─── Tooltip ────────────────────────────────────────────────────────────────────

function Tooltip({ text }: { text: string }) {
  const [show, setShow] = useState(false);
  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      <Info className="h-3 w-3 text-muted-foreground/50 hover:text-muted-foreground cursor-help transition-colors" />
      {show && (
        <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 w-44 rounded-xl bg-popover border border-border shadow-xl px-3 py-2 text-[10px] leading-tight text-foreground font-medium pointer-events-none whitespace-normal text-center">
          {text}
        </span>
      )}
    </span>
  );
}

// ─── Main Permission Table ──────────────────────────────────────────────────────

interface RoleData {
  name: string;
  isProjectRole: boolean;
}

interface PermissionData {
  name: string;
  group: string;
  description: string;
}

function PermissionTable({
  roles,
  permissions,
  matrix,
  onMatrixChange,
  isReadOnly,
}: {
  roles: RoleData[];
  permissions: PermissionData[];
  matrix: Record<string, Record<string, boolean>>;
  onMatrixChange: (newMatrix: Record<string, Record<string, boolean>>) => void;
  isReadOnly: boolean;
}) {
  const [flashRow, setFlashRow] = useState<string | null>(null);

  const handleToggle = useCallback(
    (roleName: string, permName: string) => {
      if (isReadOnly || roleName === 'SuperAdmin') return;
      const newMatrix = {
        ...matrix,
        [roleName]: {
          ...matrix[roleName],
          [permName]: !matrix[roleName]?.[permName]
        }
      };
      onMatrixChange(newMatrix);
      setFlashRow(roleName);
      setTimeout(() => setFlashRow(null), 600);
    },
    [matrix, onMatrixChange, isReadOnly]
  );

  const handleColToggle = useCallback(
    (permName: string) => {
      if (isReadOnly) return;
      const subset = roles.filter(r => r.name !== 'SuperAdmin');
      const allOn = subset.every(r => matrix[r.name]?.[permName] ?? false);
      
      const newMatrix = { ...matrix };
      subset.forEach(r => {
        newMatrix[r.name] = {
          ...newMatrix[r.name],
          [permName]: !allOn
        };
      });
      onMatrixChange(newMatrix);
    },
    [matrix, onMatrixChange, isReadOnly, roles]
  );

  const handleRowToggle = useCallback(
    (roleName: string) => {
      if (isReadOnly || roleName === 'SuperAdmin') return;
      const allOn = permissions.every(p => matrix[roleName]?.[p.name] ?? false);
      
      const newMatrix = {
        ...matrix,
        [roleName]: { ...matrix[roleName] }
      };
      permissions.forEach(p => {
        newMatrix[roleName][p.name] = !allOn;
      });
      onMatrixChange(newMatrix);
      setFlashRow(roleName);
      setTimeout(() => setFlashRow(null), 600);
    },
    [matrix, onMatrixChange, isReadOnly, permissions]
  );

  // Group permissions logically
  const groups = Array.from(new Set(permissions.map(p => p.group)));
  const permissionsByGroup = groups.map(group => ({
    group,
    perms: permissions.filter(p => p.group === group)
  }));

  const flatPerms = permissionsByGroup.flatMap(g => g.perms);

  return (
    <div className="overflow-x-auto rounded-2xl border border-border/60 shadow-xl">
      <table className="w-full min-w-[760px] border-collapse">
        <thead>
          {/* Group headers */}
          <tr className="border-b border-border/40 bg-muted/30">
            <th className="w-44 px-5 py-3 text-left" />
            {permissionsByGroup.map(({ group, perms }) => (
              <th
                key={group}
                colSpan={perms.length}
                className="px-4 py-3 text-center text-[11px] font-bold uppercase tracking-widest text-primary border-l border-border/30"
              >
                <span className="flex items-center justify-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  {group}
                </span>
              </th>
            ))}
          </tr>

          {/* Permission col headers */}
          <tr className="border-b border-border bg-muted/20">
            <th className="px-5 py-4 text-left">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Role
              </span>
            </th>
            {flatPerms.map((perm, i) => {
              const subset = roles.filter(r => r.name !== 'SuperAdmin');
              const allOn = subset.every(r => matrix[r.name]?.[perm.name] ?? false);
              
              // Add a border between groups
              const isFirstInGroup = i === 0 || flatPerms[i - 1].group !== perm.group;

              return (
                <th
                  key={perm.name}
                  className={`px-3 py-4 text-center ${isFirstInGroup && i > 0 ? 'border-l border-border/40' : ''}`}
                >
                  <div className="flex flex-col items-center gap-2">
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        {perm.name.split(':')[1]?.toUpperCase() || perm.name}
                      </span>
                      <Tooltip text={perm.description} />
                    </div>
                    <ToggleSwitch
                      size="sm"
                      checked={allOn}
                      onChange={() => handleColToggle(perm.name)}
                      disabled={isReadOnly}
                    />
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>

        <tbody className="divide-y divide-border/30">
          {roles.map((role, idx) => {
            const isSuper = role.name === 'SuperAdmin';
            const colors = ROLE_COLORS[role.name] || { bg: 'bg-slate-500/15', text: 'text-slate-400', ring: 'ring-slate-500/30', dot: 'bg-slate-400' };
            const allOn = permissions.every(p => matrix[role.name]?.[p.name] ?? false);
            const isFlashing = flashRow === role.name;

            return (
              <tr
                key={role.name}
                className={`transition-all duration-300 ${
                  idx % 2 === 0 ? 'bg-background' : 'bg-muted/10'
                } ${isFlashing ? 'bg-primary/5' : ''} hover:bg-primary/3 group`}
              >
                {/* Role name cell */}
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[11px] font-bold ${colors.bg} ${colors.text} ring-1 ${colors.ring}`}
                    >
                      {role.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex flex-col">
                      <span className={`text-sm font-semibold ${colors.text}`}>{role.name}</span>
                      {isSuper && (
                        <span className="text-[10px] text-muted-foreground">All access — immutable</span>
                      )}
                    </div>
                    {!isSuper && (
                      <button
                        onClick={() => handleRowToggle(role.name)}
                        disabled={isReadOnly}
                        title={allOn ? 'Disable all permissions' : 'Enable all permissions'}
                        className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity h-6 w-6 rounded-lg flex items-center justify-center hover:bg-muted text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        {allOn ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                      </button>
                    )}
                  </div>
                </td>

                {/* Permission cells */}
                {flatPerms.map((perm, pi) => {
                  const value = matrix[role.name]?.[perm.name] ?? false;
                  const isFirstInGroup = pi === 0 || flatPerms[pi - 1].group !== perm.group;

                  return (
                    <td
                      key={perm.name}
                      className={`px-3 py-3.5 text-center ${isFirstInGroup && pi > 0 ? 'border-l border-border/30' : ''}`}
                    >
                      <div className="flex flex-col items-center gap-1.5">
                        <ToggleSwitch
                          checked={value}
                          onChange={() => handleToggle(role.name, perm.name)}
                          disabled={isReadOnly || isSuper}
                        />
                        {value ? (
                          <CheckCircle className="h-3 w-3 text-emerald-500/70" />
                        ) : (
                          <Lock className="h-3 w-3 text-red-400/50" />
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ─── Role Capability Summary ────────────────────────────────────────────────────

function RoleCapabilityCard({
  roleName,
  permissions,
  matrix,
}: {
  roleName: string;
  permissions: PermissionData[];
  matrix: Record<string, Record<string, boolean>>;
}) {
  const grantedPerms = permissions.filter(p => matrix[roleName]?.[p.name]);
  const colors = ROLE_COLORS[roleName] || { bg: 'bg-slate-500/15', text: 'text-slate-400', ring: 'ring-slate-500/30', dot: 'bg-slate-400' };

  return (
    <div className={`rounded-2xl border border-border/60 bg-card p-4 hover:border-primary/30 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg group`}>
      <div className="flex items-center gap-3 mb-3">
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold ${colors.bg} ${colors.text} ring-1 ${colors.ring}`}
        >
          {roleName.slice(0, 2).toUpperCase()}
        </div>
        <div>
          <div className={`font-bold text-sm ${colors.text}`}>{roleName}</div>
          <div className="text-[10px] text-muted-foreground">
            {grantedPerms.length} of {permissions.length} permissions
          </div>
        </div>
        {/* Progress bar */}
        <div className="ml-auto w-16 h-1.5 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-500"
            style={{ width: `${(grantedPerms.length / (permissions.length || 1)) * 100}%` }}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
        {grantedPerms.length === 0 ? (
          <span className="text-[10px] text-muted-foreground italic">No permissions granted</span>
        ) : (
          grantedPerms.map(p => (
            <span
              key={p.name}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[9px] font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
            >
              <CheckCircle className="h-2 w-2" />
              {p.name.replace(':', ' ').replace(/\b\w/g, c => c.toUpperCase())}
            </span>
          ))
        )}
      </div>
    </div>
  );
}

// ─── Stats Row ──────────────────────────────────────────────────────────────────

function StatsRow({
  roles,
  permissions,
  matrix,
}: {
  roles: RoleData[];
  permissions: PermissionData[];
  matrix: Record<string, Record<string, boolean>>;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {permissions.map(perm => {
        const count = roles.filter(r => matrix[r.name]?.[perm.name]).length;
        return (
          <div
            key={perm.name}
            className="flex items-center gap-1.5 rounded-xl px-2.5 py-1 bg-muted/50 border border-border/40 text-[10px] font-semibold text-muted-foreground hover:bg-muted transition-colors"
          >
            <span className={`h-1.5 w-1.5 rounded-full ${count > 0 ? 'bg-emerald-400' : 'bg-red-400'}`} />
            <span className="text-foreground/60">{perm.name.replace(':', ' ')}</span>
            <span className={`font-bold ${count === roles.length ? 'text-emerald-500' : count === 0 ? 'text-red-400' : 'text-amber-400'}`}>
              {count}/{roles.length}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function PermissionsPage() {
  const { user } = useSelector((state: RootState) => state.auth);
  const [tab, setTab] = useState<'system' | 'project'>('system');
  const [toast, setToast] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const [matrix, setMatrix] = useState<Record<string, Record<string, boolean>>>({});
  const [allRoles, setAllRoles] = useState<RoleData[]>([]);
  const [allPermissions, setAllPermissions] = useState<PermissionData[]>([]);
  const [loading, setLoading] = useState(true);

  const isSuperAdmin = user?.permissions?.includes('permissions:manage') || user?.role === 'SuperAdmin';
  const isReadOnly = !isSuperAdmin;

  const fetchMatrixData = async () => {
    try {
      const response = await api.get('/permissions/matrix');
      setMatrix(response.data.matrix);
      setAllRoles(response.data.roles);
      setAllPermissions(response.data.permissions);
    } catch (err) {
      console.error('Failed to load permissions matrix', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMatrixData();
  }, []);

  const handleMatrixSave = async (newMatrix: Record<string, Record<string, boolean>>) => {
    setMatrix(newMatrix);
    try {
      await api.post('/permissions/matrix', newMatrix);
      setToast('Permissions saved automatically to database');
    } catch (err) {
      console.error('Failed to save permissions matrix', err);
      setToast('Failed to save permissions');
    }
  };

  const handleReset = async () => {
    try {
      await api.post('/permissions/reset');
      await fetchMatrixData();
      setConfirmReset(false);
      setToast('Permissions reset to defaults in database');
    } catch (err) {
      console.error('Failed to reset permissions', err);
      setToast('Failed to reset permissions');
    }
  };

  const activeRoles = allRoles.filter(r => tab === 'system' ? !r.isProjectRole : r.isProjectRole);

  if (loading) {
    return (
      <Layout title="Role Permissions">
        <div className="flex h-64 w-full items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Role Permissions">
      <Head>
        <title>Role Permissions | Workforce Portal</title>
        <meta name="description" content="Manage role-based access control permissions for system and project roles." />
      </Head>

      <style jsx global>{`
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .animate-slideUp { animation: slideUp 0.35s cubic-bezier(0.34,1.56,0.64,1) forwards; }
      `}</style>

      {/* Toast */}
      {toast && <Toast message={toast} onDone={() => setToast(null)} />}

      <div className="space-y-6 pb-16">

        {/* ── Page Header ── */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/10 via-purple-500/5 to-transparent border border-primary/15 p-6 shadow-xl">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-purple-500/5 pointer-events-none" />
          <div className="absolute top-0 right-0 w-72 h-72 bg-primary/5 rounded-full blur-3xl pointer-events-none" />

          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/15 ring-1 ring-primary/25">
                <Shield className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold font-outfit tracking-tight text-foreground flex items-center gap-2">
                  Role Permissions
                  {isReadOnly && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-400 border border-amber-500/25 rounded-lg px-2 py-0.5 ml-1">
                      <Lock className="h-3 w-3" />
                      Read Only
                    </span>
                  )}
                </h1>
                <p className="text-sm text-muted-foreground mt-0.5 max-w-md">
                  Control what each role can do across tasks and sprints. Changes are saved instantly to the database.
                </p>
              </div>
            </div>

            {isSuperAdmin && (
              <div className="flex items-center gap-2">
                {!confirmReset ? (
                  <button
                    onClick={() => setConfirmReset(true)}
                    className="flex items-center gap-2 h-9 px-4 rounded-xl text-sm font-semibold text-muted-foreground border border-border hover:border-primary/30 hover:text-foreground hover:bg-muted transition-all duration-200"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Reset to Defaults
                  </button>
                ) : (
                  <div className="flex items-center gap-2 p-2 pl-3 bg-red-500/10 border border-red-500/25 rounded-xl">
                    <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
                    <span className="text-xs text-red-400 font-semibold">Confirm reset?</span>
                    <button
                      onClick={handleReset}
                      className="h-7 px-3 rounded-lg bg-red-500 text-white text-xs font-bold hover:bg-red-600 transition-colors"
                    >
                      Yes
                    </button>
                    <button
                      onClick={() => setConfirmReset(false)}
                      className="h-7 px-3 rounded-lg bg-muted text-muted-foreground text-xs font-bold hover:bg-muted/80 transition-colors"
                    >
                      No
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Access notice for read-only users */}
          {isReadOnly && (
            <div className="relative mt-4 flex items-start gap-3 rounded-xl bg-amber-500/10 border border-amber-500/20 p-3">
              <AlertCircle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-400 font-medium">
                You are viewing permissions in read-only mode. Only a SuperAdmin can modify permission settings.
              </p>
            </div>
          )}
        </div>

        {/* ── Tab Switcher ── */}
        <div className="flex items-center gap-1 p-1 bg-muted/50 border border-border/60 rounded-2xl w-fit">
          {(['system', 'project'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                tab === t
                  ? 'bg-card shadow-md text-foreground border border-border/60'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {t === 'system' ? <Shield className="h-4 w-4" /> : <Users className="h-4 w-4" />}
              {t === 'system' ? 'System Roles' : 'Project Roles'}
            </button>
          ))}
        </div>

        {/* ── Stats row ── */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            <Key className="h-3.5 w-3.5" />
            Permission Distribution
          </div>
          <StatsRow roles={activeRoles} permissions={allPermissions} matrix={matrix} />
        </div>

        {/* ── Matrix Table ── */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-foreground">
                {tab === 'system' ? 'System Role Permissions' : 'Project Member Permissions'}
              </h2>
              <span className="text-[10px] text-muted-foreground bg-muted rounded-lg px-2 py-0.5 font-semibold">
                {activeRoles.length} roles · {allPermissions.length} permissions
              </span>
            </div>
          </div>

          <PermissionTable
            roles={activeRoles}
            permissions={allPermissions}
            matrix={matrix}
            onMatrixChange={handleMatrixSave}
            isReadOnly={isReadOnly}
          />
        </div>

        {/* ── Capability Summary ── */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-bold text-foreground">Role Capability Summary</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {activeRoles.map(role => (
              <RoleCapabilityCard
                key={role.name}
                roleName={role.name}
                permissions={allPermissions}
                matrix={matrix}
              />
            ))}
          </div>
        </div>

      </div>
    </Layout>
  );
}
