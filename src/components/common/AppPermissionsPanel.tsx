import { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Camera,
  CheckCircle2,
  ExternalLink,
  Image,
  Loader2,
  MapPin,
  Mic,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import {
  checkAllPermissions,
  openAppSettings,
  openLocationSettings,
  requestPermission,
  subscribePermissionRefresh,
  type AppPermissionSnapshot,
  type PermissionKey,
  type PermissionStatus,
} from '../../services/native/permissionService.ts';
import { subscribeToWebPush } from '../../services/push/pushService.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';

interface AppPermissionsPanelProps {
  portal?: 'customer' | 'admin';
  className?: string;
}

interface PermissionDescriptor {
  key: PermissionKey;
  title: string;
  titleHi: string;
  usage: string;
  usageHi: string;
  icon: typeof Bell;
}

const PERMISSION_ITEMS: PermissionDescriptor[] = [
  {
    key: 'notifications',
    title: 'Notifications',
    titleHi: 'सूचनाएं (Notifications)',
    usage: 'Live score alerts, match reminders, chat messages & approvals',
    usageHi: 'लाइव स्कोर अलर्ट, मैच रिमाइंडर, चैट और अप्रूवल अपडेट',
    icon: Bell,
  },
  {
    key: 'camera',
    title: 'Camera',
    titleHi: 'कैमरा (Camera)',
    usage: 'Capture player photos, tournament grounds & payment receipts',
    usageHi: 'खिलाड़ी फ़ोटो, टूर्नामेंट मैदान और पेमेंट रसीद क्लिक करें',
    icon: Camera,
  },
  {
    key: 'photos',
    title: 'Photos & Media',
    titleHi: 'फ़ोटो और मीडिया (Gallery)',
    usage: 'Upload gallery images, documents, logos & community posts',
    usageHi: 'गैलरी फ़ोटो, दस्तावेज़, लोगो और कम्युनिटी पोस्ट अपलोड करें',
    icon: Image,
  },
  {
    key: 'microphone',
    title: 'Microphone',
    titleHi: 'माइक्रोफ़ोन (Microphone)',
    usage: 'Record and send voice messages inside team & direct chats',
    usageHi: 'टीम और डायरेक्ट चैट में वॉइस मैसेज रिकॉर्ड करें',
    icon: Mic,
  },
  {
    key: 'location',
    title: 'Location (GPS)',
    titleHi: 'लोकेशन (GPS)',
    usage: 'Discover Near Me tournaments, matches & sports academies',
    usageHi: 'अपने पास के टूर्नामेंट, मैच और अकादमी खोजें',
    icon: MapPin,
  },
];

function getStatusBadge(
  status: PermissionStatus,
  key: PermissionKey,
  locationServicesEnabled: boolean,
  isHi: boolean
): { label: string; className: string } {
  if (key === 'location' && status === 'granted' && !locationServicesEnabled) {
    return {
      label: isHi ? 'GPS बंद है' : 'GPS Off',
      className: 'bg-amber-50 text-amber-800 border-amber-200',
    };
  }
  switch (status) {
    case 'granted':
      return {
        label: isHi ? 'अनुमति प्राप्त' : 'Allowed',
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
    case 'denied':
      return {
        label: isHi ? 'अस्वीकृत' : 'Blocked',
        className: 'bg-red-50 text-red-700 border-red-200',
      };
    case 'unsupported':
      return {
        label: isHi ? 'उपलब्ध नहीं' : 'Unavailable',
        className: 'bg-slate-100 text-slate-600 border-slate-200',
      };
    default:
      return {
        label: isHi ? 'अनुमति दें' : 'Not Allowed',
        className: 'bg-amber-50 text-amber-800 border-amber-200',
      };
  }
}

export function AppPermissionsPanel({
  portal = 'customer',
  className = '',
}: AppPermissionsPanelProps) {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const [snapshot, setSnapshot] = useState<AppPermissionSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [requestingKey, setRequestingKey] = useState<PermissionKey | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const next = await checkAllPermissions();
      setSnapshot(next);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    return subscribePermissionRefresh(() => {
      void refresh();
    });
  }, [refresh]);

  async function handleRequest(key: PermissionKey) {
    setFeedback(null);
    setRequestingKey(key);
    try {
      const res = await requestPermission(key);
      setSnapshot(res.snapshot);

      if (key === 'notifications' && res.status === 'granted') {
        const pushRes = await subscribeToWebPush(portal).catch(() => null);
        if (pushRes && !pushRes.ok && pushRes.reason) {
          setFeedback(pushRes.reason);
        }
      } else if (res.status === 'denied') {
        setFeedback(
          res.snapshot.isNativeAndroid
            ? isHi
              ? 'यह अनुमति फ़ोन सेटिंग्स से ब्लॉक है। कृपया "सेटिंग्स खोलें" पर टैप करें।'
              : 'Permission is blocked by Android. Tap Open Settings to enable it.'
            : isHi
              ? 'ब्राउज़र में अनुमति ब्लॉक है। एड्रेस बार की साइट सेटिंग्स से इसे चालू करें।'
              : 'Permission is blocked in browser site settings. Allow it from your browser address bar.'
        );
      }
    } finally {
      setRequestingKey(null);
    }
  }

  return (
    <div className={`bg-white border border-slate-200 rounded-xl p-5 space-y-4 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="h-9 w-9 rounded-lg bg-orange-50 border border-orange-200 text-[#EA580C] flex items-center justify-center shrink-0">
            <SlidersHorizontal className="w-4 h-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display font-bold text-slate-900 text-base">
                {isHi ? 'ऐप और डिवाइस अनुमतियां' : 'App & Device Permissions'}
              </h2>
              {snapshot && (
                <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                  {snapshot.isNativeAndroid ? 'Android APK' : 'Web Browser'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {isHi
                ? 'नोटिफिकेशन, कैमरा, मीडिया, माइक और GPS स्थिति देखें और तुरंत सक्षम करें।'
                : 'Inspect and grant OS permissions for notifications, camera, gallery, voice chat, and Near Me.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void refresh()}
            className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{isHi ? 'रिफ्रेश' : 'Refresh'}</span>
          </button>
          {snapshot?.isNativeAndroid && (
            <button
              type="button"
              onClick={() => void openAppSettings()}
              className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{isHi ? 'फ़ोन सेटिंग्स' : 'App Settings'}</span>
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          {feedback}
        </p>
      )}

      {loading || !snapshot ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin text-[#EA580C]" />
          <span>{isHi ? 'अनुमति स्थिति जांच रहे हैं...' : 'Checking device permissions...'}</span>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
          {PERMISSION_ITEMS.map((item) => {
            const Icon = item.icon;
            const status = snapshot.statuses[item.key];
            const badge = getStatusBadge(
              status,
              item.key,
              snapshot.locationServicesEnabled,
              isHi
            );
            const busy = requestingKey === item.key;
            const gpsNeedsEnable =
              item.key === 'location' &&
              status === 'granted' &&
              !snapshot.locationServicesEnabled;

            return (
              <div
                key={item.key}
                className="px-4 py-3 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {isHi ? item.titleHi : item.title}
                      </p>
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {isHi ? item.usageHi : item.usage}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  {gpsNeedsEnable && snapshot.isNativeAndroid ? (
                    <button
                      type="button"
                      onClick={() => void openLocationSettings()}
                      className="min-h-[34px] px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
                    >
                      {isHi ? 'GPS चालू करें' : 'Turn On GPS'}
                    </button>
                  ) : status === 'granted' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 px-2 py-1">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{isHi ? 'सक्रिय' : 'Active'}</span>
                    </span>
                  ) : status === 'denied' && snapshot.isNativeAndroid ? (
                    <button
                      type="button"
                      onClick={() => void openAppSettings()}
                      className="min-h-[34px] px-3 py-1 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold"
                    >
                      {isHi ? 'सेटिंग्स खोलें' : 'Open Settings'}
                    </button>
                  ) : status === 'unsupported' ? (
                    <span className="text-xs text-slate-400 px-2">
                      {isHi ? 'असमर्थित' : 'Unsupported'}
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRequest(item.key)}
                      className="min-h-[34px] inline-flex items-center gap-1.5 px-3.5 py-1 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-semibold disabled:opacity-60"
                    >
                      {busy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ShieldCheck className="w-3.5 h-3.5" />
                      )}
                      <span>{isHi ? 'अनुमति दें' : 'Allow'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
