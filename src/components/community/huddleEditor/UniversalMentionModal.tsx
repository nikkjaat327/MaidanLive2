import React, { useEffect, useState } from 'react';
import { ArrowLeft, Search, Check, X, BadgeCheck, Loader2, Shield, Trophy, GraduationCap, User } from 'lucide-react';
import {
  communityService,
  type HuddleMentionSearchResult,
} from '../../../services/community/communityService';
import { AppImage } from '../../common/AppImage';

type FilterTab = 'all' | 'players' | 'teams' | 'academies' | 'tournaments';

const FILTER_TABS: Array<{ key: FilterTab; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'players', label: 'Players' },
  { key: 'teams', label: 'Teams' },
  { key: 'academies', label: 'Academies' },
  { key: 'tournaments', label: 'Tournaments' },
];

interface UniversalMentionModalProps {
  open: boolean;
  onClose: () => void;
  initialSelectedKeys?: string[];
  onConfirm: (selected: HuddleMentionSearchResult[]) => void;
}

export const UniversalMentionModal: React.FC<UniversalMentionModalProps> = ({
  open,
  onClose,
  initialSelectedKeys = [],
  onConfirm,
}) => {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<FilterTab>('all');
  const [results, setResults] = useState<HuddleMentionSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedMap, setSelectedMap] = useState<Map<string, HuddleMentionSearchResult>>(new Map());

  useEffect(() => {
    if (!open) return;
    const handle = window.setTimeout(async () => {
      setLoading(true);
      try {
        const list = await communityService.searchHuddleMentions(query.trim(), tab);
        setResults(list);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => window.clearTimeout(handle);
  }, [open, query, tab]);

  // Reset transient search when closed; keep selections synchronized cleanly
  useEffect(() => {
    if (!open) {
      setQuery('');
      setTab('all');
      return;
    }
    if (initialSelectedKeys.length === 0) {
      setSelectedMap(new Map());
    }
  }, [open, initialSelectedKeys.length]);

  if (!open) return null;

  const toggleItem = (item: HuddleMentionSearchResult) => {
    setSelectedMap((prev) => {
      const next = new Map(prev);
      if (next.has(item.key)) {
        next.delete(item.key);
      } else {
        next.set(item.key, item);
      }
      return next;
    });
  };

  const removeKey = (key: string) => {
    setSelectedMap((prev) => {
      const next = new Map(prev);
      next.delete(key);
      return next;
    });
  };

  const selectedItems = Array.from(selectedMap.values());

  const renderFallbackIcon = (entityType: HuddleMentionSearchResult['entityType']) => {
    if (entityType === 'team') return <Shield className="h-5 w-5 text-amber-400" />;
    if (entityType === 'academy') return <GraduationCap className="h-5 w-5 text-emerald-400" />;
    if (entityType === 'tournament') return <Trophy className="h-5 w-5 text-orange-400" />;
    return <User className="h-5 w-5 text-slate-300" />;
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex flex-col bg-[#0B0F19] text-white"
      style={{
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      {/* Top Bar */}
      <div className="flex items-center gap-3 px-4 pt-3 pb-2.5">
        <button
          type="button"
          onClick={onClose}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors"
          aria-label="Back"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h2 className="text-lg font-bold tracking-tight">@ Mention</h2>
      </div>

      {/* Search Bar */}
      <div className="px-4 pb-3">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search player, team, academy, tournament..."
            className="h-11 w-full rounded-xl border border-white/10 bg-[#141A27] pl-10 pr-9 text-sm text-white placeholder:text-slate-400 focus:border-[#FF6B00] focus:outline-none"
            autoFocus
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-slate-300"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto px-4 pb-3 scrollbar-none">
        {FILTER_TABS.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-all min-h-[34px] ${
                active
                  ? 'bg-[#FF6B00] text-white shadow-sm'
                  : 'border border-white/15 bg-transparent text-slate-200 hover:bg-white/5'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Results List */}
      <div className="flex-1 overflow-y-auto px-4">
        {loading ? (
          <div className="flex items-center justify-center py-12 text-slate-400 gap-2 text-sm">
            <Loader2 className="h-4 w-4 animate-spin text-[#FF6B00]" />
            Searching MaidanLive...
          </div>
        ) : results.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-400">
            No matching players, teams, academies, or tournaments found.
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {results.map((item) => {
              const checked = selectedMap.has(item.key);
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => toggleItem(item)}
                  className="flex w-full items-center gap-3 py-3 text-left transition-colors hover:bg-white/[0.03] active:bg-white/[0.06]"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/15 bg-[#192030]">
                    {item.avatarUrl ? (
                      <AppImage
                        src={item.avatarUrl}
                        alt={item.name}
                        variant={
                          item.entityType === 'team'
                            ? 'team'
                            : item.entityType === 'academy'
                              ? 'academy'
                              : item.entityType === 'tournament'
                                ? 'tournament'
                                : 'avatar'
                        }
                        fallbackMode="icon"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      renderFallbackIcon(item.entityType)
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-bold text-white">{item.name}</span>
                      {item.isVerified && (
                        <BadgeCheck className="h-4 w-4 shrink-0 text-[#0095F6] fill-[#0095F6]/20" />
                      )}
                    </div>
                    <p className="truncate text-xs text-slate-400 mt-0.5">{item.subtitle}</p>
                  </div>
                  <div
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-all ${
                      checked
                        ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                        : 'border-slate-500 bg-transparent'
                    }`}
                  >
                    {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Selected Chips & Add (N) Button */}
      <div className="border-t border-white/10 bg-[#0D121F] px-4 pt-3 pb-4">
        {selectedItems.length > 0 && (
          <div className="mb-3 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {selectedItems.map((item) => (
              <span
                key={item.key}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-[#171E2E] pl-3 pr-2 py-1.5 text-xs font-medium text-white"
              >
                <span className="max-w-[140px] truncate">{item.name}</span>
                <button
                  type="button"
                  onClick={() => removeKey(item.key)}
                  className="flex h-4 w-4 items-center justify-center rounded-full text-slate-300 hover:bg-white/15"
                  aria-label={`Remove ${item.name}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            onConfirm(selectedItems);
            onClose();
          }}
          disabled={selectedItems.length === 0}
          className="h-12 w-full rounded-xl bg-[#FF6B00] text-sm font-bold text-white shadow-lg shadow-orange-600/25 transition-all hover:bg-[#ea580c] disabled:cursor-not-allowed disabled:opacity-45"
        >
          {selectedItems.length > 0 ? `Add (${selectedItems.length})` : 'Select mentions to add'}
        </button>
        <p className="mt-2 text-center text-[11px] text-slate-400">
          Players stay inside @ button privacy toggle · Teams, Academies & Tournaments appear on canvas
        </p>
      </div>
    </div>
  );
};
