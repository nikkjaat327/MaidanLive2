import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowDownUp,
  Camera,
  Check,
  ChevronDown,
  Film,
  FolderOpen,
  Image as ImageIcon,
  ImagePlus,
  Loader2,
  Play,
  Search,
  Settings,
  ShieldAlert,
  Upload,
  X,
} from 'lucide-react';
import {
  checkGalleryPermission,
  fetchGalleryAlbums,
  fetchGalleryItems,
  fetchGalleryThumbnail,
  formatBytesCompact,
  formatMediaDurationMs,
  getCachedGalleryThumb,
  isNativeAndroidGalleryAvailable,
  isNativeIOSPlatform,
  launchSystemPhotoPicker,
  requestGalleryPermission,
  resolveGalleryItemToFile,
  type GalleryAlbum,
  type GalleryMediaItem,
  type GalleryMediaMode,
  type GalleryPermissionStatus,
  type GallerySortBy,
} from '../../services/native/mediaLibraryService.ts';
import { openAppSettings } from '../../services/native/permissionService.ts';
import { pickNativeImageAsFile } from '../../services/native/cameraMediaService.ts';
import {
  addFilesToRecentGallery,
  listRecentGalleryMedia,
  recentGalleryItemToFile,
  type RecentGalleryItem,
} from '../../utils/recentGalleryStorage.ts';

export interface InAppGalleryPickerModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (files: File[]) => void;
  mode?: GalleryMediaMode;
  multiple?: boolean;
  maxSelection?: number;
  maxFileSizeMb?: number;
  maxVideoDurationSec?: number;
  title?: string;
  subtitle?: string;
  allowCamera?: boolean;
  acceptOverride?: string;
  allowDocumentBrowse?: boolean;
  isDarkArena?: boolean;
}

const SORT_OPTIONS: { value: GallerySortBy; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'largest', label: 'Largest' },
  { value: 'name', label: 'Name (A–Z)' },
];

const PAGE_SIZE = 60;

interface ThumbnailTileProps {
  item: GalleryMediaItem;
  selectedIndex: number; // -1 if not selected
  multiple: boolean;
  oversized: boolean;
  onToggle: (item: GalleryMediaItem) => void;
}

const GalleryThumbnailTile = React.memo(function GalleryThumbnailTile({
  item,
  selectedIndex,
  multiple,
  oversized,
  onToggle,
}: ThumbnailTileProps) {
  const tileRef = useRef<HTMLButtonElement | null>(null);
  const [thumb, setThumb] = useState<string>(
    () =>
      item.thumbnailDataUrl ||
      (item.source === 'native' ? getCachedGalleryThumb(item.id, item.mediaType, 240) || '' : '')
  );

  useEffect(() => {
    if (thumb || item.source !== 'native') return;
    const node = tileRef.current;
    if (!node) return;
    let cancelled = false;

    const load = () => {
      void fetchGalleryThumbnail(item.id, item.mediaType, 240).then((dataUrl) => {
        if (!cancelled && dataUrl) setThumb(dataUrl);
      });
    };

    if (typeof IntersectionObserver === 'undefined') {
      load();
      return () => {
        cancelled = true;
      };
    }

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          obs.disconnect();
          load();
        }
      },
      { rootMargin: '220px' }
    );
    obs.observe(node);

    return () => {
      cancelled = true;
      obs.disconnect();
    };
  }, [item.id, item.mediaType, item.source, thumb]);

  const isSelected = selectedIndex >= 0;
  const durationLabel = item.mediaType === 'video' ? formatMediaDurationMs(item.durationMs) : '';

  return (
    <button
      ref={tileRef}
      type="button"
      onClick={() => onToggle(item)}
      aria-pressed={isSelected}
      aria-label={`${item.mediaType === 'video' ? 'Video' : 'Photo'} ${item.name}${
        isSelected ? `, selected ${selectedIndex + 1}` : ''
      }`}
      className={`relative aspect-square overflow-hidden bg-[#131A26] group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] ${
        isSelected ? 'ring-2 ring-inset ring-[#FF6B00]' : ''
      }`}
    >
      {thumb ? (
        <img
          src={thumb}
          alt=""
          loading="lazy"
          decoding="async"
          className={`w-full h-full object-cover transition-transform duration-150 ${
            isSelected ? 'scale-[0.92] brightness-90' : 'group-active:scale-95'
          } ${oversized ? 'opacity-45 grayscale' : ''}`}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-slate-500">
          {item.mediaType === 'video' ? (
            <Film className="w-5 h-5" />
          ) : (
            <ImageIcon className="w-5 h-5" />
          )}
        </div>
      )}

      {/* Subtle gradient bottom scrim for legibility of duration/size */}
      {(item.mediaType === 'video' || oversized) && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
      )}

      {/* Selection badge */}
      <span
        className={`absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-extrabold tabular-nums transition-transform duration-150 ${
          isSelected
            ? 'bg-[#FF6B00] text-white border border-white shadow-md scale-100'
            : 'bg-black/45 border-[1.5px] border-white/80 text-transparent scale-95'
        }`}
      >
        {isSelected ? (multiple ? selectedIndex + 1 : <Check className="w-3.5 h-3.5 stroke-[3]" />) : null}
      </span>

      {/* Oversized indicator */}
      {oversized && (
        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-red-600/90 text-white text-[9px] font-bold inline-flex items-center gap-0.5">
          <AlertTriangle className="w-2.5 h-2.5" />
          <span>Large</span>
        </span>
      )}

      {/* Video duration badge */}
      {item.mediaType === 'video' && (
        <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] font-bold tabular-nums inline-flex items-center gap-1">
          <Play className="w-2.5 h-2.5 fill-white" />
          <span>{durationLabel || 'VIDEO'}</span>
        </span>
      )}
    </button>
  );
});

function recentItemToGalleryItem(r: RecentGalleryItem): GalleryMediaItem {
  return {
    id: r.id,
    uri: r.id,
    name: r.fileName,
    mimeType: r.fileType || (r.mediaType === 'video' ? 'video/mp4' : 'image/jpeg'),
    mediaType: r.mediaType,
    width: 0,
    height: 0,
    durationMs: r.durationSeconds ? Math.round(r.durationSeconds * 1000) : 0,
    sizeBytes: r.sizeBytes || r.blob?.size || 0,
    dateAddedMs: r.addedAt || Date.now(),
    albumId: r.albumName ? `folder:${r.albumName}` : '__all__',
    albumName: r.albumName || 'Recents',
    source: 'web',
    thumbnailDataUrl: r.thumbnailDataUrl || '',
    webFile: recentGalleryItemToFile(r),
  };
}

export function InAppGalleryPickerModal({
  open,
  onClose,
  onConfirm,
  mode = 'both',
  multiple = false,
  maxSelection = 10,
  maxFileSizeMb,
  maxVideoDurationSec,
  title,
  subtitle,
  allowCamera = true,
  acceptOverride,
  allowDocumentBrowse = false,
}: InAppGalleryPickerModalProps) {
  const isNativeAndroid = isNativeAndroidGalleryAvailable();
  const isIOS = isNativeIOSPlatform();
  const effectiveMax = multiple ? Math.max(1, maxSelection) : 1;

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const docInputRef = useRef<HTMLInputElement | null>(null);
  const gridScrollRef = useRef<HTMLDivElement | null>(null);
  const albumDropdownRef = useRef<HTMLDivElement | null>(null);
  const sortDropdownRef = useRef<HTMLDivElement | null>(null);

  const [permissionStatus, setPermissionStatus] = useState<GalleryPermissionStatus>(
    isNativeAndroid ? 'prompt' : 'full'
  );
  const [albums, setAlbums] = useState<GalleryAlbum[]>([]);
  const [activeAlbumId, setActiveAlbumId] = useState<string>('__all__');
  const [albumMenuOpen, setAlbumMenuOpen] = useState(false);

  const [typeFilter, setTypeFilter] = useState<GalleryMediaMode>(mode);
  const [sortBy, setSortBy] = useState<GallerySortBy>('newest');
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [items, setItems] = useState<GalleryMediaItem[]>([]);
  const [webAllItems, setWebAllItems] = useState<GalleryMediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [totalItems, setTotalItems] = useState(0);
  const [dragOver, setDragOver] = useState(false);

  const [selectedMap, setSelectedMap] = useState<Map<string, GalleryMediaItem>>(() => new Map());
  const [selectedOrder, setSelectedOrder] = useState<string[]>([]);
  const [selectedThumbMap, setSelectedThumbMap] = useState<Record<string, string>>({});

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resolving, setResolving] = useState(false);

  // Sync mode filter when opened
  useEffect(() => {
    if (!open) return;
    setTypeFilter(mode);
    setActiveAlbumId('__all__');
    setSearchQuery('');
    setDebouncedSearch('');
    setSearchOpen(false);
    setAlbumMenuOpen(false);
    setSortMenuOpen(false);
    setErrorMsg(null);
    setSelectedMap(new Map());
    setSelectedOrder([]);
    setSelectedThumbMap({});
  }, [open, mode]);

  // Debounce search query
  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(searchQuery.trim()), 200);
    return () => window.clearTimeout(t);
  }, [searchQuery]);

  // Close dropdown menus on outside click
  useEffect(() => {
    if (!albumMenuOpen && !sortMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (albumMenuOpen && albumDropdownRef.current && !albumDropdownRef.current.contains(e.target as Node)) {
        setAlbumMenuOpen(false);
      }
      if (sortMenuOpen && sortDropdownRef.current && !sortDropdownRef.current.contains(e.target as Node)) {
        setSortMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [albumMenuOpen, sortMenuOpen]);

  // Escape key closes modal
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (albumMenuOpen) setAlbumMenuOpen(false);
        else if (sortMenuOpen) setSortMenuOpen(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, albumMenuOpen, sortMenuOpen, onClose]);

  const loadWebItems = useCallback(async () => {
    setLoading(true);
    try {
      const recent = await listRecentGalleryMedia();
      const mapped = recent.map(recentItemToGalleryItem);
      setWebAllItems(mapped);

      const folderCounts = new Map<string, { name: string; count: number; cover: GalleryMediaItem }>();
      let photoCount = 0;
      let videoCount = 0;
      for (const it of mapped) {
        if (mode === 'image' && it.mediaType !== 'image') continue;
        if (mode === 'video' && it.mediaType !== 'video') continue;
        if (it.mediaType === 'image') photoCount += 1;
        else videoCount += 1;
        if (it.albumName && it.albumName !== 'Recents') {
          const prev = folderCounts.get(it.albumName);
          if (!prev) {
            folderCounts.set(it.albumName, { name: it.albumName, count: 1, cover: it });
          } else {
            prev.count += 1;
          }
        }
      }

      const webAlbums: GalleryAlbum[] = [
        {
          id: '__all__',
          name: 'Recents',
          count: photoCount + videoCount,
          coverId: mapped[0]?.id || '',
          coverMediaType: mapped[0]?.mediaType || 'image',
          coverMimeType: mapped[0]?.mimeType || '',
          bucketType: 'virtual',
          coverDataUrl: mapped[0]?.thumbnailDataUrl,
        },
      ];
      if (mode === 'both' && photoCount > 0) {
        webAlbums.push({
          id: '__photos__',
          name: 'All Photos',
          count: photoCount,
          coverId: '',
          coverMediaType: 'image',
          coverMimeType: 'image/jpeg',
          bucketType: 'virtual',
        });
      }
      if (mode === 'both' && videoCount > 0) {
        webAlbums.push({
          id: '__videos__',
          name: 'All Videos',
          count: videoCount,
          coverId: '',
          coverMediaType: 'video',
          coverMimeType: 'video/mp4',
          bucketType: 'virtual',
        });
      }
      for (const [folderName, meta] of folderCounts.entries()) {
        webAlbums.push({
          id: `folder:${folderName}`,
          name: folderName,
          count: meta.count,
          coverId: meta.cover.id,
          coverMediaType: meta.cover.mediaType,
          coverMimeType: meta.cover.mimeType,
          bucketType: 'imported',
          coverDataUrl: meta.cover.thumbnailDataUrl,
        });
      }
      setAlbums(webAlbums);
    } finally {
      setLoading(false);
    }
  }, [mode]);

  const loadNativeAlbumsAndCheckPerm = useCallback(
    async (requestIfPrompt: boolean) => {
      setLoading(true);
      setErrorMsg(null);
      try {
        let perm = await checkGalleryPermission(mode);
        if (requestIfPrompt && !perm.canBrowse && (perm.status === 'prompt' || perm.status === 'prompt-with-rationale')) {
          perm = await requestGalleryPermission(mode);
        }
        setPermissionStatus(perm.status);
        if (!perm.canBrowse) {
          setAlbums([]);
          setItems([]);
          setTotalItems(0);
          setHasMore(false);
          return;
        }
        const albumRes = await fetchGalleryAlbums(mode);
        setPermissionStatus(albumRes.permissionStatus);
        setAlbums(albumRes.albums || []);

        // Preload top few album covers lazily
        const topCovers = (albumRes.albums || []).slice(0, 12);
        void Promise.all(
          topCovers.map(async (alb) => {
            if (!alb.coverId || alb.coverId === '0') return;
            const url = await fetchGalleryThumbnail(alb.coverId, alb.coverMediaType, 120);
            if (url) {
              setAlbums((prev) =>
                prev.map((a) => (a.id === alb.id ? { ...a, coverDataUrl: url } : a))
              );
            }
          })
        );
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to read device gallery.');
      } finally {
        setLoading(false);
      }
    },
    [mode]
  );

  useEffect(() => {
    if (!open) return;
    if (isNativeAndroid) {
      void loadNativeAlbumsAndCheckPerm(true);
    } else {
      void loadWebItems();
    }
  }, [open, isNativeAndroid, loadNativeAlbumsAndCheckPerm, loadWebItems]);

  const effectiveMediaType: GalleryMediaMode = useMemo(() => {
    if (mode === 'image') return 'image';
    if (mode === 'video') return 'video';
    if (activeAlbumId === '__photos__') return 'image';
    if (activeAlbumId === '__videos__') return 'video';
    return typeFilter;
  }, [mode, activeAlbumId, typeFilter]);

  const loadNativePage = useCallback(
    async (offset: number, replace: boolean) => {
      if (permissionStatus !== 'full' && permissionStatus !== 'limited') return;
      if (replace) setLoading(true);
      else setLoadingMore(true);
      try {
        const res = await fetchGalleryItems({
          albumId: activeAlbumId,
          mediaType: effectiveMediaType,
          sortBy,
          search: debouncedSearch,
          limit: PAGE_SIZE,
          offset,
        });
        setItems((prev) => (replace ? res.items : [...prev, ...res.items]));
        setTotalItems(res.total);
        setHasMore(res.hasMore);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load gallery items.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [permissionStatus, activeAlbumId, effectiveMediaType, sortBy, debouncedSearch]
  );

  useEffect(() => {
    if (!open || !isNativeAndroid) return;
    if (permissionStatus !== 'full' && permissionStatus !== 'limited') return;
    void loadNativePage(0, true);
    gridScrollRef.current?.scrollTo({ top: 0 });
  }, [open, isNativeAndroid, permissionStatus, activeAlbumId, effectiveMediaType, sortBy, debouncedSearch, loadNativePage]);

  // Filtered web items
  const displayedItems = useMemo(() => {
    if (isNativeAndroid) return items;
    const q = debouncedSearch.toLowerCase();
    let list = webAllItems.filter((it) => {
      if (mode === 'image' && it.mediaType !== 'image') return false;
      if (mode === 'video' && it.mediaType !== 'video') return false;
      if (effectiveMediaType === 'image' && it.mediaType !== 'image') return false;
      if (effectiveMediaType === 'video' && it.mediaType !== 'video') return false;
      if (activeAlbumId.startsWith('folder:')) {
        const target = activeAlbumId.slice('folder:'.length);
        if (it.albumName !== target) return false;
      }
      if (q && !it.name.toLowerCase().includes(q)) return false;
      return true;
    });

    list = [...list].sort((a, b) => {
      if (sortBy === 'oldest') return a.dateAddedMs - b.dateAddedMs;
      if (sortBy === 'largest') return b.sizeBytes - a.sizeBytes;
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      return b.dateAddedMs - a.dateAddedMs;
    });
    return list;
  }, [isNativeAndroid, items, webAllItems, mode, effectiveMediaType, activeAlbumId, debouncedSearch, sortBy]);

  const activeAlbum = useMemo(
    () => albums.find((a) => a.id === activeAlbumId) || { id: '__all__', name: 'Recents', count: isNativeAndroid ? totalItems : displayedItems.length },
    [albums, activeAlbumId, isNativeAndroid, totalItems, displayedItems.length]
  );

  const isOversized = useCallback(
    (item: GalleryMediaItem) =>
      Boolean(maxFileSizeMb && item.sizeBytes > maxFileSizeMb * 1024 * 1024),
    [maxFileSizeMb]
  );

  const toggleSelectItem = useCallback(
    (item: GalleryMediaItem) => {
      setErrorMsg(null);
      if (isOversized(item)) {
        setErrorMsg(`"${item.name}" is larger than ${maxFileSizeMb} MB limit.`);
        return;
      }

      const key = `${item.source}:${item.id}`;
      setSelectedOrder((prevOrder) => {
        const exists = prevOrder.includes(key);
        if (exists) {
          setSelectedMap((prevMap) => {
            const next = new Map(prevMap);
            next.delete(key);
            return next;
          });
          return prevOrder.filter((k) => k !== key);
        }

        if (!multiple) {
          setSelectedMap(new Map([[key, item]]));
          const thumb =
            item.thumbnailDataUrl ||
            (item.source === 'native' ? getCachedGalleryThumb(item.id, item.mediaType, 240) : '');
          if (thumb) {
            setSelectedThumbMap((prev) => ({ ...prev, [key]: thumb }));
          } else if (item.source === 'native') {
            void fetchGalleryThumbnail(item.id, item.mediaType, 120).then((url) => {
              if (url) setSelectedThumbMap((prev) => ({ ...prev, [key]: url }));
            });
          }
          return [key];
        }

        if (prevOrder.length >= effectiveMax) {
          setErrorMsg(`You can select up to ${effectiveMax} item${effectiveMax > 1 ? 's' : ''}.`);
          return prevOrder;
        }

        setSelectedMap((prevMap) => {
          const next = new Map(prevMap);
          next.set(key, item);
          return next;
        });
        const thumb =
          item.thumbnailDataUrl ||
          (item.source === 'native' ? getCachedGalleryThumb(item.id, item.mediaType, 240) : '');
        if (thumb) {
          setSelectedThumbMap((prev) => ({ ...prev, [key]: thumb }));
        } else if (item.source === 'native') {
          void fetchGalleryThumbnail(item.id, item.mediaType, 120).then((url) => {
            if (url) setSelectedThumbMap((prev) => ({ ...prev, [key]: url }));
          });
        }
        return [...prevOrder, key];
      });
    },
    [effectiveMax, isOversized, maxFileSizeMb, multiple]
  );

  const removeSelectedByKey = useCallback((key: string) => {
    setSelectedOrder((prev) => prev.filter((k) => k !== key));
    setSelectedMap((prev) => {
      const next = new Map(prev);
      next.delete(key);
      return next;
    });
  }, []);

  const handleImportWebFiles = useCallback(
    async (rawFiles: File[], albumNameOverride?: string) => {
      if (!rawFiles.length) return;
      setErrorMsg(null);
      const valid = rawFiles.filter((f) => {
        const isImg = f.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif|avif)$/i.test(f.name);
        const isVid = f.type.startsWith('video/') || /\.(mp4|m4v|mov|webm|3gp|mkv|avi)$/i.test(f.name);
        if (mode === 'image') return isImg;
        if (mode === 'video') return isVid;
        return isImg || isVid;
      });
      if (!valid.length) {
        setErrorMsg(
          mode === 'video'
            ? 'Please choose supported video files (MP4, MOV, WebM, 3GP, MKV).'
            : mode === 'image'
              ? 'Please choose supported image files (JPG, PNG, WebP, HEIC).'
              : 'Please choose supported photo or video files.'
        );
        return;
      }

      // Check direct file size error for immediate clarity when single-file imported
      const oversized = maxFileSizeMb
        ? valid.filter((f) => f.size > maxFileSizeMb * 1024 * 1024)
        : [];
      const usable = maxFileSizeMb
        ? valid.filter((f) => f.size <= maxFileSizeMb * 1024 * 1024)
        : valid;
      if (!usable.length && oversized.length > 0) {
        setErrorMsg(`Selected file exceeds the ${maxFileSizeMb} MB limit.`);
        return;
      }

      setLoading(true);
      try {
        const updated = await addFilesToRecentGallery(usable, {
          albumName: albumNameOverride,
        });
        const mapped = updated.map(recentItemToGalleryItem);
        setWebAllItems(mapped);
        await loadWebItems();

        // Auto-select newly added files (up to remaining slots) so users can tap Continue right away
        const remainingSlots = Math.max(0, effectiveMax - selectedOrder.length);
        const toAutoSelect = (multiple ? usable : usable.slice(0, 1)).slice(0, multiple ? remainingSlots : 1);
        for (const f of toAutoSelect) {
          const matched = mapped.find((m) => m.name === f.name && m.sizeBytes === f.size);
          if (matched) {
            const key = `${matched.source}:${matched.id}`;
            setSelectedMap((prev) => {
              const next = multiple ? new Map(prev) : new Map();
              next.set(key, matched);
              return next;
            });
            setSelectedOrder((prev) => {
              if (!multiple) return [key];
              if (prev.includes(key) || prev.length >= effectiveMax) return prev;
              return [...prev, key];
            });
            if (matched.thumbnailDataUrl) {
              setSelectedThumbMap((prev) => ({ ...prev, [key]: matched.thumbnailDataUrl || '' }));
            }
          }
        }
        if (oversized.length > 0) {
          setErrorMsg(`${oversized.length} file(s) skipped (larger than ${maxFileSizeMb} MB).`);
        }
      } finally {
        setLoading(false);
      }
    },
    [effectiveMax, loadWebItems, maxFileSizeMb, mode, multiple, selectedOrder.length]
  );

  const handleCameraCapture = useCallback(async () => {
    setErrorMsg(null);
    if (isNativeAndroid || isIOS) {
      try {
        const captured = await pickNativeImageAsFile({
          source: 'CAMERA',
          quality: 88,
          fileNamePrefix: 'maidanlive',
        });
        if (captured) {
          onConfirm([captured]);
          onClose();
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to open camera.');
      }
      return;
    }
    fileInputRef.current?.click();
  }, [isNativeAndroid, isIOS, onConfirm, onClose]);

  const handleSystemPickerFallback = useCallback(async () => {
    setErrorMsg(null);
    setResolving(true);
    try {
      const res = await launchSystemPhotoPicker({
        mediaType: mode,
        multiple,
        maxSelection: effectiveMax,
      });
      if (!res.cancelled && res.files.length > 0) {
        onConfirm(res.files);
        onClose();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to open system picker.');
    } finally {
      setResolving(false);
    }
  }, [mode, multiple, effectiveMax, onConfirm, onClose]);

  const handleGrantOrManagePermission = useCallback(async () => {
    setErrorMsg(null);
    const perm = await requestGalleryPermission(mode);
    setPermissionStatus(perm.status);
    if (perm.canBrowse) {
      await loadNativeAlbumsAndCheckPerm(false);
    }
  }, [mode, loadNativeAlbumsAndCheckPerm]);

  const handleContinue = useCallback(async () => {
    if (selectedOrder.length === 0 || resolving) return;
    setResolving(true);
    setErrorMsg(null);
    try {
      const files: File[] = [];
      for (const key of selectedOrder) {
        const item = selectedMap.get(key);
        if (!item) continue;
        const file = await resolveGalleryItemToFile(item);
        files.push(file);
      }
      if (files.length === 0) {
        setErrorMsg('Please select at least one photo or video.');
        return;
      }
      onConfirm(files);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load selected media.');
    } finally {
      setResolving(false);
    }
  }, [selectedOrder, selectedMap, resolving, onConfirm, onClose]);

  const handleGridScroll = useCallback(() => {
    if (!isNativeAndroid || !hasMore || loadingMore || loading) return;
    const el = gridScrollRef.current;
    if (!el) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 420) {
      void loadNativePage(items.length, false);
    }
  }, [isNativeAndroid, hasMore, loadingMore, loading, loadNativePage, items.length]);

  const acceptString =
    acceptOverride ||
    (mode === 'image'
      ? 'image/*,image/jpeg,image/png,image/webp,image/heic,image/heif'
      : mode === 'video'
        ? 'video/*,video/mp4,video/webm,video/quicktime,.mp4,.m4v,.mov,.webm,.3gp,.mkv'
        : 'image/*,video/*,image/jpeg,image/png,image/webp,image/heic,video/mp4,video/webm,video/quicktime,.mp4,.m4v,.mov,.webm,.3gp,.mkv');

  const computedTitle =
    title ||
    (mode === 'video'
      ? 'Select Video'
      : mode === 'image'
        ? multiple
          ? 'Select Photos'
          : 'Select Photo'
        : 'Select Media');

  const helperHint = useMemo(() => {
    const parts: string[] = [];
    if (multiple) parts.push(`Up to ${effectiveMax}`);
    if (maxVideoDurationSec && mode !== 'image') parts.push(`≤ ${maxVideoDurationSec}s video`);
    if (maxFileSizeMb) parts.push(`Max ${maxFileSizeMb} MB`);
    return subtitle || parts.join(' · ');
  }, [subtitle, multiple, effectiveMax, maxVideoDurationSec, maxFileSizeMb, mode]);

  if (!open || typeof document === 'undefined') return null;

  const needsPermission = isNativeAndroid && permissionStatus !== 'full' && permissionStatus !== 'limited';

  return createPortal(
    <div
      className="fixed inset-0 z-[140] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={computedTitle}
      onDragOver={(e) => {
        if (isNativeAndroid) return;
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragOver(false);
      }}
      onDrop={(e) => {
        if (isNativeAndroid) return;
        e.preventDefault();
        setDragOver(false);
        const files = Array.from(e.dataTransfer.files || []);
        if (files.length > 0) void handleImportWebFiles(files);
      }}
    >
      {/* Hidden browser inputs for Web/PWA & document fallback */}
      <input
        ref={fileInputRef}
        type="file"
        multiple={multiple}
        accept={acceptString}
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          e.currentTarget.value = '';
          if (files.length > 0) {
            if (allowDocumentBrowse && files.some((f) => f.type === 'application/pdf')) {
              onConfirm(files.slice(0, effectiveMax));
              onClose();
            } else {
              void handleImportWebFiles(files);
            }
          }
        }}
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        accept={acceptString}
        {...({ webkitdirectory: '', directory: '' } as any)}
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          e.currentTarget.value = '';
          if (files.length > 0) {
            const firstPath = (files[0] as File & { webkitRelativePath?: string }).webkitRelativePath || '';
            const folderName = firstPath.split('/')[0] || 'Imported Folder';
            void handleImportWebFiles(files, folderName);
          }
        }}
      />
      {allowDocumentBrowse && (
        <input
          ref={docInputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp,application/pdf"
          className="hidden"
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            e.currentTarget.value = '';
            if (files.length > 0) {
              onConfirm(files.slice(0, 1));
              onClose();
            }
          }}
        />
      )}

      <div className="relative w-full h-[100dvh] sm:w-[92vw] sm:max-w-3xl sm:h-[min(88dvh,780px)] sm:rounded-3xl sm:border sm:border-white/12 bg-[#0B1018] text-white flex flex-col overflow-hidden shadow-2xl">
        {/* Top Bar */}
        <div className="px-2 sm:px-3 pt-[max(0.5rem,env(safe-area-inset-top,0px))] pb-2 border-b border-white/10 bg-[#0D131E] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close gallery picker"
              className="w-11 h-11 rounded-full inline-flex items-center justify-center hover:bg-white/10 text-slate-200 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Album Dropdown Trigger */}
            <div ref={albumDropdownRef} className="relative min-w-0">
              <button
                type="button"
                disabled={needsPermission}
                onClick={() => setAlbumMenuOpen((v) => !v)}
                className="min-h-[44px] px-2.5 rounded-xl inline-flex items-center gap-1.5 hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-60 max-w-[54vw] sm:max-w-[300px]"
              >
                <span className="text-[15px] font-bold tracking-tight truncate">
                  {needsPermission ? computedTitle : activeAlbum.name}
                </span>
                {!needsPermission && (
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
                      albumMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                )}
              </button>

              {albumMenuOpen && (
                <div className="absolute left-0 top-full mt-1.5 w-[270px] sm:w-[300px] max-h-[60dvh] overflow-y-auto rounded-2xl border border-white/12 bg-[#131A26] shadow-2xl z-40 py-1.5">
                  {albums.length === 0 ? (
                    <div className="px-4 py-6 text-center text-xs text-slate-400">
                      No albums available yet
                    </div>
                  ) : (
                    albums.map((alb) => {
                      const active = alb.id === activeAlbumId;
                      return (
                        <button
                          key={alb.id}
                          type="button"
                          onClick={() => {
                            setActiveAlbumId(alb.id);
                            setAlbumMenuOpen(false);
                          }}
                          className={`w-full min-h-[56px] px-3 py-2 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                            active ? 'bg-[#FF6B00]/15' : 'hover:bg-white/6'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-800 shrink-0 flex items-center justify-center border border-white/10">
                            {alb.coverDataUrl ? (
                              <img
                                src={alb.coverDataUrl}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            ) : alb.id === '__videos__' ? (
                              <Film className="w-4 h-4 text-slate-400" />
                            ) : (
                              <FolderOpen className="w-4 h-4 text-slate-400" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-sm font-semibold truncate ${
                                active ? 'text-[#FF8A3D]' : 'text-white'
                              }`}
                            >
                              {alb.name}
                            </p>
                            <p className="text-[11px] text-slate-400 tabular-nums">
                              {alb.count} {alb.count === 1 ? 'item' : 'items'}
                              {alb.bucketType === 'imported' ? ' · Imported' : ''}
                            </p>
                          </div>
                          {active && <Check className="w-4 h-4 text-[#FF6B00] shrink-0" />}
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {allowCamera && mode !== 'video' && (
              <button
                type="button"
                onClick={() => void handleCameraCapture()}
                aria-label="Open camera"
                className="w-11 h-11 rounded-full inline-flex items-center justify-center hover:bg-white/10 text-slate-200 transition-colors cursor-pointer"
              >
                <Camera className="w-5 h-5" />
              </button>
            )}
            {isNativeAndroid ? (
              <button
                type="button"
                onClick={() => void handleSystemPickerFallback()}
                aria-label="Open system photo picker"
                className="min-h-[40px] px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5 text-[#FF8A3D]" />
                <span className="hidden sm:inline">System Picker</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[40px] px-3 rounded-xl bg-[#FF6B00]/18 hover:bg-[#FF6B00]/28 border border-[#FF6B00]/40 text-xs font-bold text-[#FF9B54] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>Add Files</span>
              </button>
            )}
          </div>
        </div>

        {/* Limited Access Banner (Android 14+ partial access) */}
        {isNativeAndroid && permissionStatus === 'limited' && (
          <div className="px-3 py-2 bg-amber-500/12 border-b border-amber-400/25 flex items-center justify-between gap-2 text-xs shrink-0">
            <span className="text-amber-200 font-medium leading-snug">
              Showing selected photos &amp; videos only.
            </span>
            <button
              type="button"
              onClick={() => void handleGrantOrManagePermission()}
              className="min-h-[34px] px-2.5 rounded-lg bg-amber-500/25 hover:bg-amber-500/35 text-amber-100 font-bold whitespace-nowrap cursor-pointer"
            >
              Manage Access
            </button>
          </div>
        )}

        {/* Controls Bar: Type Filter + Search + Sort */}
        {!needsPermission && (
          <div className="px-2.5 py-2 border-b border-white/8 bg-[#0B1018] flex flex-col gap-2 shrink-0">
            <div className="flex items-center justify-between gap-2">
              {mode === 'both' ? (
                <div className="inline-flex items-center rounded-xl bg-white/6 p-0.5 shrink-0">
                  {(
                    [
                      { value: 'both', label: 'All' },
                      { value: 'image', label: 'Photos' },
                      { value: 'video', label: 'Videos' },
                    ] as const
                  ).map((opt) => {
                    const active = effectiveMediaType === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setTypeFilter(opt.value);
                          if (activeAlbumId === '__photos__' || activeAlbumId === '__videos__') {
                            setActiveAlbumId('__all__');
                          }
                        }}
                        className={`min-h-[36px] px-3 rounded-[10px] text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#FF6B00] text-white shadow-sm'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="text-xs font-semibold text-slate-300 px-1 truncate">
                  {helperHint || computedTitle}
                </div>
              )}

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen((v) => !v);
                    if (searchOpen) setSearchQuery('');
                  }}
                  aria-label="Search media"
                  className={`w-9 h-9 rounded-xl inline-flex items-center justify-center transition-colors cursor-pointer ${
                    searchOpen || searchQuery
                      ? 'bg-[#FF6B00]/20 text-[#FF8A3D]'
                      : 'bg-white/6 hover:bg-white/12 text-slate-300'
                  }`}
                >
                  <Search className="w-4 h-4" />
                </button>

                <div ref={sortDropdownRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setSortMenuOpen((v) => !v)}
                    aria-label="Sort media"
                    className="h-9 px-2.5 rounded-xl bg-white/6 hover:bg-white/12 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowDownUp className="w-3.5 h-3.5 text-slate-400" />
                    <span className="hidden sm:inline">
                      {SORT_OPTIONS.find((s) => s.value === sortBy)?.label}
                    </span>
                  </button>
                  {sortMenuOpen && (
                    <div className="absolute right-0 top-full mt-1.5 w-40 rounded-xl border border-white/12 bg-[#131A26] shadow-2xl z-40 py-1">
                      {SORT_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setSortBy(opt.value);
                            setSortMenuOpen(false);
                          }}
                          className={`w-full min-h-[40px] px-3 text-left text-xs font-semibold flex items-center justify-between cursor-pointer ${
                            sortBy === opt.value
                              ? 'text-[#FF8A3D] bg-[#FF6B00]/12'
                              : 'text-slate-200 hover:bg-white/6'
                          }`}
                        >
                          <span>{opt.label}</span>
                          {sortBy === opt.value && <Check className="w-3.5 h-3.5" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {!isNativeAndroid && (
                  <button
                    type="button"
                    onClick={() => folderInputRef.current?.click()}
                    title="Import a folder as an album (desktop/supported browsers)"
                    className="hidden sm:inline-flex h-9 px-2.5 rounded-xl bg-white/6 hover:bg-white/12 text-xs font-semibold text-slate-200 items-center gap-1.5 cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5 text-slate-400" />
                    <span>Folder</span>
                  </button>
                )}
              </div>
            </div>

            {searchOpen && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by file name..."
                  autoFocus
                  className="w-full h-10 pl-9 pr-8 rounded-xl bg-[#131A26] border border-white/12 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#FF6B00]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full hover:bg-white/10 inline-flex items-center justify-center text-slate-400 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {/* Honest Web/PWA note + optional PDF doc button */}
            {(!isNativeAndroid || allowDocumentBrowse) && (
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 px-0.5">
                {!isNativeAndroid ? (
                  <span className="truncate">
                    {isIOS
                      ? 'Shows your selected media. Use Add Files or System Picker for more.'
                      : 'Browser view shows media you add here. Full device albums are available in the mobile app.'}
                  </span>
                ) : (
                  <span className="truncate">{helperHint}</span>
                )}
                {allowDocumentBrowse && (
                  <button
                    type="button"
                    onClick={() => docInputRef.current?.click()}
                    className="shrink-0 font-bold text-[#FF8A3D] hover:underline cursor-pointer"
                  >
                    Choose PDF
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Inline Error Notice */}
        {errorMsg && (
          <div className="mx-3 mt-2 px-3 py-2 rounded-xl bg-red-500/15 border border-red-500/35 text-xs text-red-200 flex items-center justify-between gap-2 shrink-0">
            <span className="truncate">{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              aria-label="Dismiss error"
              className="text-red-300 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Main Scrollable Grid / States */}
        <div
          ref={gridScrollRef}
          onScroll={handleGridScroll}
          className={`flex-1 min-h-0 overflow-y-auto overscroll-contain relative ${
            dragOver ? 'ring-2 ring-inset ring-[#FF6B00] bg-[#FF6B00]/8' : ''
          }`}
        >
          {needsPermission ? (
            <div className="h-full flex flex-col items-center justify-center p-6 text-center max-w-sm mx-auto gap-4">
              <div className="w-16 h-16 rounded-2xl bg-[#FF6B00]/15 border border-[#FF6B00]/30 flex items-center justify-center text-[#FF6B00]">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-white">Allow Media Library Access</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Browse your Camera, Screenshots, Downloads, and WhatsApp albums right inside
                  MaidanLive without switching apps.
                </p>
              </div>
              <div className="w-full space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => void handleGrantOrManagePermission()}
                  className="w-full min-h-[48px] rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-sm font-bold transition-colors cursor-pointer"
                >
                  Allow Access
                </button>
                <button
                  type="button"
                  onClick={() => void handleSystemPickerFallback()}
                  className="w-full min-h-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <FolderOpen className="w-4 h-4" />
                  <span>Use Android Photo Picker</span>
                </button>
                {permissionStatus === 'denied' && (
                  <button
                    type="button"
                    onClick={() => void openAppSettings()}
                    className="w-full min-h-[44px] rounded-xl border border-white/15 hover:bg-white/8 text-slate-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Settings className="w-4 h-4" />
                    <span>Open App Settings</span>
                  </button>
                )}
              </div>
            </div>
          ) : loading && displayedItems.length === 0 ? (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-0.5 p-0.5">
              {Array.from({ length: 15 }).map((_, i) => (
                <div key={i} className="aspect-square bg-white/7 animate-pulse" />
              ))}
            </div>
          ) : displayedItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-6 text-center max-w-sm mx-auto gap-3">
              <div className="w-14 h-14 rounded-2xl bg-white/6 border border-white/10 flex items-center justify-center text-slate-400">
                {mode === 'video' ? (
                  <Film className="w-6 h-6" />
                ) : (
                  <ImagePlus className="w-6 h-6" />
                )}
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-white">
                  {debouncedSearch
                    ? 'No matching media found'
                    : isNativeAndroid
                      ? 'No media in this album'
                      : 'Add photos or videos to begin'}
                </p>
                <p className="text-xs text-slate-400">
                  {debouncedSearch
                    ? 'Try a different file name or clear the search.'
                    : isNativeAndroid
                      ? 'Try switching albums or tapping Camera.'
                      : 'Select files from your device or drag & drop them here.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {!isNativeAndroid && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[44px] px-4 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Browse Files</span>
                  </button>
                )}
                {!isNativeAndroid && (
                  <button
                    type="button"
                    onClick={() => folderInputRef.current?.click()}
                    className="min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <FolderOpen className="w-4 h-4" />
                    <span>Import Folder</span>
                  </button>
                )}
                {debouncedSearch && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold cursor-pointer"
                  >
                    Clear Search
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-0.5 p-0.5">
                {!isNativeAndroid && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="aspect-square bg-white/[0.04] hover:bg-white/[0.08] border border-dashed border-white/15 flex flex-col items-center justify-center gap-1.5 text-slate-300 transition-colors cursor-pointer"
                  >
                    <ImagePlus className="w-6 h-6 text-[#FF6B00]" />
                    <span className="text-[11px] font-bold">Add More</span>
                  </button>
                )}
                {displayedItems.map((item) => {
                  const key = `${item.source}:${item.id}`;
                  const selectedIndex = selectedOrder.indexOf(key);
                  return (
                    <GalleryThumbnailTile
                      key={key}
                      item={item}
                      selectedIndex={selectedIndex}
                      multiple={multiple}
                      oversized={isOversized(item)}
                      onToggle={toggleSelectItem}
                    />
                  );
                })}
              </div>

              {loadingMore && (
                <div className="py-5 flex items-center justify-center text-xs text-slate-400 gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[#FF6B00]" />
                  <span>Loading more...</span>
                </div>
              )}
              {isNativeAndroid && hasMore && !loadingMore && (
                <div className="py-4 flex justify-center">
                  <button
                    type="button"
                    onClick={() => void loadNativePage(items.length, false)}
                    className="min-h-[40px] px-4 rounded-xl bg-white/8 hover:bg-white/14 text-xs font-bold text-slate-200 cursor-pointer"
                  >
                    Load more
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Sticky Bottom Selection Preview Strip + Continue CTA */}
        <div className="border-t border-white/12 bg-[#0D131E] px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] shrink-0 space-y-2.5">
          {selectedOrder.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {selectedOrder.map((key, idx) => {
                const it = selectedMap.get(key);
                if (!it) return null;
                const thumb = selectedThumbMap[key] || it.thumbnailDataUrl || '';
                return (
                  <div
                    key={key}
                    className="relative w-14 h-14 rounded-xl overflow-hidden bg-slate-800 border border-[#FF6B00]/70 shrink-0"
                  >
                    {thumb ? (
                      <img src={thumb} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        {it.mediaType === 'video' ? (
                          <Film className="w-4 h-4" />
                        ) : (
                          <ImageIcon className="w-4 h-4" />
                        )}
                      </div>
                    )}
                    {multiple && (
                      <span className="absolute bottom-0.5 left-0.5 min-w-[16px] h-4 px-1 rounded bg-[#FF6B00] text-white text-[9px] font-extrabold tabular-nums flex items-center justify-center">
                        {idx + 1}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => removeSelectedByKey(key)}
                      aria-label={`Remove ${it.name}`}
                      className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/80 hover:bg-red-600 text-white flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-white tabular-nums">
                {selectedOrder.length > 0
                  ? multiple
                    ? `${selectedOrder.length} / ${effectiveMax} selected`
                    : '1 selected'
                  : helperHint || 'Tap media to select'}
              </p>
              {selectedOrder.length === 1 && (() => {
                const only = selectedMap.get(selectedOrder[0]);
                if (!only) return null;
                const sz = formatBytesCompact(only.sizeBytes);
                const dur = only.mediaType === 'video' ? formatMediaDurationMs(only.durationMs) : '';
                return (
                  <p className="text-[11px] text-slate-400 truncate tabular-nums">
                    {[only.name, dur, sz].filter(Boolean).join(' · ')}
                  </p>
                );
              })()}
            </div>

            <button
              type="button"
              disabled={selectedOrder.length === 0 || resolving}
              onClick={() => void handleContinue()}
              className="min-h-[48px] px-6 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] disabled:bg-white/10 disabled:text-slate-500 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              {resolving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Preparing...</span>
                </>
              ) : (
                <span>
                  Continue{selectedOrder.length > 0 && multiple ? ` (${selectedOrder.length})` : ''}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
