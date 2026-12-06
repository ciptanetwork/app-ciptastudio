'use client';

import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  X,
  FileSpreadsheet,
  RefreshCw,
  UploadCloud,
  DownloadCloud,
  Plus,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { Client, WorkspaceSettings } from '@/lib/types';
import {
  extractSpreadsheetId,
  clientsToSheetRows,
  parseSheetRowsToClients,
} from '@/lib/sheets';
import { GoogleSignInButton } from './GoogleSignInButton';
import { ConfirmDialog } from './ConfirmDialog';

interface SheetTabInfo {
  sheetId: number;
  title: string;
}

interface GoogleSheetsSyncModalProps {
  open: boolean;
  onClose: () => void;
  googleUser: User | null;
  accessToken: string | null;
  onGoogleSignIn: () => Promise<string | null>;
  clients: Client[];
  settings: WorkspaceSettings;
  onImportClients: (
    imported: Client[],
    meta: { spreadsheetId: string; spreadsheetTitle: string; sheetTabName: string }
  ) => void;
  onUpdateSettings: (partial: Partial<WorkspaceSettings>) => void;
}

export function GoogleSheetsSyncModal({
  open,
  onClose,
  googleUser,
  accessToken,
  onGoogleSignIn,
  clients,
  settings,
  onImportClients,
  onUpdateSettings,
}: GoogleSheetsSyncModalProps) {
  const [sheetInput, setSheetInput] = useState(settings.spreadsheetId || '');
  const [spreadsheetTitle, setSpreadsheetTitle] = useState(settings.spreadsheetTitle || '');
  const [spreadsheetUrl, setSpreadsheetUrl] = useState('');
  const [tabs, setTabs] = useState<SheetTabInfo[]>([]);
  const [selectedTab, setSelectedTab] = useState(settings.sheetTabName || '');
  const [previewRows, setPreviewRows] = useState<string[][]>([]);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');
  const [confirmPushOpen, setConfirmPushOpen] = useState(false);

  if (!open) return null;

  const ensureToken = async (): Promise<string | null> => {
    if (accessToken) return accessToken;
    return await onGoogleSignIn();
  };

  const handleLoadMetadata = async () => {
    const id = extractSpreadsheetId(sheetInput);
    if (!id) {
      setError('Masukkan URL atau Spreadsheet ID Google Sheets terlebih dahulu.');
      return;
    }

    setLoading(true);
    setError('');
    setStatusMessage('');
    try {
      const token = await ensureToken();
      if (!token) {
        setLoading(false);
        return;
      }

      const res = await fetch(
        `/api/sheets?action=metadata&spreadsheetId=${encodeURIComponent(id)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal membaca metadata spreadsheet.');
      }

      const fetchedTabs: SheetTabInfo[] = (data.sheets || []).map(
        (s: { properties: { sheetId: number; title: string } }) => ({
          sheetId: s.properties.sheetId,
          title: s.properties.title,
        })
      );

      setTabs(fetchedTabs);
      setSpreadsheetTitle(data.properties?.title || 'Spreadsheet Client');
      setSpreadsheetUrl(data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${id}`);

      const defaultTab =
        fetchedTabs.find((t) => t.title === settings.sheetTabName)?.title ||
        fetchedTabs[0]?.title ||
        '';
      setSelectedTab(defaultTab);
      onUpdateSettings({
        spreadsheetId: id,
        spreadsheetTitle: data.properties?.title || '',
        sheetTabName: defaultTab,
      });

      if (defaultTab) {
        await loadPreviewValues(id, defaultTab, token);
      }
      setStatusMessage(`Terhubung ke "${data.properties?.title || id}". Pilih tab dan aksi sinkronisasi.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal membaca spreadsheet.');
    } finally {
      setLoading(false);
    }
  };

  const loadPreviewValues = async (id: string, tabTitle: string, tokenOverride?: string) => {
    const token = tokenOverride || accessToken;
    if (!token || !id || !tabTitle) return;

    const res = await fetch(
      `/api/sheets?action=values&spreadsheetId=${encodeURIComponent(id)}&sheetName=${encodeURIComponent(tabTitle)}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const data = await res.json();
    if (res.ok && Array.isArray(data.values)) {
      setPreviewRows(data.values);
    } else {
      setPreviewRows([]);
    }
  };

  const handleTabChange = async (tabTitle: string) => {
    setSelectedTab(tabTitle);
    const id = extractSpreadsheetId(sheetInput);
    if (!id || !tabTitle) return;
    setLoading(true);
    setError('');
    try {
      await loadPreviewValues(id, tabTitle);
    } catch {
      setPreviewRows([]);
    } finally {
      setLoading(false);
    }
  };

  const handleImportFromSheet = async () => {
    const id = extractSpreadsheetId(sheetInput);
    if (!id || !selectedTab) {
      setError('Muat metadata spreadsheet dan pilih tab sheet terlebih dahulu.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const token = await ensureToken();
      if (!token) {
        setLoading(false);
        return;
      }

      const res = await fetch(
        `/api/sheets?action=values&spreadsheetId=${encodeURIComponent(id)}&sheetName=${encodeURIComponent(selectedTab)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengambil data dari Google Sheets.');
      }

      const rows: string[][] = data.values || [];
      setPreviewRows(rows);
      const imported = parseSheetRowsToClients(rows, clients);
      if (imported.length === 0) {
        throw new Error(
          'Tidak ditemukan baris client valid. Pastikan baris pertama berisi header kolom seperti "Nama Brand", "Nama Kontak", "Industri", dan "Status".'
        );
      }

      onImportClients(imported, {
        spreadsheetId: id,
        spreadsheetTitle: spreadsheetTitle || 'Google Sheets',
        sheetTabName: selectedTab,
      });
      setStatusMessage(`Berhasil mengimpor ${imported.length} client dari tab "${selectedTab}".`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal mengimpor data sheet.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTemplateSheet = async () => {
    setLoading(true);
    setError('');
    setStatusMessage('');
    try {
      const token = await ensureToken();
      if (!token) {
        setLoading(false);
        return;
      }

      const rows = clientsToSheetRows(clients);
      const res = await fetch('/api/sheets', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'create',
          title: `Daftar Client — ${settings.agencyName}`,
          rows,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal membuat spreadsheet baru.');
      }

      setSheetInput(data.spreadsheetId);
      setSpreadsheetTitle(data.title);
      setSpreadsheetUrl(data.spreadsheetUrl);
      setTabs([{ sheetId: 0, title: data.sheetTabName }]);
      setSelectedTab(data.sheetTabName);
      setPreviewRows(rows);

      onUpdateSettings({
        spreadsheetId: data.spreadsheetId,
        spreadsheetTitle: data.title,
        sheetTabName: data.sheetTabName,
        lastSyncedAt: new Date().toISOString(),
      });
      setStatusMessage(
        `Spreadsheet baru "${data.title}" berhasil dibuat dengan ${clients.length} client.`
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal membuat spreadsheet.');
    } finally {
      setLoading(false);
    }
  };

  const handleExecutePushToSheet = async () => {
    const id = extractSpreadsheetId(sheetInput);
    if (!id || !selectedTab) return;

    setLoading(true);
    setError('');
    try {
      const token = await ensureToken();
      if (!token) {
        setLoading(false);
        return;
      }

      const rows = clientsToSheetRows(clients);
      const res = await fetch('/api/sheets', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'update',
          spreadsheetId: id,
          sheetName: selectedTab,
          rows,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memperbarui Google Sheets.');
      }

      setPreviewRows(rows);
      onUpdateSettings({
        spreadsheetId: id,
        spreadsheetTitle: spreadsheetTitle || id,
        sheetTabName: selectedTab,
        lastSyncedAt: new Date().toISOString(),
      });
      setStatusMessage(
        `Berhasil menyinkronkan ${clients.length} client ke tab "${selectedTab}".`
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim data ke Google Sheets.');
    } finally {
      setLoading(false);
      setConfirmPushOpen(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-emerald-50 text-emerald-700">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Sumber Data Google Sheets
                </h2>
                <p className="text-xs text-slate-500">
                  Hubungkan daftar client ke Google Sheets untuk impor atau sinkronisasi dua arah.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Tutup modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            {!accessToken ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-medium text-slate-900">
                  Hubungkan Akun Google Anda
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Masuk dengan akun Google untuk mengakses Google Sheets, membaca daftar client dari spreadsheet, atau membuat template spreadsheet baru secara otomatis.
                </p>
                <div className="mt-4">
                  <GoogleSignInButton
                    onClick={() => {
                      onGoogleSignIn();
                    }}
                    disabled={loading}
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
                <div className="flex items-center gap-2 text-slate-700">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>
                    Terhubung sebagai{' '}
                    <strong className="font-semibold text-slate-900">
                      {googleUser?.email || 'Akun Google'}
                    </strong>
                  </span>
                </div>
                {spreadsheetUrl && (
                  <a
                    href={spreadsheetUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"
                  >
                    Buka Spreadsheet <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {statusMessage && (
              <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{statusMessage}</span>
              </div>
            )}

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-700">
                  URL atau Spreadsheet ID Google Sheets
                </label>
                <button
                  type="button"
                  onClick={handleCreateTemplateSheet}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Buat Spreadsheet Baru dari Data Saat Ini
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={sheetInput}
                  onChange={(e) => setSheetInput(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/... atau Spreadsheet ID"
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleLoadMetadata}
                  disabled={loading || !sheetInput.trim()}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                  Muat Tab Sheet
                </button>
              </div>
            </div>

            {tabs.length > 0 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Pilih Tab Worksheet
                  </label>
                  <select
                    value={selectedTab}
                    onChange={(e) => handleTabChange(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    {tabs.map((tab) => (
                      <option key={tab.sheetId} value={tab.title}>
                        {tab.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end gap-2">
                  <button
                    type="button"
                    onClick={handleImportFromSheet}
                    disabled={loading || !selectedTab}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    <DownloadCloud className="h-4 w-4" />
                    Impor ke Daftar Client
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmPushOpen(true)}
                    disabled={loading || !selectedTab}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <UploadCloud className="h-4 w-4" />
                    Kirim ke Sheet
                  </button>
                </div>
              </div>
            )}

            {previewRows.length > 0 && (
              <div>
                <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
                  <span>Pratinjau isi tab &ldquo;{selectedTab}&rdquo;</span>
                  <span className="font-mono tabular-nums">
                    {Math.max(0, previewRows.length - 1)} baris data
                  </span>
                </div>
                <div className="max-h-48 overflow-auto rounded-lg border border-slate-200">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="sticky top-0 bg-slate-50 text-slate-600">
                      <tr>
                        {(previewRows[0] || []).slice(0, 6).map((cell, i) => (
                          <th
                            key={i}
                            className="border-b border-slate-200 px-3 py-2 font-medium whitespace-nowrap"
                          >
                            {cell || `Kolom ${i + 1}`}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {previewRows.slice(1, 7).map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-slate-50">
                          {(previewRows[0] || []).slice(0, 6).map((_, cIdx) => (
                            <td
                              key={cIdx}
                              className="max-w-[160px] truncate px-3 py-2 text-slate-700"
                            >
                              {row[cIdx] || '—'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3.5">
            <span className="text-xs text-slate-500">
              {settings.lastSyncedAt
                ? `Terakhir sinkron: ${new Date(settings.lastSyncedAt).toLocaleString('id-ID')}`
                : 'Belum ada riwayat sinkronisasi'}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmPushOpen}
        title={`Perbarui tab "${selectedTab}" di Google Sheets?`}
        description={`Tindakan ini akan menimpa seluruh isi tab "${selectedTab}" pada spreadsheet "${spreadsheetTitle || sheetInput}" dengan ${clients.length} daftar client dari workspace saat ini.`}
        details={clients.slice(0, 5).map((c) => `${c.brandName} · ${c.industry} · ${c.status}`)}
        confirmLabel="Ya, Perbarui Google Sheets"
        cancelLabel="Batal"
        loading={loading}
        onConfirm={handleExecutePushToSheet}
        onCancel={() => setConfirmPushOpen(false)}
      />
    </>
  );
}
