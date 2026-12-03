import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ArrowRight, Building2, LogOut, ShieldCheck, Trophy, UserCheck } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.ts';
import { authService } from '../../services/auth/authService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { playerProfileService } from '../../services/players/playerProfileService.ts';
import { academyService } from '../../services/academies/academyService.ts';
import type { PlayerProfileSummary } from '../../types/index.ts';

export function ProfilePage() {
  const { customerUser, customerLoading, refreshCustomer, logoutCustomer } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [favoriteSport, setFavoriteSport] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [playerSummary, setPlayerSummary] = useState<PlayerProfileSummary | null>(null);
  const [academySummary, setAcademySummary] = useState<{
    ownedCount: number;
    unreadEnquiries: number;
  } | null>(null);

  useEffect(() => {
    if (customerUser) {
      setName(customerUser.name || '');
      setPhone(customerUser.phone || '');
      setFavoriteSport(customerUser.favoriteSport || '');
      playerProfileService.getMySummary().then(setPlayerSummary).catch(() => {});
      academyService
        .getMySummary()
        .then((s) => setAcademySummary({ ownedCount: s.ownedCount, unreadEnquiries: s.unreadEnquiries }))
        .catch(() => {});
    }
  }, [customerUser]);

  if (customerLoading) {
    return (
      <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-12 text-sm text-slate-500">
        Loading your profile...
      </div>
    );
  }

  if (!customerUser) {
    return <Navigate to="/login" replace />;
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      setSuccess(null);
      await authService.updateCustomerProfile({ name, phone, favoriteSport });
      await refreshCustomer();
      setSuccess('Profile updated.');
    } catch (err) {
      setError(extractApiError(err, 'Failed to update profile.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Your Profile</h1>
          <p className="text-sm text-slate-500 mt-1">{customerUser.email}</p>
        </div>
        <button
          type="button"
          onClick={logoutCustomer}
          className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
      <FeedbackBanner type="success" message={success} onDismiss={() => setSuccess(null)} />

      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-lg bg-orange-50 border border-orange-200 text-[#EA580C] flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">Host a Tournament &amp; Track Applications</p>
            <p className="text-xs text-slate-500 mt-0.5">
              Submit a new tournament for Admin verification or check status &amp; refund updates.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/tournaments?tab=my-applications"
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap"
          >
            <span>My Applications</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Player Registration / Verified Player ID + Academy Portal Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              {playerSummary?.isApproved ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <UserCheck className="w-5 h-5" />
              )}
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">
                {playerSummary?.isApproved ? 'Verified Player ID Active' : 'Register as a Player'}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {playerSummary?.isApproved && playerSummary.uniquePlayerId
                  ? `Official ID: ${playerSummary.uniquePlayerId}`
                  : playerSummary?.hasProfile
                    ? `Registration status: ${playerSummary.approvalStatus?.replace(/_/g, ' ')}`
                    : 'Get your official ML-PLY ID, verified sport profile, and shareable QR card.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {playerSummary?.isApproved && (
              <Link
                to="/my-player-id"
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 whitespace-nowrap"
              >
                <span>My Player ID</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
            <Link
              to="/players/register"
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap"
            >
              <span>{playerSummary?.hasProfile ? 'Manage Player Profile' : 'Register as a Player'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-lg bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Sports Academy Portal</p>
              <p className="text-xs text-slate-500 mt-0.5">
                {(academySummary?.ownedCount || 0) > 0
                  ? `Managing ${academySummary?.ownedCount} academy listing(s)${
                      academySummary?.unreadEnquiries
                        ? ` · ${academySummary.unreadEnquiries} unread enquiry`
                        : ''
                    }`
                  : 'Register your sports academy in the verified directory or explore nearby coaching.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(academySummary?.ownedCount || 0) > 0 && (
              <Link
                to="/my-academy"
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#EA580C] text-white text-xs font-bold hover:bg-orange-700 whitespace-nowrap"
              >
                <span>My Academy</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
            <Link
              to="/academies/register"
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap"
            >
              <span>Register Academy</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Phone (Optional)</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98..."
            className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Favorite Sport</label>
          <select
            value={favoriteSport}
            onChange={(e) => setFavoriteSport(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="">Select sport</option>
            {SPORT_OPTIONS.map((sp) => (
              <option key={sp} value={sp}>
                {sp}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
