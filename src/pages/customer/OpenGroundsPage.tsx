import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Calendar,
  Check,
  ExternalLink,
  Loader2,
  LocateFixed,
  MapPin,
  MessageCircle,
  Plus,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.ts';
import { requestDeviceLocationCoords } from '../../services/native/locationService.ts';
import { reverseGeocodeLabel } from '../../utils/geoDistance.ts';
import {
  groundsService,
  type ChallengePostType,
  type GroundChallengeItem,
} from '../../services/grounds/groundsService.ts';

const SPORTS = ['All', 'Cricket', 'Football', 'Kabaddi', 'Volleyball', 'Badminton', 'Basketball'];

function formatIcsDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

function escapeIcs(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

function downloadGroundReminderIcs(item: GroundChallengeItem): void {
  const start = new Date(item.matchDate);
  if (Number.isNaN(start.getTime())) return;
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  const placeName = item.groundName || item.locationLabel || item.city || 'Pinned Location';
  const locText =
    [item.groundName, item.city].filter(Boolean).join(', ') ||
    item.locationLabel ||
    (typeof item.latitude === 'number' && typeof item.longitude === 'number'
      ? `${item.latitude}, ${item.longitude}`
      : 'Pinned Location');
  const title = `${item.sport}: ${placeName}`;
  const desc = [
    item.postType === 'OPPONENT_WANTED' ? 'Friendly match challenge' : 'Fill-in player session',
    item.timeWindow ? `Time: ${item.timeWindow}` : '',
    item.teamName ? `Host: ${item.teamName}` : `Host: ${item.creatorName}`,
    item.notes || '',
  ]
    .filter(Boolean)
    .join('\n');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MaidanLive//Open Grounds//EN',
    'BEGIN:VEVENT',
    `UID:ground-${item.id}@maidanlive`,
    `DTSTAMP:${formatIcsDate(new Date())}`,
    `DTSTART:${formatIcsDate(start)}`,
    `DTEND:${formatIcsDate(end)}`,
    `SUMMARY:${escapeIcs(title)}`,
    `LOCATION:${escapeIcs(locText)}`,
    `DESCRIPTION:${escapeIcs(desc)}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcs(`Reminder: ${title}`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `maidanlive-${item.sport.toLowerCase()}-${item.id.slice(-6)}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function OpenGroundsPage() {
  const { customerUser } = useAuth();
  const [typeFilter, setTypeFilter] = useState<'ALL' | ChallengePostType>('ALL');
  const [sportFilter, setSportFilter] = useState('All');
  const [cityFilter, setCityFilter] = useState('');
  const [mineOnly, setMineOnly] = useState(false);

  const [items, setItems] = useState<GroundChallengeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');

  // Create form state
  const [showCreate, setShowCreate] = useState(false);
  const [postType, setPostType] = useState<ChallengePostType>('OPPONENT_WANTED');
  const [sport, setSport] = useState('Cricket');
  const [city, setCity] = useState(customerUser?.city || '');
  const [groundName, setGroundName] = useState('');
  const [currentLocation, setCurrentLocation] = useState<{
    latitude: number;
    longitude: number;
    label: string;
  } | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [matchDate, setMatchDate] = useState('');
  const [timeWindow, setTimeWindow] = useState('6:30 AM – 9:30 AM');
  const [spotsNeeded, setSpotsNeeded] = useState('2');
  const [skillLevel, setSkillLevel] = useState('OPEN');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 3000);
  };

  const loadList = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await groundsService.listChallenges({
        type: typeFilter,
        sport: sportFilter,
        city: cityFilter,
        mine: mineOnly && Boolean(customerUser),
      });
      setItems(list);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not load open grounds.');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, sportFilter, cityFilter, mineOnly, customerUser]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  async function handleDetectLocation() {
    if (locatingGps) return;
    setLocatingGps(true);
    setError('');
    try {
      const { latitude, longitude } = await requestDeviceLocationCoords();
      let label = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
      try {
        const resolved = await reverseGeocodeLabel({ lat: latitude, lng: longitude });
        if (resolved) label = resolved;
      } catch {
        // Keep coordinate fallback
      }
      setCurrentLocation({ latitude, longitude, label });
      flash('Current location pinned.');
    } catch (err: any) {
      setError(err?.message || 'Could not detect your current location.');
    } finally {
      setLocatingGps(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!customerUser) {
      setError('Please sign in to post an opening.');
      return;
    }
    const hasManualLocation = Boolean(city.trim() || groundName.trim());
    const hasCurrentLocation = Boolean(currentLocation);
    if (!matchDate || !timeWindow.trim()) {
      setError('Date and time window are required.');
      return;
    }
    if (!hasManualLocation && !hasCurrentLocation) {
      setError('Add city, ground/turf name, or click the current location icon.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const created = await groundsService.createChallenge({
        postType,
        sport,
        city: city.trim(),
        groundName: groundName.trim(),
        latitude: currentLocation ? currentLocation.latitude : null,
        longitude: currentLocation ? currentLocation.longitude : null,
        locationLabel: currentLocation ? currentLocation.label : '',
        teamName: teamName.trim(),
        matchDate,
        timeWindow: timeWindow.trim(),
        skillLevel,
        spotsNeeded: postType === 'OPPONENT_WANTED' ? 1 : Math.max(1, Number(spotsNeeded) || 2),
        notes: notes.trim(),
      });
      setItems((prev) => [created, ...prev]);
      setShowCreate(false);
      setGroundName('');
      setCurrentLocation(null);
      setNotes('');
      flash('Opening published! Captains and players nearby can now respond.');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not publish opening.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRequest(item: GroundChallengeItem) {
    if (!customerUser) {
      setError('Please sign in to respond to this opening.');
      return;
    }
    setBusyId(item.id);
    setError('');
    try {
      const updated = await groundsService.sendRequest(item.id, {
        teamName: item.postType === 'OPPONENT_WANTED' ? teamName.trim() : '',
      });
      setItems((prev) => prev.map((x) => (x.id === item.id ? updated : x)));
      flash('Request sent to organizer.');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not send request.');
    } finally {
      setBusyId('');
    }
  }

  async function handleRespond(
    challengeId: string,
    reqUserId: string,
    action: 'ACCEPT' | 'DECLINE'
  ) {
    setBusyId(`${challengeId}:${reqUserId}`);
    setError('');
    try {
      const updated = await groundsService.respondRequest(challengeId, reqUserId, action);
      setItems((prev) => prev.map((x) => (x.id === challengeId ? updated : x)));
      flash(action === 'ACCEPT' ? 'Request accepted.' : 'Request declined.');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not process request.');
    } finally {
      setBusyId('');
    }
  }

  async function handleClose(challengeId: string) {
    setBusyId(`close:${challengeId}`);
    try {
      const updated = await groundsService.closeChallenge(challengeId);
      setItems((prev) => prev.map((x) => (x.id === challengeId ? updated : x)));
      flash('Opening closed.');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not close opening.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#EA580C]">Community Matchmaking</p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
            Open Grounds
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Find friendly match opponents or fill-in players near your ground.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] px-4 py-2 text-sm font-bold text-white cursor-pointer transition"
        >
          <Plus className="w-4 h-4" />
          <span>{showCreate ? 'Close Form' : 'Post Opening'}</span>
        </button>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700">
          {error}
        </div>
      )}

      {/* Create Form */}
      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center gap-2">
            {([
              { id: 'OPPONENT_WANTED' as const, label: 'Opponent Wanted' },
              { id: 'NEED_PLAYERS' as const, label: 'Need Fill-In Players' },
            ]).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPostType(opt.id)}
                className={`min-h-[40px] rounded-xl px-4 py-2 text-xs font-bold border transition cursor-pointer ${
                  postType === opt.id
                    ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <select
              value={sport}
              onChange={(e) => setSport(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm"
            >
              {SPORTS.filter((s) => s !== 'All').map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City (or use GPS)"
                className="min-h-[42px] flex-1 min-w-0 rounded-xl border border-slate-200 px-3 text-sm"
              />
              <button
                type="button"
                onClick={() => void handleDetectLocation()}
                disabled={locatingGps}
                title="Use current location"
                aria-label="Use current location"
                className={`min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl border transition cursor-pointer disabled:opacity-60 ${
                  currentLocation
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                    : 'border-orange-200 bg-orange-50 text-[#EA580C] hover:bg-orange-100'
                }`}
              >
                {locatingGps ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <LocateFixed className="w-4 h-4" />
                )}
              </button>
            </div>
            <input
              type="text"
              value={groundName}
              onChange={(e) => setGroundName(e.target.value)}
              placeholder="Ground / Turf name (optional with city/GPS)"
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            <input
              type="date"
              value={matchDate}
              onChange={(e) => setMatchDate(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            <input
              type="text"
              value={timeWindow}
              onChange={(e) => setTimeWindow(e.target.value)}
              placeholder="Time window"
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            <input
              type="text"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="Your team name (optional)"
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            {postType === 'NEED_PLAYERS' && (
              <input
                type="number"
                min={1}
                max={30}
                value={spotsNeeded}
                onChange={(e) => setSpotsNeeded(e.target.value)}
                placeholder="Players needed"
                className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm font-mono tabular-nums"
              />
            )}
            <select
              value={skillLevel}
              onChange={(e) => setSkillLevel(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="OPEN">All Levels</option>
              <option value="CASUAL">Casual / Weekend</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="COMPETITIVE">Competitive</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>Enter city, ground/turf name, or click the current location icon (any one is enough).</span>
            {currentLocation && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span className="max-w-[260px] truncate">{currentLocation.label}</span>
                <button
                  type="button"
                  onClick={() => setCurrentLocation(null)}
                  className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
                  aria-label="Remove current location"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}
          </div>

          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            maxLength={400}
            placeholder="Match format, ball type, fee split, or reporting notes..."
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 px-5 py-2 text-sm font-bold text-white cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Publishing...' : 'Publish Opening'}
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
          {([
            { id: 'ALL' as const, label: 'All' },
            { id: 'OPPONENT_WANTED' as const, label: 'Opponent Wanted' },
            { id: 'NEED_PLAYERS' as const, label: 'Need Players' },
          ]).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTypeFilter(t.id)}
              className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer transition ${
                typeFilter === t.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sportFilter}
            onChange={(e) => setSportFilter(e.target.value)}
            className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold"
          >
            {SPORTS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <input
            type="text"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            placeholder="Filter city..."
            className="min-h-[38px] w-40 rounded-xl border border-slate-200 bg-white px-3 text-xs"
          />
          {customerUser && (
            <button
              type="button"
              onClick={() => setMineOnly((v) => !v)}
              className={`min-h-[38px] rounded-xl px-3 text-xs font-bold border cursor-pointer transition ${
                mineOnly
                  ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              My Posts
            </button>
          )}
        </div>
      </div>

      {/* Cards Grid */}
      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading open grounds...</div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-2">
          <p className="text-base font-bold text-slate-900">
            No open postings match right now
          </p>
          <p className="text-sm text-slate-500">
            Try clearing the city filter or post the first friendly challenge for your ground.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {items.map((item) => {
            const d = new Date(item.matchDate);
            const dateText = Number.isNaN(d.getTime())
              ? ''
              : d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
            const isFull = item.status === 'FULL' || item.spotsLeft === 0;
            return (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      {item.postType === 'OPPONENT_WANTED' ? 'Opponent Wanted' : 'Need Players'} · {item.sport} · {item.skillLevel}
                    </span>
                    <span className={`font-mono tabular-nums font-bold ${isFull ? 'text-slate-500' : 'text-emerald-700'}`}>
                      {item.status === 'CLOSED'
                        ? 'Closed'
                        : isFull
                          ? 'Full'
                          : `${item.spotsLeft} open`}
                    </span>
                  </div>

                  <h2 className="text-lg font-extrabold text-slate-900">
                    {item.groundName || item.locationLabel || item.city || 'Pinned Location'}
                  </h2>

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                    {item.availabilityTag && (
                      <span
                        className={`px-2 py-0.5 rounded-full ${
                          item.availabilityTag === 'BOOKED'
                            ? 'bg-slate-200 text-slate-700'
                            : item.availabilityTag === 'FILLING_FAST'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {item.availabilityTag === 'BOOKED'
                          ? 'Booked'
                          : item.availabilityTag === 'FILLING_FAST'
                            ? 'Filling Fast'
                            : 'Available Now'}
                      </span>
                    )}
                    {item.surfaceType && item.surfaceType !== 'OTHER' && (
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {item.surfaceType}
                      </span>
                    )}
                    {item.hasFloodlights && (
                      <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">
                        Floodlights
                      </span>
                    )}
                    {typeof item.feePerPlayer === 'number' && item.feePerPlayer > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-800">
                        ₹{item.feePerPlayer}/player
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    {typeof item.latitude === 'number' && typeof item.longitude === 'number' ? (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                          `${item.latitude},${item.longitude}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#EA580C] hover:underline font-semibold"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        <span>
                          {item.city ||
                            (item.groundName && item.locationLabel ? item.locationLabel : '') ||
                            `${item.latitude.toFixed(4)}, ${item.longitude.toFixed(4)}`}
                        </span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
                        {item.city || item.locationLabel || 'Pinned Location'}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {dateText} · {item.timeWindow}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      {item.postType === 'OPPONENT_WANTED' ? (
                        <Shield className="w-3.5 h-3.5 text-slate-400" />
                      ) : (
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                      )}
                      {item.teamName || item.creatorName}
                    </span>
                  </div>

                  {item.notes && (
                    <p className="text-xs text-slate-600 leading-relaxed">{item.notes}</p>
                  )}
                </div>

                {item.isOwner ? (
                  <div className="space-y-2.5 pt-2 border-t border-slate-100">
                    {item.requests && item.requests.length > 0 ? (
                      <div className="space-y-2">
                        {item.requests.map((req) => (
                          <div key={req.userId} className="flex items-center justify-between gap-2 text-xs">
                            <div className="min-w-0">
                              <span className="font-bold text-slate-900">{req.userName}</span>
                              {req.teamName && (
                                <span className="text-slate-500"> · {req.teamName}</span>
                              )}
                            </div>
                            {req.status === 'PENDING' ? (
                              <div className="flex items-center gap-1.5 shrink-0">
                                <Link
                                  to={`/messages?userId=${encodeURIComponent(req.userId)}`}
                                  className="inline-flex items-center justify-center rounded-lg bg-slate-100 hover:bg-slate-200 px-2 py-1 text-[11px] font-bold text-slate-700"
                                  title={`Message ${req.userName}`}
                                >
                                  <MessageCircle className="w-3 h-3" />
                                </Link>
                                <button
                                  type="button"
                                  disabled={busyId === `${item.id}:${req.userId}`}
                                  onClick={() => void handleRespond(item.id, req.userId, 'ACCEPT')}
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                                >
                                  <Check className="w-3 h-3" /> Accept
                                </button>
                                <button
                                  type="button"
                                  disabled={busyId === `${item.id}:${req.userId}`}
                                  onClick={() => void handleRespond(item.id, req.userId, 'DECLINE')}
                                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-700 cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 shrink-0">
                                {req.status === 'ACCEPTED' && (
                                  <Link
                                    to={`/messages?userId=${encodeURIComponent(req.userId)}`}
                                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 hover:bg-slate-200 px-2 py-1 text-[11px] font-bold text-slate-700"
                                  >
                                    <MessageCircle className="w-3 h-3" /> Chat
                                  </Link>
                                )}
                                <span className={`font-bold ${req.status === 'ACCEPTED' ? 'text-emerald-700' : 'text-slate-400'}`}>
                                  {req.status}
                                </span>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">No responses yet.</p>
                    )}
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          downloadGroundReminderIcs(item);
                          flash('Calendar reminder downloaded.');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-700 cursor-pointer"
                      >
                        <Bell className="w-3.5 h-3.5" />
                        <span>Add Reminder</span>
                      </button>
                      {item.status !== 'CLOSED' && (
                        <button
                          type="button"
                          disabled={busyId === `close:${item.id}`}
                          onClick={() => void handleClose(item.id)}
                          className="text-xs font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                        >
                          Close Opening
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {customerUser && (
                        <Link
                          to={`/messages?userId=${encodeURIComponent(item.createdBy)}`}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Message Host</span>
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          downloadGroundReminderIcs(item);
                          flash('Calendar reminder downloaded.');
                        }}
                        className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 cursor-pointer transition"
                      >
                        <Bell className="w-3.5 h-3.5" />
                        <span>Remind</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={
                        busyId === item.id ||
                        Boolean(item.myRequestStatus) ||
                        item.status !== 'OPEN'
                      }
                      onClick={() => void handleRequest(item)}
                      className={`min-h-[40px] rounded-xl px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-60 ${
                        item.myRequestStatus === 'ACCEPTED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : item.myRequestStatus === 'PENDING'
                            ? 'bg-amber-50 text-amber-700'
                            : item.status !== 'OPEN'
                              ? 'bg-slate-100 text-slate-500'
                              : 'bg-[#FF6B00] text-white hover:bg-[#EA580C]'
                      }`}
                    >
                      {item.myRequestStatus === 'ACCEPTED'
                        ? 'Confirmed'
                        : item.myRequestStatus === 'PENDING'
                          ? 'Request Sent'
                          : item.myRequestStatus === 'DECLINED'
                            ? 'Declined'
                            : item.status !== 'OPEN'
                              ? 'Closed'
                              : item.postType === 'OPPONENT_WANTED'
                                ? 'Send Challenge'
                                : 'Join Spot'}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
