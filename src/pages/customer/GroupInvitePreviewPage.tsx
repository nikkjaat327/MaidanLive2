import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  Loader2,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  communityService,
  type GroupInviteLinkPreview,
} from '../../services/community/communityService.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { AppImage } from '../../components/common/AppImage.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';

export function GroupInvitePreviewPage() {
  const { token = '' } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { customerUser, customerLoading } = useAuth();
  const { t } = useLanguage();

  const [preview, setPreview] = useState<GroupInviteLinkPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [pendingApproval, setPendingApproval] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (customerLoading || !token) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    communityService
      .previewGroupInviteLink(token, Boolean(customerUser))
      .then((group) => {
        if (cancelled) return;
        setPreview(group);
        setPendingApproval(Boolean(group.isPendingApproval));
      })
      .catch((err) => {
        if (!cancelled) {
          setError(extractApiError(err, 'This group invite link is invalid or has expired.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, customerUser?.id, customerLoading]);

  async function handleJoin() {
    if (!token || joining) return;
    setJoining(true);
    setError(null);
    try {
      const res = await communityService.joinGroupViaLink(token);
      if (res.status === 'JOINED' && res.conversation) {
        navigate(`/messages/${encodeURIComponent(res.conversation.id)}`, { replace: true });
        return;
      }
      if (res.status === 'PENDING_APPROVAL') {
        setPendingApproval(true);
      }
    } catch (err) {
      setError(extractApiError(err, 'Could not join this group.'));
    } finally {
      setJoining(false);
    }
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard?.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-8 space-y-4">
      <Link
        to="/messages"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t('invite.backToMessages', 'Back to Messages')}</span>
      </Link>

      {loading || customerLoading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#EA580C]" />
        </div>
      ) : !preview ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-7 text-center space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
            <Users className="w-6 h-6" />
          </div>
          <h1 className="font-display font-bold text-base text-slate-900">
            {t('invite.groupUnavailable', 'Group Invite Unavailable')}
          </h1>
          <p className="text-xs text-slate-500">
            {error || 'This invite link may have been reset by a group admin.'}
          </p>
          <Link
            to="/messages"
            className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
          >
            {t('invite.goToInbox', 'Go to Inbox')}
          </Link>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex flex-col items-center text-center space-y-3">
            {preview.avatarUrl ? (
              <AppImage
                src={preview.avatarUrl}
                name={preview.name}
                alt={preview.name}
                variant="team"
                maxWidth={192}
                showSkeleton={false}
                className="w-20 h-20 rounded-full border-2 border-orange-200 shadow-sm font-display font-extrabold text-2xl"
                fallbackClassName="bg-slate-900 text-white"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-slate-900 text-white font-display font-extrabold text-2xl flex items-center justify-center overflow-hidden border-2 border-orange-200 shadow-sm">
                <Users className="w-8 h-8 text-orange-300" />
              </div>
            )}

            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-50 text-[#EA580C] text-[10px] font-bold uppercase tracking-wider">
                MaidanLive Group Invite
              </span>
              <h1 className="font-display font-extrabold text-xl text-slate-900">
                {preview.name}
              </h1>
              {preview.description && (
                <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                  {preview.description}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100">
                <Users className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>
                  {preview.memberCount} {preview.memberCount === 1 ? 'member' : 'members'}
                </span>
              </span>
              {preview.requireAdminApproval && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Admin Approval Required</span>
                </span>
              )}
            </div>
          </div>

          {preview.membersPreview.length > 0 && (
            <div className="pt-3 border-t border-slate-100 flex items-center justify-center gap-2">
              <div className="flex -space-x-2">
                {preview.membersPreview.map((m) => (
                  <div
                    key={m.id}
                    title={m.name}
                    className="w-8 h-8 rounded-full border-2 border-white overflow-hidden shrink-0"
                  >
                    <AppImage
                      src={m.avatarUrl}
                      name={m.name}
                      alt={m.name}
                      variant="avatar"
                      maxWidth={96}
                      showSkeleton={false}
                      className="w-full h-full rounded-full text-[10px] font-bold"
                      fallbackClassName="bg-slate-900 text-white"
                    />
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-slate-500 truncate max-w-[220px]">
                {preview.membersPreview.map((m) => m.name.split(' ')[0]).join(', ')}
                {preview.memberCount > preview.membersPreview.length
                  ? ` +${preview.memberCount - preview.membersPreview.length} more`
                  : ''}
              </p>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          {!customerUser ? (
            <Link
              to={`/login?next=${encodeURIComponent(`/messages/group-invite/${token}`)}`}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-sm font-bold flex items-center justify-center"
            >
              Sign In to Join Group
            </Link>
          ) : preview.isMember ? (
            <button
              type="button"
              disabled={joining}
              onClick={handleJoin}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-2"
            >
              {joining ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              <span>Open Group Chat</span>
            </button>
          ) : pendingApproval ? (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-center space-y-1">
              <p className="text-xs font-bold text-amber-900 inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-600" />
                <span>Join Request Sent</span>
              </p>
              <p className="text-[11px] text-amber-800">
                Waiting for a group admin to approve your request. You will be notified as soon as you are added.
              </p>
            </div>
          ) : (
            <button
              type="button"
              disabled={joining}
              onClick={handleJoin}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {joining && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {preview.requireAdminApproval && !preview.isInvited
                  ? 'Request to Join Group'
                  : 'Accept & Join Group'}
              </span>
            </button>
          )}

          <div className="pt-2 border-t border-slate-100 flex items-center justify-center">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Invite Link Copied' : 'Copy Invite Link'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
