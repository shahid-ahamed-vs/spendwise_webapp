import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { BookOpen, Eye, EyeOff, ArrowRight, GraduationCap } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../services/api.js';

export default function StudentLoginPage() {
  const { refreshUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = async (values) => {
    try {
      setSubmitting(true);
      await api.post('/auth/student/login', values);
      await refreshUser();
      toast.success('Welcome to SpendWise Student Study Planner');
      navigate('/study-plan', { replace: true });
    } catch (err) {
      toast.error(err.friendlyMessage || 'Invalid student credentials');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F9FC] px-4 py-12 dark:bg-[#0B1120]">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-card dark:border-gray-800 dark:bg-gray-900">
        <div className="mb-6 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white font-bold">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold text-gray-900 dark:text-white">SpendWise</span>
              <span className="ml-2 rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                Student Portal
              </span>
            </div>
          </Link>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
          Student Study Login
        </h1>
        <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400">
          Sign in to build your study schedule, track subject hours, and manage student budgets.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Student Email Address
            </label>
            <input
              type="email"
              autoComplete="email"
              placeholder="student@university.edu"
              {...register('email', { required: 'Email is required' })}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
            {errors.email && <p className="mt-1 text-xs text-rose-500">{errors.email.message}</p>}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Password</label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="••••••••"
                {...register('password', { required: 'Password is required' })}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 pr-10 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && <p className="mt-1 text-xs text-rose-500">{errors.password.message}</p>}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
          >
            <BookOpen className="h-4 w-4" />
            {submitting ? 'Opening Study Planner...' : 'Sign In to Study Planner'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-6 space-y-2.5 border-t border-gray-100 pt-5 text-center text-sm dark:border-gray-800">
          <p className="text-gray-500 dark:text-gray-400">
            New student?{' '}
            <Link to="/student/register" className="font-semibold text-blue-600 hover:underline dark:text-blue-400">
              Create Student Account
            </Link>
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Standard Finance Portal?{' '}
            <Link to="/login" className="font-medium text-emerald-600 hover:underline dark:text-emerald-400">
              Switch to Finance Login →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

