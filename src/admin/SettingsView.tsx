import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ArrowRight, Home, Save} from 'lucide-react';
import type {AuditLogRecord, BlogSettings} from '../../worker/types.ts';
import {adminApi} from './adminApi.ts';

interface SettingsViewProps {
  onNotify: (message: string, type?: 'success' | 'error') => void;
  onOpenHomepage?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
}

interface ParsedAuditDetails {
  summary: string;
  result?: string;
  sections?: string[];
  previous_media_ids?: string[];
  new_media_ids?: string[];
  failure_reason?: string | null;
}

function parseAuditDetails(raw: string | null | undefined, fallback: string): ParsedAuditDetails {
  if (!raw) return {summary: fallback};
  const trimmed = raw.trim();
  if (!trimmed.startsWith('{')) return {summary: trimmed};
  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {summary: trimmed};
    const summary =
      typeof parsed.summary === 'string' && parsed.summary.trim()
        ? parsed.summary
        : typeof parsed.operation === 'string'
          ? parsed.operation
          : fallback;
    return {
      summary,
      result: typeof parsed.result === 'string' ? parsed.result : undefined,
      sections: Array.isArray(parsed.sections)
        ? parsed.sections.filter((s): s is string => typeof s === 'string')
        : undefined,
      previous_media_ids: Array.isArray(parsed.previous_media_ids)
        ? parsed.previous_media_ids.filter((id): id is string => typeof id === 'string')
        : undefined,
      new_media_ids: Array.isArray(parsed.new_media_ids)
        ? parsed.new_media_ids.filter((id): id is string => typeof id === 'string')
        : undefined,
      failure_reason:
        typeof parsed.failure_reason === 'string' && parsed.failure_reason.trim()
          ? parsed.failure_reason
          : null,
    };
  } catch {
    return {summary: trimmed};
  }
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  onNotify,
  onOpenHomepage,
  onDirtyChange,
}) => {
  const [settings, setSettings] = useState<BlogSettings>({
    blog_title: 'White Horse Productions Blog',
    blog_description: '',
    posts_per_page: 9,
    default_author: 'White Horse Productions',
    updated_at: null,
  });
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const savingRef = useRef(false);
  const updatedAtRef = useRef<string | null | undefined>(undefined);

  const markDirty = useCallback(
    (next: boolean) => {
      setDirty(next);
      onDirtyChange?.(next);
    },
    [onDirtyChange],
  );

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
    let active = true;
    Promise.all([adminApi.getSettings(), adminApi.listAuditLogs(40)])
      .then(([sRes, lRes]) => {
        if (!active) return;
        setSettings(sRes.settings);
        updatedAtRef.current = sRes.settings.updated_at ?? null;
        setLogs(lRes.logs);
        markDirty(false);
      })
      .catch((err) => {
        if (active) {
          onNotify(err instanceof Error ? err.message : 'Unable to load settings.', 'error');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      onDirtyChange?.(false);
    };
  }, [onNotify, markDirty, onDirtyChange]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      const res = await adminApi.updateSettings({
        blog_title: settings.blog_title,
        blog_description: settings.blog_description,
        posts_per_page: settings.posts_per_page,
        default_author: settings.default_author,
        expected_updated_at: updatedAtRef.current,
      });
      setSettings(res.settings);
      updatedAtRef.current = res.settings.updated_at ?? null;
      markDirty(false);
      const refreshedLogs = await adminApi.listAuditLogs(40);
      setLogs(refreshedLogs.logs);
      onNotify('Blog settings updated successfully.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save settings.', 'error');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl border border-[#1b2844] bg-[#0b1120]" />;
  }

  return (
    <div className="space-y-8">
      {/* Pointer to unified Homepage Editor */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#D4AF37]/25 bg-[#0b1120] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#D4AF37]/30 bg-[#D4AF37]/10 text-[#E7C65A]">
            <Home className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[#F4F6FA]">Homepage Content &amp; Media</h2>
            <p className="mt-0.5 text-xs text-[#A3B1C6]">
              Homepage copy, hero media carousel, and featured YouTube video are managed in the{' '}
              <span className="font-medium text-[#E7C65A]">Homepage</span> editor.
            </p>
          </div>
        </div>
        {onOpenHomepage && (
          <button
            type="button"
            onClick={onOpenHomepage}
            className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#060911] px-4 text-xs font-medium text-[#E7C65A] transition-colors hover:bg-[#D4AF37] hover:text-[#060911]"
          >
            Open Homepage Editor
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleSave}
          className="h-fit space-y-5 rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6 lg:col-span-5"
        >
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">Blog Settings</h2>
            <p className="mt-1 text-xs text-[#A3B1C6]">
              Global editorial defaults reflected across public /blog pages and RSS/SEO tags.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">Blog Title</label>
            <input
              type="text"
              required
              value={settings.blog_title}
              onChange={(e) => {
                setSettings({...settings, blog_title: e.target.value});
                markDirty(true);
              }}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Default Blog Description
            </label>
            <textarea
              rows={3}
              value={settings.blog_description}
              onChange={(e) => {
                setSettings({...settings, blog_description: e.target.value});
                markDirty(true);
              }}
              className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Default Author</label>
              <input
                type="text"
                required
                value={settings.default_author}
                onChange={(e) => {
                  setSettings({...settings, default_author: e.target.value});
                  markDirty(true);
                }}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Posts Per Page</label>
              <input
                type="number"
                min={1}
                max={50}
                value={settings.posts_per_page}
                onChange={(e) => {
                  setSettings({...settings, posts_per_page: Number(e.target.value) || 9});
                  markDirty(true);
                }}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 font-mono text-xs text-[#F4F6FA] tabular-nums focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#D4AF37] px-5 text-xs font-semibold text-[#060911] hover:bg-[#E7C65A] disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving Settings...' : dirty ? 'Save Changes' : 'Save Blog Settings'}
          </button>
        </form>

        {/* Editorial Activity / Audit Log */}
        <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6 lg:col-span-7">
          <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
            Editorial Activity Log
          </h2>
          <p className="mt-1 text-xs text-[#A3B1C6]">
            Recorded publishing actions, category updates, and media changes.
          </p>

          <div className="mt-5 max-h-[440px] overflow-y-auto">
            {logs.length === 0 ? (
              <p className="text-xs text-[#6C7C96]">No recorded activity yet.</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#1b2844] text-[#6C7C96]">
                    <th className="pb-2.5 font-medium">Action</th>
                    <th className="pb-2.5 font-medium">Target</th>
                    <th className="pb-2.5 font-medium">Administrator</th>
                    <th className="pb-2.5 font-medium text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1b2844]/60">
                  {logs.map((log) => {
                    const parsed = parseAuditDetails(log.details, log.entity_id);
                    const hasMediaDiff =
                      parsed.previous_media_ids !== undefined &&
                      parsed.new_media_ids !== undefined &&
                      JSON.stringify(parsed.previous_media_ids) !==
                        JSON.stringify(parsed.new_media_ids);
                    const isError =
                      parsed.result === 'failed' ||
                      parsed.result === 'conflict' ||
                      parsed.result === 'validation_error';
                    return (
                      <tr key={log.id} className="align-top hover:bg-[#10192e]/30">
                        <td className="py-2.5 pr-3 font-mono text-[11px] text-[#E7C65A]">
                          <div>{log.action}</div>
                          {parsed.result && parsed.result !== 'success' && (
                            <div
                              className={`mt-0.5 text-[10px] uppercase tracking-wider ${
                                isError ? 'text-rose-300' : 'text-[#A3B1C6]'
                              }`}
                            >
                              {parsed.result.replace(/_/g, ' ')}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 pr-3 text-[#F4F6FA]">
                          <div>{parsed.summary}</div>
                          {parsed.sections && parsed.sections.length > 0 && (
                            <div className="mt-0.5 text-[10px] text-[#8fa0b8]">
                              Sections: {parsed.sections.join(', ')}
                            </div>
                          )}
                          {hasMediaDiff && (
                            <div className="mt-0.5 font-mono text-[10px] text-[#8fa0b8] break-all">
                              Media: {parsed.previous_media_ids?.length ?? 0} →{' '}
                              {parsed.new_media_ids?.length ?? 0}
                            </div>
                          )}
                          {parsed.failure_reason && (
                            <div className="mt-0.5 text-[10px] text-rose-300">
                              Reason: {parsed.failure_reason}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 pr-3 text-[#A3B1C6]">{log.administrator}</td>
                        <td className="py-2.5 text-right font-mono text-[11px] text-[#6C7C96] tabular-nums whitespace-nowrap">
                          {new Date(log.created_at).toLocaleString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
