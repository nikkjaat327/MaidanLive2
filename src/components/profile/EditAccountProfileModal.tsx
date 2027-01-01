import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  AlertCircle,
  AtSign,
  Camera,
  CheckCircle2,
  Globe,
  ImagePlus,
  Loader2,
  Lock,
  Shield,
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
import { InAppGalleryPickerModal } from '../mediaPicker/InAppGalleryPickerModal.tsx';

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
  const [coverPhotoUrl, setCoverPhotoUrl] = useState('');
  const [isPrivateProfile, setIsPrivateProfile] = useState(false);
  const [pendingPrivacyTarget, setPendingPrivacyTarget] = useState<boolean | null>(null);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);
  const [approvePendingOnPublic, setApprovePendingOnPublic] = useState(false);
  const [chatPrivacy, setChatPrivacy] = useState<'everyone' | 'followers' | 'mutuals'>('everyone');

  const [usernameStatus, setUsernameStatus] = useState<
    'idle' | 'checking' | 'current' | 'available' | 'taken' | 'invalid'
  >('idle');
  const [usernameFeedback, setUsernameFeedback] = useState('');
  const [usernameSuggestions, setUsernameSuggestions] = useState<string[]>([]);
  const latestQueryRef = useRef('');

  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);
  const [stagedAvatarFile, setStagedAvatarFile] = useState<File | null>(null);
  const stagedBlobUrlRef = useRef<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarUploadProgress, setAvatarUploadProgress] = useState<number | null>(null);
  const [pendingCoverFile, setPendingCoverFile] = useState<File | null>(null);
  const [stagedCoverFile, setStagedCoverFile] = useState<File | null>(null);
  const stagedCoverBlobUrlRef = useRef<string | null>(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverUploadProgress, setCoverUploadProgress] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);
  const [galleryPickerTarget, setGalleryPickerTarget] = useState<'avatar' | 'cover' | null>(null);

  const formScrollRef = useRef<HTMLFormElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const usernameInputRef = useRef<HTMLInputElement | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);

  function revokeStagedBlobUrl() {
    if (stagedBlobUrlRef.current) {
      URL.revokeObjectURL(stagedBlobUrlRef.current);
      stagedBlobUrlRef.current = null;
    }
  }

  function revokeStagedCoverBlobUrl() {
    if (stagedCoverBlobUrlRef.current) {
      URL.revokeObjectURL(stagedCoverBlobUrlRef.current);
      stagedCoverBlobUrlRef.current = null;
    }
  }

  useEffect(() => {
    return () => {
      revokeStagedBlobUrl();
      revokeStagedCoverBlobUrl();
    };
  }, []);

  useEffect(() => {
    if (!open || !customerUser) return;
    revokeStagedBlobUrl();
    revokeStagedCoverBlobUrl();
    setStagedAvatarFile(null);
    setStagedCoverFile(null);
    setName(customerUser.name || '');
    setUsername(customerUser.username || '');
    setEmail(customerUser.email || '');
    setPhone(customerUser.phone || '');
    setFavoriteSport(customerUser.favoriteSport || '');
    setBio(customerUser.bio || '');
    setCity(customerUser.city || '');
    setAvatarUrl(customerUser.avatarUrl || '');
    setCoverPhotoUrl(customerUser.coverPhotoUrl || '');
    setIsPrivateProfile(Boolean(customerUser.isPrivateProfile));
    setPendingPrivacyTarget(null);
    setApprovePendingOnPublic(false);
    setChatPrivacy(customerUser.chatPrivacy || 'everyone');
    setPendingAvatarFile(null);
    setPendingCoverFile(null);
    setError(null);
    setDiscardConfirmOpen(false);
    setUsernameSuggestions([]);
    if (customerUser.isPrivateProfile) {
      communityService
        .listFollowRequestsPage(1, 1)
        .then((res) => setPendingRequestsCount(res.total || 0))
        .catch(() => setPendingRequestsCount(0));
    } else {
      setPendingRequestsCount(0);
    }
    if (customerUser.username) {
      setUsernameStatus('current');
      setUsernameFeedback(`Current handle: @${customerUser.username}`);
    } else {
      setUsernameStatus('idle');
      setUsernameFeedback('');
    }
  }, [open, customerUser]);

  const isDirty = useMemo(() => {
    if (!customerUser) return false;
    return (
      stagedAvatarFile !== null ||
      stagedCoverFile !== null ||
      name !== (customerUser.name || '') ||
      username !== (customerUser.username || '') ||
      email !== (customerUser.email || '') ||
      phone !== (customerUser.phone || '') ||
      favoriteSport !== (customerUser.favoriteSport || '') ||
      bio !== (customerUser.bio || '') ||
      city !== (customerUser.city || '') ||
      avatarUrl !== (customerUser.avatarUrl || '') ||
      coverPhotoUrl !== (customerUser.coverPhotoUrl || '') ||
      isPrivateProfile !== Boolean(customerUser.isPrivateProfile) ||
      chatPrivacy !== (customerUser.chatPrivacy || 'everyone')
    );
  }, [
    customerUser,
    stagedAvatarFile,
    stagedCoverFile,
    name,
    username,
    email,
    phone,
    favoriteSport,
    bio,
    city,
    avatarUrl,
    coverPhotoUrl,
    isPrivateProfile,
    chatPrivacy,
  ]);

  const requestClose = useCallback(() => {
    if (saving || uploadingAvatar || uploadingCover) return;
    if (isDirty) {
      setDiscardConfirmOpen(true);
      return;
    }
    onClose();
  }, [isDirty, onClose, saving, uploadingAvatar, uploadingCover]);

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
      if (pendingAvatarFile) {
        setPendingAvatarFile(null);
      } else if (pendingCoverFile) {
        setPendingCoverFile(null);
      } else if (discardConfirmOpen) {
        setDiscardConfirmOpen(false);
      } else {
        requestClose();
      }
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
  }, [open, pendingAvatarFile, pendingCoverFile, discardConfirmOpen, requestClose]);

  if (!open || !customerUser) return null;

  function focusInvalidField(ref: React.RefObject<HTMLInputElement | null>) {
    const el = ref.current;
    if (!el) return;
    window.requestAnimationFrame(() => {
      el.focus({ preventScroll: true });
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  async function stageCroppedAvatar(file: File) {
    setUploadingAvatar(true);
    setError(null);
    try {
      const normalized = await normalizeImageFileForUpload(file, 900, 0.9);
      revokeStagedBlobUrl();
      const previewUrl = URL.createObjectURL(normalized);
      stagedBlobUrlRef.current = previewUrl;
      setStagedAvatarFile(normalized);
      setAvatarUrl(previewUrl);
    } catch (err) {
      setError(extractApiError(err, 'Failed to prepare avatar photo.'));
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
    if (source === 'PHOTOS') {
      setError(null);
      setGalleryPickerTarget('avatar');
      return;
    }
    try {
      setError(null);
      const file = await pickNativeImageAsFile({
        source: 'CAMERA',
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

  async function stageCroppedCover(file: File) {
    setUploadingCover(true);
    setError(null);
    try {
      const normalized = await normalizeImageFileForUpload(file, 1600, 0.9);
      revokeStagedCoverBlobUrl();
      const previewUrl = URL.createObjectURL(normalized);
      stagedCoverBlobUrlRef.current = previewUrl;
      setStagedCoverFile(normalized);
      setCoverPhotoUrl(previewUrl);
    } catch (err) {
      setError(extractApiError(err, 'Failed to prepare cover photo.'));
    } finally {
      setUploadingCover(false);
    }
  }

  function handleCoverPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setPendingCoverFile(file);
  }

  async function handleNativeCoverPick(source: 'CAMERA' | 'PHOTOS') {
    if (source === 'PHOTOS') {
      setError(null);
      setGalleryPickerTarget('cover');
      return;
    }
    try {
      setError(null);
      const file = await pickNativeImageAsFile({
        source: 'CAMERA',
        quality: 90,
        fileNamePrefix: 'cover',
      });
      if (file) {
        setPendingCoverFile(file);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to access camera or gallery.');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving || uploadingAvatar || uploadingCover) return;

    if (!name.trim()) {
      setError('Full name is required.');
      focusInvalidField(nameInputRef);
      return;
    }

    const clientCheck = validateClientUsername(username);
    if (!clientCheck.valid) {
      setUsernameStatus('invalid');
      setUsernameFeedback(clientCheck.message || 'Please enter a valid username.');
      setError(clientCheck.message || 'Please enter a valid username.');
      focusInvalidField(usernameInputRef);
      return;
    }
    if (usernameStatus === 'taken' || usernameStatus === 'invalid') {
      setError(usernameFeedback || 'Please choose an available username.');
      focusInvalidField(usernameInputRef);
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (
      !normalizedEmail ||
      normalizedEmail.length > 160 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizedEmail)
    ) {
      setError('Please enter a valid email address.');
      focusInvalidField(emailInputRef);
      return;
    }

    const trimmedPhone = phone.trim();
    if (trimmedPhone) {
      const digitsCount = trimmedPhone.replace(/\D/g, '').length;
      if (!/^[0-9+\-\s().]{6,30}$/.test(trimmedPhone) || digitsCount < 7 || digitsCount > 15) {
        setError('Please enter a valid mobile number (7–15 digits).');
        focusInvalidField(phoneInputRef);
        return;
      }
    }

    try {
      setSaving(true);
      setError(null);
      const prevAvatarUrl = customerUser?.avatarUrl || '';
      const prevCoverPhotoUrl = customerUser?.coverPhotoUrl || '';
      let nextAvatarUrl = avatarUrl;
      let nextCoverPhotoUrl = coverPhotoUrl;
      if (stagedAvatarFile) {
        setUploadingAvatar(true);
        setAvatarUploadProgress(0);
        try {
          const uploaded = await communityService.uploadMedia(
            stagedAvatarFile,
            'avatar',
            undefined,
            (pct) => setAvatarUploadProgress(pct),
          );
          nextAvatarUrl = uploaded.url;
        } finally {
          setUploadingAvatar(false);
          setAvatarUploadProgress(null);
        }
      }
      if (stagedCoverFile) {
        setUploadingCover(true);
        setCoverUploadProgress(0);
        try {
          const uploaded = await communityService.uploadMedia(
            stagedCoverFile,
            'avatar',
            undefined,
            (pct) => setCoverUploadProgress(pct),
          );
          nextCoverPhotoUrl = uploaded.url;
        } finally {
          setUploadingCover(false);
          setCoverUploadProgress(null);
        }
      }
      const privacyChanged =
        Boolean(customerUser?.isPrivateProfile) !== Boolean(isPrivateProfile);
      const updatedUser = await authService.updateCustomerProfile({
        name: name.trim(),
        username: clientCheck.normalized,
        email: normalizedEmail,
        phone: trimmedPhone,
        favoriteSport,
        bio,
        city,
        avatarUrl: nextAvatarUrl,
        coverPhotoUrl: nextCoverPhotoUrl,
        isPrivateProfile,
        chatPrivacy,
      });
      if (privacyChanged) {
        await communityService.updateAccountPrivacy({
          isPrivateProfile,
          approvePendingRequests: !isPrivateProfile ? approvePendingOnPublic : false,
        });
        void appQueryClient.invalidateQueries({ queryKey: ['userPrivate', 'followRequests'] });
        void appQueryClient.invalidateQueries({ queryKey: ['notifications'] });
      }
      revokeStagedBlobUrl();
      revokeStagedCoverBlobUrl();
      setStagedAvatarFile(null);
      setStagedCoverFile(null);
      if (prevAvatarUrl && prevAvatarUrl !== updatedUser.avatarUrl) {
        invalidateCachedImageUrl(prevAvatarUrl);
      }
      if (prevCoverPhotoUrl && prevCoverPhotoUrl !== updatedUser.coverPhotoUrl) {
        invalidateCachedImageUrl(prevCoverPhotoUrl);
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
        focusInvalidField(usernameInputRef);
      } else {
        formScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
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
          if (e.target === e.currentTarget && !pendingAvatarFile && !pendingCoverFile) {
            requestClose();
          }
        }}
        className="fixed inset-0 z-[80] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative w-full sm:max-w-2xl bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[92dvh] overflow-hidden"
        >
          {/* Sticky Header */}
          <div className="px-4 sm:px-6 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0 bg-white">
            <div className="min-w-0">
              <h2 className="font-display font-bold text-slate-900 text-base truncate">
                Account &amp; Community Profile
              </h2>
              {isDirty && (
                <p className="text-[11px] font-medium text-amber-600">
                  Unsaved changes
                </p>
              )}
            </div>
            <button
              type="button"
              disabled={saving || uploadingAvatar || uploadingCover}
              onClick={requestClose}
              aria-label="Close edit profile modal"
              className="min-h-[38px] min-w-[38px] rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 disabled:opacity-40"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Form Body */}
          <form
            id="edit-account-profile-form"
            ref={formScrollRef}
            onSubmit={handleSubmit}
            noValidate
            className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 pb-8 space-y-4"
          >
            <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />

            {/* Cover Photo Editor */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-700">Cover Photo</label>
                <span className="text-[11px] text-slate-500">Recommended 2.5:1 wide banner</span>
              </div>
              <div className="relative h-28 sm:h-32 w-full rounded-xl overflow-hidden border border-slate-200 bg-gradient-to-br from-[#0A1633] via-[#132952] to-[#0D213F]">
                {coverPhotoUrl ? (
                  <AppImage
                    src={coverPhotoUrl}
                    alt="Profile cover preview"
                    variant="generic"
                    maxWidth={960}
                    allowTransientBlob={coverPhotoUrl.startsWith('blob:')}
                    showSkeleton={false}
                    className="w-full h-full"
                    imgClassName="w-full h-full object-cover"
                    fallbackClassName="bg-[#0A1633] text-white/60"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-white/75 text-xs font-medium">
                    Default athletic sport banner active
                  </div>
                )}
                {uploadingCover && coverUploadProgress !== null && (
                  <div className="absolute inset-0 bg-slate-950/65 flex items-center justify-center text-white text-xs font-bold tabular-nums">
                    Uploading cover… {coverUploadProgress}%
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {Capacitor.isNativePlatform() ? (
                  <>
                    <button
                      type="button"
                      disabled={uploadingCover || saving}
                      onClick={() => void handleNativeCoverPick('CAMERA')}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#EA580C]" />
                      <span>Cover Camera</span>
                    </button>
                    <button
                      type="button"
                      disabled={uploadingCover || saving}
                      onClick={() => void handleNativeCoverPick('PHOTOS')}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <ImagePlus className="w-3.5 h-3.5 text-[#EA580C]" />
                      <span>Cover Gallery</span>
                    </button>
                  </>
                ) : (
                  <label className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer">
                    {uploadingCover ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#EA580C]" />
                    ) : (
                      <ImagePlus className="w-3.5 h-3.5 text-[#EA580C]" />
                    )}
                    <span>{coverPhotoUrl ? 'Change Cover Photo' : 'Upload Cover Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingCover || saving}
                      onChange={handleCoverPick}
                      className="hidden"
                    />
                  </label>
                )}
                {coverPhotoUrl && (
                  <button
                    type="button"
                    disabled={uploadingCover || saving}
                    onClick={() => {
                      revokeStagedCoverBlobUrl();
                      setStagedCoverFile(null);
                      setCoverPhotoUrl('');
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-600 inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Reset Cover</span>
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-3.5">
                <div className="relative shrink-0">
                  <AppImage
                    src={avatarUrl}
                    name={name || customerUser.name || 'M'}
                    alt={name || customerUser.name}
                    variant="avatar"
                    maxWidth={160}
                    allowTransientBlob={avatarUrl.startsWith('blob:')}
                    showSkeleton={false}
                    className="w-16 h-16 rounded-full border border-slate-200 font-bold text-xl shrink-0"
                    fallbackClassName="bg-gradient-to-br from-[#FF8A1F] to-[#EA580C] text-white"
                  />
                  {uploadingAvatar && avatarUploadProgress !== null && (
                    <div
                      aria-live="polite"
                      className="absolute inset-0 rounded-full bg-slate-950/65 flex flex-col items-center justify-center text-white"
                    >
                      <span className="text-xs font-extrabold tabular-nums">
                        {avatarUploadProgress}%
                      </span>
                    </div>
                  )}
                </div>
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
                        <span>
                          {uploadingAvatar
                            ? avatarUploadProgress !== null
                              ? `Uploading ${avatarUploadProgress}%`
                              : 'Uploading...'
                            : 'Camera'}
                        </span>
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
                      <span>
                        {uploadingAvatar
                          ? avatarUploadProgress !== null
                            ? `Uploading ${avatarUploadProgress}%`
                            : 'Uploading...'
                          : 'Change Profile Photo'}
                      </span>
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
                      onClick={() => {
                        revokeStagedBlobUrl();
                        setStagedAvatarFile(null);
                        setAvatarUrl('');
                      }}
                      className="min-h-[40px] px-3 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-600 inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>
              {uploadingAvatar && avatarUploadProgress !== null && (
                <div className="space-y-1 max-w-xs" role="progressbar" aria-valuenow={avatarUploadProgress} aria-valuemin={0} aria-valuemax={100}>
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
                    <span>Uploading profile photo…</span>
                    <span className="tabular-nums text-[#EA580C] font-bold">{avatarUploadProgress}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#FF8A1F] to-[#EA580C] transition-[width] duration-150"
                      style={{ width: `${avatarUploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  ref={nameInputRef}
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
                    ref={usernameInputRef}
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
                  ref={emailInputRef}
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
                  ref={phoneInputRef}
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

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-3">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#EA580C] shrink-0" />
                <div>
                  <p className="text-xs font-bold text-slate-900">Account Privacy</p>
                  <p className="text-[11px] text-slate-500">
                    Choose who can follow you and see your posts, reels, Huddles, and follower lists.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (isPrivateProfile) {
                      setPendingPrivacyTarget(false);
                    }
                  }}
                  className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                    !isPrivateProfile
                      ? 'bg-white border-[#EA580C] ring-2 ring-[#EA580C]/15'
                      : 'bg-white/70 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Globe className={`w-4 h-4 ${!isPrivateProfile ? 'text-[#EA580C]' : 'text-slate-400'}`} />
                    <span className="text-xs font-bold text-slate-900">Public Account</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                    Anyone can follow you immediately and view your updates.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!isPrivateProfile) {
                      setPendingPrivacyTarget(true);
                    }
                  }}
                  className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                    isPrivateProfile
                      ? 'bg-white border-[#EA580C] ring-2 ring-[#EA580C]/15'
                      : 'bg-white/70 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Lock className={`w-4 h-4 ${isPrivateProfile ? 'text-[#EA580C]' : 'text-slate-400'}`} />
                    <span className="text-xs font-bold text-slate-900">Private Account</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                    Only approved followers can see your posts, reels, Huddles, and lists.
                  </p>
                </button>
              </div>

              {pendingPrivacyTarget !== null && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 space-y-2.5">
                  <p className="text-xs font-bold text-amber-950">
                    {pendingPrivacyTarget
                      ? 'Switch to Private Account?'
                      : 'Switch to Public Account?'}
                  </p>
                  <p className="text-[11px] text-amber-900/90 leading-relaxed">
                    {pendingPrivacyTarget
                      ? 'Your existing followers stay connected. New followers will need to send a request for you to approve before viewing your private content.'
                      : 'Anyone on MaidanLive will be able to follow you immediately and view your content and follower lists.'}
                  </p>
                  {!pendingPrivacyTarget && pendingRequestsCount > 0 && (
                    <label className="flex items-start gap-2 pt-0.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={approvePendingOnPublic}
                        onChange={(e) => setApprovePendingOnPublic(e.target.checked)}
                        className="mt-0.5 w-3.5 h-3.5 accent-[#EA580C]"
                      />
                      <span className="text-[11px] font-semibold text-amber-950">
                        Also approve {pendingRequestsCount} pending follow request
                        {pendingRequestsCount === 1 ? '' : 's'}
                      </span>
                    </label>
                  )}
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPendingPrivacyTarget(null);
                        setApprovePendingOnPublic(false);
                      }}
                      className="min-h-[32px] px-3 rounded-lg border border-amber-300 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsPrivateProfile(pendingPrivacyTarget);
                        setPendingPrivacyTarget(null);
                      }}
                      className="min-h-[32px] px-3 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-[11px] font-bold cursor-pointer"
                    >
                      {pendingPrivacyTarget ? 'Make Private' : 'Make Public'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </form>

          {/* Sticky / Fixed Modal Footer — Always Visible Without Scrolling */}
          {discardConfirmOpen ? (
            <div className="shrink-0 bg-amber-50 border-t border-amber-200 px-4 sm:px-6 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-semibold text-amber-900">
                Discard unsaved profile changes?
              </p>
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setDiscardConfirmOpen(false)}
                  className="min-h-[40px] px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50"
                >
                  Keep Editing
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDiscardConfirmOpen(false);
                    onClose();
                  }}
                  className="min-h-[40px] px-3.5 py-1.5 text-xs font-bold text-white bg-red-600 rounded-xl hover:bg-red-700"
                >
                  Discard Changes
                </button>
              </div>
            </div>
          ) : (
            <div className="shrink-0 bg-white border-t border-slate-200 px-4 sm:px-6 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={saving || uploadingAvatar || uploadingCover}
                onClick={requestClose}
                className="min-h-[44px] px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="edit-account-profile-form"
                disabled={
                  saving ||
                  uploadingAvatar ||
                  uploadingCover ||
                  usernameStatus === 'taken' ||
                  usernameStatus === 'invalid' ||
                  usernameStatus === 'checking'
                }
                className="min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 disabled:opacity-60 inline-flex items-center gap-2"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <ImageCropEditModal
        open={Boolean(pendingAvatarFile)}
        file={pendingAvatarFile}
        title="Crop & Edit Profile Photo"
        defaultAspect="1:1"
        outputSize={{ w: 512, h: 512 }}
        allowAspectSwitch={false}
        onCancel={() => setPendingAvatarFile(null)}
        onSkipOriginal={(orig) => {
          setPendingAvatarFile(null);
          void stageCroppedAvatar(orig);
        }}
        onApply={(edited) => {
          setPendingAvatarFile(null);
          void stageCroppedAvatar(edited);
        }}
      />

      <ImageCropEditModal
        open={Boolean(pendingCoverFile)}
        file={pendingCoverFile}
        title="Crop & Resize Cover Photo"
        defaultAspect="2.5:1"
        allowedAspects={['original', '16:9', '1.91:1', '2:1', '2.5:1', '3:1', '4:3']}
        showSizeSelector
        applyButtonLabel="Apply Cover"
        onCancel={() => setPendingCoverFile(null)}
        onSkipOriginal={(orig) => {
          setPendingCoverFile(null);
          void stageCroppedCover(orig);
        }}
        onApply={(edited) => {
          setPendingCoverFile(null);
          void stageCroppedCover(edited);
        }}
      />
      <InAppGalleryPickerModal
        open={Boolean(galleryPickerTarget)}
        mode="image"
        multiple={false}
        maxSelection={1}
        title={galleryPickerTarget === 'cover' ? 'Select Cover Photo' : 'Select Profile Photo'}
        onClose={() => setGalleryPickerTarget(null)}
        onConfirm={(files) => {
          const file = files[0];
          if (!file) return;
          if (galleryPickerTarget === 'cover') setPendingCoverFile(file);
          else setPendingAvatarFile(file);
        }}
      />
    </>
  );
}
