import React, { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  AlertCircle,
  AtSign,
  Camera,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Lock,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.ts';
import { authService } from '../../services/auth/authService.ts';
import { communityService } from '../../services/community/communityService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { normalizeImageFileForUpload } from '../../utils/mediaProcessing.ts';
import { invalidateCachedImageUrl } from '../../utils/imageCache.ts';
import { ImageCropEditModal } from '../community/ImageCropEditModal.tsx';
import { FeedbackBanner } from '../common/FeedbackBanner.tsx';
import { AppImage } from '../common/AppImage.tsx';
import { appQueryClient } from '../../cache/queryClient.ts';
import { syncUserAvatarInQueryCaches } from '../../cache/socketCacheSync.ts';
import { pickNativeImageAsFile } from '../../services/native/cameraMediaService.ts';

interface EditAccountProfileModalProps {
  open: boolean;
  onClose: () => void;
  onSaved?: (message: string, savedUsername?: string) => void;
}

function validateClientUsername(raw: string): { valid: boolean; normalized: string; message?: string } {
  let u = raw.trim().toLowerCase();
  if (u.startsWith('@')) u = u.slice(1);
  if (!u) return { valid: false, normalized: u, message: 'Username is required.' };
  if (u.length < 3 || u.length > 30) {
    return { valid: false, normalized: u, message: 'Username must be 3–30 characters.' };
  }
  if (!/^[a-z0-9._]+$/.test(u)) {
    return {
      valid: false,
      normalized: u,
      message: 'Use only letters, numbers, dots (.), and underscores (_). No spaces.',
    };
  }
  if (/^[._]|[._]$/.test(u)) {
    return {
      valid: false,
      normalized: u,
      message: 'Username cannot start or end with a dot or underscore.',
    };
  }
  if (/\.\.|__|._|_\./.test(u)) {
    return {
      valid: false,
      normalized: u,
      message: 'Username cannot contain consecutive dots or underscores.',
    };
  }
  return { valid: true, normalized: u };
}

export function EditAccountProfileModal({
  open,
  onClose,
  onSaved,
}: EditAccountProfileModalProps) {
  const { customerUser, refreshCustomer, updateCustomerUser } = useAuth();

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [favoriteSport, setFavoriteSport] = useState('');
  const [bio, setBio] = useState('');
  const [city, setCity] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [isPrivateProfile, setIsPrivateProfile] = useState(false);
  const [chatPrivacy, setChatPrivacy] = useState<'everyone' | 'followers' | 'mutuals'>('everyone');

  const [usernameStatus, setUsernameStatus] = useState<
    'idle' | 'checking' | 'current' | 'available' | 'taken' | 'invalid'
  >('idle');
  const [usernameFeedback, setUsernameFeedback] = useState('');
  const [usernameSuggestions, setUsernameSuggestions] = useState<string[]>([]);
  const latestQueryRef = useRef('');

  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !customerUser) return;
    setName(customerUser.name || '');
    setUsername(customerUser.username || '');
    setEmail(customerUser.email || '');
    setPhone(customerUser.phone || '');
    setFavoriteSport(customerUser.favoriteSport || '');
    setBio(customerUser.bio || '');
    setCity(customerUser.city || '');
    setAvatarUrl(customerUser.avatarUrl || '');
    setIsPrivateProfile(Boolean(customerUser.isPrivateProfile));
    setChatPrivacy(customerUser.chatPrivacy || 'everyone');
    setPendingAvatarFile(null);
    setError(null);
    setUsernameSuggestions([]);
    if (customerUser.username) {
      setUsernameStatus('current');
      setUsernameFeedback(`Current handle: @${customerUser.username}`);
    } else {
      setUsernameStatus('idle');
      setUsernameFeedback('');
    }
  }, [open, customerUser]);

  useEffect(() => {
    if (!open) return;
    const trimmed = username.trim();
    if (!trimmed) {
      setUsernameStatus('idle');
      setUsernameFeedback('');
      setUsernameSuggestions([]);
      return;
    }

    const clientCheck = validateClientUsername(trimmed);
    if (!clientCheck.valid) {
      setUsernameStatus('invalid');
      setUsernameFeedback(clientCheck.message || 'Invalid username format.');
      setUsernameSuggestions([]);
      return;
    }

    const currentNormalized = (customerUser?.username || '').trim().toLowerCase();
    if (currentNormalized && clientCheck.normalized === currentNormalized) {
      setUsernameStatus('current');
      setUsernameFeedback(`Current handle: @${currentNormalized}`);
      setUsernameSuggestions([]);
      return;
    }

    setUsernameStatus('checking');
    setUsernameFeedback('Checking availability...');
    setUsernameSuggestions([]);
    latestQueryRef.current = clientCheck.normalized;

    const timer = window.setTimeout(async () => {
      try {
        const res = await authService.checkUsernameAvailability(clientCheck.normalized);
        if (latestQueryRef.current !== clientCheck.normalized) return;
        if (!res.valid) {
          setUsernameStatus('invalid');
          setUsernameFeedback(res.message || 'Invalid username.');
          setUsernameSuggestions(res.suggestions || []);
        } else if (res.isCurrent) {
          setUsernameStatus('current');
          setUsernameFeedback(res.message || `Current handle: @${res.normalized}`);
          setUsernameSuggestions([]);
        } else if (res.available) {
          setUsernameStatus('available');
          setUsernameFeedback(res.message || `@${res.normalized} is available.`);
          setUsernameSuggestions([]);
        } else {
          setUsernameStatus('taken');
          setUsernameFeedback(res.message || 'This username is already taken.');
          setUsernameSuggestions(res.suggestions || []);
        }
      } catch {
        if (latestQueryRef.current !== clientCheck.normalized) return;
        setUsernameStatus('idle');
        setUsernameFeedback('');
        setUsernameSuggestions([]);
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [open, username, customerUser?.username]);

  useEffect(() => {
    if (!open) return;
    document.documentElement.dataset.modalOverlayOpen = 'true';
    const onCloseOverlay = () => {
      if (pendingAvatarFile) setPendingAvatarFile(null);
      else if (!saving && !uploadingAvatar) onClose();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseOverlay();
      }
    };
    window.addEventListener('maidanlive:close-modal-overlay', onCloseOverlay);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      delete document.documentElement.dataset.modalOverlayOpen;
      window.removeEventListener('maidanlive:close-modal-overlay', onCloseOverlay);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, pendingAvatarFile, saving, uploadingAvatar, onClose]);

  if (!open || !customerUser) return null;

  async function uploadCroppedAvatar(file: File) {
    setUploadingAvatar(true);
    setError(null);
    try {
      const normalized = await normalizeImageFileForUpload(file, 900, 0.9);
      const uploaded = await communityService.uploadMedia(normalized, 'avatar');
      setAvatarUrl(uploaded.url);
    } catch (err) {
      setError(extractApiError(err, 'Failed to upload avatar photo.'));
    } finally {
      setUploadingAvatar(false);
    }
  }

  function handleAvatarPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setPendingAvatarFile(file);
  }

  async function handleNativeAvatarPick(source: 'CAMERA' | 'PHOTOS') {
    try {
      setError(null);
      const file = await pickNativeImageAsFile({
        source,
        quality: 90,
        fileNamePrefix: 'avatar',
      });
      if (file) {
        setPendingAvatarFile(file);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to access camera or gallery.');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clientCheck = validateClientUsername(username);
    if (!clientCheck.valid) {
      setUsernameStatus('invalid');
      setUsernameFeedback(clientCheck.message || 'Please enter a valid username.');
      setError(clientCheck.message || 'Please enter a valid username.');
      return;
    }
    if (usernameStatus === 'taken' || usernameStatus === 'invalid') {
      setError(usernameFeedback || 'Please choose an available username.');
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (
      !normalizedEmail ||
      normalizedEmail.length > 160 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizedEmail)
    ) {
      setError('Please enter a valid email address.');
      return;
    }

    const trimmedPhone = phone.trim();
    if (trimmedPhone) {
      const digitsCount = trimmedPhone.replace(/\D/g, '').length;
      if (!/^[0-9+\-\s().]{6,30}$/.test(trimmedPhone) || digitsCount < 7 || digitsCount > 15) {
        setError('Please enter a valid mobile number (7–15 digits).');
        return;
      }
    }

    try {
      setSaving(true);
      setError(null);
      const prevAvatarUrl = customerUser?.avatarUrl || '';
      const updatedUser = await authService.updateCustomerProfile({
        name: name.trim(),
        username: clientCheck.normalized,
        email: normalizedEmail,
        phone: trimmedPhone,
        favoriteSport,
        bio,
        city,
        avatarUrl,
        isPrivateProfile,
        chatPrivacy,
      });
      if (prevAvatarUrl && prevAvatarUrl !== updatedUser.avatarUrl) {
        invalidateCachedImageUrl(prevAvatarUrl);
      }
      syncUserAvatarInQueryCaches({
        userId: updatedUser.id,
        name: updatedUser.name,
        username: updatedUser.username,
        avatarUrl: updatedUser.avatarUrl || '',
        previousAvatarUrl: prevAvatarUrl,
      });
      updateCustomerUser(updatedUser);
      void appQueryClient.invalidateQueries({ queryKey: ['userProfile'] });
      void appQueryClient.invalidateQueries({ queryKey: ['community'] });
      void appQueryClient.invalidateQueries({ queryKey: ['chat'] });
      await refreshCustomer();
      onSaved?.('Profile & social privacy settings saved.', clientCheck.normalized);
      onClose();
    } catch (err) {
      const msg = extractApiError(err, 'Failed to update profile.');
      setError(msg);
      if (msg.toLowerCase().includes('username')) {
        setUsernameStatus('taken');
        setUsernameFeedback(msg);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Account & Community Profile"
        onClick={(e) => {
          if (e.target === e.currentTarget && !pendingAvatarFile && !saving && !uploadingAvatar) {
            onClose();
          }
        }}
        className="fixed inset-0 z-[80] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full sm:max-w-2xl bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[92dvh] overflow-hidden"
        >
          <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
            <h2 className="font-display font-bold text-slate-900 text-base">
              Account &amp; Community Profile
            </h2>
            <button
              type="button"
              disabled={saving || uploadingAvatar}
              onClick={onClose}
              aria-label="Close edit profile modal"
              className="min-h-[36px] min-w-[36px] rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 disabled:opacity-40"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />

            <div className="flex flex-wrap items-center gap-3.5">
              <AppImage
                src={avatarUrl}
                name={name || customerUser.name || 'M'}
                alt={name || customerUser.name}
                variant="avatar"
                maxWidth={160}
                showSkeleton={false}
                className="w-16 h-16 rounded-full border border-slate-200 font-bold text-lg shrink-0"
                fallbackClassName="bg-slate-900 text-white"
              />
              <div className="flex flex-wrap items-center gap-2">
                {Capacitor.isNativePlatform() ? (
                  <>
                    <button
                      type="button"
                      disabled={uploadingAvatar || saving}
                      onClick={() => void handleNativeAvatarPick('CAMERA')}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-2 disabled:opacity-50"
                    >
                      {uploadingAvatar ? (
                        <Loader2 className="w-4 h-4 animate-spin text-[#EA580C]" />
                      ) : (
                        <Camera className="w-4 h-4 text-[#EA580C]" />
                      )}
                      <span>{uploadingAvatar ? 'Uploading...' : 'Camera'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={uploadingAvatar || saving}
                      onClick={() => void handleNativeAvatarPick('PHOTOS')}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-2 disabled:opacity-50"
                    >
                      <ImagePlus className="w-4 h-4 text-[#EA580C]" />
                      <span>Gallery</span>
                    </button>
                  </>
                ) : (
                  <label className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-2 cursor-pointer">
                    {uploadingAvatar ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#EA580C]" />
                    ) : (
                      <Camera className="w-4 h-4 text-[#EA580C]" />
                    )}
                    <span>{uploadingAvatar ? 'Uploading...' : 'Change Profile Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingAvatar || saving}
                      onChange={handleAvatarPick}
                      className="hidden"
                    />
                  </label>
                )}
                {avatarUrl && (
                  <button
                    type="button"
                    disabled={uploadingAvatar || saving}
                    onClick={() => setAvatarUrl('')}
                    className="min-h-[40px] px-3 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-600 inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
                <div className="relative">
                  <AtSign className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    maxLength={30}
                    value={username}
                    onChange={(e) =>
                      setUsername(e.target.value.replace(/[^a-zA-Z0-9._]/g, '').toLowerCase())
                    }
                    className={`w-full min-h-[44px] pl-9 pr-10 py-2 text-sm font-mono border rounded-lg focus:outline-none focus:ring-2 ${
                      usernameStatus === 'available' || usernameStatus === 'current'
                        ? 'border-emerald-500 focus:ring-emerald-500'
                        : usernameStatus === 'taken' || usernameStatus === 'invalid'
                          ? 'border-red-400 focus:ring-red-500'
                          : 'border-slate-300 focus:ring-[#EA580C]'
                    }`}
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    {usernameStatus === 'checking' && (
                      <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />
                    )}
                    {(usernameStatus === 'available' || usernameStatus === 'current') && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    )}
                    {(usernameStatus === 'taken' || usernameStatus === 'invalid') && (
                      <AlertCircle className="w-4 h-4 text-red-500" />
                    )}
                  </div>
                </div>
                {usernameFeedback && (
                  <p
                    className={`text-xs mt-1 font-medium ${
                      usernameStatus === 'available' || usernameStatus === 'current'
                        ? 'text-emerald-600'
                        : usernameStatus === 'checking'
                          ? 'text-slate-500'
                          : 'text-red-600'
                    }`}
                  >
                    {usernameFeedback}
                  </p>
                )}
                {usernameSuggestions.length > 0 && (
                  <div className="mt-2 space-y-1">
                    <p className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-[#EA580C]" />
                      <span>Available suggestions:</span>
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {usernameSuggestions.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setUsername(s)}
                          className="px-2.5 py-1 rounded-lg bg-orange-50 border border-orange-200 text-[11px] font-mono font-bold text-[#EA580C] hover:bg-orange-100"
                        >
                          @{s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  maxLength={160}
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Mobile Number (Optional)
                </label>
                <input
                  type="tel"
                  maxLength={30}
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Jaipur, Pune"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Favorite Sport
                </label>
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

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1 inline-flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5 text-slate-500" />
                  <span>Who Can Message Me</span>
                </label>
                <select
                  value={chatPrivacy}
                  onChange={(e) =>
                    setChatPrivacy(e.target.value as 'everyone' | 'followers' | 'mutuals')
                  }
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="everyone">Everyone (non-followers go to Requests)</option>
                  <option value="followers">Followers &amp; People I Follow</option>
                  <option value="mutuals">Mutual Followers Only</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Sports Bio</label>
              <textarea
                rows={3}
                maxLength={300}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Share your position, club, achievements, or tournament highlights..."
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <label className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={isPrivateProfile}
                onChange={(e) => setIsPrivateProfile(e.target.checked)}
                className="w-4 h-4 accent-[#EA580C]"
              />
              <div>
                <p className="text-xs font-bold text-slate-900">Private Community Profile</p>
                <p className="text-[11px] text-slate-500">
                  Approve new followers before they can see your updates and follower lists.
                </p>
              </div>
            </label>

            <div className="pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] flex items-center justify-end gap-2 border-t border-slate-100">
              <button
                type="button"
                disabled={saving || uploadingAvatar}
                onClick={onClose}
                className="min-h-[42px] px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  saving ||
                  uploadingAvatar ||
                  usernameStatus === 'taken' ||
                  usernameStatus === 'invalid' ||
                  usernameStatus === 'checking'
                }
                className="min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 disabled:opacity-60 inline-flex items-center gap-2"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      <ImageCropEditModal
        open={Boolean(pendingAvatarFile)}
        file={pendingAvatarFile}
        title="Crop & Edit Profile Photo"
        defaultAspect="1:1"
        allowAspectSwitch={false}
        onCancel={() => setPendingAvatarFile(null)}
        onSkipOriginal={(orig) => {
          setPendingAvatarFile(null);
          uploadCroppedAvatar(orig);
        }}
        onApply={(edited) => {
          setPendingAvatarFile(null);
          uploadCroppedAvatar(edited);
        }}
      />
    </>
  );
}
