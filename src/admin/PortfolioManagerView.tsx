import React, {useCallback, useEffect, useState} from 'react';
import {Archive, Edit3, ExternalLink, Plus, Search, Star, Trash2} from 'lucide-react';
import type {PortfolioProjectRecord} from '../../worker/types.ts';
import {adminApi} from './adminApi.ts';

interface PortfolioManagerViewProps {
  onEditProject: (projectId: string | null) => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

const PORTFOLIO_CATEGORIES = [
  'Corporate & MICE',
  'Brand Launches',
  'Concerts & Live Shows',
  'Cultural & Heritage',
];

export const PortfolioManagerView: React.FC<PortfolioManagerViewProps> = ({
  onEditProject,
  onNotify,
}) => {
  const [projects, setProjects] = useState<PortfolioProjectRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<PortfolioProjectRecord | null>(null);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.listPortfolio({
        status: statusFilter || undefined,
        category: categoryFilter || undefined,
        search: search || undefined,
      });
      setProjects(res.projects);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Unable to load portfolio projects.',
        'error',
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter, categoryFilter, search, onNotify]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const handleQuickStatus = async (
    project: PortfolioProjectRecord,
    nextStatus: 'published' | 'draft' | 'archived',
  ) => {
    try {
      await adminApi.updatePortfolioProject(project.id, {status: nextStatus});
      onNotify(`Updated "${project.title}" (${nextStatus}).`, 'success');
      await loadProjects();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to update project.', 'error');
    }
  };

  const handleToggleFeatured = async (project: PortfolioProjectRecord) => {
    try {
      await adminApi.updatePortfolioProject(project.id, {is_featured: !project.is_featured});
      onNotify(
        project.is_featured
          ? `Removed "${project.title}" from homepage featured.`
          : `Featured "${project.title}" on homepage.`,
        'success',
      );
      await loadProjects();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to toggle featured state.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const target = confirmDelete;
    setConfirmDelete(null);
    try {
      await adminApi.deletePortfolioProject(target.id);
      setProjects((prev) => prev.filter((p) => p.id !== target.id));
      onNotify(`Deleted "${target.title}".`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to delete project.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#F4F6FA]">
            Portfolio Projects
          </h1>
          <p className="mt-1 text-xs text-[#A3B1C6]">
            Manage completed productions, multi-image galleries, and homepage featured showcase.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onEditProject(null)}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#D4AF37] px-4 text-xs font-semibold text-[#060911] hover:bg-[#E7C65A]"
        >
          <Plus className="h-4 w-4" /> Add New Project
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#1b2844] bg-[#0b1120] p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6C7C96]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, client, or location..."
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
          <option value="">All Event Categories</option>
          {PORTFOLIO_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120]">
        {loading ? (
          <div className="p-8 text-center text-xs text-[#A3B1C6]">Loading projects...</div>
        ) : projects.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#A3B1C6]">
            No portfolio projects match the current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#1b2844] bg-[#070b15] text-[#6C7C96]">
                  <th className="px-5 py-3.5 font-medium">Production</th>
                  <th className="px-4 py-3.5 font-medium">Category</th>
                  <th className="px-4 py-3.5 font-medium">Home Feature</th>
                  <th className="px-4 py-3.5 font-medium">Status</th>
                  <th className="px-5 py-3.5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1b2844]/70">
                {projects.map((project) => (
                  <tr key={project.id} className="hover:bg-[#10192e]/35">
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => onEditProject(project.id)}
                        className="text-left font-medium text-[#F4F6FA] hover:text-[#E7C65A]"
                      >
                        {project.title}
                      </button>
                      <p className="mt-0.5 font-mono text-[11px] text-[#6C7C96]">
                        /portfolio/{project.slug} · {project.client_name}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-[#A3B1C6]">{project.category}</td>
                    <td className="px-4 py-4">
                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(project)}
                        className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] ${
                          project.is_featured
                            ? 'border-[#D4AF37]/50 bg-[#D4AF37]/10 text-[#E7C65A]'
                            : 'border-[#1d2b48] text-[#6C7C96] hover:text-[#CBD5E1]'
                        }`}
                      >
                        <Star className="h-3 w-3" />
                        {project.is_featured ? 'Featured' : 'Standard'}
                      </button>
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`font-mono text-[11px] uppercase ${
                          project.status === 'published'
                            ? 'text-emerald-400'
                            : project.status === 'draft'
                              ? 'text-[#E7C65A]'
                              : 'text-[#6C7C96]'
                        }`}
                      >
                        {project.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      {project.status === 'published' && (
                        <a
                          href={`/portfolio/${project.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mr-2 inline-flex h-8 items-center gap-1 rounded border border-[#1d2b48] px-2.5 text-[11px] text-[#E7C65A] hover:border-[#D4AF37]/50"
                        >
                          Live <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => onEditProject(project.id)}
                        className="mr-2 inline-flex h-8 items-center gap-1 rounded border border-[#1d2b48] px-2.5 text-[11px] text-[#CBD5E1] hover:border-[#D4AF37]/50"
                      >
                        <Edit3 className="h-3 w-3" /> Edit
                      </button>
                      {project.status !== 'published' ? (
                        <button
                          type="button"
                          onClick={() => handleQuickStatus(project, 'published')}
                          className="mr-2 inline-flex h-8 items-center rounded border border-emerald-500/40 px-2.5 text-[11px] text-emerald-300 hover:bg-emerald-950/40"
                        >
                          Publish
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleQuickStatus(project, 'draft')}
                          className="mr-2 inline-flex h-8 items-center rounded border border-amber-500/40 px-2.5 text-[11px] text-amber-300 hover:bg-amber-950/40"
                        >
                          Unpublish
                        </button>
                      )}
                      {project.status !== 'archived' && (
                        <button
                          type="button"
                          onClick={() => handleQuickStatus(project, 'archived')}
                          title="Archive"
                          className="mr-2 inline-flex h-8 items-center rounded border border-[#1d2b48] px-2 text-[11px] text-[#A3B1C6] hover:text-[#F4F6FA]"
                        >
                          <Archive className="h-3 w-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(project)}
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

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
            <h3 className="font-display text-2xl font-semibold text-[#F4F6FA]">
              Delete Portfolio Project?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#A3B1C6]">
              Are you sure you want to permanently delete{' '}
              <strong className="text-[#F4F6FA]">{confirmDelete.title}</strong>?
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="h-10 rounded-lg border border-[#1d2b48] px-4 text-xs text-[#CBD5E1]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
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
