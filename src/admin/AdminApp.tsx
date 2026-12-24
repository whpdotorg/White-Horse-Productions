import React, {useCallback, useEffect, useState} from 'react';
import {
  AlertTriangle,
  Archive,
  Briefcase,
  Building2,
  CheckCircle2,
  Edit3,
  ExternalLink,
  FilePlus2,
  FileText,
  FolderKanban,
  Home,
  Image as ImageIcon,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  Settings as SettingsIcon,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AdminSessionInfo,
  CategoryRecord,
  DashboardStats,
  PostRecord,
} from '../../worker/types.ts';
import {BrandLogo} from '../components/BrandLogo.tsx';
import {formatEventDateRange} from '../utils/eventDate.ts';
import {AboutEditor} from './AboutEditor.tsx';
import {AdminAuthGate} from './AdminAuthGate.tsx';
import {HomepageEditor} from './HomepageEditor.tsx';
import {adminApi, AdminApiError, clearMemoryAdminToken} from './adminApi.ts';
import {CategoriesView} from './CategoriesView.tsx';
import {FeaturedWorksManager} from './FeaturedWorksManager.tsx';
import {MediaLibraryView} from './MediaLibraryView.tsx';
import {PostEditor} from './PostEditor.tsx';
import {ServicesManager} from './ServicesManager.tsx';
import {SettingsView} from './SettingsView.tsx';

type AdminSection =
  | 'dashboard'
  | 'homepage'
  | 'about'
  | 'services'
  | 'works'
  | 'featured-works'
  | 'media'
  | 'settings';

type WorksTab = 'posts' | 'editor' | 'categories';

interface PendingNavTarget {
  section: AdminSection;
  worksTab?: WorksTab;
  targetId?: string | null;
}

interface AdminAppProps {
  onExitToPublic: () => void;
}

export const AdminApp: React.FC<AdminAppProps> = ({onExitToPublic}) => {
  const [session, setSession] = useState<AdminSessionInfo | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [section, setSection] = useState<AdminSection>('dashboard');
  const [worksTab, setWorksTab] = useState<WorksTab>('posts');
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editorDirty, setEditorDirty] = useState(false);
  const [pendingNav, setPendingNav] = useState<PendingNavTarget | null>(null);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<{message: string; type: 'success' | 'error'} | null>(null);

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [defaultAuthor, setDefaultAuthor] = useState('White Horse Productions');

  // All Posts state
  const [posts, setPosts] = useState<PostRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [postSearch, setPostSearch] = useState('');
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [postsLoaded, setPostsLoaded] = useState(false);
  const [postsError, setPostsError] = useState<{
    message: string;
    status?: number;
    code?: string;
  } | null>(null);
  const [confirmDeletePost, setConfirmDeletePost] = useState<PostRecord | null>(null);

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({message, type});
    window.setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 4000);
  }, []);

  const verifySession = useCallback(async () => {
    setCheckingAuth(true);
    try {
      const res = await adminApi.getSession();
      setSession(res.session);
      setAuthError(res.error ?? null);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to verify session.');
    } finally {
      setCheckingAuth(false);
    }
  }, []);

  useEffect(() => {
    verifySession();
    document.title = 'White Horse Productions CMS';
  }, [verifySession]);

  const loadDashboard = useCallback(async () => {
    try {
      const [statsRes, settingsRes] = await Promise.all([
        adminApi.getDashboardStats(),
        adminApi.getSettings(),
      ]);
      setStats(statsRes.stats);
      setDefaultAuthor(settingsRes.settings.default_author || 'White Horse Productions');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load dashboard stats.', 'error');
    }
  }, [notify]);

  const loadPostsList = useCallback(async () => {
    setLoadingPosts(true);
    setPostsError(null);
    try {
      const [postsRes, catRes] = await Promise.all([
        adminApi.listPosts({
          status: statusFilter || undefined,
          categoryId: categoryFilter || undefined,
          search: postSearch || undefined,
          limit: 100,
        }),
        adminApi.listCategories(),
      ]);
      setPosts(postsRes.posts);
      setCategories(catRes.categories);
      setPostsLoaded(true);
    } catch (err) {
      setPostsLoaded(false);
      if (err instanceof AdminApiError) {
        const code =
          typeof err.details?.code === 'string' && err.details.code
            ? err.details.code
            : undefined;
        setPostsError({
          message: err.message,
          status: err.status,
          code,
        });
        notify(err.message, 'error');
      } else {
        const message = err instanceof Error ? err.message : 'Unable to load articles.';
        setPostsError({message});
        notify(message, 'error');
      }
    } finally {
      setLoadingPosts(false);
    }
  }, [statusFilter, categoryFilter, postSearch, notify]);

  useEffect(() => {
    if (!session?.authenticated) return;
    if (section === 'dashboard') loadDashboard();
    if (section === 'works' && worksTab === 'posts') loadPostsList();
  }, [session?.authenticated, section, worksTab, loadDashboard, loadPostsList]);

  const navigateSection = (
    target: AdminSection,
    options?: {worksTab?: WorksTab; targetId?: string | null},
  ) => {
    setMobileMenuOpen(false);
    const nextWorksTab = options?.worksTab ?? (target === 'works' ? 'posts' : worksTab);
    const nextTargetId = options?.targetId ?? null;
    const inEditor =
      section === 'homepage' ||
      section === 'about' ||
      section === 'services' ||
      section === 'featured-works' ||
      section === 'settings' ||
      (section === 'works' && worksTab === 'editor');

    const isDifferentDestination =
      target !== section ||
      (target === 'works' && nextWorksTab !== worksTab) ||
      (target === 'works' && nextWorksTab === 'editor' && nextTargetId !== editingPostId);

    if (inEditor && editorDirty && isDifferentDestination) {
      setPendingNav({
        section: target,
        worksTab: target === 'works' ? nextWorksTab : undefined,
        targetId: nextTargetId,
      });
      return;
    }

    setEditorDirty(false);
    if (target === 'works') {
      setWorksTab(nextWorksTab);
      setEditingPostId(nextTargetId);
    } else {
      setEditingPostId(null);
    }
    setSection(target);
  };

  const handleConfirmPendingNav = () => {
    if (!pendingNav) return;
    setEditorDirty(false);
    if (pendingNav.section === 'works') {
      setWorksTab(pendingNav.worksTab ?? 'posts');
      setEditingPostId(pendingNav.targetId ?? null);
    } else {
      setEditingPostId(null);
    }
    setSection(pendingNav.section);
    setPendingNav(null);
  };

  const handleLogout = () => {
    clearMemoryAdminToken();
    if (session?.mode === 'cloudflare-access') {
      window.location.assign('/cdn-cgi/access/logout');
      return;
    }
    setSession((prev) =>
      prev
        ? {
            ...prev,
            authenticated: false,
            administrator: null,
            email: null,
          }
        : null,
    );
  };

  const handleQuickStatus = async (
    post: PostRecord,
    action: 'publish' | 'unpublish' | 'archive',
  ) => {
    try {
      if (action === 'publish') await adminApi.publishPost(post.id);
      if (action === 'unpublish') await adminApi.unpublishPost(post.id);
      if (action === 'archive') await adminApi.archivePost(post.id);
      notify(`Updated "${post.title}".`, 'success');
      await loadPostsList();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update post status.', 'error');
    }
  };

  const handleDeletePostConfirm = async () => {
    if (!confirmDeletePost) return;
    const target = confirmDeletePost;
    setConfirmDeletePost(null);
    try {
      await adminApi.deletePost(target.id);
      setPosts((prev) => prev.filter((p) => p.id !== target.id));
      notify(`Deleted "${target.title}".`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to delete post.', 'error');
    }
  };

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#060911] px-6 text-center text-sm text-[#A3B1C6]">
        <BrandLogo variant="full" size="loading" priority />
        <span>Verifying administrator session...</span>
      </div>
    );
  }

  if (!session || !session.authenticated) {
    return (
      <AdminAuthGate
        session={
          session || {
            authenticated: false,
            mode: 'local-session',
            needsSetup: false,
            administrator: null,
            email: null,
          }
        }
        errorMessage={authError}
        onAuthenticated={(newSession) => setSession(newSession)}
        onExitToPublic={onExitToPublic}
      />
    );
  }

  const navGroups: Array<{
    heading?: string;
    items: Array<{id: AdminSection; label: string; icon: React.ReactNode}>;
  }> = [
    {
      items: [
        {id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" />},
      ],
    },
    {
      heading: 'Website Content',
      items: [
        {id: 'homepage', label: 'Homepage', icon: <Home className="h-4 w-4" />},
        {id: 'about', label: 'About Us', icon: <Building2 className="h-4 w-4" />},
        {id: 'services', label: 'Services', icon: <Briefcase className="h-4 w-4" />},
        {id: 'works', label: 'Works', icon: <FileText className="h-4 w-4" />},
        {id: 'featured-works', label: 'Featured Works', icon: <Images className="h-4 w-4" />},
      ],
    },
    {
      heading: 'Media',
      items: [
        {id: 'media', label: 'Media Library', icon: <ImageIcon className="h-4 w-4" />},
      ],
    },
    {
      heading: 'Administration',
      items: [
        {id: 'settings', label: 'Settings', icon: <SettingsIcon className="h-4 w-4" />},
      ],
    },
  ];

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between overflow-y-auto p-5">
      <div>
        <div className="border-b border-[#1b2844] pb-5">
          <BrandLogo variant="full" size="sidebar" priority />
          <p className="mt-2.5 text-[10px] font-medium uppercase tracking-[0.22em] text-[#D4AF37]">
            Studio Editorial CMS
          </p>
        </div>

        <nav aria-label="CMS Navigation" className="mt-6 space-y-5">
          {navGroups.map((group, groupIdx) => (
            <div key={group.heading ?? `group-${groupIdx}`}>
              {group.heading && (
                <p className="mb-2 px-3.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#6C7C96]">
                  {group.heading}
                </p>
              )}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        navigateSection(item.id, item.id === 'works' ? {worksTab: 'posts'} : undefined)
                      }
                      className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-xs font-medium transition-colors ${
                        active
                          ? 'bg-[#D4AF37] text-[#060911]'
                          : 'text-[#A3B1C6] hover:bg-[#10192e] hover:text-[#F4F6FA]'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="mt-6 border-t border-[#1b2844] pt-5 space-y-1">
          <button
            type="button"
            onClick={onExitToPublic}
            className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-xs font-medium text-[#A3B1C6] hover:bg-[#10192e] hover:text-[#E7C65A]"
          >
            <ExternalLink className="h-4 w-4" />
            <span>View Website</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-xs font-medium text-[#A3B1C6] hover:bg-rose-950/40 hover:text-rose-300"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      <div className="border-t border-[#1b2844] pt-4 text-[11px] text-[#6C7C96]">
        <p className="truncate font-medium text-[#CBD5E1]">{session.email || session.administrator}</p>
        <p className="mt-0.5">
          {session.mode === 'cloudflare-access' ? 'Cloudflare Access' : 'Studio Admin Session'}
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#060911] text-[#F4F6FA]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#1b2844] bg-[#070b15] lg:block">
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {/* Mobile Header + Drawer */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="flex h-16 items-center justify-between border-b border-[#1b2844] bg-[#070b15] px-4 lg:hidden">
          <div className="flex items-center gap-2.5">
            <BrandLogo variant="full" size="header-mobile" priority />
            <span className="border-l border-[#1b2844] pl-2.5 text-[10px] font-medium uppercase tracking-[0.18em] text-[#D4AF37]">
              CMS
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#1d2b48] text-[#F4F6FA]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>

        {mobileMenuOpen && (
          <div className="border-b border-[#1b2844] bg-[#070b15] lg:hidden">
            {SidebarContent}
          </div>
        )}

        {/* Toast Banner */}
        {toast && (
          <div className="fixed right-6 bottom-6 z-50 flex items-center gap-2.5 rounded-xl border border-[#D4AF37]/40 bg-[#0b1120] px-4 py-3 text-xs shadow-2xl">
            <CheckCircle2
              className={`h-4 w-4 ${toast.type === 'error' ? 'text-rose-400' : 'text-emerald-400'}`}
            />
            <span className={toast.type === 'error' ? 'text-rose-200' : 'text-[#F4F6FA]'}>
              {toast.message}
            </span>
          </div>
        )}

        {/* Main Workspace */}
        <main className="flex-1 p-6 lg:p-10">
          <div className="mx-auto max-w-6xl">
            {/* DASHBOARD OVERVIEW */}
            {section === 'dashboard' && (
              <div className="space-y-8">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
                      Blog Overview
                    </p>
                    <h1 className="mt-2 font-display text-4xl font-semibold text-[#F4F6FA]">
                      Blog Dashboard
                    </h1>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => navigateSection('works', {worksTab: 'editor', targetId: null})}
                      className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#D4AF37] px-4 text-xs font-semibold text-[#060911] hover:bg-[#E7C65A]"
                    >
                      <FilePlus2 className="h-4 w-4" /> Create New Post
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateSection('services')}
                      className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#1d2b48] bg-[#0b1120] px-4 text-xs font-medium text-[#CBD5E1] hover:border-[#D4AF37]/50"
                    >
                      Manage Services
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateSection('works', {worksTab: 'categories'})}
                      className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#1d2b48] bg-[#0b1120] px-4 text-xs font-medium text-[#CBD5E1] hover:border-[#D4AF37]/50"
                    >
                      Manage Categories
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateSection('media')}
                      className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#1d2b48] bg-[#0b1120] px-4 text-xs font-medium text-[#CBD5E1] hover:border-[#D4AF37]/50"
                    >
                      Upload Media
                    </button>
                    <button
                      type="button"
                      onClick={onExitToPublic}
                      className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#1d2b48] bg-[#0b1120] px-4 text-xs font-medium text-[#E7C65A] hover:border-[#D4AF37]/50"
                    >
                      View Website <ExternalLink className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Stat Cards */}
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
                    <p className="text-xs font-medium text-[#A3B1C6]">Total Articles</p>
                    <p className="mt-2 font-display text-4xl font-semibold text-[#F4F6FA] tabular-nums">
                      {stats?.totalArticles ?? '—'}
                    </p>
                    <p className="mt-2 font-mono text-[11px] text-[#6C7C96] tabular-nums">
                      {stats?.totalCategories ?? 0} categories · {stats?.totalMedia ?? 0} media
                      assets
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
                    <p className="text-xs font-medium text-[#A3B1C6]">Published Articles</p>
                    <p className="mt-2 font-display text-4xl font-semibold text-[#E7C65A] tabular-nums">
                      {stats?.publishedArticles ?? '—'}
                    </p>
                    <p className="mt-2 text-[11px] text-[#6C7C96]">
                      Live at /works and indexed in sitemap.xml
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
                    <p className="text-xs font-medium text-[#A3B1C6]">Draft Articles</p>
                    <p className="mt-2 font-display text-4xl font-semibold text-[#CBD5E1] tabular-nums">
                      {stats?.draftArticles ?? '—'}
                    </p>
                    <p className="mt-2 font-mono text-[11px] text-[#6C7C96] tabular-nums">
                      {stats?.archivedArticles ?? 0} archived
                    </p>
                  </div>
                </div>

                {/* Recent Lists */}
                <div className="grid gap-6 lg:grid-cols-2">
                  <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
                    <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                      Recently Edited
                    </h2>
                    <div className="mt-4 divide-y divide-[#1b2844]/70">
                      {(stats?.recentlyEdited || []).length === 0 ? (
                        <p className="py-4 text-xs text-[#6C7C96]">No edited articles yet.</p>
                      ) : (
                        stats?.recentlyEdited.map((p) => (
                          <div
                            key={p.id}
                            onClick={() => navigateSection('works', {worksTab: 'editor', targetId: p.id})}
                            className="flex cursor-pointer items-center justify-between gap-4 py-3 hover:text-[#E7C65A]"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-[#F4F6FA]">
                                {p.title}
                              </p>
                              <p className="mt-0.5 text-[11px] text-[#6C7C96]">
                                <span className="uppercase text-[#D4AF37]">{p.status}</span>
                                {formatEventDateRange(p.event_start_date, p.event_end_date)
                                  ? ` · ${formatEventDateRange(p.event_start_date, p.event_end_date)}`
                                  : ''}
                              </p>
                            </div>
                            <Edit3 className="h-4 w-4 shrink-0 text-[#6C7C96]" />
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
                    <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                      Recently Published
                    </h2>
                    <div className="mt-4 divide-y divide-[#1b2844]/70">
                      {(stats?.recentlyPublished || []).length === 0 ? (
                        <p className="py-4 text-xs text-[#6C7C96]">No published articles yet.</p>
                      ) : (
                        stats?.recentlyPublished.map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between gap-4 py-3"
                          >
                            <div
                              onClick={() => navigateSection('works', {worksTab: 'editor', targetId: p.id})}
                              className="min-w-0 cursor-pointer"
                            >
                              <p className="truncate text-sm font-medium text-[#F4F6FA] hover:text-[#E7C65A]">
                                {p.title}
                              </p>
                              <p className="mt-0.5 font-mono text-[11px] text-[#6C7C96] tabular-nums">
                                {formatEventDateRange(p.event_start_date, p.event_end_date) ||
                                  'No event date'}
                              </p>
                            </div>
                            <a
                              href={`/blog/${p.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-[#E7C65A] hover:underline"
                            >
                              Live <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SERVICES MANAGEMENT */}
            {section === 'services' && (
              <ServicesManager onNotify={notify} onDirtyChange={setEditorDirty} />
            )}

            {/* WORKS MODULE (All Posts | Add New Post | Categories) */}
            {section === 'works' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
                      Website Content
                    </p>
                    <h1 className="mt-1 font-display text-3xl font-semibold text-[#F4F6FA]">
                      Works
                    </h1>
                    <p className="mt-1 text-xs text-[#A3B1C6]">
                      Manage portfolio articles, create new posts, and organise Works categories.
                    </p>
                  </div>
                </div>

                {/* Works Sub-Navigation Tabs */}
                <div
                  role="tablist"
                  aria-label="Works module views"
                  className="flex flex-wrap gap-2 border-b border-[#1b2844] pb-3"
                >
                  {(
                    [
                      {id: 'posts' as WorksTab, label: 'All Posts', icon: <FileText className="h-3.5 w-3.5" />},
                      {
                        id: 'editor' as WorksTab,
                        label: editingPostId ? 'Edit Post' : 'Add New Post',
                        icon: <FilePlus2 className="h-3.5 w-3.5" />,
                      },
                      {
                        id: 'categories' as WorksTab,
                        label: 'Categories',
                        icon: <FolderKanban className="h-3.5 w-3.5" />,
                      },
                    ]
                  ).map((tab) => {
                    const active = worksTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() =>
                          navigateSection('works', {
                            worksTab: tab.id,
                            targetId: tab.id === 'editor' ? null : undefined,
                          })
                        }
                        className={`inline-flex h-9 items-center gap-2 rounded-lg px-4 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-[#D4AF37] text-[#060911]'
                            : 'border border-[#1d2b48] bg-[#0b1120] text-[#A3B1C6] hover:border-[#D4AF37]/50 hover:text-[#F4F6FA]'
                        }`}
                      >
                        {tab.icon}
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* ALL POSTS */}
                {worksTab === 'posts' && (
                  <div className="space-y-6">
                    <div className="flex flex-wrap items-center justify-end gap-4">
                      <button
                        type="button"
                        onClick={() => navigateSection('works', {worksTab: 'editor', targetId: null})}
                        className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#D4AF37] px-4 text-xs font-semibold text-[#060911] hover:bg-[#E7C65A]"
                      >
                        <FilePlus2 className="h-4 w-4" /> Add New Post
                      </button>
                    </div>

                    {/* Filters */}
                    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#1b2844] bg-[#0b1120] p-4">
                      <div className="relative flex-1 min-w-[200px]">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6C7C96]" />
                        <input
                          type="search"
                          value={postSearch}
                          onChange={(e) => setPostSearch(e.target.value)}
                          placeholder="Search by title, slug, or author..."
                          className="h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] pr-3 pl-9 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>

                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="h-10 rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                      >
                        <option value="">All Statuses</option>
                        <option value="published">Published</option>
                        <option value="draft">Draft</option>
                        <option value="archived">Archived</option>
                      </select>

                      <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="h-10 rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                      >
                        <option value="">All Categories</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Posts Table */}
                    <div className="overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120]">
                      {loadingPosts ? (
                        <div className="p-8 text-center text-xs text-[#A3B1C6]">
                          Loading articles...
                        </div>
                      ) : postsError ? (
                        <div
                          role="alert"
                          className="flex flex-col items-center justify-center gap-3 p-10 text-center"
                        >
                          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-red-500/30 bg-red-500/10 text-red-400">
                            <AlertTriangle className="h-5 w-5" />
                          </div>
                          <div className="space-y-1">
                            <h3 className="text-sm font-semibold text-[#F4F6FA]">
                              {postsError.status === 401 || postsError.status === 403
                                ? 'Authentication required to load articles'
                                : postsError.code === 'DATABASE_SCHEMA_ERROR'
                                  ? 'Database schema error while loading articles'
                                  : postsError.code === 'DATABASE_QUERY_LIMIT'
                                    ? 'Database query limit exceeded while loading articles'
                                    : postsError.code === 'DATABASE_ERROR'
                                      ? 'Database error while loading articles'
                                      : 'Unable to load articles'}
                            </h3>
                            <p className="max-w-lg text-xs text-[#A3B1C6]">
                              {postsError.message}
                            </p>
                            {(postsError.status || postsError.code) && (
                              <p className="font-mono text-[11px] text-[#6C7C96]">
                                {[
                                  postsError.status ? `HTTP ${postsError.status}` : null,
                                  postsError.code ? `Code: ${postsError.code}` : null,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={loadPostsList}
                            className="mt-1 inline-flex h-9 items-center gap-2 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-4 text-xs font-medium text-[#E7C65A] hover:bg-[#D4AF37]/20"
                          >
                            <RefreshCw className="h-3.5 w-3.5" /> Retry
                          </button>
                        </div>
                      ) : postsLoaded && posts.length === 0 ? (
                        <div className="p-12 text-center text-sm text-[#A3B1C6]">
                          {statusFilter || categoryFilter || postSearch.trim()
                            ? 'No articles match the current filters.'
                            : 'No articles exist in the database yet.'}
                        </div>
                      ) : !postsLoaded ? (
                        <div className="p-12 text-center text-xs text-[#A3B1C6]">
                          Articles have not loaded yet.
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b border-[#1b2844] bg-[#070b15] text-[#6C7C96]">
                                <th className="px-5 py-3.5 font-medium">Article</th>
                                <th className="px-4 py-3.5 font-medium">Categories</th>
                                <th className="px-4 py-3.5 font-medium">Status</th>
                                <th className="px-4 py-3.5 font-medium">Event Date</th>
                                <th className="px-5 py-3.5 font-medium text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#1b2844]/70">
                              {posts.map((post) => (
                                <tr key={post.id} className="hover:bg-[#10192e]/35">
                                  <td className="px-5 py-4">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        navigateSection('works', {worksTab: 'editor', targetId: post.id})
                                      }
                                      className="text-left font-medium text-[#F4F6FA] hover:text-[#E7C65A]"
                                    >
                                      {post.title}
                                    </button>
                                    <p className="mt-0.5 font-mono text-[11px] text-[#6C7C96]">
                                      /blog/{post.slug}
                                    </p>
                                  </td>
                                  <td className="px-4 py-4 text-[#A3B1C6]">
                                    {post.categories.map((c) => c.name).join(', ') || 'Uncategorized'}
                                  </td>
                                  <td className="px-4 py-4">
                                    <span
                                      className={`font-mono text-[11px] uppercase ${
                                        post.status === 'published'
                                          ? 'text-emerald-400'
                                          : post.status === 'draft'
                                            ? 'text-[#E7C65A]'
                                            : 'text-[#6C7C96]'
                                      }`}
                                    >
                                      {post.status}
                                    </span>
                                  </td>
                                  <td className="px-4 py-4 font-mono text-[11px] text-[#6C7C96] tabular-nums whitespace-nowrap">
                                    {formatEventDateRange(post.event_start_date, post.event_end_date) || '—'}
                                  </td>
                                  <td className="px-5 py-4 text-right whitespace-nowrap">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        navigateSection('works', {worksTab: 'editor', targetId: post.id})
                                      }
                                      className="mr-2 inline-flex h-8 items-center gap-1 rounded border border-[#1d2b48] px-2.5 text-[11px] text-[#CBD5E1] hover:border-[#D4AF37]/50"
                                    >
                                      <Edit3 className="h-3 w-3" /> Edit
                                    </button>
                                    {post.status !== 'published' ? (
                                      <button
                                        type="button"
                                        onClick={() => handleQuickStatus(post, 'publish')}
                                        className="mr-2 inline-flex h-8 items-center rounded border border-emerald-500/40 px-2.5 text-[11px] text-emerald-300 hover:bg-emerald-950/40"
                                      >
                                        Publish
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => handleQuickStatus(post, 'unpublish')}
                                        className="mr-2 inline-flex h-8 items-center rounded border border-amber-500/40 px-2.5 text-[11px] text-amber-300 hover:bg-amber-950/40"
                                      >
                                        Unpublish
                                      </button>
                                    )}
                                    {post.status !== 'archived' && (
                                      <button
                                        type="button"
                                        onClick={() => handleQuickStatus(post, 'archive')}
                                        title="Archive"
                                        className="mr-2 inline-flex h-8 items-center rounded border border-[#1d2b48] px-2 text-[11px] text-[#A3B1C6] hover:text-[#F4F6FA]"
                                      >
                                        <Archive className="h-3 w-3" />
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeletePost(post)}
                                      title="Delete"
                                      className="inline-flex h-8 items-center rounded border border-rose-500/35 px-2 text-[11px] text-rose-300 hover:bg-rose-950/50"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* POST EDITOR */}
                {worksTab === 'editor' && (
                  <PostEditor
                    postId={editingPostId}
                    defaultAuthor={defaultAuthor}
                    onSaved={(saved) => setEditingPostId(saved.id)}
                    onDeleted={() => {
                      setEditingPostId(null);
                      setWorksTab('posts');
                    }}
                    onBack={() => navigateSection('works', {worksTab: 'posts'})}
                    onNotify={notify}
                    onDirtyChange={setEditorDirty}
                  />
                )}

                {/* CATEGORIES */}
                {worksTab === 'categories' && <CategoriesView onNotify={notify} />}
              </div>
            )}

            {/* FEATURED WORKS SLIDESHOW */}
            {section === 'featured-works' && (
              <FeaturedWorksManager onNotify={notify} onDirtyChange={setEditorDirty} />
            )}

            {/* MEDIA LIBRARY */}
            {section === 'media' && <MediaLibraryView onNotify={notify} />}

            {/* HOMEPAGE */}
            {section === 'homepage' && (
              <HomepageEditor onNotify={notify} onDirtyChange={setEditorDirty} />
            )}

            {/* ABOUT US */}
            {section === 'about' && (
              <AboutEditor onNotify={notify} onDirtyChange={setEditorDirty} />
            )}

            {/* SETTINGS */}
            {section === 'settings' && (
              <SettingsView
                onNotify={notify}
                onOpenHomepage={() => navigateSection('homepage')}
                onDirtyChange={setEditorDirty}
              />
            )}
          </div>
        </main>
      </div>

      {/* Unsaved Changes Navigation Guard Modal */}
      {pendingNav && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
            <h3 className="font-display text-2xl font-semibold text-[#F4F6FA]">
              Discard Unsaved Changes?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#A3B1C6]">
              You have unsaved edits in the editor. Leaving now will discard changes made
              since your last save.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setPendingNav(null)}
                className="h-10 rounded-lg border border-[#1d2b48] px-4 text-xs text-[#CBD5E1]"
              >
                Keep Editing
              </button>
              <button
                type="button"
                onClick={handleConfirmPendingNav}
                className="h-10 rounded-lg bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Discard &amp; Leave
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Post Delete Modal */}
      {confirmDeletePost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
            <h3 className="font-display text-2xl font-semibold text-[#F4F6FA]">
              Delete Article Permanently?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#A3B1C6]">
              Are you sure you want to permanently delete{' '}
              <strong className="text-[#F4F6FA]">{confirmDeletePost.title}</strong>?
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDeletePost(null)}
                className="h-10 rounded-lg border border-[#1d2b48] px-4 text-xs text-[#CBD5E1]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeletePostConfirm}
                className="h-10 rounded-lg bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
