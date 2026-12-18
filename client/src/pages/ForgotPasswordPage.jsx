import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import api from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';

export default function ForgotPasswordPage() {
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [resetInfo, setResetInfo] = useState(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = async (values) => {
    try {
      setSubmitting(true);
      const { data } = await api.post('/auth/forgot-password', values);
      toast.success(data.message);
      setResetInfo(data);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not process request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F9FC] px-4 py-12 dark:bg-[#0B1120]">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-card dark:border-gray-800 dark:bg-gray-900">
        <h1 className="text-xl font-bold text-gray-900 dark:text-white">Reset your password</h1>
        <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400">
          Enter your registered email address to generate a secure password reset token.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Email Address
            </label>
            <input
              type="email"
              {...register('email', { required: 'Email is required' })}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-emerald-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
            {errors.email && <p className="mt-1 text-xs text-rose-500">{errors.email.message}</p>}
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-60"
          >
            {submitting ? 'Generating...' : 'Send Reset Link'}
          </button>
        </form>

        {resetInfo?.resetToken && (
          <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-50 p-3 text-xs text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
            <p className="font-semibold">Development Reset Link Generated:</p>
            <Link
              to={`/reset-password/${resetInfo.resetToken}`}
              className="mt-1 inline-block font-medium underline"
            >
              Proceed to Reset Password →
            </Link>
          </div>
        )}

        <p className="mt-6 text-center text-sm text-gray-500">
          <Link to="/login" className="font-medium text-emerald-600 hover:underline">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

