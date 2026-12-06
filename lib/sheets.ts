import { Client, ClientStatus } from './types';

export const CLIENT_SHEET_HEADERS = [
  'ID Client',
  'Nama Brand',
  'Nama Kontak',
  'Email Kontak',
  'Telepon Kontak',
  'Industri',
  'Lokasi',
  'Status',
  'Deskripsi',
  'Website',
  'Instagram',
  'TikTok',
  'LinkedIn',
  'Warna Utama',
  'Warna Sekunder',
  'Warna Aksen',
  'Gaya Tipografi',
  'Catatan Visual',
  'Tujuan Perusahaan',
  'Tujuan Instagram',
  'Target Audiens',
  'Masalah Audiens',
  'Positioning',
  'Pesan Utama',
  'CTA Favorit',
  'Topik Dihindari',
  'Followers',
  'Engagement Rate (%)',
  'Rata-rata Reach',
  'Terakhir Diperbarui',
];

export function extractSpreadsheetId(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) {
    return match[1];
  }
  return trimmed;
}

export function clientsToSheetRows(clients: Client[]): string[][] {
  const rows = clients.map((c) => [
    c.id,
    c.brandName,
    c.contactName,
    c.contactEmail,
    c.contactPhone,
    c.industry,
    c.location,
    c.status,
    c.description,
    c.website,
    c.instagramHandle,
    c.tiktokHandle,
    c.linkedinUrl,
    c.primaryColor,
    c.secondaryColor,
    c.accentColor,
    c.typographyStyle,
    c.visualStyleNote,
    c.companyGoal,
    c.instagramGoal,
    c.targetAudience,
    c.audiencePainPoints,
    c.positioning,
    c.keyMessage,
    c.preferredCta,
    c.avoidTopics,
    String(c.metrics.followers),
    String(c.metrics.engagementRate),
    String(c.metrics.avgReach),
    c.updatedAt,
  ]);
  return [CLIENT_SHEET_HEADERS, ...rows];
}

function normalizeHeader(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function normalizeStatus(raw: string): ClientStatus {
  const val = raw.toLowerCase().trim();
  if (val.includes('jeda') || val.includes('pause') || val.includes('hold')) return 'jeda';
  if (val.includes('selesai') || val.includes('done') || val.includes('complete')) return 'selesai';
  return 'aktif';
}

function safeHex(val: string | undefined, fallback: string): string {
  if (!val) return fallback;
  const trimmed = val.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(trimmed)) return trimmed;
  return fallback;
}

export function parseSheetRowsToClients(values: string[][], existingClients: Client[]): Client[] {
  if (!values || values.length < 2) return [];

  const headerRow = values[0].map((h) => normalizeHeader(h || ''));
  const findIdx = (...candidates: string[]) => {
    for (const c of candidates) {
      const norm = normalizeHeader(c);
      const exact = headerRow.indexOf(norm);
      if (exact !== -1) return exact;
      const partial = headerRow.findIndex((h) => h.includes(norm));
      if (partial !== -1) return partial;
    }
    return -1;
  };

  const idx = {
    id: findIdx('idclient', 'id'),
    brandName: findIdx('namabrand', 'brandname', 'brand', 'perusahaan', 'client'),
    contactName: findIdx('namakontak', 'contactname', 'kontak', 'pic'),
    contactEmail: findIdx('emailkontak', 'email'),
    contactPhone: findIdx('teleponkontak', 'telepon', 'whatsapp', 'phone', 'hp'),
    industry: findIdx('industri', 'kategori', 'industry', 'category'),
    location: findIdx('lokasi', 'arealay', 'location', 'kota'),
    status: findIdx('status'),
    description: findIdx('deskripsi', 'description'),
    website: findIdx('website', 'web', 'url'),
    instagramHandle: findIdx('instagram', 'ig'),
    tiktokHandle: findIdx('tiktok'),
    linkedinUrl: findIdx('linkedin'),
    primaryColor: findIdx('warnautama', 'primarycolor'),
    secondaryColor: findIdx('warnasekunder', 'secondarycolor'),
    accentColor: findIdx('warnaaksen', 'accentcolor'),
    typographyStyle: findIdx('gayatipografi', 'tipografi', 'typography'),
    visualStyleNote: findIdx('catatanvisual', 'visualnote'),
    companyGoal: findIdx('tujuanperusahaan', 'companygoal'),
    instagramGoal: findIdx('tujuaninstagram', 'instagramgoal'),
    targetAudience: findIdx('targetaudiens', 'audience'),
    audiencePainPoints: findIdx('masalahaudiens', 'painpoints'),
    positioning: findIdx('positioning', 'keunggulan'),
    keyMessage: findIdx('pesanutama', 'keymessage'),
    preferredCta: findIdx('ctafavorit', 'cta'),
    avoidTopics: findIdx('topikdihindari', 'avoid'),
    followers: findIdx('followers', 'pengikut'),
    engagementRate: findIdx('engagementrate', 'er'),
    avgReach: findIdx('rataratareach', 'reach'),
  };

  const now = new Date().toISOString();
  const parsed: Client[] = [];

  for (let r = 1; r < values.length; r++) {
    const row = values[r] || [];
    const brandName = (idx.brandName >= 0 ? row[idx.brandName] : row[1] || row[0] || '').trim();
    if (!brandName) continue;

    const rawId = idx.id >= 0 ? (row[idx.id] || '').trim() : '';
    const existing =
      existingClients.find((c) => c.id === rawId) ||
      existingClients.find((c) => c.brandName.toLowerCase() === brandName.toLowerCase());

    const followers = Number(idx.followers >= 0 ? row[idx.followers] : '') || existing?.metrics.followers || 5000;
    const engagementRate =
      Number(idx.engagementRate >= 0 ? row[idx.engagementRate] : '') || existing?.metrics.engagementRate || 3.8;
    const avgReach = Number(idx.avgReach >= 0 ? row[idx.avgReach] : '') || existing?.metrics.avgReach || 4200;

    parsed.push({
      id: rawId || existing?.id || `cli-sheet-${Date.now()}-${r}`,
      brandName,
      contactName: (idx.contactName >= 0 ? row[idx.contactName] : '')?.trim() || existing?.contactName || 'Tim Brand',
      contactEmail: (idx.contactEmail >= 0 ? row[idx.contactEmail] : '')?.trim() || existing?.contactEmail || '',
      contactPhone: (idx.contactPhone >= 0 ? row[idx.contactPhone] : '')?.trim() || existing?.contactPhone || '',
      industry: (idx.industry >= 0 ? row[idx.industry] : '')?.trim() || existing?.industry || 'Bisnis & Retail',
      location: (idx.location >= 0 ? row[idx.location] : '')?.trim() || existing?.location || 'Indonesia',
      status: normalizeStatus((idx.status >= 0 ? row[idx.status] : '') || existing?.status || 'aktif'),
      description:
        (idx.description >= 0 ? row[idx.description] : '')?.trim() ||
        existing?.description ||
        `Profil brand ${brandName} yang terhubung dari Google Sheets.`,
      website: (idx.website >= 0 ? row[idx.website] : '')?.trim() || existing?.website || '',
      instagramHandle: (idx.instagramHandle >= 0 ? row[idx.instagramHandle] : '')?.trim() || existing?.instagramHandle || '',
      tiktokHandle: (idx.tiktokHandle >= 0 ? row[idx.tiktokHandle] : '')?.trim() || existing?.tiktokHandle || '',
      linkedinUrl: (idx.linkedinUrl >= 0 ? row[idx.linkedinUrl] : '')?.trim() || existing?.linkedinUrl || '',
      logoUrl: existing?.logoUrl || '',
      primaryColor: safeHex(idx.primaryColor >= 0 ? row[idx.primaryColor] : undefined, existing?.primaryColor || '#1E293B'),
      secondaryColor: safeHex(idx.secondaryColor >= 0 ? row[idx.secondaryColor] : undefined, existing?.secondaryColor || '#2563EB'),
      accentColor: safeHex(idx.accentColor >= 0 ? row[idx.accentColor] : undefined, existing?.accentColor || '#F8FAFC'),
      typographyStyle:
        (idx.typographyStyle >= 0 ? row[idx.typographyStyle] : '')?.trim() ||
        existing?.typographyStyle ||
        'Sans-serif modern bersih dan mudah dibaca.',
      visualStyleNote:
        (idx.visualStyleNote >= 0 ? row[idx.visualStyleNote] : '')?.trim() ||
        existing?.visualStyleNote ||
        'Komposisi rapi selaras dengan palet warna perusahaan.',
      companyGoal:
        (idx.companyGoal >= 0 ? row[idx.companyGoal] : '')?.trim() ||
        existing?.companyGoal ||
        'Meningkatkan kesadaran brand dan konversi pelanggan.',
      instagramGoal:
        (idx.instagramGoal >= 0 ? row[idx.instagramGoal] : '')?.trim() ||
        existing?.instagramGoal ||
        'Menghasilkan konten informatif yang mendorong interaksi dan klik bio.',
      targetAudience:
        (idx.targetAudience >= 0 ? row[idx.targetAudience] : '')?.trim() ||
        existing?.targetAudience ||
        'Audiens digital usia produktif di kota besar Indonesia.',
      audiencePainPoints:
        (idx.audiencePainPoints >= 0 ? row[idx.audiencePainPoints] : '')?.trim() ||
        existing?.audiencePainPoints ||
        'Membutuhkan informasi terpercaya sebelum mengambil keputusan pembelian.',
      positioning:
        (idx.positioning >= 0 ? row[idx.positioning] : '')?.trim() ||
        existing?.positioning ||
        'Mitra terpercaya dengan kualitas layanan konsisten.',
      keyMessage:
        (idx.keyMessage >= 0 ? row[idx.keyMessage] : '')?.trim() ||
        existing?.keyMessage ||
        `Solusi terbaik bersama ${brandName}.`,
      preferredCta:
        (idx.preferredCta >= 0 ? row[idx.preferredCta] : '')?.trim() ||
        existing?.preferredCta ||
        'Hubungi kami via DM atau cek link di bio',
      avoidTopics:
        (idx.avoidTopics >= 0 ? row[idx.avoidTopics] : '')?.trim() ||
        existing?.avoidTopics ||
        'Hindari klaim berlebihan yang belum terverifikasi.',
      metrics: existing?.metrics || {
        followers,
        followerGrowthPct: 4.5,
        engagementRate,
        avgReach,
        postsThisMonth: 8,
        conversions: 92,
        weeklyTrend: [
          { label: 'Mgg 1', reach: Math.round(avgReach * 0.85), engagement: Math.round(avgReach * 0.03), posts: 2 },
          { label: 'Mgg 2', reach: Math.round(avgReach * 0.95), engagement: Math.round(avgReach * 0.035), posts: 2 },
          { label: 'Mgg 3', reach: Math.round(avgReach * 1.05), engagement: Math.round(avgReach * 0.04), posts: 2 },
          { label: 'Mgg 4', reach: Math.round(avgReach * 1.15), engagement: Math.round(avgReach * 0.042), posts: 2 },
        ],
      },
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    });
  }

  return parsed;
}
