'use client';

import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  LayoutGrid,
  List,
  FileSpreadsheet,
  ArrowLeft,
  Edit3,
  Globe,
  MapPin,
  Sparkles,
  FolderOpen,
  Copy,
  Check,
  Trash2,
  FileText,
} from 'lucide-react';
import {
  Client,
  ClientStatus,
  AssetFolder,
  BrandAsset,
  SavedPost,
  FORMAT_META,
} from '@/lib/types';
import { ConfirmDialog } from './ConfirmDialog';

interface ClientsViewProps {
  clients: Client[];
  folders: AssetFolder[];
  assets: BrandAsset[];
  posts: SavedPost[];
  selectedClientId: string | null;
  onSelectClient: (clientId: string | null) => void;
  onAddClient: () => void;
  onEditClient: (client: Client) => void;
  onDeleteClients: (clientIds: string[]) => void;
  onOpenSheetsSync: () => void;
  onOpenPdfImport: () => void;
  onOpenPostMaker: (clientId: string) => void;
  onOpenBrandAssets: (clientId: string) => void;
  sheetsLinkedTitle?: string;
}

type ViewMode = 'grid' | 'table';
type SortOption = 'updated_desc' | 'updated_asc' | 'name_asc' | 'name_desc';

function formatDateID(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

function statusText(status: ClientStatus): { label: string; colorClass: string } {
  if (status === 'aktif') return { label: 'Aktif', colorClass: 'text-emerald-700' };
  if (status === 'jeda') return { label: 'Jeda', colorClass: 'text-amber-700' };
  return { label: 'Selesai', colorClass: 'text-slate-600' };
}

export function ClientsView({
  clients,
  folders,
  assets,
  posts,
  selectedClientId,
  onSelectClient,
  onAddClient,
  onEditClient,
  onDeleteClients,
  onOpenSheetsSync,
  onOpenPdfImport,
  onOpenPostMaker,
  onOpenBrandAssets,
  sheetsLinkedTitle,
}: ClientsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'semua' | ClientStatus>('semua');
  const [industryFilter, setIndustryFilter] = useState<string>('semua');
  const [sortBy, setSortBy] = useState<SortOption>('updated_desc');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteTargets, setDeleteTargets] = useState<Client[]>([]);

  const industries = useMemo(() => {
    const unique = Array.from(new Set(clients.map((c) => c.industry).filter(Boolean)));
    return unique.sort((a, b) => a.localeCompare(b, 'id'));
  }, [clients]);

  const filteredClients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return clients
      .filter((c) => {
        if (statusFilter !== 'semua' && c.status !== statusFilter) return false;
        if (industryFilter !== 'semua' && c.industry !== industryFilter) return false;
        if (q) {
          const haystack = `${c.brandName} ${c.contactName} ${c.industry} ${c.location}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name_asc') return a.brandName.localeCompare(b.brandName, 'id');
        if (sortBy === 'name_desc') return b.brandName.localeCompare(a.brandName, 'id');
        if (sortBy === 'updated_asc')
          return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [clients, searchQuery, statusFilter, industryFilter, sortBy]);

  const activeProfile = useMemo(
    () => clients.find((c) => c.id === selectedClientId) || null,
    [clients, selectedClientId]
  );

  const handleCopyHex = (hex: string) => {
    navigator.clipboard?.writeText(hex);
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 1500);
  };

  const activeSelectedIds = useMemo(
    () => selectedIds.filter((id) => clients.some((c) => c.id === id)),
    [selectedIds, clients]
  );

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allFilteredSelected =
    filteredClients.length > 0 &&
    filteredClients.every((c) => activeSelectedIds.includes(c.id));

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredClients.map((c) => c.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      const merged = new Set([
        ...activeSelectedIds,
        ...filteredClients.map((c) => c.id),
      ]);
      setSelectedIds(Array.from(merged));
    }
  };

  const deleteImpactSummary = useMemo(() => {
    if (deleteTargets.length === 0) {
      return { folderCount: 0, assetCount: 0, postCount: 0, details: [] as string[] };
    }
    const targetIdSet = new Set(deleteTargets.map((c) => c.id));
    const folderCount = folders.filter((f) => targetIdSet.has(f.clientId)).length;
    const assetCount = assets.filter((a) => targetIdSet.has(a.clientId)).length;
    const postCount = posts.filter((p) => targetIdSet.has(p.clientId)).length;
    const details = deleteTargets.map((c) => {
      const cAssets = assets.filter((a) => a.clientId === c.id).length;
      const cFolders = folders.filter((f) => f.clientId === c.id).length;
      return `${c.brandName} (${cFolders} folder, ${cAssets} aset)`;
    });
    return { folderCount, assetCount, postCount, details };
  }, [deleteTargets, folders, assets, posts]);

  const confirmDeleteModal = (
    <ConfirmDialog
      open={deleteTargets.length > 0}
      title={
        deleteTargets.length === 1
          ? `Hapus client "${deleteTargets[0].brandName}" beserta asetnya?`
          : `Hapus ${deleteTargets.length} client terpilih beserta asetnya?`
      }
      description={`Tindakan ini akan menghapus permanen data client dari database beserta ${deleteImpactSummary.folderCount} folder, ${deleteImpactSummary.assetCount} aset brand, dan ${deleteImpactSummary.postCount} riwayat konten terkait.`}
      details={deleteImpactSummary.details}
      confirmLabel={
        deleteTargets.length === 1 ? 'Hapus Client & Aset' : `Hapus ${deleteTargets.length} Client`
      }
      tone="danger"
      onConfirm={() => {
        if (deleteTargets.length > 0) {
          const ids = deleteTargets.map((c) => c.id);
          onDeleteClients(ids);
          setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
          if (selectedClientId && ids.includes(selectedClientId)) {
            onSelectClient(null);
          }
          setDeleteTargets([]);
        }
      }}
      onCancel={() => setDeleteTargets([])}
    />
  );

  // ======================== CLIENT PROFILE PAGE ========================
  if (activeProfile) {
    const clientAssets = assets.filter((a) => a.clientId === activeProfile.id);
    const clientPosts = posts.filter((p) => p.clientId === activeProfile.id);
    const st = statusText(activeProfile.status);

    return (
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <button
              type="button"
              onClick={() => onSelectClient(null)}
              className="mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              aria-label="Kembali ke daftar client"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                {activeProfile.logoUrl ? (
                  <img
                    src={activeProfile.logoUrl}
                    alt={activeProfile.brandName}
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="text-lg font-bold text-slate-700">
                    {activeProfile.brandName.slice(0, 2).toUpperCase()}
                  </span>
                )}
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  {activeProfile.brandName}
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className={`font-semibold ${st.colorClass}`}>{st.label}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeProfile.industry}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeProfile.location}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    Diperbarui {formatDateID(activeProfile.updatedAt)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onEditClient(activeProfile)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Profil
            </button>
            <button
              type="button"
              onClick={() => onOpenBrandAssets(activeProfile.id)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              Aset ({clientAssets.length})
            </button>
            <button
              type="button"
              onClick={() => onOpenPostMaker(activeProfile.id)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Buat Postingan Instagram
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Informasi Dasar & Identitas Visual */}
          <div className="space-y-6 lg:col-span-5">
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-semibold text-slate-900">
                Informasi Dasar
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {activeProfile.description}
              </p>

              <dl className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-xs">
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Nama Kontak (PIC)</dt>
                  <dd className="text-right font-medium text-slate-900">
                    {activeProfile.contactName}
                  </dd>
                </div>
                {activeProfile.contactEmail && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-500">Email</dt>
                    <dd className="text-right font-medium text-slate-900">
                      {activeProfile.contactEmail}
                    </dd>
                  </div>
                )}
                {activeProfile.contactPhone && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-500">Telepon / WhatsApp</dt>
                    <dd className="text-right font-mono text-slate-900 tabular-nums">
                      {activeProfile.contactPhone}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Industri</dt>
                  <dd className="text-right font-medium text-slate-900">
                    {activeProfile.industry}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Lokasi / Area Layanan</dt>
                  <dd className="text-right font-medium text-slate-900">
                    {activeProfile.location}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Website</dt>
                  <dd className="text-right font-medium text-blue-600">
                    {activeProfile.website ? (
                      <a
                        href={activeProfile.website}
                        target="_blank"
                        rel="noreferrer"
                        className="hover:underline"
                      >
                        {activeProfile.website.replace(/^https?:\/\//, '')}
                      </a>
                    ) : (
                      '—'
                    )}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Media Sosial</dt>
                  <dd className="text-right text-slate-900">
                    {[
                      activeProfile.instagramHandle && `IG ${activeProfile.instagramHandle}`,
                      activeProfile.tiktokHandle && `TikTok ${activeProfile.tiktokHandle}`,
                    ]
                      .filter(Boolean)
                      .join(' · ') || '—'}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-semibold text-slate-900">
                Identitas Visual Brand
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Palet warna resmi perusahaan yang otomatis dibawa ke Google Flow AI Agent.
              </p>

              <div className="mt-4 grid grid-cols-3 gap-3">
                {[
                  { label: 'Utama', hex: activeProfile.primaryColor },
                  { label: 'Sekunder', hex: activeProfile.secondaryColor },
                  { label: 'Aksen', hex: activeProfile.accentColor },
                ].map((swatch) => (
                  <button
                    key={swatch.label}
                    type="button"
                    onClick={() => handleCopyHex(swatch.hex)}
                    className="group rounded-lg border border-slate-200 p-2 text-left transition-colors hover:border-slate-300"
                  >
                    <div
                      className="h-12 w-full rounded-md border border-slate-200/70"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-[11px] font-medium text-slate-500">
                        {swatch.label}
                      </span>
                      {copiedHex === swatch.hex ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3 text-slate-300 group-hover:text-slate-500" />
                      )}
                    </div>
                    <div className="font-mono text-xs font-semibold uppercase text-slate-900">
                      {swatch.hex}
                    </div>
                  </button>
                ))}
              </div>

              <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-xs">
                <div>
                  <span className="font-medium text-slate-700">Tipografi Brand:</span>
                  <p className="mt-0.5 text-slate-600">{activeProfile.typographyStyle}</p>
                </div>
                <div>
                  <span className="font-medium text-slate-700">Arahan Gaya Visual:</span>
                  <p className="mt-0.5 text-slate-600">{activeProfile.visualStyleNote}</p>
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Strategi Brand & Konten Tersimpan */}
          <div className="space-y-6 lg:col-span-7">
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">
                  Strategi Brand & Panduan Konten
                </h2>
                <button
                  type="button"
                  onClick={() => setDeleteTargets([activeProfile])}
                  className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus Client
                </button>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold text-slate-500">
                    Tujuan Perusahaan
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-800">
                    {activeProfile.companyGoal}
                  </p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-500">
                    Tujuan Pemasaran di Instagram
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-800">
                    {activeProfile.instagramGoal}
                  </p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-500">
                    Target Audiens
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-800">
                    {activeProfile.targetAudience}
                  </p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-500">
                    Masalah atau Kebutuhan Audiens
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-800">
                    {activeProfile.audiencePainPoints}
                  </p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-500">
                    Positioning dan Keunggulan Brand
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-800">
                    {activeProfile.positioning}
                  </p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-500">
                    Pesan Utama
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-800">
                    {activeProfile.keyMessage}
                  </p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-500">
                    Call to Action yang Disukai
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-800">
                    {activeProfile.preferredCta}
                  </p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-red-700">
                    Topik atau Klaim yang Harus Dihindari
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-800">
                    {activeProfile.avoidTopics}
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Riwayat Konten Instagram ({clientPosts.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Konsep konten dan brief Google Flow yang pernah dibuat untuk brand ini.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenPostMaker(activeProfile.id)}
                  className="text-xs font-medium text-blue-600 hover:underline"
                >
                  + Buat Konten Baru
                </button>
              </div>

              {clientPosts.length === 0 ? (
                <p className="mt-4 text-xs text-slate-500">
                  Belum ada postingan tersimpan untuk {activeProfile.brandName}.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-slate-100">
                  {clientPosts.map((post) => (
                    <div key={post.id} className="py-3 first:pt-0 last:pb-0">
                      <p className="text-sm font-medium text-slate-900">
                        {post.output.headline}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {FORMAT_META[post.format].label} · {post.output.slides.length} slide ·{' '}
                        {formatDateID(post.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>

        {confirmDeleteModal}
      </div>
    );
  }

  // ======================== CLIENT LIST PAGE ========================
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Manajemen Client & Profil Brand
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Kelola identitas visual, strategi pemasaran, dan sinkronisasi sumber data Google Sheets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenPdfImport}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <FileText className="h-4 w-4 text-blue-600" />
            Import Brief PDF
          </button>
          <button
            type="button"
            onClick={onOpenSheetsSync}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
            {sheetsLinkedTitle ? `Sheet: ${sheetsLinkedTitle}` : 'Hubungkan Google Sheets'}
          </button>
          <button
            type="button"
            onClick={onAddClient}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Tambah Client
          </button>
        </div>
      </div>

      {/* Filter, Search, Sort & View Mode Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama client, kontak, lokasi..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>

          {/* Interactive Segmented Status Filter */}
          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            {(
              [
                { id: 'semua', label: 'Semua' },
                { id: 'aktif', label: 'Aktif' },
                { id: 'jeda', label: 'Jeda' },
                { id: 'selesai', label: 'Selesai' },
              ] as { id: 'semua' | ClientStatus; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`whitespace-nowrap rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  statusFilter === opt.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={industryFilter}
            onChange={(e) => setIndustryFilter(e.target.value)}
            aria-label="Filter industri"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="semua">Semua Industri</option>
            {industries.map((ind) => (
              <option key={ind} value={ind}>
                {ind}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Urutkan daftar client"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="updated_desc">Diperbarui Terbaru</option>
            <option value="updated_asc">Diperbarui Terlama</option>
            <option value="name_asc">Nama Brand (A–Z)</option>
            <option value="name_desc">Nama Brand (Z–A)</option>
          </select>

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`rounded-md p-1.5 ${
                viewMode === 'grid'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              aria-label="Tampilan kartu"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`rounded-md p-1.5 ${
                viewMode === 'table'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              aria-label="Tampilan tabel"
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Contextual Multi-Select Action Bar */}
      {activeSelectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50/70 px-4 py-3">
          <div className="flex items-center gap-3 text-xs">
            <span className="font-semibold text-slate-900 tabular-nums">
              {activeSelectedIds.length} client dipilih
            </span>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="font-medium text-slate-600 hover:text-slate-900 hover:underline"
            >
              Batalkan pilihan
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              const targets = clients.filter((c) => activeSelectedIds.includes(c.id));
              setDeleteTargets(targets);
            }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Hapus Client Terpilih ({activeSelectedIds.length})
          </button>
        </div>
      )}

      {/* Empty State */}
      {filteredClients.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-900">
            {clients.length === 0
              ? 'Belum ada client terdaftar'
              : 'Tidak ada client yang sesuai filter'}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {clients.length === 0
              ? 'Mulai dengan menambahkan client baru, mengimpor Brief PDF, atau menghubungkan Google Sheets.'
              : 'Ubah kata kunci pencarian, tambahkan client baru, atau impor dari Google Sheets.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {clients.length === 0 ? (
              <>
                <button
                  type="button"
                  onClick={onOpenPdfImport}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Import Brief PDF
                </button>
                <button
                  type="button"
                  onClick={onOpenSheetsSync}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Impor dari Google Sheets
                </button>
                <button
                  type="button"
                  onClick={onAddClient}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  + Tambah Client
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('semua');
                    setIndustryFilter('semua');
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Reset Filter
                </button>
                <button
                  type="button"
                  onClick={onAddClient}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  + Tambah Client
                </button>
              </>
            )}
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        /* Card Grid View */
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredClients.map((client) => {
            const st = statusText(client.status);
            const isChecked = activeSelectedIds.includes(client.id);
            return (
              <div
                key={client.id}
                className={`flex flex-col justify-between rounded-xl border bg-white p-5 transition-colors ${
                  isChecked
                    ? 'border-blue-600 ring-1 ring-blue-600'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleSelectId(client.id)}
                        aria-label={`Pilih ${client.brandName}`}
                        className="h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 accent-blue-600"
                      />
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                        {client.logoUrl ? (
                          <img
                            src={client.logoUrl}
                            alt={client.brandName}
                            className="h-full w-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <span className="text-sm font-bold text-slate-700">
                            {client.brandName.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-semibold text-slate-900">
                          {client.brandName}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {client.industry} ·{' '}
                          <span className={`font-medium ${st.colorClass}`}>
                            {st.label}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 pt-1" title="Palet warna brand">
                      {[client.primaryColor, client.secondaryColor, client.accentColor].map(
                        (hex, idx) => (
                          <span
                            key={idx}
                            className="h-3.5 w-3.5 rounded-sm border border-slate-200"
                            style={{ backgroundColor: hex }}
                          />
                        )
                      )}
                    </div>
                  </div>

                  <p className="mt-3.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {client.description}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {client.location}
                    </span>
                    {client.website && (
                      <span className="inline-flex items-center gap-1">
                        <Globe className="h-3.5 w-3.5 text-slate-400" />
                        {client.website.replace(/^https?:\/\//, '')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5">
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    Update {formatDateID(client.updatedAt)}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDeleteTargets([client])}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      title={`Hapus ${client.brandName}`}
                      aria-label={`Hapus ${client.brandName}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditClient(client)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectClient(client.id)}
                      className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                    >
                      Buka Profil
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAllFiltered}
                      aria-label="Pilih semua client"
                      className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-blue-600"
                    />
                  </th>
                  <th className="px-4 py-3">Brand / Perusahaan</th>
                  <th className="px-4 py-3">Kontak</th>
                  <th className="px-4 py-3">Industri</th>
                  <th className="px-4 py-3">Lokasi</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Diperbarui</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredClients.map((client) => {
                  const st = statusText(client.status);
                  const isChecked = activeSelectedIds.includes(client.id);
                  return (
                    <tr
                      key={client.id}
                      className={isChecked ? 'bg-blue-50/40' : 'hover:bg-slate-50/80'}
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectId(client.id)}
                          aria-label={`Pilih ${client.brandName}`}
                          className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-blue-600"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-slate-100">
                            {client.logoUrl ? (
                              <img
                                src={client.logoUrl}
                                alt={client.brandName}
                                className="h-full w-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <span className="text-[11px] font-bold text-slate-600">
                                {client.brandName.slice(0, 2).toUpperCase()}
                              </span>
                            )}
                          </div>
                          <div>
                            <div className="font-medium text-slate-900">
                              {client.brandName}
                            </div>
                            <div className="text-xs text-slate-500">
                              {client.instagramHandle || client.website || '—'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        {client.contactName}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {client.industry}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {client.location}
                      </td>
                      <td className={`px-4 py-3 text-xs font-medium ${st.colorClass}`}>
                        {st.label}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums">
                        {formatDateID(client.updatedAt)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setDeleteTargets([client])}
                            className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                            title={`Hapus ${client.brandName}`}
                            aria-label={`Hapus ${client.brandName}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditClient(client)}
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectClient(client.id)}
                            className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800"
                          >
                            Profil
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {confirmDeleteModal}
    </div>
  );
}
