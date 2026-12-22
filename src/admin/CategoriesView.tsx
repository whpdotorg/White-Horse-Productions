import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Edit3, FolderPlus, Trash2, X} from 'lucide-react';
import type {CategoryRecord} from '../../worker/types.ts';
import {AdminApiError, adminApi} from './adminApi.ts';

interface CategoriesViewProps {
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export const CategoriesView: React.FC<CategoriesViewProps> = ({onNotify}) => {
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const [deleteTarget, setDeleteTarget] = useState<{
    category: CategoryRecord;
    assignedCount: number;
    reassignTo: string;
  } | null>(null);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.listCategories();
      setCategories(res.categories);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to load categories.', 'error');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setSlug('');
    setDescription('');
  };

  const handleEdit = (cat: CategoryRecord) => {
    setEditingId(cat.id);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      if (editingId) {
        const res = await adminApi.updateCategory(editingId, {
          name: name.trim(),
          slug: slug.trim() || undefined,
          description: description.trim(),
        });
        setCategories((prev) => prev.map((c) => (c.id === res.category.id ? res.category : c)));
        onNotify(`Updated category "${res.category.name}".`, 'success');
      } else {
        const res = await adminApi.createCategory({
          name: name.trim(),
          slug: slug.trim() || undefined,
          description: description.trim(),
        });
        setCategories((prev) => [...prev, res.category]);
        onNotify(`Created category "${res.category.name}".`, 'success');
      }
      resetForm();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save category.', 'error');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const handleAttemptDelete = async (cat: CategoryRecord) => {
    try {
      await adminApi.deleteCategory(cat.id);
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      if (editingId === cat.id) resetForm();
      onNotify(`Deleted category "${cat.name}".`, 'success');
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 409) {
        const assignedCount = Number(err.details?.assignedCount ?? cat.post_count ?? 1);
        const fallback = categories.find((c) => c.id !== cat.id)?.id || '';
        setDeleteTarget({category: cat, assignedCount, reassignTo: fallback});
      } else {
        onNotify(err instanceof Error ? err.message : 'Failed to delete category.', 'error');
      }
    }
  };

  const handleConfirmReassignDelete = async () => {
    if (!deleteTarget || !deleteTarget.reassignTo) return;
    try {
      await adminApi.deleteCategory(deleteTarget.category.id, deleteTarget.reassignTo);
      onNotify(`Reassigned articles and deleted "${deleteTarget.category.name}".`, 'success');
      setDeleteTarget(null);
      await loadCategories();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Reassignment delete failed.', 'error');
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Create / Edit Form */}
      <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6 lg:col-span-4 h-fit">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
            {editingId ? 'Edit Category' : 'Add Category'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-[#A3B1C6] hover:text-[#E7C65A]"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">Category Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. International MICE"
              className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              URL Slug <span className="text-[#6C7C96]">(auto if blank)</span>
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="international-mice"
              className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 font-mono text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Editorial summary shown on category archive pages..."
              className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-4 text-xs font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] disabled:opacity-60"
          >
            <FolderPlus className="h-4 w-4" />
            {saving ? 'Saving...' : editingId ? 'Update Category' : 'Create Category'}
          </button>
        </form>
      </div>

      {/* Category Table */}
      <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6 lg:col-span-8">
        <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
          Editorial Categories
        </h2>
        <p className="mt-1 text-xs text-[#A3B1C6]">
          Categories assigned to existing articles require reassignment before deletion.
        </p>

        {loading ? (
          <div className="mt-6 space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-14 animate-pulse rounded-lg bg-[#060911]" />
            ))}
          </div>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#1b2844] text-[#6C7C96]">
                  <th className="pb-3 font-medium">Name</th>
                  <th className="pb-3 font-medium">Slug</th>
                  <th className="pb-3 font-medium text-right">Articles</th>
                  <th className="pb-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1b2844]/70">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-[#10192e]/40">
                    <td className="py-3.5 pr-4">
                      <p className="font-medium text-[#F4F6FA]">{cat.name}</p>
                      {cat.description && (
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-[#6C7C96]">
                          {cat.description}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 pr-4 font-mono text-[11px] text-[#A3B1C6]">
                      /blog/category/{cat.slug}
                    </td>
                    <td className="py-3.5 pr-4 text-right font-mono text-[#E7C65A] tabular-nums">
                      {cat.post_count ?? 0}
                    </td>
                    <td className="py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleEdit(cat)}
                        className="mr-2 inline-flex h-8 items-center gap-1 rounded border border-[#1d2b48] px-2.5 text-[11px] text-[#CBD5E1] hover:border-[#D4AF37]/50 hover:text-[#E7C65A]"
                      >
                        <Edit3 className="h-3 w-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAttemptDelete(cat)}
                        className="inline-flex h-8 items-center gap-1 rounded border border-rose-500/35 px-2.5 text-[11px] text-rose-300 hover:bg-rose-950/50"
                      >
                        <Trash2 className="h-3 w-3" /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Category Deletion Reassignment Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-[#1b2844] bg-[#0b1120] p-6">
            <div className="flex items-start justify-between">
              <h3 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                Reassign Articles Before Deleting
              </h3>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="text-[#6C7C96] hover:text-[#F4F6FA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#A3B1C6]">
              <strong className="text-[#F4F6FA]">{deleteTarget.category.name}</strong> is currently
              assigned to {deleteTarget.assignedCount} article
              {deleteTarget.assignedCount === 1 ? '' : 's'}. Select another category to move those
              articles to before deleting:
            </p>
            <select
              value={deleteTarget.reassignTo}
              onChange={(e) => setDeleteTarget({...deleteTarget, reassignTo: e.target.value})}
              className="mt-4 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
            >
              {categories
                .filter((c) => c.id !== deleteTarget.category.id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="h-10 rounded-lg border border-[#1d2b48] px-4 text-xs text-[#CBD5E1]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!deleteTarget.reassignTo}
                onClick={handleConfirmReassignDelete}
                className="h-10 rounded-lg bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
              >
                Reassign &amp; Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
