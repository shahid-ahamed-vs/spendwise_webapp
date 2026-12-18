import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { COUNTRY_OPTIONS, CURRENCY_OPTIONS } from '../utils/currency.js';

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const toast = useToast();
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  const profileForm = useForm({
    defaultValues: {
      fullName: user?.fullName || '',
      currency: user?.currency || 'INR',
      country: user?.country || 'India',
      theme: user?.theme || 'light',
    },
  });

  const pwdForm = useForm();

  const onSaveProfile = async (values) => {
    try {
      setSavingProfile(true);
      await updateProfile(values);
      toast.success('Profile preferences updated');
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const onChangePassword = async (values) => {
    try {
      setSavingPwd(true);
      await api.put('/users/change-password', values);
      toast.success('Password changed successfully');
      pwdForm.reset();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not change password');
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-soft dark:border-gray-800 dark:bg-gray-900">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">Profile & Preferences</h2>
        <p className="mt-1 text-xs text-gray-500">Email: {user?.email}</p>

        <form onSubmit={profileForm.handleSubmit(onSaveProfile)} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Full Name</label>
            <input
              type="text"
              {...profileForm.register('fullName', { required: true })}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium">Currency</label>
              <select
                {...profileForm.register('currency')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
              >
                {CURRENCY_OPTIONS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium">Country</label>
              <select
                {...profileForm.register('country')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
              >
                {COUNTRY_OPTIONS.map((cty) => (
                  <option key={cty} value={cty}>
                    {cty}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Appearance Theme</label>
            <select
              {...profileForm.register('theme')}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
            >
              <option value="light">Light Mode</option>
              <option value="dark">Dark Mode</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-600 disabled:opacity-60"
          >
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-soft dark:border-gray-800 dark:bg-gray-900">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">Security & Password</h2>
        <p className="mt-1 text-xs text-gray-500">Update your account password securely.</p>

        <form onSubmit={pwdForm.handleSubmit(onChangePassword)} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Current Password</label>
            <input
              type="password"
              required
              {...pwdForm.register('currentPassword', { required: true })}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">New Password</label>
            <input
              type="password"
              required
              minLength={6}
              {...pwdForm.register('newPassword', { required: true, minLength: 6 })}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Confirm New Password</label>
            <input
              type="password"
              required
              {...pwdForm.register('confirmPassword', { required: true })}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
          <button
            type="submit"
            disabled={savingPwd}
            className="rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-500 dark:bg-emerald-500 disabled:opacity-60"
          >
            {savingPwd ? 'Updating...' : 'Change Password'}
          </button>
        </form>
      </div>
    </div>
  );
}

