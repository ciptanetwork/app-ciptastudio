'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { Client, ClientStatus } from '@/lib/types';

interface ClientFormModalProps {
  open: boolean;
  initialClient: Client | null;
  isNewDraft?: boolean;
  onClose: () => void;
  onSave: (client: Client) => void;
}

const INDUSTRIES = [
  'F&B & Roastery',
  'Skincare & Beauty',
  'Arsitektur & Interior',
  'Fashion & Retail',
  'Teknologi & SaaS',
  'Kesehatan & Kebugaran',
  'Edukasi & Pelatihan',
  'Properti & Hospitality',
  'Jasa Kreatif & B2B',
];

type FormTab = 'dasar' | 'visual' | 'strategi';

export function ClientFormModal({
  open,
  initialClient,
  isNewDraft = false,
  onClose,
  onSave,
}: ClientFormModalProps) {
  const [activeTab, setActiveTab] = useState<FormTab>('dasar');
  const [error, setError] = useState('');

  const [brandName, setBrandName] = useState(initialClient?.brandName || '');
  const [contactName, setContactName] = useState(initialClient?.contactName || '');
  const [contactEmail, setContactEmail] = useState(initialClient?.contactEmail || '');
  const [contactPhone, setContactPhone] = useState(initialClient?.contactPhone || '');
  const [industry, setIndustry] = useState(initialClient?.industry || 'F&B & Roastery');
  const [description, setDescription] = useState(initialClient?.description || '');
  const [website, setWebsite] = useState(initialClient?.website || '');
  const [instagramHandle, setInstagramHandle] = useState(initialClient?.instagramHandle || '');
  const [tiktokHandle, setTiktokHandle] = useState(initialClient?.tiktokHandle || '');
  const [linkedinUrl, setLinkedinUrl] = useState(initialClient?.linkedinUrl || '');
  const [location, setLocation] = useState(initialClient?.location || '');
  const [status, setStatus] = useState<ClientStatus>(initialClient?.status || 'aktif');

  const [logoUrl, setLogoUrl] = useState(initialClient?.logoUrl || '');
  const [primaryColor, setPrimaryColor] = useState(initialClient?.primaryColor || '#1E293B');
  const [secondaryColor, setSecondaryColor] = useState(initialClient?.secondaryColor || '#2563EB');
  const [accentColor, setAccentColor] = useState(initialClient?.accentColor || '#F8FAFC');
  const [typographyStyle, setTypographyStyle] = useState(
    initialClient?.typographyStyle || 'Sans-serif geometris modern dengan keterbacaan tinggi.'
  );
  const [visualStyleNote, setVisualStyleNote] = useState(
    initialClient?.visualStyleNote || 'Komposisi bersih, pencahayaan alami, kontras seimbang.'
  );

  const [companyGoal, setCompanyGoal] = useState(initialClient?.companyGoal || '');
  const [instagramGoal, setInstagramGoal] = useState(initialClient?.instagramGoal || '');
  const [targetAudience, setTargetAudience] = useState(initialClient?.targetAudience || '');
  const [audiencePainPoints, setAudiencePainPoints] = useState(
    initialClient?.audiencePainPoints || ''
  );
  const [positioning, setPositioning] = useState(initialClient?.positioning || '');
  const [keyMessage, setKeyMessage] = useState(initialClient?.keyMessage || '');
  const [preferredCta, setPreferredCta] = useState(initialClient?.preferredCta || '');
  const [avoidTopics, setAvoidTopics] = useState(initialClient?.avoidTopics || '');

  if (!open) return null;

  const handleLogoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandName.trim() || !contactName.trim()) {
      setError('Nama brand dan nama kontak wajib diisi.');
      setActiveTab('dasar');
      return;
    }

    const now = new Date().toISOString();
    const clientPayload: Client = {
      id: initialClient?.id || `cli-${Date.now()}`,
      brandName: brandName.trim(),
      contactName: contactName.trim(),
      contactEmail: contactEmail.trim(),
      contactPhone: contactPhone.trim(),
      industry: industry.trim() || 'Bisnis & Retail',
      description: description.trim() || `Profil brand ${brandName.trim()}.`,
      website: website.trim(),
      instagramHandle: instagramHandle.trim(),
      tiktokHandle: tiktokHandle.trim(),
      linkedinUrl: linkedinUrl.trim(),
      location: location.trim() || 'Indonesia',
      status,
      logoUrl: logoUrl.trim(),
      primaryColor,
      secondaryColor,
      accentColor,
      typographyStyle: typographyStyle.trim() || 'Sans-serif modern bersih',
      visualStyleNote: visualStyleNote.trim() || 'Selaras dengan identitas warna perusahaan.',
      companyGoal: companyGoal.trim() || 'Meningkatkan pertumbuhan bisnis dan awareness brand.',
      instagramGoal: instagramGoal.trim() || 'Membangun interaksi audiens dan konversi via Instagram.',
      targetAudience: targetAudience.trim() || 'Audiens digital usia 22–40 tahun di Indonesia.',
      audiencePainPoints: audiencePainPoints.trim() || 'Membutuhkan solusi terpercaya dan informatif.',
      positioning: positioning.trim() || 'Brand terpercaya dengan kualitas unggul.',
      keyMessage: keyMessage.trim() || `Solusi terbaik bersama ${brandName.trim()}.`,
      preferredCta: preferredCta.trim() || 'Cek info lengkap & hubungi kami melalui link di bio',
      avoidTopics: avoidTopics.trim() || 'Hindari klaim berlebihan tanpa bukti.',
      metrics: initialClient?.metrics || {
        followers: 4200,
        followerGrowthPct: 4.0,
        engagementRate: 3.6,
        avgReach: 3800,
        postsThisMonth: 4,
        conversions: 42,
        weeklyTrend: [
          { label: 'Mgg 1', reach: 3100, engagement: 112, posts: 1 },
          { label: 'Mgg 2', reach: 3500, engagement: 128, posts: 1 },
          { label: 'Mgg 3', reach: 3900, engagement: 141, posts: 1 },
          { label: 'Mgg 4', reach: 4200, engagement: 156, posts: 1 },
        ],
      },
      createdAt: initialClient?.createdAt || now,
      updatedAt: now,
    };

    onSave(clientPayload);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {initialClient && !isNewDraft
                ? `Edit Client — ${initialClient.brandName}`
                : isNewDraft && initialClient
                ? `Review Brief PDF — ${initialClient.brandName}`
                : 'Tambah Client Baru'}
            </h2>
            <p className="text-xs text-slate-500">
              Lengkapi informasi dasar, identitas visual, dan strategi brand sebagai konteks desain.
            </p>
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

        <div className="border-b border-slate-200 bg-slate-50 px-6 py-2">
          <div className="inline-flex gap-1 rounded-lg bg-slate-200/70 p-1">
            {(
              [
                { id: 'dasar', label: '01. Informasi Dasar' },
                { id: 'visual', label: '02. Identitas Visual' },
                { id: 'strategi', label: '03. Strategi Brand' },
              ] as { id: FormTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5">
          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {activeTab === 'dasar' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Nama Brand atau Perusahaan *
                </label>
                <input
                  type="text"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="Contoh: Kopi Senja Nusantara"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Nama Kontak (PIC) *
                </label>
                <input
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Contoh: Raka Mahendra"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Status Client
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ClientStatus)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="aktif">Aktif</option>
                  <option value="jeda">Jeda</option>
                  <option value="selesai">Selesai</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Industri atau Kategori Bisnis
                </label>
                <select
                  value={INDUSTRIES.includes(industry) ? industry : 'Lainnya'}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  {INDUSTRIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                  {!INDUSTRIES.includes(industry) && (
                    <option value={industry}>{industry}</option>
                  )}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Lokasi atau Area Layanan
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Contoh: Jakarta Selatan & Bandung"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Email Kontak
                </label>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="nama@perusahaan.id"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Nomor WhatsApp / Telepon
                </label>
                <input
                  type="text"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+62 812-xxxx-xxxx"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Deskripsi Perusahaan
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Jelaskan profil singkat perusahaan, produk/jasa utama, dan keunikan operasional..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Website
                </label>
                <input
                  type="text"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://brandanda.id"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Akun Instagram
                </label>
                <input
                  type="text"
                  value={instagramHandle}
                  onChange={(e) => setInstagramHandle(e.target.value)}
                  placeholder="@namabrand"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Akun TikTok
                </label>
                <input
                  type="text"
                  value={tiktokHandle}
                  onChange={(e) => setTiktokHandle(e.target.value)}
                  placeholder="@namabrand"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Tautan LinkedIn
                </label>
                <input
                  type="text"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://linkedin.com/company/..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
          )}

          {activeTab === 'visual' && (
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Logo / Foto Visual Utama Brand
                </label>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt="Preview logo"
                        className="h-full w-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span className="text-sm font-semibold text-slate-500">
                        {brandName ? brandName.slice(0, 2).toUpperCase() : 'BR'}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoFile}
                      className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border file:border-slate-200 file:bg-slate-50 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-100"
                    />
                    <input
                      type="text"
                      value={logoUrl}
                      onChange={(e) => setLogoUrl(e.target.value)}
                      placeholder="Atau tempel URL gambar / path aset (/images/...)"
                      className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-700 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Warna Utama (Primary)
                  </label>
                  <div className="flex items-center gap-2 rounded-lg border border-slate-200 p-1.5">
                    <input
                      type="color"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    <input
                      type="text"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="w-full font-mono text-xs uppercase text-slate-900 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Warna Sekunder (Secondary)
                  </label>
                  <div className="flex items-center gap-2 rounded-lg border border-slate-200 p-1.5">
                    <input
                      type="color"
                      value={secondaryColor}
                      onChange={(e) => setSecondaryColor(e.target.value)}
                      className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    <input
                      type="text"
                      value={secondaryColor}
                      onChange={(e) => setSecondaryColor(e.target.value)}
                      className="w-full font-mono text-xs uppercase text-slate-900 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Warna Aksen / Latar
                  </label>
                  <div className="flex items-center gap-2 rounded-lg border border-slate-200 p-1.5">
                    <input
                      type="color"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    <input
                      type="text"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="w-full font-mono text-xs uppercase text-slate-900 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Gaya Tipografi Brand
                </label>
                <input
                  type="text"
                  value={typographyStyle}
                  onChange={(e) => setTypographyStyle(e.target.value)}
                  placeholder="Contoh: Serif editorial hangat untuk judul, sans-serif bersih untuk isi"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Catatan Gaya Visual & Mood Fotografi
                </label>
                <textarea
                  rows={3}
                  value={visualStyleNote}
                  onChange={(e) => setVisualStyleNote(e.target.value)}
                  placeholder="Deskripsikan pencahayaan, tekstur, latar belakang, dan nuansa gambar yang mencerminkan brand..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
          )}

          {activeTab === 'strategi' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Tujuan Perusahaan
                </label>
                <textarea
                  rows={2}
                  value={companyGoal}
                  onChange={(e) => setCompanyGoal(e.target.value)}
                  placeholder="Target bisnis utama brand dalam 3–12 bulan ke depan..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Tujuan Pemasaran di Instagram
                </label>
                <textarea
                  rows={2}
                  value={instagramGoal}
                  onChange={(e) => setInstagramGoal(e.target.value)}
                  placeholder="Misal: meningkatkan save rate edukasi, mendorong klik WhatsApp, atau awareness produk baru..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Target Audiens
                </label>
                <textarea
                  rows={2}
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  placeholder="Usia, lokasi, pekerjaan, dan kebiasaan audiens..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Masalah atau Kebutuhan Audiens
                </label>
                <textarea
                  rows={2}
                  value={audiencePainPoints}
                  onChange={(e) => setAudiencePainPoints(e.target.value)}
                  placeholder="Kendala nyata yang sering dihadapi calon pelanggan..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Positioning dan Keunggulan Brand
                </label>
                <textarea
                  rows={2}
                  value={positioning}
                  onChange={(e) => setPositioning(e.target.value)}
                  placeholder="Nilai pembeda utama dibanding kompetitor..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Pesan Utama yang Ingin Disampaikan
                </label>
                <textarea
                  rows={2}
                  value={keyMessage}
                  onChange={(e) => setKeyMessage(e.target.value)}
                  placeholder="Inti pesan brand dalam satu kalimat kuat..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Call to Action yang Disukai
                </label>
                <input
                  type="text"
                  value={preferredCta}
                  onChange={(e) => setPreferredCta(e.target.value)}
                  placeholder="Misal: Konsultasi gratis via DM atau cek link di bio"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Topik atau Klaim yang Harus Dihindari
                </label>
                <input
                  type="text"
                  value={avoidTopics}
                  onChange={(e) => setAvoidTopics(e.target.value)}
                  placeholder="Misal: Dilarang membuat klaim medis instan"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4">
            <div className="flex gap-2">
              {activeTab !== 'dasar' && (
                <button
                  type="button"
                  onClick={() =>
                    setActiveTab(activeTab === 'strategi' ? 'visual' : 'dasar')
                  }
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Sebelumnya
                </button>
              )}
              {activeTab !== 'strategi' && (
                <button
                  type="button"
                  onClick={() =>
                    setActiveTab(activeTab === 'dasar' ? 'visual' : 'strategi')
                  }
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Lanjut Isi Tab Berikutnya
                </button>
              )}
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                {initialClient && !isNewDraft ? 'Simpan Perubahan' : 'Simpan Client'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
