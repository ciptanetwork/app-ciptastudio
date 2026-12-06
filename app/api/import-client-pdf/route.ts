import { NextRequest, NextResponse } from 'next/server';
import { ThinkingLevel, Type } from '@google/genai';
import { Client, ClientStatus } from '@/lib/types';
import {
  classifyGeminiError,
  createGeminiClient,
  generateContentWithRetry,
} from '@/lib/gemini';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MAX_PDF_BYTES = 15 * 1024 * 1024; // 15 MB

function normalizeHex(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  const match = trimmed.match(/^#?[0-9A-Fa-f]{6}$/);
  if (!match) return fallback;
  return trimmed.startsWith('#') ? trimmed.toUpperCase() : `#${trimmed.toUpperCase()}`;
}

function normalizeStatus(value: string | undefined): ClientStatus {
  const lower = (value || '').toLowerCase().trim();
  if (lower.includes('jeda') || lower.includes('pause') || lower.includes('hold')) {
    return 'jeda';
  }
  if (lower.includes('selesai') || lower.includes('done') || lower.includes('complete')) {
    return 'selesai';
  }
  return 'aktif';
}

function parseJsonSafe<T>(raw: string): T {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

interface ExtractedPdfClientPayload {
  brandName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  industry: string;
  description: string;
  website: string;
  instagramHandle: string;
  tiktokHandle: string;
  linkedinUrl: string;
  location: string;
  status: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  typographyStyle: string;
  visualStyleNote: string;
  companyGoal: string;
  instagramGoal: string;
  targetAudience: string;
  audiencePainPoints: string;
  positioning: string;
  keyMessage: string;
  preferredCta: string;
  avoidTopics: string;
  extractionNotes: string;
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY belum terkonfigurasi di lingkungan server. Periksa panel Settings > Secrets.' },
      { status: 500 }
    );
  }

  try {
    let base64Data = '';
    let fileName = 'brief-client.pdf';

    const contentType = req.headers.get('content-type') || '';

    if (contentType.includes('application/json')) {
      const body = (await req.json()) as {
        fileName?: string;
        base64Data?: string;
      };
      fileName = (body?.fileName || 'brief-client.pdf').trim();
      const rawB64 = (body?.base64Data || '').replace(/^data:application\/pdf;base64,/i, '').trim();
      if (!rawB64) {
        return NextResponse.json(
          { error: 'Data file brief PDF tidak ditemukan.' },
          { status: 400 }
        );
      }
      const approxBytes = Math.floor((rawB64.length * 3) / 4);
      if (approxBytes > MAX_PDF_BYTES) {
        return NextResponse.json(
          { error: 'Ukuran file PDF melebihi batas maksimum 15 MB.' },
          { status: 413 }
        );
      }
      base64Data = rawB64;
    } else if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file');

      if (!file || typeof file === 'string' || typeof (file as Blob).arrayBuffer !== 'function') {
        return NextResponse.json(
          { error: 'File brief PDF wajib diunggah.' },
          { status: 400 }
        );
      }

      const blobFile = file as File;
      fileName = blobFile.name || 'brief-client.pdf';

      const isPdfMime = blobFile.type === 'application/pdf';
      const isPdfName = fileName.toLowerCase().endsWith('.pdf');
      if (!isPdfMime && !isPdfName) {
        return NextResponse.json(
          { error: 'Format file tidak didukung. Mohon unggah dokumen berformat PDF (.pdf).' },
          { status: 400 }
        );
      }

      if (blobFile.size === 0) {
        return NextResponse.json(
          { error: 'File PDF kosong dan tidak dapat dibaca.' },
          { status: 400 }
        );
      }

      if (blobFile.size > MAX_PDF_BYTES) {
        return NextResponse.json(
          { error: 'Ukuran file PDF melebihi batas maksimum 15 MB.' },
          { status: 413 }
        );
      }

      const arrayBuffer = await blobFile.arrayBuffer();
      base64Data = Buffer.from(arrayBuffer).toString('base64');
    } else {
      return NextResponse.json(
        { error: 'Format permintaan tidak didukung. Gunakan unggah file PDF.' },
        { status: 400 }
      );
    }

    const ai = createGeminiClient(apiKey);

    const promptText = `
Anda adalah Account Strategist & Brand Analyst di agensi media sosial Indonesia.
Bacalah dokumen brief client PDF yang dilampirkan secara menyeluruh, lalu ekstrak seluruh informasi profil brand, identitas visual, dan strategi brand ke dalam struktur JSON Bahasa Indonesia yang rapi.

Panduan ekstraksi:
1. Prioritaskan data eksplisit yang tertulis di dalam PDF (nama brand/perusahaan, nama PIC/kontak, email, telepon/WhatsApp, industri, lokasi, website, akun Instagram/TikTok/LinkedIn, deskripsi, tujuan bisnis, tujuan Instagram, target audiens, pain points, positioning, pesan utama, CTA, serta topik/klaim yang dihindari).
2. Jika dokumen mencantumkan kode warna HEX (misal #4A2C20), gunakan kode persis tersebut. Jika hanya menyebut nama warna (misal "hijau tua dan krem"), ubah ke kode warna HEX 6-digit paling akurat. Jika tidak disebut sama sekali, sarankan palet warna HEX profesional yang sesuai industrinya.
3. Jika sebuah field tidak eksplisit tercantum dalam PDF:
   - Untuk contactEmail, contactPhone, website, instagramHandle, tiktokHandle, linkedinUrl: isi string kosong "" jika tidak ada di dokumen (jangan mengarang email/nomor palsu).
   - Untuk contactName: isi nama PIC jika ada, atau "Tim Brand" jika tidak disebut.
   - Untuk strategi brand (tujuan, audiens, pesan utama, CTA, dsb.): rangkum secara akurat dari konteks dokumen PDF; jika benar-benar tidak ada, berikan rumusan singkat yang konsisten dengan profil bisnis di dokumen.
4. Pada field "extractionNotes", tuliskan ringkasan singkat (1–2 kalimat Bahasa Indonesia) mengenai poin utama yang berhasil ditemukan dari dokumen brief PDF dan apakah ada bagian yang perlu dicek ulang oleh tim.
`;

    const { response } = await generateContentWithRetry(ai, {
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'application/pdf',
              data: base64Data,
            },
          },
          { text: promptText },
        ],
      },
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction:
          'Anda adalah asisten ekstraksi data client brief untuk agensi kreatif Indonesia. Selalu kembalikan JSON valid sesuai skema dalam Bahasa Indonesia.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            brandName: { type: Type.STRING, description: 'Nama brand atau perusahaan.' },
            contactName: { type: Type.STRING, description: 'Nama kontak/PIC client.' },
            contactEmail: { type: Type.STRING, description: 'Email kontak jika ada di dokumen, kosongkan jika tidak ada.' },
            contactPhone: { type: Type.STRING, description: 'Nomor telepon/WhatsApp jika ada di dokumen, kosongkan jika tidak ada.' },
            industry: { type: Type.STRING, description: 'Industri atau kategori bisnis.' },
            description: { type: Type.STRING, description: 'Deskripsi singkat perusahaan/brand.' },
            website: { type: Type.STRING, description: 'URL website jika ada di dokumen.' },
            instagramHandle: { type: Type.STRING, description: 'Username Instagram diawali @ jika ada.' },
            tiktokHandle: { type: Type.STRING, description: 'Username TikTok diawali @ jika ada.' },
            linkedinUrl: { type: Type.STRING, description: 'URL LinkedIn jika ada.' },
            location: { type: Type.STRING, description: 'Kota, lokasi, atau area layanan.' },
            status: { type: Type.STRING, description: 'Status client: aktif, jeda, atau selesai.' },
            primaryColor: { type: Type.STRING, description: 'Kode warna HEX utama, format #RRGGBB.' },
            secondaryColor: { type: Type.STRING, description: 'Kode warna HEX sekunder, format #RRGGBB.' },
            accentColor: { type: Type.STRING, description: 'Kode warna HEX aksen/latar, format #RRGGBB.' },
            typographyStyle: { type: Type.STRING, description: 'Gaya tipografi brand.' },
            visualStyleNote: { type: Type.STRING, description: 'Catatan mood fotografi & gaya visual brand.' },
            companyGoal: { type: Type.STRING, description: 'Tujuan bisnis atau perusahaan.' },
            instagramGoal: { type: Type.STRING, description: 'Tujuan pemasaran di Instagram.' },
            targetAudience: { type: Type.STRING, description: 'Target audiens utama.' },
            audiencePainPoints: { type: Type.STRING, description: 'Masalah atau kebutuhan audiens.' },
            positioning: { type: Type.STRING, description: 'Positioning dan keunggulan brand.' },
            keyMessage: { type: Type.STRING, description: 'Pesan utama yang ingin disampaikan.' },
            preferredCta: { type: Type.STRING, description: 'Call to action yang disukai.' },
            avoidTopics: { type: Type.STRING, description: 'Topik atau klaim yang harus dihindari.' },
            extractionNotes: { type: Type.STRING, description: 'Ringkasan singkat hasil ekstraksi PDF.' },
          },
          required: [
            'brandName',
            'contactName',
            'contactEmail',
            'contactPhone',
            'industry',
            'description',
            'website',
            'instagramHandle',
            'tiktokHandle',
            'linkedinUrl',
            'location',
            'status',
            'primaryColor',
            'secondaryColor',
            'accentColor',
            'typographyStyle',
            'visualStyleNote',
            'companyGoal',
            'instagramGoal',
            'targetAudience',
            'audiencePainPoints',
            'positioning',
            'keyMessage',
            'preferredCta',
            'avoidTopics',
            'extractionNotes',
          ],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      throw new Error('Tidak dapat membaca konten dari dokumen PDF tersebut.');
    }

    const extracted = parseJsonSafe<ExtractedPdfClientPayload>(rawText);
    const now = new Date().toISOString();
    const fallbackBrand = fileName.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ').trim();
    const brandName = (extracted.brandName || '').trim() || fallbackBrand || 'Client Baru';

    const clientDraft: Client = {
      id: `cli-pdf-${Date.now()}`,
      brandName,
      contactName: (extracted.contactName || '').trim() || 'Tim Brand',
      contactEmail: (extracted.contactEmail || '').trim(),
      contactPhone: (extracted.contactPhone || '').trim(),
      industry: (extracted.industry || '').trim() || 'Bisnis & Retail',
      description:
        (extracted.description || '').trim() || `Profil brand ${brandName} dari dokumen brief PDF.`,
      website: (extracted.website || '').trim(),
      instagramHandle: (extracted.instagramHandle || '').trim(),
      tiktokHandle: (extracted.tiktokHandle || '').trim(),
      linkedinUrl: (extracted.linkedinUrl || '').trim(),
      location: (extracted.location || '').trim() || 'Indonesia',
      status: normalizeStatus(extracted.status),
      logoUrl: '',
      primaryColor: normalizeHex(extracted.primaryColor, '#1E293B'),
      secondaryColor: normalizeHex(extracted.secondaryColor, '#2563EB'),
      accentColor: normalizeHex(extracted.accentColor, '#F8FAFC'),
      typographyStyle:
        (extracted.typographyStyle || '').trim() ||
        'Sans-serif modern bersih dan mudah dibaca.',
      visualStyleNote:
        (extracted.visualStyleNote || '').trim() ||
        'Selaras dengan identitas visual dan warna perusahaan.',
      companyGoal:
        (extracted.companyGoal || '').trim() ||
        'Meningkatkan pertumbuhan bisnis dan kesadaran brand.',
      instagramGoal:
        (extracted.instagramGoal || '').trim() ||
        'Meningkatkan interaksi audiens dan konversi melalui konten Instagram.',
      targetAudience:
        (extracted.targetAudience || '').trim() ||
        'Audiens digital usia produktif di Indonesia.',
      audiencePainPoints:
        (extracted.audiencePainPoints || '').trim() ||
        'Membutuhkan informasi yang jelas dan solusi terpercaya.',
      positioning:
        (extracted.positioning || '').trim() ||
        'Brand terpercaya dengan keunggulan kualitas layanan.',
      keyMessage:
        (extracted.keyMessage || '').trim() || `Solusi terbaik bersama ${brandName}.`,
      preferredCta:
        (extracted.preferredCta || '').trim() ||
        'Hubungi kami via DM atau cek tautan di bio',
      avoidTopics:
        (extracted.avoidTopics || '').trim() ||
        'Hindari klaim berlebihan yang belum terverifikasi.',
      metrics: {
        followers: 0,
        followerGrowthPct: 0,
        engagementRate: 0,
        avgReach: 0,
        postsThisMonth: 0,
        conversions: 0,
        weeklyTrend: [
          { label: 'Mgg 1', reach: 0, engagement: 0, posts: 0 },
          { label: 'Mgg 2', reach: 0, engagement: 0, posts: 0 },
          { label: 'Mgg 3', reach: 0, engagement: 0, posts: 0 },
          { label: 'Mgg 4', reach: 0, engagement: 0, posts: 0 },
        ],
      },
      createdAt: now,
      updatedAt: now,
    };

    return NextResponse.json({
      client: clientDraft,
      extractionNotes:
        (extracted.extractionNotes || '').trim() ||
        `Berhasil mengekstrak profil dan strategi brand dari "${fileName}".`,
    });
  } catch (error: unknown) {
    const info = classifyGeminiError(error);
    if (info.isQuotaError || info.isHighDemand) {
      console.warn(`Import Client PDF (${info.status}): ${info.rawMessage}`);
    } else {
      console.error('Import Client PDF Error:', error);
    }
    return NextResponse.json({ error: info.userMessage }, { status: info.status });
  }
}
