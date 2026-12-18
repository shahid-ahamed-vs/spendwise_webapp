import React, { useCallback, useEffect, useState } from 'react';
import { Users, Briefcase, User as UserIcon, Plus, Copy, Shield, UserPlus, Trash2 } from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatCurrency } from '../utils/currency.js';
import Modal from '../components/ui/Modal.jsx';

export default function WorkspacesPage() {
  const { user, updateProfile, refreshUser } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const [groups, setGroups] = useState([]);
  const [businessName, setBusinessName] = useState(user?.businessName || '');
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [inviteModal, setInviteModal] = useState(null);

  const [groupForm, setGroupForm] = useState({ name: '', sharedMonthlyBudget: '' });
  const [joinCode, setJoinCode] = useState('');
  const [inviteForm, setInviteForm] = useState({ email: '', name: '', role: 'member' });

  const loadGroups = useCallback(async () => {
    try {
      const { data } = await api.get('/family');
      setGroups(data.groups || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  const switchMode = async (mode, activeFamilyId = null) => {
    try {
      await updateProfile({
        workspaceMode: mode,
        ...(activeFamilyId ? { activeFamilyId } : {}),
      });
      toast.success(`Active workspace set to ${mode}`);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not switch workspace');
    }
  };

  const handleCreateFamily = async (e) => {
    e.preventDefault();
    try {
      await api.post('/family', groupForm);
      toast.success('Family group created & activated');
      setCreateOpen(false);
      setGroupForm({ name: '', sharedMonthlyBudget: '' });
      await refreshUser();
      loadGroups();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not create family group');
    }
  };

  const handleJoinFamily = async (e) => {
    e.preventDefault();
    try {
      await api.post('/family/join', { inviteCode: joinCode });
      toast.success('Joined family workspace!');
      setJoinOpen(false);
      setJoinCode('');
      await refreshUser();
      loadGroups();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Invalid invite code');
    }
  };

  const handleInviteMember = async (e) => {
    e.preventDefault();
    if (!inviteModal) return;
    try {
      await api.post(`/family/${inviteModal._id}/invite`, inviteForm);
      toast.success('Invitation sent');
      setInviteModal(null);
      setInviteForm({ email: '', name: '', role: 'member' });
      loadGroups();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to invite member');
    }
  };

  const handleRoleChange = async (groupId, memberId, role) => {
    try {
      await api.put(`/family/${groupId}`, { memberId, memberRole: role });
      toast.success('Member role updated');
      loadGroups();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not update role');
    }
  };

  const handleRemoveMember = async (groupId, removeMemberId) => {
    try {
      await api.put(`/family/${groupId}`, { removeMemberId });
      toast.success('Member removed');
      loadGroups();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not remove member');
    }
  };

  const saveBusinessProfile = async (e) => {
    e.preventDefault();
    try {
      await updateProfile({ businessName, workspaceMode: 'business' });
      toast.success('Business workspace saved & activated');
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not save business settings');
    }
  };

  return (
    <div className="space-y-6">
      {/* Mode Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {[
          {
            key: 'personal',
            title: 'Personal Mode',
            desc: 'Private income, expenses, budgets, and vehicles.',
            icon: UserIcon,
          },
          {
            key: 'family',
            title: 'Family Mode',
            desc: 'Shared household ledger, member roles, and shared monthly budget.',
            icon: Users,
          },
          {
            key: 'business',
            title: 'Small Business Mode',
            desc: 'Track office rent, payroll, equipment, and business cashflow.',
            icon: Briefcase,
          },
        ].map((mode) => {
          const Icon = mode.icon;
          const active = user?.workspaceMode === mode.key;
          return (
            <div
              key={mode.key}
              className={`rounded-2xl border bg-white p-5 shadow-soft transition dark:bg-gray-900 ${
                active ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-gray-200 dark:border-gray-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <Icon className="h-5 w-5" />
                </div>
                {active && (
                  <span className="rounded-lg bg-emerald-500 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    Active
                  </span>
                )}
              </div>
              <h3 className="mt-3 text-base font-semibold text-gray-900 dark:text-white">{mode.title}</h3>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{mode.desc}</p>
              <button
                type="button"
                onClick={() => switchMode(mode.key)}
                className="mt-4 w-full rounded-xl border border-gray-200 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
              >
                {active ? 'Currently Active' : `Switch to ${mode.title}`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Family Groups Section */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-soft dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">
              Family Household Groups
            </h2>
            <p className="text-xs text-gray-500">
              Share expenses, assign admin/member/viewer roles, and monitor member-wise spending.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setJoinOpen(true)}
              className="rounded-xl border border-gray-200 px-3.5 py-2 text-xs font-semibold dark:border-gray-700"
            >
              Join with Code
            </button>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-600"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Family Group
            </button>
          </div>
        </div>

        <div className="mt-5 space-y-5">
          {groups.length === 0 ? (
            <p className="py-6 text-center text-xs text-gray-500">
              You are not part of any family group yet. Create one or join with an invite code.
            </p>
          ) : (
            groups.map((g) => (
              <div key={g._id} className="rounded-2xl border border-gray-200 p-5 dark:border-gray-800">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-semibold text-gray-900 dark:text-white">{g.name}</h3>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(g.inviteCode);
                          toast.info(`Copied invite code: ${g.inviteCode}`);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2 py-0.5 text-[11px] font-mono font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                      >
                        {g.inviteCode} <Copy className="h-3 w-3" />
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-gray-500">
                      Shared Monthly Budget: {formatCurrency(g.sharedMonthlyBudgetMinor || 0, currency)} •
                      Month Spent: {formatCurrency(g.currentMonthSpentMinor || 0, currency)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setInviteModal(g)}
                      className="inline-flex items-center gap-1 rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-medium dark:border-gray-700"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Invite Member
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode('family', g._id)}
                      className="rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600"
                    >
                      Activate
                    </button>
                  </div>
                </div>

                {/* Members */}
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                      Members & Roles
                    </h4>
                    <div className="space-y-2">
                      {g.members.map((m) => (
                        <div
                          key={m._id}
                          className="flex items-center justify-between rounded-xl bg-gray-50 px-3 py-2 text-xs dark:bg-gray-800/60"
                        >
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">
                              {m.name || m.email}
                            </p>
                            <p className="text-[11px] text-gray-500">
                              {m.email} • {m.status}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <select
                              value={m.role}
                              onChange={(e) => handleRoleChange(g._id, m._id, e.target.value)}
                              className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-[11px] dark:border-gray-700 dark:bg-gray-900"
                            >
                              <option value="admin">Admin</option>
                              <option value="member">Member</option>
                              <option value="viewer">Viewer</option>
                            </select>
                            {String(m.userId) !== String(g.ownerId) && (
                              <button
                                type="button"
                                onClick={() => handleRemoveMember(g._id, m._id)}
                                className="rounded p-1 text-gray-400 hover:text-rose-500"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Member-wise Spending Report */}
                  <div>
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                      Member-wise Spending (This Month)
                    </h4>
                    {(!g.memberSpending || g.memberSpending.length === 0) ? (
                      <p className="rounded-xl bg-gray-50 p-3 text-xs text-gray-500 dark:bg-gray-800/60">
                        No shared family transactions recorded this month yet.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {g.memberSpending.map((ms) => (
                          <div
                            key={ms.userId}
                            className="flex items-center justify-between rounded-xl bg-gray-50 px-3 py-2 text-xs dark:bg-gray-800/60"
                          >
                            <span className="font-medium text-gray-900 dark:text-white">
                              {ms.name} ({ms.count} tx)
                            </span>
                            <span className="font-semibold tabular-nums text-rose-600">
                              {formatCurrency(ms.expenseMinor, currency)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Business Workspace Config */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-soft dark:border-gray-800 dark:bg-gray-900">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">
          Small Business Workspace Profile
        </h2>
        <p className="mt-1 text-xs text-gray-500">
          Keep business revenue, office rent, employee reimbursements, equipment, and operational costs isolated from personal spending.
        </p>
        <form onSubmit={saveBusinessProfile} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="text"
            placeholder="Your Business / Studio Name"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            className="flex-1 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
          />
          <button
            type="submit"
            className="rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-500 dark:bg-emerald-500"
          >
            Save & Activate Business Mode
          </button>
        </form>
      </div>

      {/* Modals */}
      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Create Family Group">
        <form onSubmit={handleCreateFamily} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Family Group Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Sharma Household"
              value={groupForm.name}
              onChange={(e) => setGroupForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Shared Monthly Budget ({currency})</label>
            <input
              type="number"
              min="0"
              value={groupForm.sharedMonthlyBudget}
              onChange={(e) => setGroupForm((f) => ({ ...f, sharedMonthlyBudget: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="rounded-xl border px-4 py-2 text-sm">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-medium text-white">
              Create Group
            </button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={joinOpen} onClose={() => setJoinOpen(false)} title="Join Family Group" maxWidth="max-w-sm">
        <form onSubmit={handleJoinFamily} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Invite Code *</label>
            <input
              type="text"
              required
              placeholder="FAM-XXXXXX"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm uppercase dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setJoinOpen(false)} className="rounded-xl border px-4 py-2 text-sm">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-medium text-white">
              Join Group
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(inviteModal)}
        onClose={() => setInviteModal(null)}
        title={`Invite to ${inviteModal?.name}`}
      >
        <form onSubmit={handleInviteMember} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Member Email *</label>
            <input
              type="email"
              required
              value={inviteForm.email}
              onChange={(e) => setInviteForm((f) => ({ ...f, email: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium">Name</label>
              <input
                type="text"
                value={inviteForm.name}
                onChange={(e) => setInviteForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium">Role</label>
              <select
                value={inviteForm.role}
                onChange={(e) => setInviteForm((f) => ({ ...f, role: e.target.value }))}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
              >
                <option value="admin">Admin (Full access)</option>
                <option value="member">Member (Add & edit)</option>
                <option value="viewer">Viewer (Read-only)</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setInviteModal(null)} className="rounded-xl border px-4 py-2 text-sm">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-medium text-white">
              Send Invite
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

