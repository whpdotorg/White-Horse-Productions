import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  FolderKanban,
  GripVertical,
  Image as ImageIcon,
  Layers,
  Plus,
  Save,
  Search,
  Settings2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  EmbeddedMediaItem,
  MediaRecord,
  ServiceCategoryRecord,
  ServiceRecord,
  ServicesCategoryDisplayMode,
  ServicesPageSettings,
  ServiceStatus,
  TipTapDoc,
} from '../../worker/types.ts';
import {adminApi} from './adminApi.ts';
import {EmbeddedMediaManager} from './EmbeddedMediaManager.tsx';
import {MediaLibraryView} from './MediaLibraryView.tsx';
import {TipTapEditor} from './TipTapEditor.tsx';

type ServicesTab = 'services' | 'categories' | 'settings';

interface GalleryDraftItem {
  mediaId: string;
  url: string;
  alt_text: string;
  caption: string;
  width: number | null;
  height: number | null;
}

interface ServiceEditorDraft {
  id: string | null;
  category_id: string;
  title: string;
  short_title: string;
  slug: string;
  short_description: string;
  content_json: TipTapDoc;
  main_image_id: string | null;
  main_image: MediaRecord | null;
  main_image_alt: string;
  gallery: GalleryDraftItem[];
  embedded_media: EmbeddedMediaItem[];
  deliverables: string[];
  ideal_for: string[];
  status: ServiceStatus;
  updated_at?: string | null;
}

type MediaPickerTarget =
  | {kind: 'category-cover'}
  | {kind: 'service-main'}
  | {kind: 'service-gallery'}
  | {kind: 'page-hero'}
  | null;

interface ServicesManagerProps {
  onNotify: (message: string, type?: 'success' | 'error') => void;
  onDirtyChange: (dirty: boolean) => void;
}

const EMPTY_TIPTAP_DOC: TipTapDoc = {
  type: 'doc',
  content: [{type: 'paragraph'}],
};

function createEmptyServiceDraft(defaultCategoryId = ''): ServiceEditorDraft {
  return {
    id: null,
    category_id: defaultCategoryId,
    title: '',
    short_title: '',
    slug: '',
    short_description: '',
    content_json: EMPTY_TIPTAP_DOC,
    main_image_id: null,
    main_image: null,
    main_image_alt: '',
    gallery: [],
    embedded_media: [],
    deliverables: [],
    ideal_for: [],
    status: 'draft',
  };
}

function serviceToDraft(srv: ServiceRecord): ServiceEditorDraft {
  return {
    id: srv.id,
    category_id: srv.category_id || '',
    title: srv.title,
    short_title: srv.short_title || srv.title,
    slug: srv.slug,
    short_description: srv.short_description,
    content_json: srv.content_json || EMPTY_TIPTAP_DOC,
    main_image_id: srv.main_image_id,
    main_image: srv.main_image,
    main_image_alt: srv.main_image_alt,
    gallery: srv.gallery.map((g) => ({
      mediaId: g.mediaId,
      url: g.url,
      alt_text: g.alt_text,
      caption: g.caption,
      width: g.width,
      height: g.height,
    })),
    embedded_media: srv.embedded_media || [],
    deliverables: [...(srv.deliverables || [])],
    ideal_for: [...(srv.ideal_for || [])],
    status: srv.status,
    updated_at: srv.updated_at ?? null,
  };
}

function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const copy = [...list];
  const [moved] = copy.splice(from, 1);
  copy.splice(to, 0, moved);
  return copy;
}

export const ServicesManager: React.FC<ServicesManagerProps> = ({onNotify, onDirtyChange}) => {
  const [activeTab, setActiveTab] = useState<ServicesTab>('services');
  const [loading, setLoading] = useState(true);

  const [categories, setCategories] = useState<ServiceCategoryRecord[]>([]);
  const [services, setServices] = useState<ServiceRecord[]>([]);
  const [pageSettings, setPageSettings] = useState<ServicesPageSettings>({
    eyebrow: 'Our Services',
    heading: 'What We Do',
    description: 'Complete event management and production solutions, from concept to execution.',
    hero_image_id: null,
    hero_image: null,
    hero_image_alt: '',
    category_display_mode: 'grouped',
    show_category_covers: false,
    services_section_heading: '',
    services_section_description: '',
    closing_heading: "Planning an event? Let's make it happen.",
    closing_cta_label: 'Discuss Your Event',
    closing_cta_href: '/contact',
  });

  // Filters
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');

  // Service Editor state
  const [serviceDraft, setServiceDraft] = useState<ServiceEditorDraft | null>(null);
  const [savingService, setSavingService] = useState(false);
  const [newDeliverable, setNewDeliverable] = useState('');
  const [newIdealFor, setNewIdealFor] = useState('');
  const [previewInfo, setPreviewInfo] = useState<{url: string; title: string; isDraft: boolean} | null>(
    null,
  );
  const [dragGalleryIdx, setDragGalleryIdx] = useState<number | null>(null);

  // Category Form state
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catCoverId, setCatCoverId] = useState<string | null>(null);
  const [catCoverMedia, setCatCoverMedia] = useState<MediaRecord | null>(null);
  const [catCoverAlt, setCatCoverAlt] = useState('');
  const [catEnabled, setCatEnabled] = useState(true);
  const [savingCategory, setSavingCategory] = useState(false);
  const [previewCategory, setPreviewCategory] = useState<ServiceCategoryRecord | null>(null);
  const [dragCategoryIdx, setDragCategoryIdx] = useState<number | null>(null);
  const [dragService, setDragService] = useState<{groupKey: string; index: number} | null>(null);

  // Page settings state
  const [savingSettings, setSavingSettings] = useState(false);
  const [dirty, setDirty] = useState(false);
  const savingServiceRef = useRef(false);
  const savingCategoryRef = useRef(false);
  const savingSettingsRef = useRef(false);
  const editingCategoryUpdatedAtRef = useRef<string | null | undefined>(undefined);
  const settingsUpdatedAtRef = useRef<string | null | undefined>(undefined);

  // Media Picker Modal
  const [pickerTarget, setPickerTarget] = useState<MediaPickerTarget>(null);

  // Confirm delete modals
  const [confirmDeleteService, setConfirmDeleteService] = useState<ServiceRecord | null>(null);
  const [confirmDeleteCategory, setConfirmDeleteCategory] = useState<{
    category: ServiceCategoryRecord;
    reassignTo: string;
  } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, srvRes, setRes] = await Promise.all([
        adminApi.listServiceCategories(),
        adminApi.listServices(),
        adminApi.getServicesSettings(),
      ]);
      setCategories(catRes.categories);
      setServices(srvRes.services);
      setPageSettings(setRes.settings);
      settingsUpdatedAtRef.current = setRes.settings.updated_at ?? null;
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to load services data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  useEffect(() => {
    return () => {
      onDirtyChange(false);
    };
  }, [onDirtyChange]);

  const markServiceDirty = () => {
    setDirty(true);
    onDirtyChange(true);
  };

  const resetCategoryForm = () => {
    setEditingCategoryId(null);
    editingCategoryUpdatedAtRef.current = undefined;
    setCatName('');
    setCatSlug('');
    setCatDesc('');
    setCatCoverId(null);
    setCatCoverMedia(null);
    setCatCoverAlt('');
    setCatEnabled(true);
  };

  const handleEditCategory = (cat: ServiceCategoryRecord) => {
    setEditingCategoryId(cat.id);
    editingCategoryUpdatedAtRef.current = cat.updated_at ?? null;
    setCatName(cat.name);
    setCatSlug(cat.slug);
    setCatDesc(cat.description);
    setCatCoverId(cat.cover_image_id);
    setCatCoverMedia(cat.cover_image);
    setCatCoverAlt(cat.cover_image_alt);
    setCatEnabled(cat.enabled);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim() || savingCategoryRef.current) return;
    savingCategoryRef.current = true;
    setSavingCategory(true);
    try {
      if (editingCategoryId) {
        const res = await adminApi.updateServiceCategory(editingCategoryId, {
          name: catName.trim(),
          slug: catSlug.trim() || undefined,
          description: catDesc.trim(),
          cover_image_id: catCoverId,
          cover_image_alt: catCoverAlt.trim(),
          enabled: catEnabled,
          expected_updated_at: editingCategoryUpdatedAtRef.current,
        });
        setCategories((prev) => prev.map((c) => (c.id === res.category.id ? res.category : c)));
        onNotify(`Updated category "${res.category.name}".`, 'success');
      } else {
        const res = await adminApi.createServiceCategory({
          name: catName.trim(),
          slug: catSlug.trim() || undefined,
          description: catDesc.trim(),
          cover_image_id: catCoverId,
          cover_image_alt: catCoverAlt.trim(),
          enabled: catEnabled,
        });
        setCategories((prev) => [...prev, res.category]);
        onNotify(`Created category "${res.category.name}".`, 'success');
      }
      resetCategoryForm();
      await loadAll();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save category.', 'error');
    } finally {
      savingCategoryRef.current = false;
      setSavingCategory(false);
    }
  };

  const handleToggleCategoryEnabled = async (cat: ServiceCategoryRecord) => {
    try {
      const res = await adminApi.updateServiceCategory(cat.id, {enabled: !cat.enabled});
      setCategories((prev) => prev.map((c) => (c.id === cat.id ? res.category : c)));
      onNotify(
        `${res.category.name} is now ${res.category.enabled ? 'enabled' : 'hidden'} on the public Services page.`,
        'success',
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update category.', 'error');
    }
  };

  const handleReorderCategories = async (from: number, to: number) => {
    if (from === to) return;
    const reordered = moveItem(categories, from, to);
    setCategories(reordered);
    try {
      const res = await adminApi.reorderServiceCategories(reordered.map((c) => c.id));
      setCategories(res.categories);
      onNotify('Category order updated.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to reorder categories.', 'error');
      await loadAll();
    }
  };

  const handleConfirmDeleteCategory = async () => {
    if (!confirmDeleteCategory) return;
    const target = confirmDeleteCategory;
    setConfirmDeleteCategory(null);
    try {
      await adminApi.deleteServiceCategory(
        target.category.id,
        target.reassignTo || undefined,
      );
      if (editingCategoryId === target.category.id) resetCategoryForm();
      onNotify(
        `Deleted category "${target.category.name}". Media Library assets were preserved.`,
        'success',
      );
      await loadAll();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete category.', 'error');
    }
  };

  /* ==================== SERVICE EDITOR HANDLERS ==================== */
  const handleSaveService = async (targetStatus?: ServiceStatus) => {
    if (!serviceDraft) return;
    if (!serviceDraft.title.trim()) {
      onNotify('Please enter a service title before saving.', 'error');
      return;
    }
    const statusToSave = targetStatus ?? serviceDraft.status;
    if (savingServiceRef.current) return;
    savingServiceRef.current = true;
    setSavingService(true);
    try {
      const payload = {
        category_id: serviceDraft.category_id || null,
        title: serviceDraft.title.trim(),
        short_title: serviceDraft.short_title.trim() || serviceDraft.title.trim(),
        slug: serviceDraft.slug.trim() || undefined,
        short_description: serviceDraft.short_description.trim(),
        content_json: serviceDraft.content_json,
        main_image_id: serviceDraft.main_image_id,
        main_image_alt: serviceDraft.main_image_alt.trim(),
        gallery_items: serviceDraft.gallery.map((g) => ({
          mediaId: g.mediaId,
          alt_text: g.alt_text.trim(),
          caption: g.caption.trim(),
        })),
        embedded_media: serviceDraft.embedded_media,
        deliverables: serviceDraft.deliverables.map((d) => d.trim()).filter(Boolean),
        ideal_for: serviceDraft.ideal_for.map((d) => d.trim()).filter(Boolean),
        status: statusToSave,
        ...(serviceDraft.id ? {expected_updated_at: serviceDraft.updated_at} : {}),
      };
      const res = serviceDraft.id
        ? await adminApi.updateService(serviceDraft.id, payload)
        : await adminApi.createService(payload);

      setServiceDraft(serviceToDraft(res.service));
      setDirty(false);
      onDirtyChange(false);
      onNotify(
        statusToSave === 'published'
          ? `Published "${res.service.title}".`
          : `Saved draft "${res.service.title}".`,
        'success',
      );
      await loadAll();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save service.', 'error');
    } finally {
      savingServiceRef.current = false;
      setSavingService(false);
    }
  };

  const handleOpenServicePreview = async (srv: {id: string; slug: string; title: string; status: ServiceStatus}) => {
    try {
      if (srv.status === 'published') {
        setPreviewInfo({
          url: `/services/${encodeURIComponent(srv.slug)}`,
          title: srv.title,
          isDraft: false,
        });
        return;
      }
      const res = await adminApi.createServicePreviewToken(srv.id);
      setPreviewInfo({
        url: res.relativePreviewUrl,
        title: srv.title,
        isDraft: true,
      });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to generate preview link.', 'error');
    }
  };

  const handleQuickToggleServiceStatus = async (srv: ServiceRecord) => {
    const nextStatus: ServiceStatus = srv.status === 'published' ? 'draft' : 'published';
    try {
      await adminApi.updateService(srv.id, {status: nextStatus});
      onNotify(
        nextStatus === 'published'
          ? `Published "${srv.title}".`
          : `Moved "${srv.title}" to drafts.`,
        'success',
      );
      await loadAll();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to update service status.', 'error');
    }
  };

  const handleConfirmDeleteService = async () => {
    if (!confirmDeleteService) return;
    const target = confirmDeleteService;
    setConfirmDeleteService(null);
    try {
      await adminApi.deleteService(target.id);
      onNotify(
        `Deleted "${target.title}". Underlying Media Library assets were kept intact.`,
        'success',
      );
      if (serviceDraft?.id === target.id) {
        setServiceDraft(null);
        onDirtyChange(false);
      }
      await loadAll();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete service.', 'error');
    }
  };

  const handleReorderGroupServices = async (
    categoryId: string | null,
    groupServices: ServiceRecord[],
    from: number,
    to: number,
  ) => {
    if (from === to) return;
    const reordered = moveItem(groupServices, from, to);
    const orderedIds = reordered.map((s) => s.id);
    // Optimistically update local state
    setServices((prev) => {
      const idOrder = new Map(orderedIds.map((id, i) => [id, i]));
      return prev
        .map((s) => (idOrder.has(s.id) ? {...s, sort_order: idOrder.get(s.id)!} : s))
        .sort((a, b) => a.sort_order - b.sort_order);
    });
    try {
      await adminApi.reorderServices(orderedIds, categoryId);
      onNotify('Service order updated.', 'success');
      await loadAll();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to reorder services.', 'error');
      await loadAll();
    }
  };

  /* ==================== PAGE SETTINGS HANDLER ==================== */
  const handleSavePageSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingSettingsRef.current) return;
    savingSettingsRef.current = true;
    setSavingSettings(true);
    try {
      const res = await adminApi.updateServicesSettings({
        eyebrow: pageSettings.eyebrow,
        heading: pageSettings.heading,
        description: pageSettings.description,
        hero_image_id: pageSettings.hero_image_id,
        hero_image_alt: pageSettings.hero_image_alt,
        category_display_mode: pageSettings.category_display_mode,
        show_category_covers: pageSettings.show_category_covers,
        services_section_heading: pageSettings.services_section_heading,
        services_section_description: pageSettings.services_section_description,
        closing_heading: pageSettings.closing_heading,
        closing_cta_label: pageSettings.closing_cta_label,
        closing_cta_href: pageSettings.closing_cta_href,
        expected_updated_at: settingsUpdatedAtRef.current,
      });
      setPageSettings(res.settings);
      settingsUpdatedAtRef.current = res.settings.updated_at ?? null;
      setDirty(false);
      onDirtyChange(false);
      onNotify('Services page settings saved.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save page settings.', 'error');
    } finally {
      savingSettingsRef.current = false;
      setSavingSettings(false);
    }
  };

  /* ==================== MEDIA PICKER CALLBACKS ==================== */
  const handleMediaSelected = (media: MediaRecord) => {
    if (!pickerTarget) return;
    if (pickerTarget.kind === 'category-cover') {
      setCatCoverId(media.id);
      setCatCoverMedia(media);
      if (!catCoverAlt) setCatCoverAlt(media.alt_text || catName);
    } else if (pickerTarget.kind === 'service-main' && serviceDraft) {
      setServiceDraft({
        ...serviceDraft,
        main_image_id: media.id,
        main_image: media,
        main_image_alt: serviceDraft.main_image_alt || media.alt_text || serviceDraft.title,
      });
      markServiceDirty();
    } else if (pickerTarget.kind === 'page-hero') {
      setPageSettings((prev) => ({
        ...prev,
        hero_image_id: media.id,
        hero_image: media,
        hero_image_alt: prev.hero_image_alt || media.alt_text || prev.heading,
      }));
      onDirtyChange(true);
    }
    setPickerTarget(null);
  };

  const handleMultipleMediaSelected = (mediaList: MediaRecord[]) => {
    if (!pickerTarget || pickerTarget.kind !== 'service-gallery' || !serviceDraft) return;
    const existingIds = new Set(serviceDraft.gallery.map((g) => g.mediaId));
    const additions: GalleryDraftItem[] = [];
    for (const m of mediaList) {
      if (!existingIds.has(m.id)) {
        additions.push({
          mediaId: m.id,
          url: m.url,
          alt_text: m.alt_text || serviceDraft.title,
          caption: m.caption || '',
          width: m.width,
          height: m.height,
        });
      }
    }
    if (additions.length > 0) {
      setServiceDraft({
        ...serviceDraft,
        gallery: [...serviceDraft.gallery, ...additions],
      });
      markServiceDirty();
    }
    setPickerTarget(null);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-12 w-72 animate-pulse rounded-xl bg-[#0b1120]" />
        <div className="h-64 animate-pulse rounded-2xl border border-[#1b2844] bg-[#0b1120]" />
      </div>
    );
  }

  /* ==================== FULL SERVICE EDITOR VIEW ==================== */
  if (serviceDraft) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#1b2844] bg-[#0b1120] p-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setServiceDraft(null);
                onDirtyChange(false);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs font-medium text-[#CBD5E1] hover:border-[#D4AF37]/50 hover:text-[#E7C65A]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Services
            </button>
            <div>
              <h2 className="font-display text-xl font-semibold text-[#F4F6FA] sm:text-2xl">
                {serviceDraft.id ? 'Edit Service' : 'New Service'}
              </h2>
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#D4AF37]">
                {serviceDraft.status === 'published' ? 'Published' : 'Draft'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {serviceDraft.id && (
              <button
                type="button"
                onClick={() =>
                  handleOpenServicePreview({
                    id: serviceDraft.id!,
                    slug: serviceDraft.slug,
                    title: serviceDraft.title || 'Service Preview',
                    status: serviceDraft.status,
                  })
                }
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-xs font-medium text-[#E7C65A] hover:border-[#D4AF37]/50"
              >
                <Eye className="h-3.5 w-3.5" /> Preview
              </button>
            )}
            <button
              type="button"
              disabled={savingService}
              onClick={() => handleSaveService('draft')}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#1d2b48] bg-[#060911] px-4 text-xs font-medium text-[#CBD5E1] hover:border-[#D4AF37]/50 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" /> Save Draft
            </button>
            <button
              type="button"
              disabled={savingService}
              onClick={() => handleSaveService('published')}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 text-xs font-semibold text-[#060911] hover:bg-[#E7C65A] disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {savingService
                ? 'Saving...'
                : serviceDraft.status === 'published'
                  ? 'Update Published'
                  : 'Publish Service'}
            </button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Main Column */}
          <div className="space-y-6 lg:col-span-8">
            <div className="space-y-4 rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
              <h3 className="font-display text-xl font-semibold text-[#F4F6FA]">Core Details</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">Service Title *</label>
                  <input
                    type="text"
                    required
                    value={serviceDraft.title}
                    onChange={(e) => {
                      setServiceDraft({...serviceDraft, title: e.target.value});
                      markServiceDirty();
                    }}
                    placeholder="e.g. Event Management"
                    className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Short Title <span className="text-[#6C7C96]">(breadcrumb label)</span>
                  </label>
                  <input
                    type="text"
                    value={serviceDraft.short_title}
                    onChange={(e) => {
                      setServiceDraft({...serviceDraft, short_title: e.target.value});
                      markServiceDirty();
                    }}
                    placeholder="e.g. Event Management"
                    className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    URL Slug <span className="text-[#6C7C96]">(auto if blank)</span>
                  </label>
                  <input
                    type="text"
                    value={serviceDraft.slug}
                    onChange={(e) => {
                      setServiceDraft({...serviceDraft, slug: e.target.value});
                      markServiceDirty();
                    }}
                    placeholder="event-management"
                    className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 font-mono text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">Category</label>
                  <select
                    value={serviceDraft.category_id}
                    onChange={(e) => {
                      setServiceDraft({...serviceDraft, category_id: e.target.value});
                      markServiceDirty();
                    }}
                    className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                        {!cat.enabled ? ' (Hidden)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">Short Description</label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={serviceDraft.short_description}
                  onChange={(e) => {
                    setServiceDraft({...serviceDraft, short_description: e.target.value});
                    markServiceDirty();
                  }}
                  placeholder="Concise summary displayed in search previews, cards, and service introductions."
                  className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            {/* Detailed Rich Text Content */}
            <div className="space-y-3 rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#F4F6FA]">
                  Detailed Service Overview
                </h3>
                <p className="mt-1 text-xs text-[#A3B1C6]">
                  Format paragraphs, subheadings, lists, and inline media using the editorial editor.
                </p>
              </div>
              <TipTapEditor
                value={serviceDraft.content_json}
                onChange={(doc) => {
                  setServiceDraft({...serviceDraft, content_json: doc});
                  markServiceDirty();
                }}
                onNotify={onNotify}
              />
            </div>

            {/* Supporting Photo Gallery */}
            <div className="space-y-4 rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#F4F6FA]">
                    Supporting Photo Gallery
                  </h3>
                  <p className="mt-1 text-xs text-[#A3B1C6]">
                    Drag to reorder images. Removing an image here never deletes it from the Media
                    Library.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerTarget({kind: 'service-gallery'})}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#060911] px-3.5 text-xs font-medium text-[#E7C65A] hover:bg-[#D4AF37] hover:text-[#060911]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Gallery Images
                </button>
              </div>

              {serviceDraft.gallery.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#1d2b48] bg-[#060911]/60 p-8 text-center text-xs text-[#6C7C96]">
                  No supporting gallery images selected yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {serviceDraft.gallery.map((item, idx) => (
                    <div
                      key={item.mediaId}
                      draggable
                      onDragStart={() => setDragGalleryIdx(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragGalleryIdx !== null && dragGalleryIdx !== idx) {
                          setServiceDraft({
                            ...serviceDraft,
                            gallery: moveItem(serviceDraft.gallery, dragGalleryIdx, idx),
                          });
                          markServiceDirty();
                        }
                        setDragGalleryIdx(null);
                      }}
                      className="flex flex-col gap-3 rounded-xl border border-[#1b2844] bg-[#060911] p-3 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-2.5 shrink-0">
                        <GripVertical className="h-4 w-4 cursor-grab text-[#6C7C96]" />
                        <img
                          src={item.url}
                          alt={item.alt_text || 'Gallery image'}
                          className="h-16 w-24 rounded-lg border border-[#1b2844] object-cover"
                        />
                      </div>
                      <div className="grid flex-1 gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          value={item.alt_text}
                          onChange={(e) => {
                            const next = [...serviceDraft.gallery];
                            next[idx] = {...item, alt_text: e.target.value};
                            setServiceDraft({...serviceDraft, gallery: next});
                            markServiceDirty();
                          }}
                          placeholder="Alt text (accessibility)"
                          className="h-9 rounded-lg border border-[#1d2b48] bg-[#0b1120] px-2.5 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={item.caption}
                          onChange={(e) => {
                            const next = [...serviceDraft.gallery];
                            next[idx] = {...item, caption: e.target.value};
                            setServiceDraft({...serviceDraft, gallery: next});
                            markServiceDirty();
                          }}
                          placeholder="Optional caption"
                          className="h-9 rounded-lg border border-[#1d2b48] bg-[#0b1120] px-2.5 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => {
                            setServiceDraft({
                              ...serviceDraft,
                              gallery: moveItem(serviceDraft.gallery, idx, idx - 1),
                            });
                            markServiceDirty();
                          }}
                          className="flex h-8 w-8 items-center justify-center rounded border border-[#1d2b48] text-[#A3B1C6] hover:text-[#F4F6FA] disabled:opacity-30"
                          title="Move up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === serviceDraft.gallery.length - 1}
                          onClick={() => {
                            setServiceDraft({
                              ...serviceDraft,
                              gallery: moveItem(serviceDraft.gallery, idx, idx + 1),
                            });
                            markServiceDirty();
                          }}
                          className="flex h-8 w-8 items-center justify-center rounded border border-[#1d2b48] text-[#A3B1C6] hover:text-[#F4F6FA] disabled:opacity-30"
                          title="Move down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setServiceDraft({
                              ...serviceDraft,
                              gallery: serviceDraft.gallery.filter((_, i) => i !== idx),
                            });
                            markServiceDirty();
                          }}
                          className="flex h-8 w-8 items-center justify-center rounded border border-rose-500/35 text-rose-300 hover:bg-rose-950/50"
                          title="Remove from gallery"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Embedded Videos / Supported Media */}
            <div className="space-y-3 rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#F4F6FA]">
                  Embedded Video &amp; Media
                </h3>
                <p className="mt-1 text-xs text-[#A3B1C6]">
                  Attach YouTube videos or Instagram reels showcased on this service page.
                </p>
              </div>
              <EmbeddedMediaManager
                items={serviceDraft.embedded_media}
                onChange={(next) => {
                  setServiceDraft({...serviceDraft, embedded_media: next});
                  markServiceDirty();
                }}
              />
            </div>
          </div>

          {/* Right Sidebar Column */}
          <div className="space-y-6 lg:col-span-4">
            {/* Main Image */}
            <div className="space-y-4 rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
              <h3 className="font-display text-xl font-semibold text-[#F4F6FA]">Main Image</h3>
              {serviceDraft.main_image?.url ? (
                <div className="overflow-hidden rounded-xl border border-[#1b2844] bg-[#060911]">
                  <img
                    src={serviceDraft.main_image.url}
                    alt={serviceDraft.main_image_alt || serviceDraft.title}
                    className="aspect-[4/3] w-full object-cover"
                  />
                </div>
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center rounded-xl border border-dashed border-[#1d2b48] bg-[#060911] text-xs text-[#6C7C96]">
                  <div className="text-center">
                    <ImageIcon className="mx-auto mb-2 h-6 w-6 text-[#6C7C96]" />
                    No main image selected
                  </div>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setPickerTarget({kind: 'service-main'})}
                  className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#060911] px-3 text-xs font-medium text-[#E7C65A] hover:bg-[#D4AF37] hover:text-[#060911]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {serviceDraft.main_image ? 'Replace Image' : 'Select / Upload'}
                </button>
                {serviceDraft.main_image && (
                  <button
                    type="button"
                    onClick={() => {
                      setServiceDraft({
                        ...serviceDraft,
                        main_image_id: null,
                        main_image: null,
                      });
                      markServiceDirty();
                    }}
                    className="inline-flex h-9 items-center justify-center rounded-lg border border-rose-500/35 px-3 text-xs text-rose-300 hover:bg-rose-950/50"
                  >
                    Remove
                  </button>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">Image Alt Text</label>
                <input
                  type="text"
                  value={serviceDraft.main_image_alt}
                  onChange={(e) => {
                    setServiceDraft({...serviceDraft, main_image_alt: e.target.value});
                    markServiceDirty();
                  }}
                  placeholder="Describe this photograph for accessibility"
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            {/* Deliverables */}
            <div className="space-y-3 rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
              <h3 className="font-display text-lg font-semibold text-[#F4F6FA]">
                What This Service Includes
              </h3>
              <ul className="space-y-2">
                {serviceDraft.deliverables.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <input
                      type="text"
                      value={item}
                      onChange={(e) => {
                        const next = [...serviceDraft.deliverables];
                        next[idx] = e.target.value;
                        setServiceDraft({...serviceDraft, deliverables: next});
                        markServiceDirty();
                      }}
                      className="h-9 flex-1 rounded-lg border border-[#1d2b48] bg-[#060911] px-2.5 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setServiceDraft({
                          ...serviceDraft,
                          deliverables: serviceDraft.deliverables.filter((_, i) => i !== idx),
                        });
                        markServiceDirty();
                      }}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-rose-500/30 text-rose-300 hover:bg-rose-950/40"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newDeliverable}
                  onChange={(e) => setNewDeliverable(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newDeliverable.trim()) {
                      e.preventDefault();
                      setServiceDraft({
                        ...serviceDraft,
                        deliverables: [...serviceDraft.deliverables, newDeliverable.trim()],
                      });
                      setNewDeliverable('');
                      markServiceDirty();
                    }
                  }}
                  placeholder="Add deliverable item..."
                  className="h-9 flex-1 rounded-lg border border-[#1d2b48] bg-[#060911] px-2.5 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newDeliverable.trim()) return;
                    setServiceDraft({
                      ...serviceDraft,
                      deliverables: [...serviceDraft.deliverables, newDeliverable.trim()],
                    });
                    setNewDeliverable('');
                    markServiceDirty();
                  }}
                  className="inline-flex h-9 items-center rounded-lg border border-[#D4AF37]/40 px-3 text-xs font-medium text-[#E7C65A] hover:bg-[#D4AF37]/10"
                >
                  Add
                </button>
              </div>
            </div>

            {/* Ideal For */}
            <div className="space-y-3 rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
              <h3 className="font-display text-lg font-semibold text-[#F4F6FA]">Ideal For</h3>
              <ul className="space-y-2">
                {serviceDraft.ideal_for.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <input
                      type="text"
                      value={item}
                      onChange={(e) => {
                        const next = [...serviceDraft.ideal_for];
                        next[idx] = e.target.value;
                        setServiceDraft({...serviceDraft, ideal_for: next});
                        markServiceDirty();
                      }}
                      className="h-9 flex-1 rounded-lg border border-[#1d2b48] bg-[#060911] px-2.5 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setServiceDraft({
                          ...serviceDraft,
                          ideal_for: serviceDraft.ideal_for.filter((_, i) => i !== idx),
                        });
                        markServiceDirty();
                      }}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-rose-500/30 text-rose-300 hover:bg-rose-950/40"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newIdealFor}
                  onChange={(e) => setNewIdealFor(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newIdealFor.trim()) {
                      e.preventDefault();
                      setServiceDraft({
                        ...serviceDraft,
                        ideal_for: [...serviceDraft.ideal_for, newIdealFor.trim()],
                      });
                      setNewIdealFor('');
                      markServiceDirty();
                    }
                  }}
                  placeholder="Add ideal event type..."
                  className="h-9 flex-1 rounded-lg border border-[#1d2b48] bg-[#060911] px-2.5 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newIdealFor.trim()) return;
                    setServiceDraft({
                      ...serviceDraft,
                      ideal_for: [...serviceDraft.ideal_for, newIdealFor.trim()],
                    });
                    setNewIdealFor('');
                    markServiceDirty();
                  }}
                  className="inline-flex h-9 items-center rounded-lg border border-[#D4AF37]/40 px-3 text-xs font-medium text-[#E7C65A] hover:bg-[#D4AF37]/10"
                >
                  Add
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Shared Media Picker Modal */}
        {pickerTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
            <div className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-[#1b2844] bg-[#060911] p-5">
              <div className="mb-4 flex items-center justify-between border-b border-[#1b2844] pb-3">
                <h3 className="font-display text-xl font-semibold text-[#F4F6FA]">
                  {pickerTarget.kind === 'service-gallery'
                    ? 'Select or Upload Supporting Images'
                    : 'Select or Upload Image'}
                </h3>
                <button
                  type="button"
                  onClick={() => setPickerTarget(null)}
                  className="rounded-lg border border-[#1d2b48] p-1.5 text-[#A3B1C6] hover:text-[#F4F6FA]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <MediaLibraryView
                pickerMode
                multiSelect={pickerTarget.kind === 'service-gallery'}
                alreadySelectedIds={
                  pickerTarget.kind === 'service-gallery'
                    ? serviceDraft.gallery.map((g) => g.mediaId)
                    : []
                }
                onSelectMedia={handleMediaSelected}
                onSelectMultiple={handleMultipleMediaSelected}
                onClosePicker={() => setPickerTarget(null)}
                onNotify={onNotify}
              />
            </div>
          </div>
        )}

        {/* Preview Link Modal */}
        {previewInfo && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                    Preview Ready
                  </h3>
                  <p className="mt-1 text-xs text-[#A3B1C6]">
                    {previewInfo.isDraft
                      ? 'Temporary private preview link (expires in 1 hour, hidden from search engines).'
                      : 'Public live page for this published service.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewInfo(null)}
                  className="text-[#6C7C96] hover:text-[#F4F6FA]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-4 truncate rounded-lg border border-[#1d2b48] bg-[#060911] px-3 py-2 font-mono text-[11px] text-[#E7C65A]">
                {previewInfo.url}
              </p>
              <div className="mt-5 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setPreviewInfo(null)}
                  className="h-10 rounded-lg border border-[#1d2b48] px-4 text-xs text-[#CBD5E1]"
                >
                  Close
                </button>
                <a
                  href={previewInfo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setPreviewInfo(null)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 text-xs font-semibold text-[#060911] hover:bg-[#E7C65A]"
                >
                  Open Preview <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ==================== FILTERED & GROUPED SERVICES LIST ==================== */
  const filteredServices = services.filter((srv) => {
    if (filterCategory === 'uncategorized' && srv.category_id) return false;
    if (filterCategory && filterCategory !== 'uncategorized' && srv.category_id !== filterCategory) {
      return false;
    }
    if (filterStatus && srv.status !== filterStatus) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      if (
        !srv.title.toLowerCase().includes(q) &&
        !srv.slug.toLowerCase().includes(q) &&
        !srv.short_description.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  const canReorderServices = !searchQuery.trim() && !filterStatus;
  const serviceGroups: Array<{
    key: string;
    categoryId: string | null;
    title: string;
    enabled: boolean;
    items: ServiceRecord[];
  }> = [];

  for (const cat of categories) {
    if (filterCategory && filterCategory !== cat.id) continue;
    const items = filteredServices
      .filter((s) => s.category_id === cat.id)
      .sort((a, b) => a.sort_order - b.sort_order);
    if (items.length > 0 || !filterCategory) {
      serviceGroups.push({
        key: cat.id,
        categoryId: cat.id,
        title: cat.name,
        enabled: cat.enabled,
        items,
      });
    }
  }
  const uncategorizedItems = filteredServices
    .filter((s) => !s.category_id)
    .sort((a, b) => a.sort_order - b.sort_order);
  if (
    uncategorizedItems.length > 0 &&
    (!filterCategory || filterCategory === 'uncategorized')
  ) {
    serviceGroups.push({
      key: 'uncategorized',
      categoryId: null,
      title: 'Uncategorized',
      enabled: true,
      items: uncategorizedItems,
    });
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
            Website Content
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-semibold text-[#F4F6FA] sm:text-4xl">
            Services Management
          </h1>
          <p className="mt-1 text-xs text-[#A3B1C6]">
            Manage service categories, individual service pages, media galleries, and public Services
            page settings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/services"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#1d2b48] bg-[#0b1120] px-4 text-xs font-medium text-[#E7C65A] hover:border-[#D4AF37]/50"
          >
            View Live Page <ExternalLink className="h-3.5 w-3.5" />
          </a>
          {activeTab === 'services' && (
            <button
              type="button"
              onClick={() => {
                setServiceDraft(createEmptyServiceDraft(categories[0]?.id || ''));
                onDirtyChange(false);
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 text-xs font-semibold text-[#060911] hover:bg-[#E7C65A]"
            >
              <Plus className="h-4 w-4" /> Add Service
            </button>
          )}
        </div>
      </div>

      {/* Sub-module Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#1b2844] pb-3">
        {[
          {id: 'services' as const, label: `Individual Services (${services.length})`, icon: <Layers className="h-4 w-4" />},
          {id: 'categories' as const, label: `Service Categories (${categories.length})`, icon: <FolderKanban className="h-4 w-4" />},
          {id: 'settings' as const, label: 'Services Page Settings', icon: <Settings2 className="h-4 w-4" />},
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-[#D4AF37] text-[#060911]'
                : 'border border-[#1b2844] bg-[#0b1120] text-[#A3B1C6] hover:border-[#D4AF37]/40 hover:text-[#F4F6FA]'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* ==================== TAB A: SERVICE CATEGORIES ==================== */}
      {activeTab === 'categories' && (
        <div className="grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleSaveCategory}
            className="h-fit space-y-4 rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6 lg:col-span-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                {editingCategoryId ? 'Edit Category' : 'Add Category'}
              </h2>
              {editingCategoryId && (
                <button
                  type="button"
                  onClick={resetCategoryForm}
                  className="text-xs text-[#A3B1C6] hover:text-[#E7C65A]"
                >
                  Cancel
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Category Name *</label>
              <input
                type="text"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="e.g. Production & Technical"
                className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Slug <span className="text-[#6C7C96]">(auto if blank)</span>
              </label>
              <input
                type="text"
                value={catSlug}
                onChange={(e) => setCatSlug(e.target.value)}
                placeholder="production-and-technical"
                className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 font-mono text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Description</label>
              <textarea
                rows={3}
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="Shown under the category heading on the Services page..."
                className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Cover Image</label>
              {catCoverMedia?.url ? (
                <div className="mt-2 overflow-hidden rounded-lg border border-[#1b2844] bg-[#060911]">
                  <img
                    src={catCoverMedia.url}
                    alt={catCoverAlt || catName}
                    className="aspect-[16/9] w-full object-cover"
                  />
                </div>
              ) : (
                <div className="mt-2 flex aspect-[16/9] items-center justify-center rounded-lg border border-dashed border-[#1d2b48] bg-[#060911] text-[11px] text-[#6C7C96]">
                  No cover image selected
                </div>
              )}
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setPickerTarget({kind: 'category-cover'})}
                  className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#060911] px-3 text-xs text-[#E7C65A] hover:bg-[#D4AF37]/10"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {catCoverMedia ? 'Replace' : 'Select / Upload'}
                </button>
                {catCoverMedia && (
                  <button
                    type="button"
                    onClick={() => {
                      setCatCoverId(null);
                      setCatCoverMedia(null);
                    }}
                    className="inline-flex h-9 items-center rounded-lg border border-rose-500/35 px-3 text-xs text-rose-300"
                  >
                    Remove
                  </button>
                )}
              </div>
              <input
                type="text"
                value={catCoverAlt}
                onChange={(e) => setCatCoverAlt(e.target.value)}
                placeholder="Cover image alt text"
                className="mt-2 h-9 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#1d2b48] bg-[#060911] px-3 py-2.5 text-xs text-[#CBD5E1]">
              <span>Visible on public Services page</span>
              <input
                type="checkbox"
                checked={catEnabled}
                onChange={(e) => setCatEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#D4AF37]"
              />
            </label>

            <button
              type="submit"
              disabled={savingCategory}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-4 text-xs font-semibold text-[#060911] hover:bg-[#E7C65A] disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {savingCategory
                ? 'Saving...'
                : editingCategoryId
                  ? 'Update Category'
                  : 'Create Category'}
            </button>
          </form>

          <div className="space-y-4 rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6 lg:col-span-8">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                Category Order &amp; Visibility
              </h2>
              <p className="mt-1 text-xs text-[#A3B1C6]">
                Drag rows (or use arrows) to control category ordering on the public Services page.
              </p>
            </div>

            {categories.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#1d2b48] bg-[#060911] p-10 text-center text-xs text-[#6C7C96]">
                No service categories yet. Create your first category on the left.
              </div>
            ) : (
              <div className="space-y-3">
                {categories.map((cat, idx) => (
                  <div
                    key={cat.id}
                    draggable
                    onDragStart={() => setDragCategoryIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragCategoryIdx !== null && dragCategoryIdx !== idx) {
                        handleReorderCategories(dragCategoryIdx, idx);
                      }
                      setDragCategoryIdx(null);
                    }}
                    className="flex flex-wrap items-center gap-3 rounded-xl border border-[#1b2844] bg-[#060911] p-3.5"
                  >
                    <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-[#6C7C96]" />
                    {cat.cover_image?.url ? (
                      <img
                        src={cat.cover_image.url}
                        alt={cat.cover_image_alt || cat.name}
                        className="h-12 w-16 shrink-0 rounded-lg border border-[#1b2844] object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg border border-[#1b2844] bg-[#0b1120] text-[#6C7C96]">
                        <ImageIcon className="h-4 w-4" />
                      </div>
                    )}
                    <div className="min-w-[160px] flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-[#F4F6FA]">{cat.name}</p>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-medium uppercase ${
                            cat.enabled
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-slate-600/20 text-[#94A3B8]'
                          }`}
                        >
                          {cat.enabled ? 'Enabled' : 'Hidden'}
                        </span>
                      </div>
                      <p className="mt-0.5 font-mono text-[11px] text-[#6C7C96]">
                        /{cat.slug} · {cat.published_service_count ?? 0} published /{' '}
                        {cat.service_count ?? 0} total
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleReorderCategories(idx, idx - 1)}
                        className="flex h-8 w-8 items-center justify-center rounded border border-[#1d2b48] text-[#A3B1C6] hover:text-[#F4F6FA] disabled:opacity-30"
                        title="Move up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === categories.length - 1}
                        onClick={() => handleReorderCategories(idx, idx + 1)}
                        className="flex h-8 w-8 items-center justify-center rounded border border-[#1d2b48] text-[#A3B1C6] hover:text-[#F4F6FA] disabled:opacity-30"
                        title="Move down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewCategory(cat)}
                        className="inline-flex h-8 items-center gap-1 rounded border border-[#1d2b48] px-2.5 text-[11px] text-[#CBD5E1] hover:border-[#D4AF37]/50 hover:text-[#E7C65A]"
                      >
                        <Eye className="h-3 w-3" /> Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleCategoryEnabled(cat)}
                        className="inline-flex h-8 items-center rounded border border-[#1d2b48] px-2.5 text-[11px] text-[#CBD5E1] hover:border-[#D4AF37]/50"
                      >
                        {cat.enabled ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditCategory(cat)}
                        className="inline-flex h-8 items-center gap-1 rounded border border-[#1d2b48] px-2.5 text-[11px] text-[#CBD5E1] hover:border-[#D4AF37]/50 hover:text-[#E7C65A]"
                      >
                        <Edit3 className="h-3 w-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDeleteCategory({
                            category: cat,
                            reassignTo: categories.find((c) => c.id !== cat.id)?.id || '',
                          })
                        }
                        className="inline-flex h-8 items-center rounded border border-rose-500/35 px-2 text-[11px] text-rose-300 hover:bg-rose-950/50"
                        title="Delete category"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB B: INDIVIDUAL SERVICES ==================== */}
      {activeTab === 'services' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#1b2844] bg-[#0b1120] p-4">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6C7C96]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search services by title, slug, or description..."
                className="h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] pr-3 pl-9 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="h-10 rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
              <option value="uncategorized">Uncategorized</option>
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="h-10 rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
            >
              <option value="">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          {serviceGroups.length === 0 ? (
            <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-12 text-center text-sm text-[#A3B1C6]">
              No services match the current filters.
            </div>
          ) : (
            <div className="space-y-6">
              {serviceGroups.map((group) => (
                <div
                  key={group.key}
                  className="overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1b2844] bg-[#070b15] px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <h2 className="font-display text-xl font-semibold text-[#F4F6FA]">
                        {group.title}
                      </h2>
                      {!group.enabled && (
                        <span className="rounded bg-slate-600/20 px-1.5 py-0.5 text-[10px] uppercase text-[#94A3B8]">
                          Category Hidden
                        </span>
                      )}
                      <span className="font-mono text-[11px] text-[#6C7C96]">
                        {group.items.length} service{group.items.length === 1 ? '' : 's'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setServiceDraft(createEmptyServiceDraft(group.categoryId || ''))
                      }
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#D4AF37]/40 px-2.5 text-[11px] font-medium text-[#E7C65A] hover:bg-[#D4AF37]/10"
                    >
                      <Plus className="h-3 w-3" /> Add in {group.title}
                    </button>
                  </div>

                  {group.items.length === 0 ? (
                    <p className="p-6 text-xs text-[#6C7C96]">No services in this category yet.</p>
                  ) : (
                    <div className="divide-y divide-[#1b2844]/70">
                      {group.items.map((srv, idx) => (
                        <div
                          key={srv.id}
                          draggable={canReorderServices}
                          onDragStart={() =>
                            canReorderServices && setDragService({groupKey: group.key, index: idx})
                          }
                          onDragOver={(e) => canReorderServices && e.preventDefault()}
                          onDrop={() => {
                            if (
                              canReorderServices &&
                              dragService &&
                              dragService.groupKey === group.key &&
                              dragService.index !== idx
                            ) {
                              handleReorderGroupServices(
                                group.categoryId,
                                group.items,
                                dragService.index,
                                idx,
                              );
                            }
                            setDragService(null);
                          }}
                          className="flex flex-wrap items-center gap-3 px-5 py-3.5 hover:bg-[#10192e]/35"
                        >
                          {canReorderServices && (
                            <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-[#6C7C96]" />
                          )}
                          {srv.main_image?.url ? (
                            <img
                              src={srv.main_image.url}
                              alt={srv.main_image_alt || srv.title}
                              className="h-12 w-16 shrink-0 rounded-lg border border-[#1b2844] object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg border border-[#1b2844] bg-[#060911] text-[#6C7C96]">
                              <ImageIcon className="h-4 w-4" />
                            </div>
                          )}

                          <div className="min-w-[180px] flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setServiceDraft(serviceToDraft(srv));
                                  onDirtyChange(false);
                                }}
                                className="text-left text-sm font-semibold text-[#F4F6FA] hover:text-[#E7C65A]"
                              >
                                {srv.title}
                              </button>
                              <span
                                className={`font-mono text-[10px] uppercase ${
                                  srv.status === 'published'
                                    ? 'text-emerald-400'
                                    : 'text-[#E7C65A]'
                                }`}
                              >
                                {srv.status}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate font-mono text-[11px] text-[#6C7C96]">
                              /services/{srv.slug}
                              {srv.gallery.length > 0 ? ` · ${srv.gallery.length} gallery photos` : ''}
                              {srv.embedded_media.length > 0
                                ? ` · ${srv.embedded_media.length} video/media`
                                : ''}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {canReorderServices && (
                              <>
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() =>
                                    handleReorderGroupServices(
                                      group.categoryId,
                                      group.items,
                                      idx,
                                      idx - 1,
                                    )
                                  }
                                  className="flex h-8 w-8 items-center justify-center rounded border border-[#1d2b48] text-[#A3B1C6] hover:text-[#F4F6FA] disabled:opacity-30"
                                  title="Move up"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === group.items.length - 1}
                                  onClick={() =>
                                    handleReorderGroupServices(
                                      group.categoryId,
                                      group.items,
                                      idx,
                                      idx + 1,
                                    )
                                  }
                                  className="flex h-8 w-8 items-center justify-center rounded border border-[#1d2b48] text-[#A3B1C6] hover:text-[#F4F6FA] disabled:opacity-30"
                                  title="Move down"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => handleOpenServicePreview(srv)}
                              className="inline-flex h-8 items-center gap-1 rounded border border-[#1d2b48] px-2.5 text-[11px] text-[#E7C65A] hover:border-[#D4AF37]/50"
                            >
                              <Eye className="h-3 w-3" /> Preview
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setServiceDraft(serviceToDraft(srv));
                                onDirtyChange(false);
                              }}
                              className="inline-flex h-8 items-center gap-1 rounded border border-[#1d2b48] px-2.5 text-[11px] text-[#CBD5E1] hover:border-[#D4AF37]/50"
                            >
                              <Edit3 className="h-3 w-3" /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQuickToggleServiceStatus(srv)}
                              className={`inline-flex h-8 items-center rounded border px-2.5 text-[11px] ${
                                srv.status === 'published'
                                  ? 'border-amber-500/40 text-amber-300 hover:bg-amber-950/40'
                                  : 'border-emerald-500/40 text-emerald-300 hover:bg-emerald-950/40'
                              }`}
                            >
                              {srv.status === 'published' ? 'Unpublish' : 'Publish'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteService(srv)}
                              className="inline-flex h-8 items-center rounded border border-rose-500/35 px-2 text-[11px] text-rose-300 hover:bg-rose-950/50"
                              title="Delete service"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB C: SERVICES PAGE SETTINGS ==================== */}
      {activeTab === 'settings' && (
        <form onSubmit={handleSavePageSettings} className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6 lg:col-span-7">
            <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
              Page Header &amp; Sections
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">Eyebrow Label</label>
                <input
                  type="text"
                  value={pageSettings.eyebrow}
                  onChange={(e) => {
                    setPageSettings({...pageSettings, eyebrow: e.target.value});
                    onDirtyChange(true);
                  }}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">Main Page Heading</label>
                <input
                  type="text"
                  required
                  value={pageSettings.heading}
                  onChange={(e) => {
                    setPageSettings({...pageSettings, heading: e.target.value});
                    onDirtyChange(true);
                  }}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Introductory Description
              </label>
              <textarea
                rows={3}
                value={pageSettings.description}
                onChange={(e) => {
                  setPageSettings({...pageSettings, description: e.target.value});
                  onDirtyChange(true);
                }}
                className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="grid gap-4 border-t border-[#1b2844] pt-5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  Section Heading <span className="text-[#6C7C96]">(optional)</span>
                </label>
                <input
                  type="text"
                  value={pageSettings.services_section_heading}
                  onChange={(e) => {
                    setPageSettings({...pageSettings, services_section_heading: e.target.value});
                    onDirtyChange(true);
                  }}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  Category Presentation
                </label>
                <select
                  value={pageSettings.category_display_mode}
                  onChange={(e) => {
                    setPageSettings({
                      ...pageSettings,
                      category_display_mode: e.target.value as ServicesCategoryDisplayMode,
                    });
                    onDirtyChange(true);
                  }}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                >
                  <option value="grouped">Grouped by Category</option>
                  <option value="flat">Single Combined Grid</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Section Supporting Text <span className="text-[#6C7C96]">(optional)</span>
              </label>
              <textarea
                rows={2}
                value={pageSettings.services_section_description}
                onChange={(e) => {
                  setPageSettings({...pageSettings, services_section_description: e.target.value});
                  onDirtyChange(true);
                }}
                className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 py-3 text-xs text-[#CBD5E1]">
              <span>Show category cover banners when grouped</span>
              <input
                type="checkbox"
                checked={pageSettings.show_category_covers}
                onChange={(e) => {
                  setPageSettings({...pageSettings, show_category_covers: e.target.checked});
                  onDirtyChange(true);
                }}
                className="h-4 w-4 accent-[#D4AF37]"
              />
            </label>

            <div className="space-y-4 border-t border-[#1b2844] pt-5">
              <h3 className="font-display text-xl font-semibold text-[#F4F6FA]">Closing Callout</h3>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">Closing Heading</label>
                <input
                  type="text"
                  value={pageSettings.closing_heading}
                  onChange={(e) => {
                    setPageSettings({...pageSettings, closing_heading: e.target.value});
                    onDirtyChange(true);
                  }}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">Button Label</label>
                  <input
                    type="text"
                    value={pageSettings.closing_cta_label}
                    onChange={(e) => {
                      setPageSettings({...pageSettings, closing_cta_label: e.target.value});
                      onDirtyChange(true);
                    }}
                    className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">Button Link</label>
                  <input
                    type="text"
                    value={pageSettings.closing_cta_href}
                    onChange={(e) => {
                      setPageSettings({...pageSettings, closing_cta_href: e.target.value});
                      onDirtyChange(true);
                    }}
                    placeholder="/contact"
                    className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 font-mono text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#D4AF37] px-6 text-xs font-semibold text-[#060911] hover:bg-[#E7C65A] disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {savingSettings ? 'Saving...' : 'Save Page Settings'}
            </button>
          </div>

          <div className="space-y-4 rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6 lg:col-span-5 h-fit">
            <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
              Hero / Banner Image
            </h2>
            <p className="text-xs text-[#A3B1C6]">
              Optional wide banner displayed behind or beside the Services page introduction.
            </p>
            {pageSettings.hero_image?.url ? (
              <div className="overflow-hidden rounded-xl border border-[#1b2844] bg-[#060911]">
                <img
                  src={pageSettings.hero_image.url}
                  alt={pageSettings.hero_image_alt || pageSettings.heading}
                  className="aspect-[16/9] w-full object-cover"
                />
              </div>
            ) : (
              <div className="flex aspect-[16/9] items-center justify-center rounded-xl border border-dashed border-[#1d2b48] bg-[#060911] text-xs text-[#6C7C96]">
                No banner image selected (uses clean dark navy header)
              </div>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPickerTarget({kind: 'page-hero'})}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#D4AF37]/45 bg-[#060911] px-4 text-xs font-medium text-[#E7C65A] hover:bg-[#D4AF37]/10"
              >
                <Upload className="h-3.5 w-3.5" />
                {pageSettings.hero_image ? 'Replace Banner' : 'Select / Upload Banner'}
              </button>
              {pageSettings.hero_image && (
                <button
                  type="button"
                  onClick={() => {
                    setPageSettings({
                      ...pageSettings,
                      hero_image_id: null,
                      hero_image: null,
                    });
                    onDirtyChange(true);
                  }}
                  className="inline-flex h-10 items-center rounded-lg border border-rose-500/35 px-3 text-xs text-rose-300"
                >
                  Remove
                </button>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Banner Alt Text</label>
              <input
                type="text"
                value={pageSettings.hero_image_alt}
                onChange={(e) => {
                  setPageSettings({...pageSettings, hero_image_alt: e.target.value});
                  onDirtyChange(true);
                }}
                placeholder="Alt text for Services hero banner"
                className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>
        </form>
      )}

      {/* Shared Media Picker Modal */}
      {pickerTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-[#1b2844] bg-[#060911] p-5">
            <div className="mb-4 flex items-center justify-between border-b border-[#1b2844] pb-3">
              <h3 className="font-display text-xl font-semibold text-[#F4F6FA]">
                Select or Upload Image
              </h3>
              <button
                type="button"
                onClick={() => setPickerTarget(null)}
                className="rounded-lg border border-[#1d2b48] p-1.5 text-[#A3B1C6] hover:text-[#F4F6FA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <MediaLibraryView
              pickerMode
              onSelectMedia={handleMediaSelected}
              onClosePicker={() => setPickerTarget(null)}
              onNotify={onNotify}
            />
          </div>
        </div>
      )}

      {/* Category Presentation Preview Modal */}
      {previewCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-[#0b1120]">
            {previewCategory.cover_image?.url && (
              <div className="relative aspect-[16/7] w-full overflow-hidden bg-[#060911]">
                <img
                  src={previewCategory.cover_image.url}
                  alt={previewCategory.cover_image_alt || previewCategory.name}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b1120] via-[#0b1120]/30 to-transparent" />
              </div>
            )}
            <div className="p-6">
              <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
                Category Preview
              </p>
              <h3 className="mt-1.5 font-display text-2xl font-semibold text-[#F4F6FA]">
                {previewCategory.name}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#A3B1C6]">
                {previewCategory.description || 'No description added yet.'}
              </p>
              <div className="mt-5 flex items-center justify-between border-t border-[#1b2844] pt-4 text-[11px] text-[#6C7C96]">
                <span>{previewCategory.published_service_count ?? 0} published services</span>
                <button
                  type="button"
                  onClick={() => setPreviewCategory(null)}
                  className="rounded-lg bg-[#D4AF37] px-4 py-1.5 text-xs font-semibold text-[#060911]"
                >
                  Close Preview
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Preview Service Link Modal */}
      {previewInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                  Preview: {previewInfo.title}
                </h3>
                <p className="mt-1 text-xs text-[#A3B1C6]">
                  {previewInfo.isDraft
                    ? 'Private preview link for this draft service (expires in 1 hour).'
                    : 'Live published service page.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewInfo(null)}
                className="text-[#6C7C96] hover:text-[#F4F6FA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-4 truncate rounded-lg border border-[#1d2b48] bg-[#060911] px-3 py-2 font-mono text-[11px] text-[#E7C65A]">
              {previewInfo.url}
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPreviewInfo(null)}
                className="h-10 rounded-lg border border-[#1d2b48] px-4 text-xs text-[#CBD5E1]"
              >
                Close
              </button>
              <a
                href={previewInfo.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setPreviewInfo(null)}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 text-xs font-semibold text-[#060911] hover:bg-[#E7C65A]"
              >
                Open Preview <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Service Modal */}
      {confirmDeleteService && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
            <h3 className="font-display text-2xl font-semibold text-[#F4F6FA]">
              Delete Service?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#A3B1C6]">
              Delete <strong className="text-[#F4F6FA]">{confirmDeleteService.title}</strong> from
              the Services page? Underlying images in the Media Library and R2 storage will{' '}
              <strong className="text-[#CBD5E1]">not</strong> be deleted.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDeleteService(null)}
                className="h-10 rounded-lg border border-[#1d2b48] px-4 text-xs text-[#CBD5E1]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteService}
                className="h-10 rounded-lg bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Delete Service
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Category Modal */}
      {confirmDeleteCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
            <h3 className="font-display text-2xl font-semibold text-[#F4F6FA]">
              Delete Category?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#A3B1C6]">
              Deleting{' '}
              <strong className="text-[#F4F6FA]">{confirmDeleteCategory.category.name}</strong> will
              keep all services and media intact. Optionally move its services to another category:
            </p>
            <select
              value={confirmDeleteCategory.reassignTo}
              onChange={(e) =>
                setConfirmDeleteCategory({...confirmDeleteCategory, reassignTo: e.target.value})
              }
              className="mt-4 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
            >
              <option value="">Leave services uncategorized</option>
              {categories
                .filter((c) => c.id !== confirmDeleteCategory.category.id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    Move to {c.name}
                  </option>
                ))}
            </select>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDeleteCategory(null)}
                className="h-10 rounded-lg border border-[#1d2b48] px-4 text-xs text-[#CBD5E1]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteCategory}
                className="h-10 rounded-lg bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Delete Category
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
