import React, { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  BookOpen,
  Clock,
  CheckCircle2,
  Plus,
  Edit2,
  Trash2,
  GraduationCap,
  Search,
  Calendar,
  Play,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDateShort, toInputDate } from '../utils/currency.js';
import StatCard from '../components/ui/StatCard.jsx';
import Modal from '../components/ui/Modal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';

const PRIORITY_STYLES = {
  high: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
  medium: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  low: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
};

const STATUS_STYLES = {
  completed: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  in_progress: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
  planned: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
};

export default function StudyPlanPage() {
  const { user, updateProfile } = useAuth();
  const toast = useToast();

  const [plans, setPlans] = useState([]);
  const [summary, setSummary] = useState({});
  const [subjectBreakdown, setSubjectBreakdown] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: '',
    status: '',
    priority: '',
    period: 'all',
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  const [studentForm, setStudentForm] = useState({
    institution: user?.studentProfile?.institution || '',
    courseOrGrade: user?.studentProfile?.courseOrGrade || '',
    dailyTargetHours: user?.studentProfile?.dailyTargetHours || 4,
  });

  const loadStudyPlans = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/study-plans', {
        params: {
          ...filters,
          tzOffsetMinutes: new Date().getTimezoneOffset(),
        },
      });
      setPlans(data.plans || []);
      setSummary(data.summary || {});
      setSubjectBreakdown(data.subjectBreakdown || []);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load study plans');
    } finally {
      setLoading(false);
    }
  }, [filters, toast]);

  useEffect(() => {
    loadStudyPlans();
  }, [loadStudyPlans]);

  const openModal = (plan = null) => {
    setEditing(plan);
    if (plan) {
      reset({
        title: plan.title,
        subject: plan.subject,
        topic: plan.topic || '',
        priority: plan.priority,
        status: plan.status,
        scheduledDate: toInputDate(plan.scheduledDate),
        startTime: plan.startTime || '09:00',
        endTime: plan.endTime || '10:30',
        plannedMinutes: plan.plannedMinutes,
        completedMinutes: plan.completedMinutes || 0,
        examOrDueDate: plan.examOrDueDate ? toInputDate(plan.examOrDueDate) : '',
        resources: plan.resources || '',
        notes: plan.notes || '',
      });
    } else {
      reset({
        title: '',
        subject: '',
        topic: '',
        priority: 'medium',
        status: 'planned',
        scheduledDate: toInputDate(),
        startTime: '09:00',
        endTime: '10:30',
        plannedMinutes: 90,
        completedMinutes: 0,
        examOrDueDate: '',
        resources: '',
        notes: '',
      });
    }
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    try {
      if (editing) {
        await api.put(`/study-plans/${editing._id}`, values);
        toast.success('Study session updated');
      } else {
        await api.post('/study-plans', values);
        toast.success('Study plan added to your schedule');
      }
      setModalOpen(false);
      loadStudyPlans();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not save study plan');
    }
  };

  const logProgress = async (plan, payload) => {
    try {
      await api.patch(`/study-plans/${plan._id}/progress`, payload);
      toast.success(payload.status === 'completed' ? 'Study session completed!' : 'Study time logged');
      loadStudyPlans();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not update progress');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/study-plans/${deleteTarget._id}`);
      toast.success('Study plan removed');
      setDeleteTarget(null);
      loadStudyPlans();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not delete study plan');
    }
  };

  const saveStudentProfile = async (e) => {
    e.preventDefault();
    try {
      await updateProfile({ studentProfile: studentForm });
      toast.success('Student study profile updated');
      setProfileModalOpen(false);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to update student profile');
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-blue-500/20 bg-white p-5 shadow-soft dark:border-blue-900/40 dark:bg-gray-900 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                {user?.studentProfile?.institution
                  ? `${user.studentProfile.institution} Study Planner`
                  : 'Student Study Planner'}
              </h2>
              {user?.studentProfile?.courseOrGrade && (
                <span className="rounded-lg bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                  {user.studentProfile.courseOrGrade}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
              Daily goal: {user?.studentProfile?.dailyTargetHours || 4} hrs/day • Plan subjects, log study blocks, and track exam readiness.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setStudentForm({
                institution: user?.studentProfile?.institution || '',
                courseOrGrade: user?.studentProfile?.courseOrGrade || '',
                dailyTargetHours: user?.studentProfile?.dailyTargetHours || 4,
              });
              setProfileModalOpen(true);
            }}
            className="rounded-xl border border-gray-200 px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            Edit Study Goals
          </button>
          <button
            type="button"
            onClick={() => openModal(null)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            New Study Session
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Study Plans"
          value={summary.totalCount || 0}
          subtitle={`${summary.inProgressCount || 0} in progress`}
          icon={BookOpen}
          accent="blue"
        />
        <StatCard
          title="Completed Sessions"
          value={summary.completedCount || 0}
          subtitle={`${summary.completionRate || 0}% completion rate`}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Planned Study Hours"
          value={`${summary.totalPlannedHours || 0} hrs`}
          subtitle="Across all subjects"
          icon={Calendar}
          accent="indigo"
        />
        <StatCard
          title="Hours Completed"
          value={`${summary.totalCompletedHours || 0} hrs`}
          subtitle="Logged study time"
          icon={Clock}
          accent="amber"
        />
      </div>

      {/* Subject Hours Chart */}
      {subjectBreakdown.length > 0 && (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-soft dark:border-gray-800 dark:bg-gray-900">
          <h3 className="mb-4 text-sm font-semibold text-gray-900 dark:text-white">
            Subject-wise Planned vs Completed Study Hours
          </h3>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectBreakdown}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
                <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="plannedHours" name="Planned Hours" fill="#3B82F6" radius={[5, 5, 0, 0]} />
                <Bar dataKey="completedHours" name="Completed Hours" fill="#10B981" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-soft dark:border-gray-800 dark:bg-gray-900 sm:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search subject or topic..."
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
            className="w-full rounded-xl border border-gray-200 bg-white py-2 pl-9 pr-3 text-xs text-gray-900 outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          />
        </div>
        <select
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
          className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
        >
          <option value="">All Statuses</option>
          <option value="planned">Planned</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>
        <select
          value={filters.priority}
          onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value }))}
          className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
        >
          <option value="">All Priorities</option>
          <option value="high">High Priority</option>
          <option value="medium">Medium Priority</option>
          <option value="low">Low Priority</option>
        </select>
        <select
          value={filters.period}
          onChange={(e) => setFilters((f) => ({ ...f, period: e.target.value }))}
          className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
        >
          <option value="all">All Dates</option>
          <option value="today">Today</option>
          <option value="this_week">This Week</option>
          <option value="this_month">This Month</option>
        </select>
      </div>

      {/* Study Plan Cards */}
      {!loading && plans.length === 0 ? (
        <EmptyState
          title="No study sessions scheduled"
          description="Create your first study plan with subject, time block, and target duration."
          actionLabel="Create Study Plan"
          onAction={() => openModal(null)}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {plans.map((p) => {
            const pct =
              p.plannedMinutes > 0
                ? Math.min(100, Math.round(((p.completedMinutes || 0) / p.plannedMinutes) * 100))
                : 0;
            return (
              <div
                key={p._id}
                className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-soft dark:border-gray-800 dark:bg-gray-900"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-lg bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                        {p.subject}
                      </span>
                      <span className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold capitalize ${PRIORITY_STYLES[p.priority]}`}>
                        {p.priority}
                      </span>
                      <span className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold capitalize ${STATUS_STYLES[p.status]}`}>
                        {p.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openModal(p)}
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <h3 className="mt-3 text-base font-semibold text-gray-900 dark:text-white">{p.title}</h3>
                  {p.topic && <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{p.topic}</p>}

                  <div className="mt-3 space-y-1 text-xs text-gray-500 dark:text-gray-400">
                    <p>
                      Schedule: <span className="font-medium text-gray-800 dark:text-gray-200">{formatDateShort(p.scheduledDate)}</span> ({p.startTime} – {p.endTime})
                    </p>
                    {p.examOrDueDate && (
                      <p>
                        Exam / Due: <span className="font-medium text-rose-600">{formatDateShort(p.examOrDueDate)}</span>
                      </p>
                    )}
                    {p.resources && <p className="truncate">Resources: {p.resources}</p>}
                  </div>

                  <div className="mt-4 space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Study Progress</span>
                      <span className="font-semibold tabular-nums text-gray-900 dark:text-white">
                        {p.completedMinutes || 0} / {p.plannedMinutes} min ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                      <div
                        className={`h-full rounded-full transition-all ${
                          p.status === 'completed' ? 'bg-emerald-500' : 'bg-blue-600'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {p.status !== 'completed' && (
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => logProgress(p, { addMinutes: 30 })}
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-gray-200 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                    >
                      <Play className="h-3.5 w-3.5 text-blue-600" />
                      +30m Studied
                    </button>
                    <button
                      type="button"
                      onClick={() => logProgress(p, { status: 'completed' })}
                      className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-500 py-2 text-xs font-semibold text-white hover:bg-emerald-600"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Done
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Study Plan Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Study Plan' : 'Create Study Plan'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium">Session Title *</label>
              <input
                type="text"
                placeholder="e.g. Calculus Integration Practice"
                {...register('title', { required: 'Title is required' })}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
              {errors.title && <p className="mt-1 text-xs text-rose-500">{errors.title.message}</p>}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium">Subject *</label>
              <input
                type="text"
                placeholder="e.g. Mathematics"
                {...register('subject', { required: 'Subject is required' })}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
              {errors.subject && <p className="mt-1 text-xs text-rose-500">{errors.subject.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium">Priority</label>
              <select
                {...register('priority')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium">Status</label>
              <select
                {...register('status')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              >
                <option value="planned">Planned</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium">Duration (Minutes) *</label>
              <input
                type="number"
                min="5"
                max="720"
                {...register('plannedMinutes', { required: 'Duration required', min: 5 })}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium">Scheduled Date *</label>
              <input
                type="date"
                {...register('scheduledDate', { required: true })}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium">Start Time</label>
              <input
                type="time"
                {...register('startTime')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium">End Time</label>
              <input
                type="time"
                {...register('endTime')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium">Topic / Chapter</label>
              <input
                type="text"
                placeholder="Chapter 4: Definite Integrals"
                {...register('topic')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium">Exam / Assignment Due Date</label>
              <input
                type="date"
                {...register('examOrDueDate')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium">Resources / Book Pages / URL</label>
            <input
              type="text"
              placeholder="Textbook pp. 112–135 or lecture link"
              {...register('resources')}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium">Study Notes</label>
            <textarea
              rows={2}
              {...register('notes')}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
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
              className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Save Study Plan
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Student Profile Modal */}
      <Modal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        title="Student Study Goals"
        maxWidth="max-w-md"
      >
        <form onSubmit={saveStudentProfile} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">School / University</label>
            <input
              type="text"
              value={studentForm.institution}
              onChange={(e) => setStudentForm((s) => ({ ...s, institution: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Course / Grade</label>
            <input
              type="text"
              value={studentForm.courseOrGrade}
              onChange={(e) => setStudentForm((s) => ({ ...s, courseOrGrade: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Daily Target Study Hours</label>
            <input
              type="number"
              step="0.5"
              min="0.5"
              max="16"
              value={studentForm.dailyTargetHours}
              onChange={(e) => setStudentForm((s) => ({ ...s, dailyTargetHours: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setProfileModalOpen(false)}
              className="rounded-xl border border-gray-200 px-4 py-2 text-sm dark:border-gray-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Save Goals
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Study Session"
        message={`Remove "${deleteTarget?.title}" from your study plan?`}
      />
    </div>
  );
}

