'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileCode2,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Save,
  Sparkles,
  AlertCircle,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';
import {
  BrandAsset,
  Client,
  CommunicationStyle,
  CONTENT_GOAL_META,
  ContentGoal,
  DesignStyle,
  FORMAT_META,
  GeneratedPostContent,
  PostFormat,
  SavedPost,
} from '@/lib/types';
import { buildFormattedFlowBrief, DEFAULT_FLOW_MASTER_PROMPT } from '@/lib/flow-prompt';

interface PostMakerViewProps {
  clients: Client[];
  assets: BrandAsset[];
  initialClientId?: string | null;
  initialAssetIds?: string[];
  defaultFormat: PostFormat;
  onSavePost: (post: SavedPost) => void;
  onNavigateClients?: () => void;
}

const DESIGN_STYLES: DesignStyle[] = [
  'Editorial Minimalis',
  'Bold Typographic',
  'Clean Product Focus',
  'Storytelling Hangat',
  'Modern Luxury',
  'Infografis Terstruktur',
];

const COMMUNICATION_STYLES: CommunicationStyle[] = [
  'Profesional & Terpercaya',
  'Ramah & Percakapan',
  'Persuasif & Urgensi',
  'Edukatif & Ringan',
  'Inspiratif & Emosional',
];

export function PostMakerView({
  clients,
  assets,
  initialClientId,
  initialAssetIds,
  defaultFormat,
  onSavePost,
  onNavigateClients,
}: PostMakerViewProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(initialClientId ? 2 : 1);
  const [selectedClientId, setSelectedClientId] = useState<string>(
    initialClientId || clients[0]?.id || ''
  );

  // Step 2 states
  const [format, setFormat] = useState<PostFormat>(defaultFormat || 'feed_portrait_4_5');
  const [contentGoal, setContentGoal] = useState<ContentGoal>('edukasi');
  const [customGoal, setCustomGoal] = useState('');
  const [topic, setTopic] = useState('');
  const [slideCount, setSlideCount] = useState(4);
  const [designStyle, setDesignStyle] = useState<DesignStyle>('Editorial Minimalis');
  const [communicationStyle, setCommunicationStyle] = useState<CommunicationStyle>('Edukatif & Ringan');
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>(initialAssetIds || []);
  const [extraInstructions, setExtraInstructions] = useState('');

  // Step 3 & 4 states
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [output, setOutput] = useState<GeneratedPostContent | null>(null);
  const [previewSlideIdx, setPreviewSlideIdx] = useState(0);
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId) || null,
    [clients, selectedClientId]
  );

  const clientAssets = useMemo(
    () => assets.filter((a) => a.clientId === selectedClientId),
    [assets, selectedClientId]
  );

  const selectedAssets = useMemo(
    () => clientAssets.filter((a) => selectedAssetIds.includes(a.id)),
    [clientAssets, selectedAssetIds]
  );

  const topicSuggestions = useMemo(() => {
    if (!selectedClient) return [];
    const list: string[] = [];
    if (selectedClient.audiencePainPoints) {
      list.push(`Cara mengatasi: ${selectedClient.audiencePainPoints}`);
    }
    if (selectedClient.keyMessage) {
      list.push(selectedClient.keyMessage);
    }
    if (selectedClient.positioning) {
      list.push(`Keunggulan utama: ${selectedClient.positioning}`);
    }
    return list;
  }, [selectedClient]);

  const handleSelectClient = (clientId: string) => {
    setSelectedClientId(clientId);
    setSelectedAssetIds([]);
    setOutput(null);
    setError('');
    setStep(2);
  };

  const handleSmartGoalChoice = (goal: ContentGoal) => {
    setContentGoal(goal);
    const meta = CONTENT_GOAL_META[goal];
    setDesignStyle(meta.recommendedDesign);
    setCommunicationStyle(meta.recommendedTone);
  };

  const toggleAsset = (assetId: string) => {
    setSelectedAssetIds((prev) =>
      prev.includes(assetId) ? prev.filter((id) => id !== assetId) : [...prev, assetId]
    );
  };

  const handleGenerate = async () => {
    if (!selectedClient) return;
    if (!topic.trim()) {
      setError('Mohon isi topik atau pesan utama postingan sebelum melakukan generate.');
      return;
    }

    setError('');
    setGenerating(true);
    setSavedNotice(false);
    setPreviewSlideIdx(0);

    try {
      const res = await fetch('/api/generate-post', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client: selectedClient,
          format,
          contentGoal,
          customGoal,
          topic: topic.trim(),
          slideCount: format === 'carousel_4_5' ? slideCount : 1,
          designStyle,
          communicationStyle,
          selectedAssets,
          extraInstructions: extraInstructions.trim(),
        }),
      });

      const rawText = await res.text();
      let data: (GeneratedPostContent & { error?: string }) | null = null;
      try {
        data = rawText ? JSON.parse(rawText) : null;
      } catch {
        data = null;
      }

      if (!data) {
        if (res.status === 504 || res.status === 502 || res.status === 408) {
          throw new Error(
            'Waktu pembuatan konten habis (timeout). Silakan coba klik Generate kembali.'
          );
        }
        throw new Error(
          `Server mengembalikan respons non-JSON (HTTP ${res.status}). Silakan coba lagi.`
        );
      }

      if (!res.ok) {
        throw new Error(data.error || 'Gagal menghasilkan konten.');
      }

      setOutput(data as GeneratedPostContent);
      setStep(3);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Terjadi kesalahan saat memanggil Gemini AI.'
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveToHistory = () => {
    if (!selectedClient || !output) return;
    const saved: SavedPost = {
      id: `post-${Date.now()}`,
      clientId: selectedClient.id,
      clientName: selectedClient.brandName,
      format,
      contentGoal,
      customGoal: contentGoal === 'lainnya' ? customGoal : undefined,
      topic: topic.trim(),
      slideCount: output.slides.length,
      designStyle,
      communicationStyle,
      selectedAssetIds,
      extraInstructions: extraInstructions.trim(),
      output,
      createdAt: new Date().toISOString(),
    };
    onSavePost(saved);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleDownloadBrief = (ext: 'txt' | 'json') => {
    if (!selectedClient || !output) return;
    const content =
      ext === 'txt'
        ? buildFormattedFlowBrief({
            client: selectedClient,
            format,
            contentGoal,
            customGoal,
            designStyle,
            communicationStyle,
            selectedAssets,
            output,
          })
        : JSON.stringify(
            {
              client: {
                brandName: selectedClient.brandName,
                colors: {
                  primary: selectedClient.primaryColor,
                  secondary: selectedClient.secondaryColor,
                  accent: selectedClient.accentColor,
                },
                avoidTopics: selectedClient.avoidTopics,
              },
              specification: {
                language: 'Bahasa Indonesia (Wajib)',
                format: FORMAT_META[format].label,
                dimensions: FORMAT_META[format].dimensions,
                ratio: FORMAT_META[format].ratio,
                designStyle,
                communicationStyle,
              },
              masterPrompt: output.flowAgentMasterPrompt?.trim() || DEFAULT_FLOW_MASTER_PROMPT,
              generatedContent: {
                ...output,
                flowAgentMasterPrompt:
                  output.flowAgentMasterPrompt?.trim() || DEFAULT_FLOW_MASTER_PROMPT,
                slides: output.slides.map((slide) => ({
                  slideNumber: slide.slideNumber,
                  role: slide.role,
                  headline: slide.headline,
                  bodyText: slide.bodyText,
                  visualDirection: slide.visualDirection,
                })),
              },
            },
            null,
            2
          );

    const blob = new Blob([content], {
      type: ext === 'txt' ? 'text/plain;charset=utf-8' : 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `flow-brief-${selectedClient.brandName.toLowerCase().replace(/\s+/g, '-')}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatMeta = FORMAT_META[format];
  const currentPreviewSlide = output?.slides[previewSlideIdx] || output?.slides[0];

  return (
    <div className="space-y-6">
      {/* Header & Stepper */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Instagram Post Maker
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Alur 4 langkah dari pemilihan brand, smart choice konten, generate AI viral, hingga export prompt Google Flow.
          </p>
        </div>

        {/* 4-Step Progress Bar */}
        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {[
            { num: 1 as const, label: '01. Pilih Client', enabled: true },
            { num: 2 as const, label: '02. Kebutuhan', enabled: Boolean(selectedClient) },
            { num: 3 as const, label: '03. Generate', enabled: Boolean(output) },
            { num: 4 as const, label: '04. Export Flow', enabled: Boolean(output) },
          ].map((s) => (
            <button
              key={s.num}
              type="button"
              disabled={!s.enabled}
              onClick={() => s.enabled && setStep(s.num)}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                step === s.num
                  ? 'bg-white text-slate-900 shadow-sm'
                  : s.enabled
                  ? 'text-slate-600 hover:text-slate-900'
                  : 'cursor-not-allowed text-slate-400'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Active Brand Context Strip (when client is chosen and step > 1) */}
      {selectedClient && step > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-3.5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
              {selectedClient.logoUrl ? (
                <img
                  src={selectedClient.logoUrl}
                  alt={selectedClient.brandName}
                  className="h-full w-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="text-xs font-bold text-slate-700">
                  {selectedClient.brandName.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  {selectedClient.brandName}
                </span>
                <span className="text-xs text-slate-400">·</span>
                <span className="text-xs text-slate-500">{selectedClient.industry}</span>
              </div>
              <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                Tujuan IG: {selectedClient.instagramGoal}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 text-xs text-slate-600">
              <span>Warna:</span>
              {[
                selectedClient.primaryColor,
                selectedClient.secondaryColor,
                selectedClient.accentColor,
              ].map((hex, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1 font-mono text-[11px]"
                >
                  <span
                    className="h-3.5 w-3.5 rounded-sm border border-slate-300"
                    style={{ backgroundColor: hex }}
                  />
                  {hex}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Ganti Client
            </button>
          </div>
        </div>
      )}

      {/* ======================== LANGKAH 1: PILIH CLIENT ======================== */}
      {step === 1 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Langkah 1: Pilih Client sebagai Konteks Desain
            </h2>
            <p className="text-xs text-slate-500">
              Profil brand, palet warna, strategi Instagram, dan aset dari client yang dipilih akan otomatis dimuat.
            </p>
          </div>

          {clients.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <p className="text-base font-semibold text-slate-900">
                Belum ada client yang bisa dipilih
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Tambahkan profil client terlebih dahulu agar Post Maker dapat menggunakan warna, strategi, dan aset brand.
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
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {clients.map((client) => {
              const isSelected = client.id === selectedClientId;
              const assetCount = assets.filter((a) => a.clientId === client.id).length;
              return (
                <button
                  key={client.id}
                  type="button"
                  onClick={() => handleSelectClient(client.id)}
                  className={`flex flex-col justify-between rounded-xl border p-5 text-left transition-colors ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/30'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="w-full">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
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
                        <div>
                          <div className="text-base font-semibold text-slate-900">
                            {client.brandName}
                          </div>
                          <div className="text-xs text-slate-500">
                            {client.industry} · {assetCount} aset
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-1 pt-1">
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

                    <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {client.keyMessage}
                    </p>
                  </div>

                  <div className="mt-4 flex w-full items-center justify-between border-t border-slate-100 pt-3 text-xs font-medium text-blue-600">
                    <span>Gunakan Identitas Brand Ini</span>
                    <ChevronRight className="h-4 w-4" />
                  </div>
                </button>
              );
            })}
          </div>
          )}
        </div>
      )}

      {/* ======================== LANGKAH 2: KEBUTUHAN POSTINGAN ======================== */}
      {step === 2 && selectedClient && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-8">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Langkah 2: Tentukan Kebutuhan Postingan
              </h2>
              <p className="text-xs text-slate-500">
                Pilih format dimensi Instagram dan tujuan postingan (Smart Choice) agar gaya desain serta nada komunikasi langsung terkalibrasi.
              </p>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Format Instagram */}
            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-700">
                1. Format & Dimensi Instagram
              </label>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {(Object.keys(FORMAT_META) as PostFormat[]).map((key) => {
                  const meta = FORMAT_META[key];
                  const active = format === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFormat(key)}
                      className={`rounded-lg border p-3.5 text-left transition-colors ${
                        active
                          ? 'border-blue-600 bg-blue-50/40'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-900">
                          {meta.label}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500">
                          {meta.dimensions}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {meta.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {format === 'carousel_4_5' && (
                <div className="mt-3 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                  <div>
                    <span className="text-xs font-semibold text-slate-800">
                      Jumlah Slide Carousel
                    </span>
                    <p className="text-[11px] text-slate-500">
                      Tentukan jumlah slide dari cover hingga penutup CTA (2–10 slide).
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={2}
                      max={10}
                      value={slideCount}
                      onChange={(e) => setSlideCount(Number(e.target.value))}
                      className="w-28 accent-blue-600"
                    />
                    <span className="w-16 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {slideCount} slide
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Tujuan Konten (Smart Choice) */}
            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-700">
                2. Tujuan Konten (Smart Choice)
              </label>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(CONTENT_GOAL_META) as ContentGoal[]).map((goalKey) => {
                  const active = contentGoal === goalKey;
                  return (
                    <button
                      key={goalKey}
                      type="button"
                      onClick={() => handleSmartGoalChoice(goalKey)}
                      className={`whitespace-nowrap rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                        active
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {CONTENT_GOAL_META[goalKey].label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-slate-600">
                <strong className="font-medium text-slate-800">Rekomendasi Smart Choice:</strong>{' '}
                {CONTENT_GOAL_META[contentGoal].smartHint}
              </p>

              {contentGoal === 'informasi_berita' && (
                <div className="mt-2.5 flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs text-slate-700">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                  <div>
                    <p className="font-semibold text-slate-900">
                      Mode Validasi Fakta & Sumber Tepercaya Aktif
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                      Agent akan menelusuri Google Search untuk memverifikasi kebenaran topik/berita yang Anda masukkan, merangkum poin faktualnya, lalu menyusun konten informatif lengkap dengan rujukan sumber tepercaya.
                    </p>
                  </div>
                </div>
              )}

              {contentGoal === 'lainnya' && (
                <input
                  type="text"
                  value={customGoal}
                  onChange={(e) => setCustomGoal(e.target.value)}
                  placeholder="Tuliskan tujuan konten spesifik..."
                  className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              )}
            </div>

            {/* Topik atau Pesan Utama */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                {contentGoal === 'informasi_berita'
                  ? '3. Topik, Isu, atau Informasi Berita yang Ingin Divalidasi *'
                  : '3. Topik atau Pesan Utama Postingan *'}
              </label>
              <textarea
                rows={3}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder={
                  contentGoal === 'informasi_berita'
                    ? 'Contoh: Aturan terbaru pemerintah tentang kemasan ramah lingkungan UMKM 2026, atau berita/fakta terkini yang ingin divalidasi dan dirangkum...'
                    : 'Contoh: 5 cara merawat skin barrier di cuaca panas agar tidak kemerahan...'
                }
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
              {topicSuggestions.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-500">Ide dari strategi brand:</span>
                  {topicSuggestions.map((s, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setTopic(s)}
                      className="max-w-xs truncate rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-700 hover:bg-slate-100"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Gaya Desain & Gaya Komunikasi */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  4. Pilihan Gaya Desain
                </label>
                <select
                  value={designStyle}
                  onChange={(e) => setDesignStyle(e.target.value as DesignStyle)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
                >
                  {DESIGN_STYLES.map((style) => (
                    <option key={style} value={style}>
                      {style}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  5. Pilihan Gaya Komunikasi
                </label>
                <select
                  value={communicationStyle}
                  onChange={(e) =>
                    setCommunicationStyle(e.target.value as CommunicationStyle)
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
                >
                  {COMMUNICATION_STYLES.map((tone) => (
                    <option key={tone} value={tone}>
                      {tone}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Instruksi Tambahan */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                6. Kebutuhan Tambahan (Opsional)
              </label>
              <input
                type="text"
                value={extraInstructions}
                onChange={(e) => setExtraInstructions(e.target.value)}
                placeholder="Misal: Sertakan info promo akhir bulan 20%, hindari kata gratis, wajib tampilkan logo di pojok kanan atas..."
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Kembali ke Pilih Client
              </button>
              <button
                type="button"
                onClick={handleGenerate}
                disabled={generating}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {contentGoal === 'informasi_berita'
                      ? 'Mencari, Memvalidasi Fakta & Merangkum...'
                      : 'Menyusun Konten Viral & Brief...'}
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    {contentGoal === 'informasi_berita'
                      ? 'Validasi & Generate Informasi'
                      : 'Generate Konten Otomatis'}
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right Panel: Brand Strategy & Asset References */}
          <div className="space-y-5 lg:col-span-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-semibold text-slate-900">
                Referensi Aset Brand ({clientAssets.length})
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Pilih aset milik {selectedClient.brandName} untuk dijadikan konteks visual di Google Flow.
              </p>

              {clientAssets.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">
                  Belum ada aset tersimpan di folder brand ini.
                </p>
              ) : (
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  {clientAssets.map((asset) => {
                    const checked = selectedAssetIds.includes(asset.id);
                    return (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => toggleAsset(asset.id)}
                        className={`group overflow-hidden rounded-lg border text-left transition-colors ${
                          checked
                            ? 'border-blue-600 ring-1 ring-blue-600'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="relative aspect-square bg-slate-100">
                          <img
                            src={asset.imageUrl}
                            alt={asset.name}
                            className="h-full w-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                          {checked && (
                            <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white">
                              <Check className="h-3 w-3" />
                            </span>
                          )}
                        </div>
                        <div className="p-2">
                          <p className="truncate text-[11px] font-medium text-slate-800">
                            {asset.name}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs">
              <h3 className="text-sm font-semibold text-slate-900">
                Ringkasan Strategi Aktif
              </h3>
              <dl className="mt-3 space-y-2.5">
                <div>
                  <dt className="font-medium text-slate-500">Target Audiens</dt>
                  <dd className="mt-0.5 text-slate-800">{selectedClient.targetAudience}</dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-500">CTA Favorit</dt>
                  <dd className="mt-0.5 text-slate-800">{selectedClient.preferredCta}</dd>
                </div>
                <div>
                  <dt className="font-medium text-red-700">Klaim Dihindari</dt>
                  <dd className="mt-0.5 text-slate-800">{selectedClient.avoidTopics}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      )}

      {/* ======================== LANGKAH 3: HASIL GENERATE & PREVIEW ======================== */}
      {step === 3 && selectedClient && output && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Live Instagram Frame Preview */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Pratinjau Layout Instagram
                  </h2>
                  <p className="font-mono text-[11px] text-slate-500">
                    {formatMeta.label} · {formatMeta.dimensions}
                  </p>
                </div>
                {output.slides.length > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={previewSlideIdx === 0}
                      onClick={() => setPreviewSlideIdx((i) => Math.max(0, i - 1))}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                      aria-label="Slide sebelumnya"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="font-mono text-xs text-slate-700 tabular-nums">
                      {previewSlideIdx + 1}/{output.slides.length}
                    </span>
                    <button
                      type="button"
                      disabled={previewSlideIdx >= output.slides.length - 1}
                      onClick={() =>
                        setPreviewSlideIdx((i) =>
                          Math.min(output.slides.length - 1, i + 1)
                        )
                      }
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                      aria-label="Slide berikutnya"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Instagram Canvas Mockup */}
              <div className="mt-4 flex justify-center">
                <div
                  className={`relative flex w-full max-w-[340px] flex-col justify-between overflow-hidden rounded-lg border border-slate-200 p-6 shadow-sm ${formatMeta.aspectClass}`}
                  style={{
                    backgroundColor: selectedClient.accentColor,
                    color: selectedClient.primaryColor,
                  }}
                >
                  {/* Brand Top Header inside IG Frame */}
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold tracking-wide uppercase opacity-80">
                      {selectedClient.brandName}
                    </span>
                    {output.slides.length > 1 && (
                      <span
                        className="rounded px-2 py-0.5 font-mono text-[10px] font-semibold"
                        style={{
                          backgroundColor: selectedClient.secondaryColor,
                          color: '#FFFFFF',
                        }}
                      >
                        {currentPreviewSlide?.slideNumber}/{output.slides.length}
                      </span>
                    )}
                  </div>

                  {/* Center Visual + Typography */}
                  <div className="my-auto space-y-3 py-4">
                    {selectedAssets[0] && (
                      <div className="overflow-hidden rounded-lg border border-black/10">
                        <img
                          src={selectedAssets[0].imageUrl}
                          alt={selectedAssets[0].name}
                          className="h-28 w-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    )}
                    <h3 className="text-xl font-bold leading-snug">
                      {currentPreviewSlide?.headline || output.headline}
                    </h3>
                    <p className="text-xs leading-relaxed opacity-90">
                      {currentPreviewSlide?.bodyText || output.subheadline}
                    </p>
                  </div>

                  {/* Brand Footer Accent Bar */}
                  <div className="flex items-center justify-between border-t border-black/10 pt-3 text-[11px]">
                    <span className="font-medium opacity-80">
                      {selectedClient.instagramHandle || selectedClient.website}
                    </span>
                    <span
                      className="font-semibold"
                      style={{ color: selectedClient.secondaryColor }}
                    >
                      {currentPreviewSlide?.role || CONTENT_GOAL_META[contentGoal].label}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                <strong className="font-semibold text-slate-800">Arahan Visual Slide:</strong>{' '}
                {currentPreviewSlide?.visualDirection}
              </div>
            </div>
          </div>

          {/* Right: Complete Editable Viral Output */}
          <div className="space-y-5 lg:col-span-7">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Langkah 3: Hasil Konten Viral Siap Pakai
                  </h2>
                  <p className="text-xs text-slate-500">
                    Anda dapat mengedit teks langsung sebelum menyimpan atau mengekspor ke Google Flow.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={generating}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${generating ? 'animate-spin' : ''}`} />
                    Generate Ulang
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveToHistory}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    {savedNotice ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Tersimpan
                      </>
                    ) : (
                      <>
                        <Save className="h-3.5 w-3.5" />
                        Simpan Draft
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="mt-5 space-y-4">
                {(output.factCheckSummary ||
                  (output.verifiedSources && output.verifiedSources.length > 0)) && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-semibold text-emerald-900">
                        <ShieldCheck className="h-4 w-4 text-emerald-700" />
                        <span>
                          Validasi Informasi & Sumber Tepercaya
                          {output.verificationStatus ? ` — ${output.verificationStatus}` : ''}
                        </span>
                      </div>
                      {output.verifiedSources && output.verifiedSources.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(
                              'sources',
                              output.verifiedSources!
                                .map((s) => `${s.title} (${s.url})`)
                                .join('\n')
                            )
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-800 hover:underline"
                        >
                          {copiedKey === 'sources' ? (
                            <>
                              <Check className="h-3 w-3" /> Sumber Tersalin
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" /> Salin Daftar Sumber
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {output.factCheckSummary && (
                      <p className="mt-2 leading-relaxed text-slate-700">
                        {output.factCheckSummary}
                      </p>
                    )}

                    {output.verifiedSources && output.verifiedSources.length > 0 && (
                      <div className="mt-3 border-t border-emerald-200/80 pt-2.5">
                        <p className="mb-1.5 text-[11px] font-semibold text-slate-700">
                          Referensi Sumber Terverifikasi ({output.verifiedSources.length}):
                        </p>
                        <ul className="space-y-1">
                          {output.verifiedSources.map((src, i) => (
                            <li key={i} className="truncate">
                              <a
                                href={src.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex max-w-full items-center gap-1 text-[11px] font-medium text-blue-700 hover:underline"
                              >
                                <ExternalLink className="h-3 w-3 shrink-0" />
                                <span className="truncate">{src.title}</span>
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
                  <span className="font-semibold text-slate-800">
                    {contentGoal === 'informasi_berita'
                      ? 'Nilai Berita & Relevansi: '
                      : 'Sudut Pandang Viral: '}
                  </span>
                  <span className="text-slate-700">{output.viralAngle}</span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Hook Pembuka (3 Detik Pertama)
                    </label>
                    <input
                      type="text"
                      value={output.hook}
                      onChange={(e) => setOutput({ ...output, hook: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Waktu Posting Optimal
                    </label>
                    <input
                      type="text"
                      value={output.recommendedPostingTime}
                      onChange={(e) =>
                        setOutput({ ...output, recommendedPostingTime: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Slide Breakdown */}
                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-700">
                    Rincian Teks Di Dalam Desain ({output.slides.length} Slide)
                  </label>
                  <div className="space-y-3">
                    {output.slides.map((slide, idx) => (
                      <div
                        key={slide.slideNumber}
                        className="rounded-lg border border-slate-200 p-3.5"
                      >
                        <div className="mb-2 flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800">
                            Slide {slide.slideNumber} · {slide.role}
                          </span>
                          <button
                            type="button"
                            onClick={() => setPreviewSlideIdx(idx)}
                            className="text-blue-600 hover:underline"
                          >
                            Lihat di Preview
                          </button>
                        </div>
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={slide.headline}
                            onChange={(e) => {
                              const next = [...output.slides];
                              next[idx] = { ...slide, headline: e.target.value };
                              setOutput({ ...output, slides: next });
                            }}
                            className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-blue-600 focus:outline-none"
                          />
                          <textarea
                            rows={2}
                            value={slide.bodyText}
                            onChange={(e) => {
                              const next = [...output.slides];
                              next[idx] = { ...slide, bodyText: e.target.value };
                              setOutput({ ...output, slides: next });
                            }}
                            className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-600 focus:outline-none"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Caption & Hashtags */}
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">
                      Caption Instagram Lengkap
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          'caption',
                          `${output.caption}\n\n${output.hashtags.join(' ')}`
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                    >
                      {copiedKey === 'caption' ? (
                        <>
                          <Check className="h-3.5 w-3.5" /> Tersalin
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" /> Salin Caption & Hashtag
                        </>
                      )}
                    </button>
                  </div>
                  <textarea
                    rows={5}
                    value={output.caption}
                    onChange={(e) => setOutput({ ...output, caption: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs leading-relaxed text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                  <div className="mt-2 text-xs text-blue-700">
                    {output.hashtags.join(' ')}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Ubah Kebutuhan
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    Lanjut ke Export Google Flow Agent
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================== LANGKAH 4: EXPORT KE GOOGLE FLOW AGENT ======================== */}
      {step === 4 && selectedClient && output && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Spec Compliance & Brand Brief */}
          <div className="space-y-5 lg:col-span-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-semibold text-slate-900">
                Verifikasi Brief Google Flow
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Seluruh parameter wajib sudah disematkan ke dalam prompt AI Agent.
              </p>

              <ul className="mt-4 space-y-3 border-t border-slate-100 pt-4 text-xs">
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <div>
                    <span className="font-semibold text-slate-900">
                      Bahasa Hasil Gambar: Bahasa Indonesia
                    </span>
                    <p className="text-slate-500">
                      Agent diperintahkan merender seluruh judul, subjudul, dan label dalam Bahasa Indonesia bebas typo.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <div>
                    <span className="font-semibold text-slate-900">
                      Dimensi & Rasio: {formatMeta.dimensions} ({formatMeta.ratio})
                    </span>
                    <p className="text-slate-500">
                      Sesuai format {formatMeta.label} dengan area aman tipografi.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <div>
                    <span className="font-semibold text-slate-900">
                      Identitas Warna Perusahaan Utuh
                    </span>
                    <div className="mt-1.5 flex flex-wrap gap-2 font-mono text-[11px] text-slate-700">
                      <span className="inline-flex items-center gap-1">
                        <span
                          className="h-3 w-3 rounded-sm border border-slate-300"
                          style={{ backgroundColor: selectedClient.primaryColor }}
                        />
                        {selectedClient.primaryColor}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span
                          className="h-3 w-3 rounded-sm border border-slate-300"
                          style={{ backgroundColor: selectedClient.secondaryColor }}
                        />
                        {selectedClient.secondaryColor}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span
                          className="h-3 w-3 rounded-sm border border-slate-300"
                          style={{ backgroundColor: selectedClient.accentColor }}
                        />
                        {selectedClient.accentColor}
                      </span>
                    </div>
                  </div>
                </li>
              </ul>

              <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => handleDownloadBrief('txt')}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Unduh Brief Lengkap (.txt)
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadBrief('json')}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <FileCode2 className="h-3.5 w-3.5" />
                  Unduh Payload Agent (.json)
                </button>
              </div>
            </div>
          </div>

          {/* Right: Master Prompt Only */}
          <div className="space-y-5 lg:col-span-8">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Master Prompt untuk AI Agent Google Flow
                  </h2>
                  <p className="text-xs text-slate-500">
                    Gunakan prompt utama ini langsung di AI Agent Google Flow tanpa perlu prompt terpisah per slide.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        'master-only',
                        output.flowAgentMasterPrompt?.trim() || DEFAULT_FLOW_MASTER_PROMPT
                      )
                    }
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    {copiedKey === 'master-only' ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> Master Prompt Tersalin
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> Salin Master Prompt
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        'master',
                        buildFormattedFlowBrief({
                          client: selectedClient,
                          format,
                          contentGoal,
                          customGoal,
                          designStyle,
                          communicationStyle,
                          selectedAssets,
                          output,
                        })
                      )
                    }
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    {copiedKey === 'master' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" /> Brief Tersalin
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> Salin Brief Lengkap
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">
                    Prompt Utama Google Flow
                  </span>
                  {output.flowAgentMasterPrompt !== DEFAULT_FLOW_MASTER_PROMPT && (
                    <button
                      type="button"
                      onClick={() =>
                        setOutput({
                          ...output,
                          flowAgentMasterPrompt: DEFAULT_FLOW_MASTER_PROMPT,
                        })
                      }
                      className="text-blue-600 hover:underline"
                    >
                      Kembalikan ke Default
                    </button>
                  )}
                </div>
                <textarea
                  rows={6}
                  value={output.flowAgentMasterPrompt || DEFAULT_FLOW_MASTER_PROMPT}
                  onChange={(e) =>
                    setOutput({ ...output, flowAgentMasterPrompt: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs leading-relaxed text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Kembali ke Edit Konten
                </button>
                <button
                  type="button"
                  onClick={handleSaveToHistory}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Save className="h-3.5 w-3.5" />
                  {savedNotice ? 'Tersimpan ke Riwayat Client' : 'Simpan ke Riwayat Client'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
