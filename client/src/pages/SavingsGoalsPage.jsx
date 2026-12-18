import React, { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Plus, Target, Edit2, Trash2, CheckCircle2, PiggyBank } from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatCurrency, formatDateShort, fromMinorUnits, toInputDate } from '../utils/currency.js';
import Modal from '../components/ui/Modal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';

export default function SavingsGoalsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [contributeModal, setContributeModal] = useState(null);
  const [contributeAmount, setContributeAmount] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  const loadGoals = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/savings');
      setGoals(data.goals || []);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load savings goals');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  const openModal = (goal = null) => {
    setEditing(goal);
    if (goal) {
      reset({
        name: goal.name,
        targetAmount: fromMinorUnits(goal.targetAmountMinor, currency),
        currentSavings: fromMinorUnits(goal.currentSavingsMinor, currency),
        targetDate: toInputDate(goal.targetDate),
        description: goal.description || '',
      });
    } else {
      reset({
        name: '',
        targetAmount: '',
        currentSavings: 0,
        targetDate: toInputDate(new Date(Date.now() + 90 * 86400000)),
        description: '',
      });
    }
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    try {
      if (editing) {
        await api.put(`/savings/${editing._id}`, values);
        toast.success('Savings goal updated');
      } else {
        await api.post('/savings', values);
        toast.success('Savings goal created');
      }
      setModalOpen(false);
      loadGoals();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to save goal');
    }
  };

  const handleContribute = async (e) => {
    e.preventDefault();
    if (!contributeModal || !contributeAmount) return;
    try {
      await api.post(`/savings/${contributeModal._id}/contribute`, { amount: contributeAmount });
      toast.success('Contribution added!');
      setContributeModal(null);
      setContributeAmount('');
      loadGoals();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not add contribution');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/savings/${deleteTarget._id}`);
      toast.success('Savings goal deleted');
      setDeleteTarget(null);
      loadGoals();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Track milestones for your emergency fund, vehicle, education, or home.
        </p>
        <button
          type="button"
          onClick={() => openModal(null)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-emerald-600"
        >
          <Plus className="h-4 w-4" />
          New Savings Goal
        </button>
      </div>

      {!loading && goals.length === 0 ? (
        <EmptyState
          title="No savings goals yet"
          description="Set a target amount and date for your next milestone like an Emergency Fund, Bike, or Vacation."
          actionLabel="Create Savings Goal"
          onAction={() => openModal(null)}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {goals.map((g) => (
            <div
              key={g._id}
              className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-soft dark:border-gray-800 dark:bg-gray-900"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                        g.status === 'completed'
                          ? 'bg-emerald-500 text-white'
                          : 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400'
                      }`}
                    >
                      {g.status === 'completed' ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : (
                        <Target className="h-5 w-5" />
                      )}
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-gray-900 dark:text-white">{g.name}</h3>
                      <p className="text-xs text-gray-500">Target: {formatDateShort(g.targetDate)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openModal(g)}
                      className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(g)}
                      className="rounded-lg p-1.5 text-gray-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {g.description && (
                  <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">{g.description}</p>
                )}

                <div className="mt-4 space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold tabular-nums text-gray-900 dark:text-white">
                      {formatCurrency(g.currentSavingsMinor, currency)}
                    </span>
                    <span className="tabular-nums text-gray-500">
                      of {formatCurrency(g.targetAmountMinor, currency)}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${g.progressPercentage}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-emerald-600">{g.progressPercentage}% complete</span>
                    <span className="text-gray-500 tabular-nums">
                      {g.status === 'completed'
                        ? 'Goal Reached!'
                        : `${formatCurrency(g.remainingMinor, currency)} left`}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setContributeModal(g);
                  setContributeAmount('');
                }}
                className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 py-2 text-xs font-semibold text-gray-800 transition hover:bg-emerald-500 hover:border-emerald-500 hover:text-white dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
              >
                <PiggyBank className="h-4 w-4" />
                Add Savings Contribution
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Savings Goal' : 'Create Savings Goal'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Goal Name *</label>
            <input
              type="text"
              placeholder="e.g. Emergency Fund, Buy a Bike"
              {...register('name', { required: 'Goal name is required' })}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
            />
            {errors.name && <p className="mt-1 text-xs text-rose-500">{errors.name.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium">Target Amount ({currency}) *</label>
              <input
                type="number"
                step="0.01"
                min="1"
                {...register('targetAmount', { required: true, min: 1 })}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium">Current Savings ({currency})</label>
              <input
                type="number"
                step="0.01"
                min="0"
                {...register('currentSavings')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Target Date *</label>
            <input
              type="date"
              {...register('targetDate', { required: true })}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Description</label>
            <textarea
              rows={2}
              {...register('description')}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-gray-200 px-4 py-2 text-sm dark:border-gray-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-500 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-600"
            >
              Save Goal
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(contributeModal)}
        onClose={() => setContributeModal(null)}
        title={`Contribute to ${contributeModal?.name}`}
        maxWidth="max-w-sm"
      >
        <form onSubmit={handleContribute} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Amount ({currency})</label>
            <input
              type="number"
              step="0.01"
              min="1"
              required
              value={contributeAmount}
              onChange={(e) => setContributeAmount(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setContributeModal(null)}
              className="rounded-xl border border-gray-200 px-4 py-2 text-sm dark:border-gray-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-600"
            >
              Add Funds
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Savings Goal"
        message={`Delete "${deleteTarget?.name}"?`}
      />
    </div>
  );
}

