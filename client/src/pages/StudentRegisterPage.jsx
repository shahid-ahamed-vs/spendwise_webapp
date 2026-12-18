import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ArrowRight, GraduationCap } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { COUNTRY_OPTIONS, CURRENCY_OPTIONS } from '../utils/currency.js';
import api from '../services/api.js';

export default function StudentRegisterPage() {
  const { refreshUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      currency: 'INR',
      country: 'India',
      dailyTargetHours: 4,
    },
  });

  const passwordVal = watch('password');

  const onSubmit = async (values) => {
    try {
      setSubmitting(true);
      await api.post('/auth/student/register', { ...values, accountType: 'student' });
      await refreshUser();
      toast.success('Student account created! Welcome to your Study Planner.');
      navigate('/study-plan', { replace: true });
    } catch (err) {
      toast.error(err.friendlyMessage || 'Student registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F9FC] px-4 py-12 dark:bg-[#0B1120]">
      <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-8 shadow-card dark:border-gray-800 dark:bg-gray-900">
        <Link to="/" className="mb-6 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white font-bold">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold text-gray-900 dark:text-white">SpendWise Student</span>
        </Link>

        <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
          Create Student Account
        </h1>
        <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400">
          Plan study sessions, track exam targets, and manage your student expenses together.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Full Name *
            </label>
            <input
              type="text"
              placeholder="Ananya Verma"
              {...register('fullName', {
                required: 'Full name is required',
                minLength: { value: 2, message: 'Minimum 2 characters' },
              })}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
            {errors.fullName && <p className="mt-1 text-xs text-rose-500">{errors.fullName.message}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Email Address *
            </label>
            <input
              type="email"
              placeholder="ananya@college.edu"
              {...register('email', { required: 'Email is required' })}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
            {errors.email && <p className="mt-1 text-xs text-rose-500">{errors.email.message}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                School / University
              </label>
              <input
                type="text"
                placeholder="e.g. IIT / State University"
                {...register('institution')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Course / Grade
              </label>
              <input
                type="text"
                placeholder="e.g. B.Tech CS / Class 12"
                {...register('courseOrGrade')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Password *
              </label>
              <input
                type="password"
                placeholder="Min 6 characters"
                {...register('password', {
                  required: 'Password is required',
                  minLength: { value: 6, message: 'Minimum 6 characters' },
                })}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
              {errors.password && <p className="mt-1 text-xs text-rose-500">{errors.password.message}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Confirm Password *
              </label>
              <input
                type="password"
                placeholder="Repeat password"
                {...register('confirmPassword', {
                  required: 'Confirm password is required',
                  validate: (v) => v === passwordVal || 'Passwords do not match',
                })}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-rose-500">{errors.confirmPassword.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Daily Study Target (hrs)
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="16"
                {...register('dailyTargetHours')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Currency
              </label>
              <select
                {...register('currency')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              >
                {CURRENCY_OPTIONS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Country
              </label>
              <select
                {...register('country')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              >
                {COUNTRY_OPTIONS.map((cty) => (
                  <option key={cty} value={cty}>
                    {cty}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
          >
            {submitting ? 'Creating Student Account...' : 'Start Study Planning'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
          Already have a student account?{' '}
          <Link to="/student/login" className="font-semibold text-blue-600 hover:underline dark:text-blue-400">
            Student Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

