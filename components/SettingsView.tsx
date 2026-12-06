'use client';

import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  FileSpreadsheet,
  LogOut,
  CheckCircle2,
  Save,
  Check,
} from 'lucide-react';
import { FORMAT_META, PostFormat, WorkspaceSettings } from '@/lib/types';
import { GoogleSignInButton } from './GoogleSignInButton';

interface SettingsViewProps {
  settings: WorkspaceSettings;
  googleUser: User | null;
  accessToken: string | null;
  onGoogleSignIn: () => Promise<string | null>;
  onGoogleLogout: () => Promise<void>;
  onOpenSheetsSync: () => void;
  onSaveSettings: (next: WorkspaceSettings) => void;
}

export function SettingsView({
  settings,
  googleUser,
  accessToken,
  onGoogleSignIn,
  onGoogleLogout,
  onOpenSheetsSync,
  onSaveSettings,
}: SettingsViewProps) {
  const [agencyName, setAgencyName] = useState(settings.agencyName);
  const [defaultFormat, setDefaultFormat] = useState<PostFormat>(settings.defaultFormat);
  const [saved, setSaved] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      ...settings,
      agencyName: agencyName.trim() || 'CiptaPostStudio',
      defaultFormat,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Pengaturan Workspace & Integrasi
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Kelola identitas agensi, koneksi akun Google Sheets, dan standar export Google Flow AI Agent.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Google Account & Google Sheets Connection */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-emerald-50 text-emerald-700">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Integrasi Google Sheets
              </h2>
              <p className="text-xs text-slate-500">
                Hubungkan daftar client dengan spreadsheet sebagai sumber data utama.
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
            {accessToken && googleUser ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <div>
                    <div className="font-semibold text-slate-900">
                      {googleUser.displayName || 'Akun Google Terhubung'}
                    </div>
                    <div className="text-slate-500">{googleUser.email}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onGoogleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Putuskan Akun
                </button>
              </div>
            ) : (
              <div>
                <p className="text-xs leading-relaxed text-slate-600">
                  Masuk dengan Google untuk membaca, mengimpor, atau menyinkronkan data client langsung dengan Google Sheets.
                </p>
                <div className="mt-3">
                  <GoogleSignInButton onClick={() => onGoogleSignIn()} />
                </div>
              </div>
            )}
          </div>

          <dl className="mt-5 space-y-2.5 border-t border-slate-100 pt-4 text-xs">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Spreadsheet Terhubung</dt>
              <dd className="font-medium text-slate-900">
                {settings.spreadsheetTitle || 'Belum dihubungkan'}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Tab Worksheet</dt>
              <dd className="font-mono text-slate-900">
                {settings.sheetTabName || '—'}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Terakhir Sinkron</dt>
              <dd className="font-mono text-slate-700 tabular-nums">
                {settings.lastSyncedAt
                  ? new Date(settings.lastSyncedAt).toLocaleString('id-ID')
                  : '—'}
              </dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={onOpenSheetsSync}
            className="mt-5 w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            Kelola & Sinkronisasi Google Sheets
          </button>
        </section>

        {/* Workspace & Flow Agent Preferences */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
          <h2 className="text-base font-semibold text-slate-900">
            Preferensi Studio & Google Flow Export
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Atur standar tim Anda untuk setiap pembuatan konten baru.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Nama Agensi / Tim Pengelola
              </label>
              <input
                type="text"
                value={agencyName}
                onChange={(e) => setAgencyName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Format Instagram Default di Post Maker
              </label>
              <select
                value={defaultFormat}
                onChange={(e) => setDefaultFormat(e.target.value as PostFormat)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {(Object.keys(FORMAT_META) as PostFormat[]).map((key) => (
                  <option key={key} value={key}>
                    {FORMAT_META[key].label} — {FORMAT_META[key].dimensions}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Bahasa Wajib Hasil Gambar Google Flow Agent
              </label>
              <input
                type="text"
                value="Bahasa Indonesia (Wajib)"
                readOnly
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Semua brief yang diekspor ke Google Flow selalu menyertakan instruksi teks gambar Bahasa Indonesia, dimensi Instagram tepat, dan palet warna perusahaan.
              </p>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                {saved ? (
                  <>
                    <Check className="h-3.5 w-3.5" /> Pengaturan Disimpan
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" /> Simpan Pengaturan
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
