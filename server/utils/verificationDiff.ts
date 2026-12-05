export type FieldChangeDiff = {
  field: string;
  label: string;
  category?: string;
  before: string;
  after: string;
  updatedAt?: string;
};

const MAX_VALUE_LEN = 240;

function truncate(val: string, maxLen = MAX_VALUE_LEN): string {
  const clean = val.trim();
  if (!clean) return '—';
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 1)}…` : clean;
}

export function formatDiffValue(val: unknown): string {
  if (val === null || val === undefined || val === '') return '—';
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (typeof val === 'number') {
    return Number.isFinite(val) ? String(val) : '—';
  }
  if (val instanceof Date) {
    return Number.isNaN(val.getTime()) ? '—' : val.toISOString().slice(0, 10);
  }
  if (Array.isArray(val)) {
    const items = val
      .map((item) => (typeof item === 'string' || typeof item === 'number' ? String(item).trim() : ''))
      .filter(Boolean);
    return items.length > 0 ? truncate(items.join(', ')) : '—';
  }
  if (typeof val === 'object') {
    try {
      return truncate(JSON.stringify(val));
    } catch {
      return '—';
    }
  }
  return truncate(String(val));
}

function normalizeComparable(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : '';
  if (val instanceof Date) {
    return Number.isNaN(val.getTime()) ? '' : val.toISOString().slice(0, 10);
  }
  if (Array.isArray(val)) {
    return JSON.stringify(val.map((v) => normalizeComparable(v)));
  }
  return String(val).trim();
}

function formatDateValue(val: unknown): string {
  if (!val) return '—';
  const d = val instanceof Date ? val : new Date(String(val));
  if (Number.isNaN(d.getTime())) return truncate(String(val));
  return d.toISOString().slice(0, 10);
}

function formatCurrencyValue(val: unknown): string {
  if (val === null || val === undefined || val === '') return '—';
  const n = Number(val);
  if (!Number.isFinite(n)) return '—';
  return `₹${n}`;
}

function pushScalarDiff(
  diffs: FieldChangeDiff[],
  field: string,
  label: string,
  category: string,
  beforeRaw: unknown,
  afterRaw: unknown,
  updatedAt: string,
  formatter: (v: unknown) => string = formatDiffValue
) {
  if (normalizeComparable(beforeRaw) === normalizeComparable(afterRaw)) return;
  diffs.push({
    field,
    label,
    category,
    before: formatter(beforeRaw),
    after: formatter(afterRaw),
    updatedAt,
  });
}

function normalizeGenderList(batches: unknown): string[] {
  if (!Array.isArray(batches)) return [];
  const out: string[] = [];
  for (const b of batches) {
    const s = String(b || '').trim().toLowerCase();
    if (s === 'mixed' || s === 'all') {
      out.push('Boys', 'Girls');
    } else if (s === 'boys') {
      out.push('Boys');
    } else if (s === 'girls') {
      out.push('Girls');
    } else if (s) {
      out.push(String(b).trim());
    }
  }
  return Array.from(new Set(out));
}

function summarizeSportProgram(sp: any): string {
  if (!sp || !sp.sportName) return '—';
  const parts: string[] = [];
  const levels = Array.isArray(sp.skillLevels) && sp.skillLevels.length ? sp.skillLevels.join('/') : '';
  const ages = Array.isArray(sp.ageGroups) && sp.ageGroups.length ? sp.ageGroups.join(', ') : '';
  const batches = normalizeGenderList(sp.genderBatches).join('/');
  if (ages) parts.push(`Ages: ${ages}`);
  if (batches) parts.push(`Batches: ${batches}`);
  if (levels) parts.push(`Levels: ${levels}`);
  if (sp.trainingDays) parts.push(`Days: ${sp.trainingDays}`);
  if (sp.trainingTimings) parts.push(`Timings: ${sp.trainingTimings}`);
  if (sp.batchCapacity !== null && sp.batchCapacity !== undefined) {
    parts.push(`Cap: ${sp.batchCapacity}`);
  }
  const feeParts: string[] = [];
  if (sp.feeMode && sp.feeMode !== 'inherit') {
    feeParts.push(`Mode=${sp.feeMode}`);
    if (sp.admissionFee != null) feeParts.push(`Adm ₹${sp.admissionFee}`);
    if (sp.monthlyFee != null) feeParts.push(`Mo ₹${sp.monthlyFee}`);
    if (sp.quarterlyFee != null) feeParts.push(`Qtr ₹${sp.quarterlyFee}`);
    if (sp.annualFee != null) feeParts.push(`Yr ₹${sp.annualFee}`);
    if (sp.feeNotes) feeParts.push(sp.feeNotes);
  }
  if (feeParts.length > 0) parts.push(`Fee: ${feeParts.join(', ')}`);
  return truncate(parts.join(' · ') || 'Configured');
}

function summarizeCoach(c: any): string {
  if (!c || !c.name) return '—';
  const parts = [
    c.role || 'Coach',
    c.sportName || '',
    c.experienceYears != null ? `${c.experienceYears} yrs` : '',
    c.qualifications || '',
    c.achievements ? `Achievements: ${c.achievements}` : '',
    c.photoUrl ? 'Photo attached' : '',
  ].filter(Boolean);
  return truncate(parts.join(' · ') || 'Coach');
}

export function computeAcademyUpdateDiffs(params: {
  beforeAcademy: Record<string, any>;
  afterAcademy: Record<string, any>;
  beforeSports?: any[];
  afterSports?: any[];
  beforeCoaches?: any[];
  afterCoaches?: any[];
  beforeIdentity?: Record<string, any>;
  afterIdentity?: Record<string, any>;
  updatedAt?: string;
}): FieldChangeDiff[] {
  const updatedAt = params.updatedAt || new Date().toISOString();
  const diffs: FieldChangeDiff[] = [];
  const b = params.beforeAcademy || {};
  const a = params.afterAcademy || {};

  const scalarFields: Array<[string, string, string, ((v: unknown) => string)?]> = [
    ['name', 'Academy Name', 'Basic Info'],
    ['ownerManagerName', 'Owner / Manager Name', 'Basic Info'],
    ['contactMobile', 'Contact Mobile', 'Contact'],
    ['contactEmail', 'Contact Email', 'Contact'],
    ['city', 'City', 'Location'],
    ['state', 'State', 'Location'],
    ['country', 'Country', 'Location'],
    ['fullAddress', 'Full Address', 'Location'],
    ['googleMapsUrl', 'Google Maps Link', 'Location'],
    ['websiteUrl', 'Website URL', 'Contact'],
    ['establishmentYear', 'Establishment Year', 'Basic Info'],
    ['admissionOpen', 'Admissions Open', 'Basic Info'],
    ['description', 'About Academy', 'Basic Info'],
    ['logoUrl', 'Academy Logo', 'Media'],
    ['coverImageUrl', 'Cover Image', 'Media'],
  ];

  for (const [key, label, category, fmt] of scalarFields) {
    if (a[key] !== undefined) {
      pushScalarDiff(diffs, key, label, category, b[key], a[key], updatedAt, fmt);
    }
  }

  if (a.socialLinks && typeof a.socialLinks === 'object') {
    const bs = b.socialLinks || {};
    const as = a.socialLinks || {};
    pushScalarDiff(diffs, 'socialLinks.instagram', 'Instagram Link', 'Contact', bs.instagram, as.instagram, updatedAt);
    pushScalarDiff(diffs, 'socialLinks.youtube', 'YouTube Channel', 'Contact', bs.youtube, as.youtube, updatedAt);
    pushScalarDiff(diffs, 'socialLinks.facebook', 'Facebook Link', 'Contact', bs.facebook, as.facebook, updatedAt);
    pushScalarDiff(diffs, 'socialLinks.twitter', 'Twitter / X Link', 'Contact', bs.twitter, as.twitter, updatedAt);
  }

  if (Array.isArray(a.images)) {
    const bImgUrls = (Array.isArray(b.images) ? b.images : []).map((i: any) => i?.url || '').filter(Boolean);
    const aImgUrls = a.images.map((i: any) => i?.url || '').filter(Boolean);
    const bPrimary = (Array.isArray(b.images) ? b.images : []).find((i: any) => i?.isPrimary)?.url || bImgUrls[0] || '';
    const aPrimary = a.images.find((i: any) => i?.isPrimary)?.url || aImgUrls[0] || '';
    if (JSON.stringify(bImgUrls) !== JSON.stringify(aImgUrls) || bPrimary !== aPrimary) {
      diffs.push({
        field: 'images',
        label: 'Academy Gallery Photos',
        category: 'Media',
        before: `${bImgUrls.length} photo(s)${bPrimary ? ` · Cover set` : ''}`,
        after: `${aImgUrls.length} photo(s)${aPrimary ? ` · Cover set` : ''}`,
        updatedAt,
      });
    }
  }

  if (a.facilities && typeof a.facilities === 'object') {
    const bf = b.facilities || {};
    const af = a.facilities || {};
    const facilityLabels: Array<[string, string]> = [
      ['hostelAvailable', 'Hostel Available'],
      ['separateBoysGirlsHostel', 'Separate Boys & Girls Hostel'],
      ['foodAvailable', 'Food / Mess Available'],
      ['transportAvailable', 'Transport Available'],
      ['gymFitnessArea', 'Gym & Fitness Area'],
      ['indoorTrainingArea', 'Indoor Training Hall'],
      ['outdoorGround', 'Outdoor Ground'],
      ['swimmingPool', 'Swimming Pool'],
      ['medicalFirstAid', 'Medical & First Aid'],
      ['equipmentProvided', 'Equipment Provided'],
      ['changingRooms', 'Changing Rooms'],
      ['washrooms', 'Clean Washrooms'],
      ['parkingAvailable', 'Parking Available'],
    ];
    for (const [fk, fLabel] of facilityLabels) {
      pushScalarDiff(diffs, `facilities.${fk}`, fLabel, 'Facilities', Boolean(bf[fk]), Boolean(af[fk]), updatedAt);
    }
  }

  if (a.hostelDetails && typeof a.hostelDetails === 'object') {
    const bh = b.hostelDetails || {};
    const ah = a.hostelDetails || {};
    pushScalarDiff(diffs, 'hostelDetails.available', 'Hostel Enabled', 'Hostel', Boolean(bh.available), Boolean(ah.available), updatedAt);
    pushScalarDiff(diffs, 'hostelDetails.separateBoysGirls', 'Separate Boys/Girls Hostel', 'Hostel', Boolean(bh.separateBoysGirls), Boolean(ah.separateBoysGirls), updatedAt);
    pushScalarDiff(diffs, 'hostelDetails.hostelFee', 'Hostel Monthly Fee', 'Hostel', bh.hostelFee ?? null, ah.hostelFee ?? null, updatedAt, formatCurrencyValue);
    pushScalarDiff(diffs, 'hostelDetails.foodCharges', 'Food / Mess Charges', 'Hostel', bh.foodCharges ?? null, ah.foodCharges ?? null, updatedAt, formatCurrencyValue);
    pushScalarDiff(diffs, 'hostelDetails.roomSharingInfo', 'Room Sharing Info', 'Hostel', bh.roomSharingInfo || '', ah.roomSharingInfo || '', updatedAt);
    pushScalarDiff(diffs, 'hostelDetails.detailsText', 'Hostel Details', 'Hostel', bh.detailsText || '', ah.detailsText || '', updatedAt);
  }

  if (a.feeDetails && typeof a.feeDetails === 'object') {
    const bfee = b.feeDetails || {};
    const afee = a.feeDetails || {};
    pushScalarDiff(diffs, 'feeDetails.feeDisplayMode', 'General Fee Display Mode', 'Fees', bfee.feeDisplayMode || 'exact', afee.feeDisplayMode || 'exact', updatedAt);
    pushScalarDiff(diffs, 'feeDetails.admissionFee', 'General Admission Fee', 'Fees', bfee.admissionFee ?? null, afee.admissionFee ?? null, updatedAt, formatCurrencyValue);
    pushScalarDiff(diffs, 'feeDetails.monthlyFee', 'General Monthly Fee', 'Fees', bfee.monthlyFee ?? null, afee.monthlyFee ?? null, updatedAt, formatCurrencyValue);
    pushScalarDiff(diffs, 'feeDetails.quarterlyFee', 'General Quarterly Fee', 'Fees', bfee.quarterlyFee ?? null, afee.quarterlyFee ?? null, updatedAt, formatCurrencyValue);
    pushScalarDiff(diffs, 'feeDetails.annualFee', 'General Annual Fee', 'Fees', bfee.annualFee ?? null, afee.annualFee ?? null, updatedAt, formatCurrencyValue);
    pushScalarDiff(diffs, 'feeDetails.trialClassAvailable', 'Trial Class Available', 'Fees', Boolean(bfee.trialClassAvailable), Boolean(afee.trialClassAvailable), updatedAt);
    pushScalarDiff(diffs, 'feeDetails.freeTrialAvailable', 'Free Trial Available', 'Fees', Boolean(bfee.freeTrialAvailable), Boolean(afee.freeTrialAvailable), updatedAt);
    pushScalarDiff(diffs, 'feeDetails.scholarshipInfo', 'Scholarship Info', 'Fees', bfee.scholarshipInfo || '', afee.scholarshipInfo || '', updatedAt);
    pushScalarDiff(diffs, 'feeDetails.notes', 'Fee Notes', 'Fees', bfee.notes || '', afee.notes || '', updatedAt);
  }

  if (Array.isArray(params.afterSports)) {
    const beforeList = Array.isArray(params.beforeSports) ? params.beforeSports : [];
    const afterList = params.afterSports;
    const beforeMap = new Map<string, any>();
    beforeList.forEach((s, idx) => {
      const k = `${String(s.sportName || '').trim().toLowerCase()}#${idx}`;
      const baseKey = String(s.sportName || '').trim().toLowerCase();
      beforeMap.set(baseKey && !beforeMap.has(baseKey) ? baseKey : k, s);
    });
    const matchedKeys = new Set<string>();

    afterList.forEach((sp, idx) => {
      const baseKey = String(sp.sportName || '').trim().toLowerCase();
      const prev = beforeMap.get(baseKey) || beforeList[idx];
      if (!prev) {
        diffs.push({
          field: `sports.${baseKey || idx}`,
          label: `Sport Added · ${sp.sportName}`,
          category: 'Sports & Fees',
          before: 'Not listed',
          after: summarizeSportProgram(sp),
          updatedAt,
        });
        return;
      }
      matchedKeys.add(String(prev.sportName || '').trim().toLowerCase());
      const prefix = `sports.${sp.sportName}`;
      const cat = `Sport · ${sp.sportName}`;
      pushScalarDiff(diffs, `${prefix}.trainingDays`, `${sp.sportName} Training Days`, cat, prev.trainingDays || '', sp.trainingDays || '', updatedAt);
      pushScalarDiff(diffs, `${prefix}.trainingTimings`, `${sp.sportName} Training Timings`, cat, prev.trainingTimings || '', sp.trainingTimings || '', updatedAt);
      pushScalarDiff(diffs, `${prefix}.genderBatches`, `${sp.sportName} Gender Batches`, cat, normalizeGenderList(prev.genderBatches), normalizeGenderList(sp.genderBatches), updatedAt);
      pushScalarDiff(diffs, `${prefix}.skillLevels`, `${sp.sportName} Skill Levels`, cat, prev.skillLevels || [], sp.skillLevels || [], updatedAt);
      pushScalarDiff(diffs, `${prefix}.ageGroups`, `${sp.sportName} Age Groups`, cat, prev.ageGroups || [], sp.ageGroups || [], updatedAt);
      pushScalarDiff(diffs, `${prefix}.batchCapacity`, `${sp.sportName} Batch Capacity`, cat, prev.batchCapacity ?? null, sp.batchCapacity ?? null, updatedAt);
      pushScalarDiff(diffs, `${prefix}.coachCount`, `${sp.sportName} Coach Count`, cat, prev.coachCount ?? null, sp.coachCount ?? null, updatedAt);
      pushScalarDiff(diffs, `${prefix}.coachQualifications`, `${sp.sportName} Coach Qualifications`, cat, prev.coachQualifications || '', sp.coachQualifications || '', updatedAt);
      pushScalarDiff(diffs, `${prefix}.feeMode`, `${sp.sportName} Fee Mode`, cat, prev.feeMode || 'inherit', sp.feeMode || 'inherit', updatedAt);
      pushScalarDiff(diffs, `${prefix}.admissionFee`, `${sp.sportName} Admission Fee`, cat, prev.admissionFee ?? null, sp.admissionFee ?? null, updatedAt, formatCurrencyValue);
      pushScalarDiff(diffs, `${prefix}.monthlyFee`, `${sp.sportName} Monthly Fee`, cat, prev.monthlyFee ?? null, sp.monthlyFee ?? null, updatedAt, formatCurrencyValue);
      pushScalarDiff(diffs, `${prefix}.quarterlyFee`, `${sp.sportName} Quarterly Fee`, cat, prev.quarterlyFee ?? null, sp.quarterlyFee ?? null, updatedAt, formatCurrencyValue);
      pushScalarDiff(diffs, `${prefix}.annualFee`, `${sp.sportName} Annual Fee`, cat, prev.annualFee ?? null, sp.annualFee ?? null, updatedAt, formatCurrencyValue);
      pushScalarDiff(diffs, `${prefix}.feeNotes`, `${sp.sportName} Fee Notes`, cat, prev.feeNotes || '', sp.feeNotes || '', updatedAt);
    });

    for (const prev of beforeList) {
      const baseKey = String(prev.sportName || '').trim().toLowerCase();
      if (baseKey && !matchedKeys.has(baseKey) && !afterList.some((s) => String(s.sportName || '').trim().toLowerCase() === baseKey)) {
        diffs.push({
          field: `sports.removed.${baseKey}`,
          label: `Sport Removed · ${prev.sportName}`,
          category: 'Sports & Fees',
          before: summarizeSportProgram(prev),
          after: 'Removed',
          updatedAt,
        });
      }
    }
  }

  if (Array.isArray(params.afterCoaches)) {
    const bCoaches = Array.isArray(params.beforeCoaches) ? params.beforeCoaches : [];
    const aCoaches = params.afterCoaches;
    const maxLen = Math.max(bCoaches.length, aCoaches.length);
    for (let i = 0; i < maxLen; i++) {
      const bc = bCoaches[i];
      const ac = aCoaches[i];
      if (!bc && ac) {
        diffs.push({
          field: `coaches.${i}`,
          label: `Coach Added · ${ac.name}`,
          category: 'Coaches',
          before: '—',
          after: summarizeCoach(ac),
          updatedAt,
        });
      } else if (bc && !ac) {
        diffs.push({
          field: `coaches.${i}`,
          label: `Coach Removed · ${bc.name}`,
          category: 'Coaches',
          before: summarizeCoach(bc),
          after: 'Removed',
          updatedAt,
        });
      } else if (bc && ac && summarizeCoach(bc) !== summarizeCoach(ac) || (bc?.name !== ac?.name)) {
        diffs.push({
          field: `coaches.${i}`,
          label: `Coach Updated · ${ac.name || bc.name}`,
          category: 'Coaches',
          before: `${bc.name} (${summarizeCoach(bc)})`,
          after: `${ac.name} (${summarizeCoach(ac)})`,
          updatedAt,
        });
      }
    }
  }

  if (params.afterIdentity) {
    const bi = params.beforeIdentity || {};
    const ai = params.afterIdentity || {};
    pushScalarDiff(diffs, 'identityVerification.verificationMethod', 'ID Verification Method', 'Identity Verification', bi.verificationMethod || 'AADHAAR', ai.verificationMethod || 'AADHAAR', updatedAt);
    if (ai.aadhaarMasked) {
      pushScalarDiff(diffs, 'identityVerification.aadhaarMasked', 'Masked Aadhaar Reference', 'Identity Verification', bi.aadhaarMasked || '', ai.aadhaarMasked, updatedAt);
    }
    if (ai.alternativeIdType || ai.alternativeIdMasked) {
      pushScalarDiff(diffs, 'identityVerification.alternativeIdMasked', 'Alternative ID Reference', 'Identity Verification', `${bi.alternativeIdType || ''} ${bi.alternativeIdMasked || ''}`.trim(), `${ai.alternativeIdType || ''} ${ai.alternativeIdMasked || ''}`.trim(), updatedAt);
    }
    if (ai.identityDocName && ai.identityDocName !== bi.identityDocName) {
      pushScalarDiff(diffs, 'identityVerification.identityDocName', 'Owner ID Document', 'Identity Verification', bi.identityDocName || 'Previous File', ai.identityDocName, updatedAt);
    }
  }

  return diffs;
}

export function computePlayerUpdateDiffs(params: {
  beforeProfile: Record<string, any>;
  afterProfile: Record<string, any>;
  beforeSports?: any[];
  afterSports?: any[];
  beforeAchievements?: any[];
  afterAchievements?: any[];
  updatedAt?: string;
}): FieldChangeDiff[] {
  const updatedAt = params.updatedAt || new Date().toISOString();
  const diffs: FieldChangeDiff[] = [];
  const b = params.beforeProfile || {};
  const a = params.afterProfile || {};

  const scalarFields: Array<[string, string, string, ((v: unknown) => string)?]> = [
    ['fullName', 'Full Name', 'Personal Info'],
    ['profilePhotoUrl', 'Profile Photo', 'Media'],
    ['dateOfBirth', 'Date of Birth', 'Personal Info', formatDateValue],
    ['isMinor', 'Minor Athlete Status', 'Personal Info'],
    ['gender', 'Gender', 'Personal Info'],
    ['mobileNumber', 'Mobile Number', 'Contact'],
    ['email', 'Email Address', 'Contact'],
    ['city', 'City', 'Location'],
    ['state', 'State', 'Location'],
    ['country', 'Country', 'Location'],
    ['fullAddress', 'Full Address', 'Location'],
    ['emergencyContact', 'Emergency Contact', 'Contact'],
  ];

  for (const [key, label, category, fmt] of scalarFields) {
    if (a[key] !== undefined) {
      pushScalarDiff(diffs, key, label, category, b[key], a[key], updatedAt, fmt);
    }
  }

  if (a.minorProtection && typeof a.minorProtection === 'object') {
    const bm = b.minorProtection || {};
    const am = a.minorProtection || {};
    pushScalarDiff(diffs, 'minorProtection.guardianName', 'Guardian Name', 'Minor Protection', bm.guardianName || '', am.guardianName || '', updatedAt);
    pushScalarDiff(diffs, 'minorProtection.guardianMobile', 'Guardian Mobile', 'Minor Protection', bm.guardianMobile || '', am.guardianMobile || '', updatedAt);
    pushScalarDiff(diffs, 'minorProtection.guardianRelation', 'Guardian Relation', 'Minor Protection', bm.guardianRelation || '', am.guardianRelation || '', updatedAt);
    pushScalarDiff(diffs, 'minorProtection.guardianConsentAccepted', 'Guardian Consent', 'Minor Protection', Boolean(bm.guardianConsentAccepted), Boolean(am.guardianConsentAccepted), updatedAt);
  }

  if (a.identityVerification && typeof a.identityVerification === 'object') {
    const bi = b.identityVerification || {};
    const ai = a.identityVerification || {};
    pushScalarDiff(diffs, 'identityVerification.verificationMethod', 'ID Verification Method', 'Identity Verification', bi.verificationMethod || 'AADHAAR', ai.verificationMethod || 'AADHAAR', updatedAt);
    pushScalarDiff(diffs, 'identityVerification.aadhaarMasked', 'Masked Aadhaar Reference', 'Identity Verification', bi.aadhaarMasked || '', ai.aadhaarMasked || '', updatedAt);
    pushScalarDiff(diffs, 'identityVerification.alternativeIdMasked', 'Alternative ID Reference', 'Identity Verification', `${bi.alternativeIdType || ''} ${bi.alternativeIdMasked || ''}`.trim(), `${ai.alternativeIdType || ''} ${ai.alternativeIdMasked || ''}`.trim(), updatedAt);
    if (
      String(ai.identityDocFileId || '') !== String(bi.identityDocFileId || '') ||
      (ai.identityDocName && ai.identityDocName !== bi.identityDocName)
    ) {
      diffs.push({
        field: 'identityVerification.identityDocName',
        label: 'Identity Document File',
        category: 'Identity Verification',
        before: bi.identityDocName || 'Previous File',
        after: ai.identityDocName || 'New File Uploaded',
        updatedAt,
      });
    }
  }

  if (Array.isArray(a.linkedAcademyIds)) {
    const bAc = (Array.isArray(b.linkedAcademyIds) ? b.linkedAcademyIds : []).map((x: any) => String(x));
    const aAc = a.linkedAcademyIds.map((x: any) => String(x));
    if (JSON.stringify(bAc) !== JSON.stringify(aAc)) {
      diffs.push({
        field: 'linkedAcademyIds',
        label: 'Linked Academies',
        category: 'Affiliations',
        before: `${bAc.length} academy(s)`,
        after: `${aAc.length} academy(s)`,
        updatedAt,
      });
    }
  }

  if (Array.isArray(params.afterSports)) {
    const bSports = Array.isArray(params.beforeSports) ? params.beforeSports : [];
    const aSports = params.afterSports;
    const summarizePlayerSport = (s: any) =>
      truncate(
        [
          s.playingRole ? `Role: ${s.playingRole}` : '',
          s.playingPosition ? `Pos: ${s.playingPosition}` : '',
          s.battingStyle ? `Bat: ${s.battingStyle}` : '',
          s.bowlingStyle ? `Bowl: ${s.bowlingStyle}` : '',
          s.preferredFoot ? `Foot: ${s.preferredFoot}` : '',
          s.jerseyNumber ? `#${s.jerseyNumber}` : '',
          s.experienceLevel || '',
        ]
          .filter(Boolean)
          .join(' · ') || 'Selected'
      );

    const beforeBySport = new Map<string, any>();
    for (const s of bSports) {
      beforeBySport.set(String(s.sportName || '').trim().toLowerCase(), s);
    }
    const afterKeys = new Set<string>();
    for (const s of aSports) {
      const k = String(s.sportName || '').trim().toLowerCase();
      afterKeys.add(k);
      const prev = beforeBySport.get(k);
      if (!prev) {
        diffs.push({
          field: `sports.${k}`,
          label: `Sport Added · ${s.sportName}`,
          category: 'Sports',
          before: '—',
          after: summarizePlayerSport(s),
          updatedAt,
        });
      } else if (summarizePlayerSport(prev) !== summarizePlayerSport(s)) {
        diffs.push({
          field: `sports.${k}`,
          label: `Sport Updated · ${s.sportName}`,
          category: 'Sports',
          before: summarizePlayerSport(prev),
          after: summarizePlayerSport(s),
          updatedAt,
        });
      }
    }
    for (const s of bSports) {
      const k = String(s.sportName || '').trim().toLowerCase();
      if (!afterKeys.has(k)) {
        diffs.push({
          field: `sports.removed.${k}`,
          label: `Sport Removed · ${s.sportName}`,
          category: 'Sports',
          before: summarizePlayerSport(s),
          after: 'Removed',
          updatedAt,
        });
      }
    }
  }

  if (Array.isArray(params.afterAchievements)) {
    const bAchs = Array.isArray(params.beforeAchievements) ? params.beforeAchievements : [];
    const aAchs = params.afterAchievements;
    const summarizeAch = (ach: any) =>
      truncate(`${ach.title} (${ach.level}, ${ach.sportName}, ${ach.year}${ach.proofFileName ? ` · Proof: ${ach.proofFileName}` : ''})`);

    const bMap = new Map<string, any>();
    for (const ba of bAchs) {
      const id = String(ba._id || ba.id || '');
      if (id) bMap.set(id, ba);
    }
    const kept = new Set<string>();
    for (const aa of aAchs) {
      const aid = String(aa._id || aa.id || '');
      const prev = aid ? bMap.get(aid) : null;
      if (!prev) {
        diffs.push({
          field: `achievements.added.${aid || aa.title}`,
          label: `Achievement Added · ${aa.title}`,
          category: 'Achievements',
          before: '—',
          after: summarizeAch(aa),
          updatedAt,
        });
      } else {
        kept.add(aid);
        const beforeStr = summarizeAch(prev);
        const afterStr = summarizeAch(aa);
        if (
          beforeStr !== afterStr ||
          String(prev.organizationOrTournament || '') !== String(aa.organizationOrTournament || '') ||
          String(prev.description || '') !== String(aa.description || '') ||
          String(prev.proofFileId || '') !== String(aa.proofFileId || '')
        ) {
          diffs.push({
            field: `achievements.updated.${aid}`,
            label: `Achievement Updated · ${aa.title}`,
            category: 'Achievements',
            before: beforeStr,
            after: afterStr,
            updatedAt,
          });
        }
      }
    }
    for (const ba of bAchs) {
      const bid = String(ba._id || ba.id || '');
      if (bid && !kept.has(bid)) {
        diffs.push({
          field: `achievements.removed.${bid}`,
          label: `Achievement Removed · ${ba.title}`,
          category: 'Achievements',
          before: summarizeAch(ba),
          after: 'Removed',
          updatedAt,
        });
      }
    }
  }

  return diffs;
}

export function computeTournamentOrganiserDiffs(
  beforeTournament: Record<string, any>,
  afterTournament: Record<string, any>,
  updatedAt: string = new Date().toISOString()
): FieldChangeDiff[] {
  const diffs: FieldChangeDiff[] = [];
  const b = beforeTournament || {};
  const a = afterTournament || {};

  const scalarFields: Array<[string, string, string, ((v: unknown) => string)?]> = [
    ['name', 'Tournament Name', 'Basic Info'],
    ['sportType', 'Sport', 'Basic Info'],
    ['format', 'Tournament Format', 'Basic Info'],
    ['location', 'Ground / Location', 'Venue & Schedule'],
    ['googleMapsUrl', 'Google Maps Link', 'Venue & Schedule'],
    ['startDate', 'Start Date', 'Venue & Schedule', formatDateValue],
    ['endDate', 'End Date', 'Venue & Schedule', formatDateValue],
    ['organizerName', 'Organiser Name', 'Organiser Info'],
    ['season', 'Season', 'Basic Info'],
    ['groupCount', 'Group Count', 'Basic Info'],
    ['qualificationRules', 'Qualification Rules', 'Rules'],
    ['registrationOpen', 'Registration Open', 'Registration'],
    ['paymentMode', 'Team Payment Mode', 'Registration & Fee'],
    ['registrationFee', 'Team Entry Fee', 'Registration & Fee', formatCurrencyValue],
    ['securityDepositAmount', 'Security Deposit', 'Registration & Fee', formatCurrencyValue],
    ['refundPolicy', 'Refund Policy', 'Registration & Fee'],
    ['paymentInstructions', 'Payment Instructions', 'Registration & Fee'],
    ['prizeMoney', 'Prize Money Summary', 'Prizes'],
    ['description', 'Description', 'Basic Info'],
    ['rules', 'Tournament Rules', 'Rules'],
    ['logoUrl', 'Tournament Logo', 'Media'],
    ['applicantPhone', 'Organiser Phone', 'Organiser Verification'],
    ['aadhaarInputMode', 'Aadhaar Input Mode', 'Organiser Verification'],
    ['aadhaarDriveLink', 'Aadhaar Drive Link', 'Organiser Verification'],
    ['creationFeePaymentRef', 'Creation Fee Payment Ref', 'Organiser Verification'],
    ['creationFeeProofLink', 'Creation Fee Proof Link', 'Organiser Verification'],
  ];

  for (const [key, label, category, fmt] of scalarFields) {
    if (a[key] !== undefined) {
      pushScalarDiff(diffs, key, label, category, b[key], a[key], updatedAt, fmt);
    }
  }

  const bAadhaarFile = b.aadhaarDocMeta?.fileName || (b.aadhaarDocFileId ? String(b.aadhaarDocFileId) : '');
  const aAadhaarFile = a.aadhaarDocMeta?.fileName || (a.aadhaarDocFileId ? String(a.aadhaarDocFileId) : '');
  if (
    String(b.aadhaarDocFileId || '') !== String(a.aadhaarDocFileId || '') ||
    bAadhaarFile !== aAadhaarFile
  ) {
    pushScalarDiff(diffs, 'aadhaarDocMeta', 'Aadhaar Document', 'Organiser Verification', bAadhaarFile || '—', aAadhaarFile || '—', updatedAt);
  }

  const bProofFile = b.creationFeeProofMeta?.fileName || (b.creationFeeProofFileId ? String(b.creationFeeProofFileId) : '');
  const aProofFile = a.creationFeeProofMeta?.fileName || (a.creationFeeProofFileId ? String(a.creationFeeProofFileId) : '');
  if (
    String(b.creationFeeProofFileId || '') !== String(a.creationFeeProofFileId || '') ||
    bProofFile !== aProofFile
  ) {
    pushScalarDiff(diffs, 'creationFeeProofMeta', 'Creation Fee Proof File', 'Organiser Verification', bProofFile || '—', aProofFile || '—', updatedAt);
  }

  if (a.prizes && typeof a.prizes === 'object') {
    const bp = b.prizes || {};
    const ap = a.prizes || {};
    const formatTier = (t: any) => (t ? [t.amount, t.label].filter(Boolean).join(' · ') || '—' : '—');
    pushScalarDiff(diffs, 'prizes.first', '1st Prize', 'Prizes', formatTier(bp.first), formatTier(ap.first), updatedAt);
    pushScalarDiff(diffs, 'prizes.second', '2nd Prize', 'Prizes', formatTier(bp.second), formatTier(ap.second), updatedAt);
    pushScalarDiff(diffs, 'prizes.third', '3rd Prize', 'Prizes', formatTier(bp.third), formatTier(ap.third), updatedAt);
  }

  if (Array.isArray(a.galleryImages)) {
    const bImgs = Array.isArray(b.galleryImages) ? b.galleryImages : [];
    const aImgs = a.galleryImages;
    if (JSON.stringify(bImgs) !== JSON.stringify(aImgs)) {
      pushScalarDiff(
        diffs,
        'galleryImages',
        'Tournament Photos',
        'Media',
        `${bImgs.length} photo(s)`,
        `${aImgs.length} photo(s)`,
        updatedAt
      );
    }
  }

  return diffs;
}

function formatRosterPlayer(p: any): string {
  if (!p || !p.name) return '—';
  const parts = [
    p.role || '',
    p.jerseyNumber !== null && p.jerseyNumber !== undefined ? `#${p.jerseyNumber}` : '',
    p.dateOfBirth ? `DOB ${p.dateOfBirth}` : '',
    p.isMinor ? 'Minor' : '',
    p.guardianName ? `Guardian: ${p.guardianName}` : '',
  ].filter(Boolean);
  return truncate(`${p.name}${parts.length ? ` (${parts.join(', ')})` : ''}`);
}

export function computeTeamRegistrationDiffs(
  beforeReg: Record<string, any>,
  afterReg: Record<string, any>,
  updatedAt: string = new Date().toISOString()
): FieldChangeDiff[] {
  const diffs: FieldChangeDiff[] = [];
  const b = beforeReg || {};
  const a = afterReg || {};

  const scalarFields: Array<[string, string, string]> = [
    ['teamName', 'Team Name', 'Team Info'],
    ['teamShortName', 'Short Code', 'Team Info'],
    ['teamLogoUrl', 'Team Logo', 'Team Info'],
    ['city', 'City / Ground', 'Team Info'],
    ['captainName', 'Captain Name', 'Captain'],
    ['captainPhone', 'Captain Phone', 'Captain'],
    ['verificationNotes', 'Verification Notes', 'Documents'],
  ];

  for (const [key, label, category] of scalarFields) {
    if (a[key] !== undefined) {
      pushScalarDiff(diffs, key, label, category, b[key], a[key], updatedAt);
    }
  }

  const bDoc = b.verificationDocMeta?.fileName || b.verificationDocUrl || '';
  const aDoc = a.verificationDocMeta?.fileName || a.verificationDocUrl || '';
  if (
    String(b.verificationDocId || '') !== String(a.verificationDocId || '') ||
    bDoc !== aDoc
  ) {
    pushScalarDiff(diffs, 'verificationDoc', 'Team Verification Document', 'Documents', bDoc || '—', aDoc || '—', updatedAt);
  }

  if (Array.isArray(a.roster)) {
    const bRoster = Array.isArray(b.roster) ? b.roster : [];
    const aRoster = a.roster;
    const beforeMap = new Map<string, any>();
    for (const p of bRoster) {
      const k = String(p?.name || '').trim().toLowerCase();
      if (k && !beforeMap.has(k)) beforeMap.set(k, p);
    }
    const matchedNames = new Set<string>();

    for (const p of aRoster) {
      const k = String(p?.name || '').trim().toLowerCase();
      const prev = beforeMap.get(k);
      if (!prev) {
        diffs.push({
          field: `roster.added.${k}`,
          label: `Player Added · ${p.name}`,
          category: 'Roster',
          before: 'Not in squad',
          after: formatRosterPlayer(p),
          updatedAt,
        });
      } else {
        matchedNames.add(k);
        const playerFieldChanges: string[] = [];
        if ((prev.role || '') !== (p.role || '')) {
          playerFieldChanges.push(`Role: ${prev.role || '—'} → ${p.role || '—'}`);
        }
        if ((prev.jerseyNumber ?? null) !== (p.jerseyNumber ?? null)) {
          playerFieldChanges.push(`Jersey: #${prev.jerseyNumber ?? '—'} → #${p.jerseyNumber ?? '—'}`);
        }
        if ((prev.dateOfBirth || '') !== (p.dateOfBirth || '')) {
          playerFieldChanges.push(`DOB: ${prev.dateOfBirth || '—'} → ${p.dateOfBirth || '—'}`);
        }
        if (Boolean(prev.isMinor) !== Boolean(p.isMinor)) {
          playerFieldChanges.push(`Minor: ${prev.isMinor ? 'Yes' : 'No'} → ${p.isMinor ? 'Yes' : 'No'}`);
        }
        if ((prev.guardianName || '') !== (p.guardianName || '') || (prev.guardianPhone || '') !== (p.guardianPhone || '')) {
          playerFieldChanges.push(
            `Guardian: ${prev.guardianName || '—'} (${prev.guardianPhone || '—'}) → ${p.guardianName || '—'} (${p.guardianPhone || '—'})`
          );
        }
        if ((prev.avatarUrl || '') !== (p.avatarUrl || '')) {
          playerFieldChanges.push('Photo updated');
        }
        if (playerFieldChanges.length > 0) {
          diffs.push({
            field: `roster.updated.${k}`,
            label: `Player Updated · ${p.name}`,
            category: 'Roster',
            before: formatRosterPlayer(prev),
            after: truncate(playerFieldChanges.join(' · ')),
            updatedAt,
          });
        }
      }
    }

    for (const p of bRoster) {
      const k = String(p?.name || '').trim().toLowerCase();
      if (k && !matchedNames.has(k)) {
        diffs.push({
          field: `roster.removed.${k}`,
          label: `Player Removed · ${p.name}`,
          category: 'Roster',
          before: formatRosterPlayer(p),
          after: 'Removed from squad',
          updatedAt,
        });
      }
    }
  }

  return diffs;
}

export function computeTeamEntityDiffs(
  beforeTeam: Record<string, any>,
  afterTeam: Record<string, any>,
  updatedAt: string = new Date().toISOString()
): FieldChangeDiff[] {
  const diffs: FieldChangeDiff[] = [];
  const b = beforeTeam || {};
  const a = afterTeam || {};
  const scalarFields: Array<[string, string, string]> = [
    ['name', 'Team Name', 'Team Info'],
    ['shortName', 'Short Code', 'Team Info'],
    ['logoUrl', 'Team Logo', 'Media'],
    ['sportType', 'Sport', 'Team Info'],
    ['city', 'City / Ground', 'Team Info'],
    ['captainName', 'Captain Name', 'Captain'],
    ['bio', 'Team Bio', 'Team Info'],
    ['tournamentId', 'Linked Tournament', 'Tournament'],
  ];
  for (const [key, label, category] of scalarFields) {
    if (a[key] !== undefined) {
      pushScalarDiff(diffs, key, label, category, b[key], a[key], updatedAt);
    }
  }
  return diffs;
}
