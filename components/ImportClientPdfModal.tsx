'use client';

import React, { useRef, useState } from 'react';
import {
  FileText,
  UploadCloud,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Edit3,
  Save,
  RotateCcw,
} from 'lucide-react';
import { Client } from '@/lib/types';

interface ImportClientPdfModalProps {
  open: boolean;
  onClose: () => void;
  onReviewInForm: (draftClient: Client) => void;
  onSaveDirectly: (client: Client) => void;
}

export function ImportClientPdfModal({
  open,
  onClose,
  onReviewInForm,
  onSaveDirectly,
}: ImportClientPdfModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [extractedClient, setExtractedClient] = useState<Client | null>(null);
  const [extractionNotes, setExtractionNotes] = useState('');

  if (!open) return null;

  const handleSelectFile = (file: File | null) => {
    setError('');
    if (!file) return;
    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Mohon pilih dokumen berformat PDF (.pdf).');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError('Ukuran file maksimal 15 MB.');
      return;
    }
    setSelectedFile(file);
    setExtractedClient(null);
    setExtractionNotes('');
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0] || null;
    handleSelectFile(file);
  };

  const handleAnalyzePdf = async () => {
    if (!selectedFile) {
      setError('Pilih file brief PDF terlebih dahulu.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const res = await fetch('/api/import-client-pdf', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
        },
        body: formData,
      });

      const rawText = await res.text();
      let data: { client?: Client; extractionNotes?: string; error?: string } | null = null;
      try {
        data = rawText ? JSON.parse(rawText) : null;
      } catch {
        data = null;
      }

      if (!data) {
        if (res.status === 413) {
          throw new Error(
            'Ukuran file PDF terlalu besar untuk diproses server. Kompres PDF di bawah 10 MB lalu coba unggah kembali.'
          );
        }
        if (res.status === 504 || res.status === 502 || res.status === 408) {
          throw new Error(
            'Waktu pemrosesan PDF habis (timeout). Coba unggah ulang atau gunakan PDF dengan ukuran lebih ringkas.'
          );
        }
        if (res.status === 404) {
          throw new Error(
            'Layanan import PDF sedang dimuat ulang oleh server. Muat ulang halaman lalu coba kembali.'
          );
        }
        throw new Error(
          `Server mengembalikan respons non-JSON (HTTP ${res.status}). Silakan muat ulang halaman dan coba unggah kembali.`
        );
      }

      if (!res.ok || !data.client) {
        throw new Error(data.error || 'Gagal membaca brief PDF.');
      }

      setExtractedClient(data.client);
      setExtractionNotes(data.extractionNotes || '');
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Terjadi kesalahan saat menganalisis brief PDF.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setExtractedClient(null);
    setExtractionNotes('');
    setError('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-pdf-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-blue-50 text-blue-700">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="import-pdf-title"
                className="text-base font-semibold text-slate-900"
              >
                Import Client dari Brief PDF
              </h2>
              <p className="text-xs text-slate-500">
                Unggah dokumen brief client (PDF) untuk mengekstrak profil, warna brand, dan strategi secara otomatis.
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

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!extractedClient ? (
            <>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => !loading && fileInputRef.current?.click()}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
                  isDragging
                    ? 'border-blue-600 bg-blue-50/50'
                    : 'border-slate-300 bg-slate-50/60 hover:border-slate-400 hover:bg-slate-50'
                }`}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600">
                  <UploadCloud className="h-6 w-6" />
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-900">
                  {selectedFile
                    ? selectedFile.name
                    : 'Klik untuk memilih atau tarik file Brief PDF ke sini'}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {selectedFile
                    ? `${Math.max(1, Math.round(selectedFile.size / 1024))} KB · Siap dianalisis`
                    : 'Mendukung company profile, brand guideline, atau client brief (.pdf, maks. 15 MB)'}
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => handleSelectFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                <p className="font-semibold text-slate-800">
                  Data yang diekstrak otomatis dari PDF:
                </p>
                <p className="mt-1 leading-relaxed">
                  Informasi dasar (nama brand, PIC, kontak, industri, lokasi, website, media sosial), identitas visual (palet warna HEX, tipografi, gaya visual), serta strategi brand lengkap (tujuan bisnis, tujuan Instagram, target audiens, pain points, positioning, pesan utama, CTA, dan klaim yang dihindari).
                </p>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <div>
                    <p className="font-semibold">
                      Brief PDF berhasil diekstrak ({selectedFile?.name})
                    </p>
                    {extractionNotes && (
                      <p className="mt-0.5 text-emerald-800">{extractionNotes}</p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex shrink-0 items-center gap-1 font-medium text-emerald-800 hover:underline"
                >
                  <RotateCcw className="h-3 w-3" />
                  Ganti PDF
                </button>
              </div>

              {/* Extracted Summary Card */}
              <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {extractedClient.brandName}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {extractedClient.industry} · {extractedClient.location} · PIC:{' '}
                      {extractedClient.contactName}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 font-mono text-[11px] text-slate-700">
                    {[
                      extractedClient.primaryColor,
                      extractedClient.secondaryColor,
                      extractedClient.accentColor,
                    ].map((hex, i) => (
                      <span key={i} className="inline-flex items-center gap-1">
                        <span
                          className="h-3.5 w-3.5 rounded-sm border border-slate-300"
                          style={{ backgroundColor: hex }}
                        />
                        {hex}
                      </span>
                    ))}
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-slate-700">
                  {extractedClient.description}
                </p>

                <dl className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="font-semibold text-slate-500">Tujuan Instagram</dt>
                    <dd className="mt-0.5 text-slate-800">
                      {extractedClient.instagramGoal}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-500">Target Audiens</dt>
                    <dd className="mt-0.5 text-slate-800">
                      {extractedClient.targetAudience}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-500">Pesan Utama</dt>
                    <dd className="mt-0.5 text-slate-800">
                      {extractedClient.keyMessage}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-500">CTA Favorit</dt>
                    <dd className="mt-0.5 text-slate-800">
                      {extractedClient.preferredCta}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="font-semibold text-red-700">Topik / Klaim Dihindari</dt>
                    <dd className="mt-0.5 text-slate-800">
                      {extractedClient.avoidTopics}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            Batal
          </button>

          {!extractedClient ? (
            <button
              type="button"
              onClick={handleAnalyzePdf}
              disabled={!selectedFile || loading}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menganalisis Dokumen Brief PDF...
                </>
              ) : (
                <>
                  <FileText className="h-4 w-4" />
                  Analisis Brief PDF
                </>
              )}
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onReviewInForm(extractedClient)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Review & Edit di Form
              </button>
              <button
                type="button"
                onClick={() => onSaveDirectly(extractedClient)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Save className="h-3.5 w-3.5" />
                Simpan Langsung ke Clients
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
