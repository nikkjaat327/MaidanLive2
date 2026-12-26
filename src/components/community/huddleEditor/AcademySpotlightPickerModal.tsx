import React, { useEffect, useState } from 'react';
import { X, GraduationCap, Loader2, BadgeCheck } from 'lucide-react';
import { communityService } from '../../../services/community/communityService';
import { ACADEMY_SPOTLIGHT_TEMPLATES, type AcademySpotlightTemplate } from './types';
import { AppImage } from '../../common/AppImage';

interface AcademyOption {
  id: string;
  name: string;
  logoUrl: string;
  city: string;
  state: string;
  verified: boolean;
}

interface AcademySpotlightPickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (payload: {
    academy: AcademyOption;
    template: AcademySpotlightTemplate;
    ctaType: string;
    ctaLabel: string;
  }) => void;
}

const CTA_OPTIONS = [
  { key: 'view_academy', label: 'View Academy' },
  { key: 'contact_academy', label: 'Contact Academy' },
  { key: 'book_trial', label: 'Book Trial' },
  { key: 'explore_programs', label: 'Explore Programs' },
];

export const AcademySpotlightPickerModal: React.FC<AcademySpotlightPickerModalProps> = ({
  open,
  onClose,
  onSelect,
}) => {
  const [loading, setLoading] = useState(false);
  const [academies, setAcademies] = useState<AcademyOption[]>([]);
  const [selectedAcademy, setSelectedAcademy] = useState<AcademyOption | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<AcademySpotlightTemplate>(
    ACADEMY_SPOTLIGHT_TEMPLATES[0]
  );
  const [ctaType, setCtaType] = useState(ACADEMY_SPOTLIGHT_TEMPLATES[0].defaultCtaType);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setLoading(true);
    communityService
      .getAcademySpotlightOptions()
      .then((list) => {
        if (!alive) return;
        setAcademies(list);
        if (list.length > 0) setSelectedAcademy(list[0]);
      })
      .catch(() => {
        if (alive) setAcademies([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [open]);

  if (!open) return null;

  const ctaLabel = CTA_OPTIONS.find((c) => c.key === ctaType)?.label || 'View Academy';

  return (
    <div className="fixed inset-0 z-[125] flex flex-col bg-[#0B0F19] text-white" style={{ paddingTop: 'env(safe-area-inset-top, 0px)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2">
          <GraduationCap className="h-5 w-5 text-[#FF6B00]" />
          <h3 className="text-base font-bold">Academy Spotlight</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
        {loading ? (
          <div className="flex items-center justify-center py-14 gap-2 text-sm text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-[#FF6B00]" />
            Loading your academies...
          </div>
        ) : academies.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#131926] p-5 text-center">
            <GraduationCap className="mx-auto h-9 w-9 text-[#FF6B00] mb-2" />
            <h4 className="text-sm font-bold">No Managed Academies Found</h4>
            <p className="mt-1 text-xs text-slate-400">
              Academy Spotlight templates are available for Academy Owners, Managers, and Coaches. Register or link your academy first.
            </p>
          </div>
        ) : (
          <>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Choose Academy
              </p>
              <div className="space-y-2">
                {academies.map((ac) => (
                  <button
                    key={ac.id}
                    type="button"
                    onClick={() => setSelectedAcademy(ac)}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left ${
                      selectedAcademy?.id === ac.id
                        ? 'border-[#FF6B00] bg-[#FF6B00]/15'
                        : 'border-white/10 bg-[#131926]'
                    }`}
                  >
                    <div className="h-10 w-10 overflow-hidden rounded-full bg-slate-800 shrink-0 flex items-center justify-center">
                      {ac.logoUrl ? (
                        <AppImage src={ac.logoUrl} alt={ac.name} className="h-full w-full object-cover" />
                      ) : (
                        <GraduationCap className="h-5 w-5 text-emerald-400" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <span className="truncate text-sm font-bold">{ac.name}</span>
                        {ac.verified && <BadgeCheck className="h-4 w-4 text-[#0095F6]" />}
                      </div>
                      <p className="text-xs text-slate-400">{[ac.city, ac.state].filter(Boolean).join(', ')}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Spotlight Template (8 Branded Styles)
              </p>
              <div className="grid grid-cols-2 gap-2">
                {ACADEMY_SPOTLIGHT_TEMPLATES.map((tpl) => {
                  const active = selectedTemplate.id === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        setSelectedTemplate(tpl);
                        setCtaType(tpl.defaultCtaType);
                      }}
                      className={`rounded-xl border p-3 text-left transition-all ${
                        active
                          ? 'border-[#FF6B00] bg-[#FF6B00]/15'
                          : 'border-white/10 bg-[#131926]'
                      }`}
                    >
                      <span
                        className="inline-block rounded px-1.5 py-0.5 text-[9px] font-black uppercase text-white"
                        style={{ backgroundColor: tpl.accent }}
                      >
                        {tpl.label}
                      </span>
                      <p className="mt-1.5 text-xs font-bold leading-snug text-white">
                        {tpl.headline}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Call-to-Action Button
              </p>
              <div className="grid grid-cols-2 gap-2">
                {CTA_OPTIONS.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => setCtaType(c.key as any)}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-bold ${
                      ctaType === c.key
                        ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                        : 'border-white/15 bg-[#131926] text-slate-300'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      <div className="border-t border-white/10 bg-[#0D121F] px-4 py-3">
        <button
          type="button"
          disabled={!selectedAcademy}
          onClick={() => {
            if (!selectedAcademy) return;
            onSelect({
              academy: selectedAcademy,
              template: selectedTemplate,
              ctaType,
              ctaLabel,
            });
            onClose();
          }}
          className="h-12 w-full rounded-xl bg-[#FF6B00] text-sm font-bold text-white disabled:opacity-45"
        >
          Add Academy Spotlight Card
        </button>
      </div>
    </div>
  );
};
