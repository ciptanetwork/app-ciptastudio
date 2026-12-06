'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  Folder,
  FolderPlus,
  Search,
  Upload,
  Trash2,
  X,
  Sparkles,
  Copy,
  Check,
} from 'lucide-react';
import {
  AssetCategory,
  AssetFolder,
  BrandAsset,
  Client,
} from '@/lib/types';
import { ConfirmDialog } from './ConfirmDialog';

interface BrandAssetsViewProps {
  clients: Client[];
  folders: AssetFolder[];
  assets: BrandAsset[];
  initialClientId?: string | null;
  onAddFolder: (folder: AssetFolder) => void;
  onDeleteFolder: (folderId: string) => void;
  onAddAsset: (asset: BrandAsset) => void;
  onDeleteAsset: (assetId: string) => void;
  onUseInPostMaker: (clientId: string, assetId: string) => void;
  onNavigateClients?: () => void;
}

const ASSET_CATEGORIES: AssetCategory[] = [
  'Foto Produk',
  'Logo & Identitas',
  'Grafis & Template',
  'Lifestyle & Moodboard',
];

export function BrandAssetsView({
  clients,
  folders,
  assets,
  initialClientId,
  onAddFolder,
  onDeleteFolder,
  onAddAsset,
  onDeleteAsset,
  onUseInPostMaker,
  onNavigateClients,
}: BrandAssetsViewProps) {
  const [selectedClientId, setSelectedClientId] = useState<string>(
    initialClientId || clients[0]?.id || ''
  );
  const [selectedFolderId, setSelectedFolderId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'semua' | AssetCategory>('semua');
  const [newFolderName, setNewFolderName] = useState('');
  const [showFolderForm, setShowFolderForm] = useState(false);

  const [uploadCategory, setUploadCategory] = useState<AssetCategory>('Foto Produk');
  const [uploadTags, setUploadTags] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [previewAsset, setPreviewAsset] = useState<BrandAsset | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteAssetTarget, setDeleteAssetTarget] = useState<BrandAsset | null>(null);

  const clientFolders = useMemo(
    () => folders.filter((f) => f.clientId === selectedClientId),
    [folders, selectedClientId]
  );

  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return assets.filter((a) => {
      if (a.clientId !== selectedClientId) return false;
      if (selectedFolderId !== 'all' && a.folderId !== selectedFolderId) return false;
      if (categoryFilter !== 'semua' && a.category !== categoryFilter) return false;
      if (q) {
        const match =
          a.name.toLowerCase().includes(q) ||
          a.tags.some((t) => t.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }, [assets, selectedClientId, selectedFolderId, categoryFilter, searchQuery]);

  const activeClient = clients.find((c) => c.id === selectedClientId) || null;

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim() || !selectedClientId) return;
    const folder: AssetFolder = {
      id: `fld-${Date.now()}`,
      clientId: selectedClientId,
      name: newFolderName.trim(),
      description: 'Folder aset brand',
      createdAt: new Date().toISOString(),
    };
    onAddFolder(folder);
    setNewFolderName('');
    setShowFolderForm(false);
    setSelectedFolderId(folder.id);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !selectedClientId) return;

    let targetFolderId =
      selectedFolderId !== 'all'
        ? selectedFolderId
        : clientFolders[0]?.id || '';

    if (!targetFolderId) {
      const autoFolder: AssetFolder = {
        id: `fld-${Date.now()}`,
        clientId: selectedClientId,
        name: 'Aset Umum',
        description: 'Folder default aset',
        createdAt: new Date().toISOString(),
      };
      onAddFolder(autoFolder);
      targetFolderId = autoFolder.id;
    }

    Array.from(files).forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : '';
        if (!dataUrl) return;

        const img = new window.Image();
        img.onload = () => {
          const tags = uploadTags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);
          const asset: BrandAsset = {
            id: `ast-${Date.now()}-${idx}`,
            clientId: selectedClientId,
            folderId: targetFolderId,
            name: file.name.replace(/\.[^/.]+$/, ''),
            category: uploadCategory,
            imageUrl: dataUrl,
            dimensions: `${img.naturalWidth} × ${img.naturalHeight} px`,
            fileSize: `${Math.max(1, Math.round(file.size / 1024))} KB`,
            tags: tags.length > 0 ? tags : ['brand', uploadCategory.toLowerCase()],
            uploadedAt: new Date().toISOString(),
          };
          onAddAsset(asset);
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    });

    e.target.value = '';
  };

  const handleCopyRef = (asset: BrandAsset) => {
    navigator.clipboard?.writeText(`${asset.name} (${asset.dimensions})`);
    setCopiedId(asset.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Brand Assets & Folder Aset
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Simpan logo, foto produk, template, dan moodboard dalam folder terstruktur agar mudah dicari dan dipakai di Post Maker.
          </p>
        </div>

        {clients.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedClientId}
              onChange={(e) => {
                setSelectedClientId(e.target.value);
                setSelectedFolderId('all');
              }}
              aria-label="Pilih client"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.brandName}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Upload className="h-3.5 w-3.5" />
              Unggah Aset Gambar
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>
        )}
      </div>

      {clients.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-900">
            Belum ada client untuk mengelola aset
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Tambahkan client terlebih dahulu untuk membuat folder dan mengunggah aset brand.
          </p>
          {onNavigateClients && (
            <button
              type="button"
              onClick={onNavigateClients}
              className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Buka Halaman Clients
            </button>
          )}
        </div>
      ) : (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Folder Navigation */}
        <aside className="space-y-4 lg:col-span-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Folder {activeClient?.brandName}
              </h2>
              <button
                type="button"
                onClick={() => setShowFolderForm((v) => !v)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                title="Tambah folder baru"
                aria-label="Tambah folder baru"
              >
                <FolderPlus className="h-4 w-4" />
              </button>
            </div>

            {showFolderForm && (
              <form onSubmit={handleCreateFolder} className="mt-3 space-y-2">
                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Nama folder baru..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  autoFocus
                />
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowFolderForm(false)}
                    className="rounded-md px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="rounded-md bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700"
                  >
                    Buat
                  </button>
                </div>
              </form>
            )}

            <div className="mt-3 space-y-1">
              <button
                type="button"
                onClick={() => setSelectedFolderId('all')}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  selectedFolderId === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Folder className="h-3.5 w-3.5" />
                  Semua Folder
                </span>
                <span className="font-mono text-[11px] tabular-nums opacity-75">
                  {assets.filter((a) => a.clientId === selectedClientId).length}
                </span>
              </button>

              {clientFolders.map((folder) => {
                const count = assets.filter((a) => a.folderId === folder.id).length;
                const active = selectedFolderId === folder.id;
                return (
                  <div key={folder.id} className="group flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setSelectedFolderId(folder.id)}
                      className={`flex flex-1 items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                        active
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Folder className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{folder.name}</span>
                      </span>
                      <span className="font-mono text-[11px] tabular-nums opacity-75">
                        {count}
                      </span>
                    </button>
                    {clientFolders.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteFolder(folder.id);
                          if (selectedFolderId === folder.id) {
                            setSelectedFolderId('all');
                          }
                        }}
                        className="hidden rounded p-1 text-slate-400 hover:text-red-600 group-hover:inline-flex"
                        aria-label={`Hapus folder ${folder.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Upload Settings Box */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <h3 className="text-xs font-semibold text-slate-800">
              Opsi Unggah Cepat
            </h3>
            <div>
              <label className="mb-1 block text-[11px] text-slate-500">
                Kategori Aset
              </label>
              <select
                value={uploadCategory}
                onChange={(e) => setUploadCategory(e.target.value as AssetCategory)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
              >
                {ASSET_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-500">
                Tag Pencarian (pisahkan koma)
              </label>
              <input
                type="text"
                value={uploadTags}
                onChange={(e) => setUploadTags(e.target.value)}
                placeholder="kemasan, promo, studio"
                className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>
        </aside>

        {/* Right: Asset Search & Grid */}
        <div className="space-y-4 lg:col-span-9">
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama file atau tag aset..."
                className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value as 'semua' | AssetCategory)
                }
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
              >
                <option value="semua">Semua Kategori</option>
                {ASSET_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredAssets.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <p className="text-sm font-semibold text-slate-900">
                Belum ada aset di folder ini
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Unggah gambar logo, foto produk, atau template desain untuk brand ini.
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Upload className="h-3.5 w-3.5" />
                Unggah Gambar Pertama
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredAssets.map((asset) => {
                const folderName =
                  folders.find((f) => f.id === asset.folderId)?.name || 'Umum';
                return (
                  <div
                    key={asset.id}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-300"
                  >
                    <button
                      type="button"
                      onClick={() => setPreviewAsset(asset)}
                      className="block aspect-square w-full overflow-hidden bg-slate-100"
                    >
                      <img
                        src={asset.imageUrl}
                        alt={asset.name}
                        className="h-full w-full object-cover transition-transform duration-200 hover:scale-105"
                        referrerPolicy="no-referrer"
                      />
                    </button>

                    <div className="p-4">
                      <h3 className="truncate text-sm font-semibold text-slate-900">
                        {asset.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {asset.category} · {folderName}
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-slate-400 tabular-nums">
                        {asset.dimensions} · {asset.fileSize}
                      </p>

                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopyRef(asset)}
                            className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                            title="Salin info aset"
                          >
                            {copiedId === asset.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteAssetTarget(asset)}
                            className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-red-50 hover:text-red-600"
                            title="Hapus aset"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onUseInPostMaker(asset.clientId, asset.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                        >
                          <Sparkles className="h-3 w-3" />
                          Pakai di Post Maker
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      )}

      {/* Asset Preview Lightbox */}
      {previewAsset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {previewAsset.name}
                </h3>
                <p className="text-xs text-slate-500">
                  {previewAsset.category} · {previewAsset.dimensions} ·{' '}
                  {previewAsset.fileSize}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewAsset(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-[65vh] overflow-auto bg-slate-100 p-4 text-center">
              <img
                src={previewAsset.imageUrl}
                alt={previewAsset.name}
                className="mx-auto max-h-[55vh] rounded-lg object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3">
              <span className="text-xs text-slate-500">
                Tag: {previewAsset.tags.join(', ')}
              </span>
              <button
                type="button"
                onClick={() => {
                  const asset = previewAsset;
                  setPreviewAsset(null);
                  onUseInPostMaker(asset.clientId, asset.id);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Gunakan di Post Maker
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteAssetTarget)}
        title={`Hapus aset "${deleteAssetTarget?.name}"?`}
        description="Aset ini akan dihapus permanen dari folder brand."
        confirmLabel="Hapus Aset"
        tone="danger"
        onConfirm={() => {
          if (deleteAssetTarget) {
            onDeleteAsset(deleteAssetTarget.id);
            setDeleteAssetTarget(null);
          }
        }}
        onCancel={() => setDeleteAssetTarget(null)}
      />
    </div>
  );
}
