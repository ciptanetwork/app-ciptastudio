import { NextRequest, NextResponse } from 'next/server';
import { ThinkingLevel, Type } from '@google/genai';
import {
  Client,
  BrandAsset,
  PostFormat,
  ContentGoal,
  DesignStyle,
  CommunicationStyle,
  FORMAT_META,
  CONTENT_GOAL_META,
  GeneratedPostContent,
  VerifiedSource,
} from '@/lib/types';
import { DEFAULT_FLOW_MASTER_PROMPT } from '@/lib/flow-prompt';
import {
  classifyGeminiError,
  createGeminiClient,
  generateContentWithRetry,
} from '@/lib/gemini';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

interface GeneratePostRequestBody {
  client: Client;
  format: PostFormat;
  contentGoal: ContentGoal;
  customGoal?: string;
  topic: string;
  slideCount: number;
  designStyle: DesignStyle;
  communicationStyle: CommunicationStyle;
  selectedAssets: BrandAsset[];
  extraInstructions?: string;
}

function extractVerifiedSources(
  groundingChunks: Array<{ web?: { uri?: string; title?: string } }> | undefined
): VerifiedSource[] {
  if (!Array.isArray(groundingChunks)) return [];
  const seen = new Set<string>();
  const sources: VerifiedSource[] = [];

  for (const chunk of groundingChunks) {
    const uri = chunk?.web?.uri?.trim();
    if (!uri || (!uri.startsWith('http://') && !uri.startsWith('https://'))) {
      continue;
    }
    if (seen.has(uri)) continue;
    seen.add(uri);

    let title = chunk?.web?.title?.trim() || '';
    if (!title) {
      try {
        title = new URL(uri).hostname.replace(/^www\./, '');
      } catch {
        title = uri;
      }
    }

    sources.push({ title, url: uri });
    if (sources.length >= 8) break;
  }

  return sources;
}

function extractJsonObject<T>(raw: string): T {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
    }
    throw new Error('Respons AI tidak berbentuk JSON yang valid. Silakan coba generate kembali.');
  }
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY belum terkonfigurasi di lingkungan server.' },
      { status: 500 }
    );
  }

  const ai = createGeminiClient(apiKey);

  try {
    const body = (await req.json()) as GeneratePostRequestBody;
    const {
      client,
      format,
      contentGoal,
      customGoal,
      topic,
      slideCount,
      designStyle,
      communicationStyle,
      selectedAssets,
      extraInstructions,
    } = body;

    if (!client || !topic?.trim()) {
      return NextResponse.json(
        { error: 'Data client dan topik utama postingan wajib diisi.' },
        { status: 400 }
      );
    }

    const formatInfo = FORMAT_META[format];
    const goalInfo = CONTENT_GOAL_META[contentGoal];
    const targetSlides = format === 'carousel_4_5' ? Math.max(2, Math.min(10, slideCount || 4)) : 1;
    const isNewsInfoMode = contentGoal === 'informasi_berita';

    const assetContext =
      selectedAssets && selectedAssets.length > 0
        ? selectedAssets
            .map((a) => `- ${a.name} (${a.category}, tag: ${a.tags.join(', ')})`)
            .join('\n')
        : '- Tidak ada aset spesifik dipilih; gunakan gaya visual dan foto khas brand.';

    const prompt = `
${
  isNewsInfoMode
    ? `Anda adalah Jurnalis Pemeriksa Fakta (Fact-Checker) & Social Media News Editor profesional di Indonesia.
Tugas Anda dilakukan secara berurutan dalam satu proses:
1. CARI & VALIDASI: Gunakan Google Search untuk mencari dan memvalidasi informasi/klaim/topik dari pengguna melalui sumber berita arus utama, lembaga resmi, atau publikasi terpercaya. Periksa keakuratan tanggal, angka, dan fakta terkininya; luruskan secara objektif jika ada informasi yang keliru atau belum terkonfirmasi.
2. RANGKUM: Sarikan temuan faktual yang sudah terverifikasi menjadi poin berita yang padat dan akurat.
3. GENERATE POSTINGAN INFORMASI: Susun paket postingan Instagram berbentuk INFORMASI / BERITA yang objektif, mudah dipahami audiens, konsisten dengan identitas brand client, dan mencantumkan atribusi sumber tepercaya secara jelas di bagian akhir caption.`
    : 'Anda adalah Social Media Creative Director & Viral Content Strategist terbaik di Indonesia.\nTugas Anda: Membuat paket konten Instagram lengkap yang siap diproduksi, berpotensi viral tinggi (saveable & shareable), dan 100% konsisten dengan identitas brand client.'
}

=== PROFIL & STRATEGI BRAND CLIENT ===
- Nama Brand: ${client.brandName}
- Industri: ${client.industry}
- Lokasi / Area Layanan: ${client.location}
- Deskripsi Perusahaan: ${client.description}
- Tujuan Perusahaan: ${client.companyGoal}
- Tujuan Pemasaran di Instagram: ${client.instagramGoal}
- Target Audiens: ${client.targetAudience}
- Masalah / Kebutuhan Audiens: ${client.audiencePainPoints}
- Positioning & Keunggulan Brand: ${client.positioning}
- Pesan Utama Brand: ${client.keyMessage}
- Call to Action Favorit: ${client.preferredCta}
- ATURAN KETAT (Topik/Klaim yang HARUS DIHINDARI): ${client.avoidTopics || 'Tidak ada'}

=== IDENTITAS VISUAL BRAND ===
- Warna Utama (Primary): ${client.primaryColor}
- Warna Sekunder (Secondary): ${client.secondaryColor}
- Warna Aksen / Latar (Accent): ${client.accentColor}
- Gaya Tipografi Brand: ${client.typographyStyle}
- Catatan Gaya Visual & Mood: ${client.visualStyleNote}

=== KEBUTUHAN POSTINGAN ===
- Format Instagram: ${formatInfo.label} (Dimensi: ${formatInfo.dimensions}, Rasio: ${formatInfo.ratio})
- Jumlah Slide: ${targetSlides} slide
- Tujuan Konten: ${contentGoal === 'lainnya' && customGoal ? customGoal : goalInfo.label}
- Topik / Pesan Utama Postingan: ${topic}
- Gaya Desain: ${designStyle}
- Gaya Komunikasi: ${communicationStyle}
- Aset Referensi yang Dipilih:
${assetContext}
- Instruksi Tambahan: ${extraInstructions || 'Tidak ada'}

=== KETENTUAN OUTPUT WAJIB ===
1. Seluruh konten, hook, headline, slide copy, caption, dan CTA wajib menggunakan Bahasa Indonesia yang natural, tajam, dan relevan dengan audiens Indonesia.
2. Patuhi "ATURAN KETAT (Topik/Klaim yang HARUS DIHINDARI)" — jangan pernah melanggar klaim terlarang brand.
3. Buat array "slides" dengan jumlah TEPAT ${targetSlides} item (Slide 1 sampai Slide ${targetSlides}), berisi teks judul, isi ringkas, dan arahan visual singkat untuk setiap slide.
${
  isNewsInfoMode
    ? `4. ATURAN KHUSUS KONTEN INFORMASI / BERITA:
   - Gunakan struktur jurnalistik informatif (Headline Berita / Inti Fakta → Data & Konteks Terverifikasi → Dampak / Poin Penting untuk Audiens → Penutup & Sumber).
   - WAJIB hanya memakai fakta yang terkonfirmasi dari hasil pencarian Google Search; JANGAN mengarang angka, tanggal, kutipan, atau nama sumber.
   - Cantumkan atribusi sumber tepercaya secara jelas di bagian akhir caption (misal "Sumber: ...").
   - KEMBALIKAN HANYA SATU OBJEK JSON VALID tanpa teks pembuka/penutup dan tanpa blok markdown, dengan struktur persis:
{
  "verificationStatus": "Terverifikasi | Terverifikasi Sebagian | Perlu Klarifikasi",
  "factCheckSummary": "Ringkasan 2-3 kalimat hasil validasi fakta dan rangkuman inti informasi terpercaya.",
  "viralAngle": "Mengapa informasi/berita ini penting dan relevan bagi target audiens.",
  "hook": "Kalimat pembuka pemikat perhatian 3 detik pertama.",
  "headline": "Judul utama cover berita/informasi.",
  "subheadline": "Subjudul pendukung singkat.",
  "slides": [
    {
      "slideNumber": 1,
      "role": "Headline Berita / Fakta Utama / Data & Konteks / Sumber & Penutup",
      "headline": "Judul slide Bahasa Indonesia",
      "bodyText": "Isi singkat faktual Bahasa Indonesia",
      "visualDirection": "Arahan visual singkat"
    }
  ],
  "caption": "Caption berita/informasi lengkap dengan atribusi Sumber tepercaya.",
  "ctaText": "Call to action selaras preferensi client.",
  "hashtags": ["#Tag1", "#Tag2"],
  "recommendedPostingTime": "Hari & jam tayang optimal WIB",
  "designLayoutNotes": "Catatan margin & hierarki tipografi"
}`
    : ''
}
`;

    let rawText = '';
    let verifiedSources: VerifiedSource[] = [];

    if (isNewsInfoMode) {
      // Single grounded call using Google Search (saves 50% API quota vs 2-step calls)
      const { response } = await generateContentWithRetry(ai, {
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          tools: [{ googleSearch: {} }],
          systemInstruction:
            'Anda adalah jurnalis pemeriksa fakta dan editor berita media sosial Indonesia. Cari dan validasi informasi dengan Google Search, lalu kembalikan HANYA satu objek JSON valid berbahasa Indonesia tanpa markdown atau penjelasan di luar JSON.',
        },
      });

      rawText = (response.text ?? '').trim();
      const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks as
        | Array<{ web?: { uri?: string; title?: string } }>
        | undefined;
      verifiedSources = extractVerifiedSources(rawChunks);
    } else {
      const { response } = await generateContentWithRetry(ai, {
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'Anda adalah ahli strategi konten Instagram dan art director agensi kreatif Indonesia. Selalu kembalikan JSON valid sesuai skema tanpa teks pembuka atau penutup.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              viralAngle: {
                type: Type.STRING,
                description:
                  'Penjelasan singkat mengapa sudut pandang konten ini berpotensi viral dan relevan bagi target audiens.',
              },
              hook: {
                type: Type.STRING,
                description: 'Kalimat pembuka pemikat perhatian 3 detik pertama dalam Bahasa Indonesia.',
              },
              headline: {
                type: Type.STRING,
                description: 'Judul utama paling menonjol untuk visual cover/postingan.',
              },
              subheadline: {
                type: Type.STRING,
                description: 'Subjudul pendukung singkat untuk visual cover/postingan.',
              },
              slides: {
                type: Type.ARRAY,
                description: 'Daftar slide sesuai jumlah slide yang diminta.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    slideNumber: { type: Type.INTEGER },
                    role: {
                      type: Type.STRING,
                      description: 'Peran slide, misal Cover Hook, Masalah, Solusi, CTA.',
                    },
                    headline: {
                      type: Type.STRING,
                      description: 'Teks judul utama pada slide dalam Bahasa Indonesia.',
                    },
                    bodyText: {
                      type: Type.STRING,
                      description: 'Teks isi singkat pada slide dalam Bahasa Indonesia.',
                    },
                    visualDirection: {
                      type: Type.STRING,
                      description: 'Arahan komposisi foto, ilustrasi, dan tata letak.',
                    },
                  },
                  required: ['slideNumber', 'role', 'headline', 'bodyText', 'visualDirection'],
                },
              },
              caption: {
                type: Type.STRING,
                description: 'Caption Instagram lengkap (hook, isi bernilai, CTA) dalam Bahasa Indonesia.',
              },
              ctaText: {
                type: Type.STRING,
                description: 'Call to action spesifik selaras dengan preferensi client.',
              },
              hashtags: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '8 hingga 12 hashtag relevan diawali tanda #.',
              },
              recommendedPostingTime: {
                type: Type.STRING,
                description: 'Rekomendasi hari dan jam tayang optimal WIB.',
              },
              designLayoutNotes: {
                type: Type.STRING,
                description: 'Catatan teknis tata letak, margin aman, dan hierarki tipografi.',
              },
            },
            required: [
              'viralAngle',
              'hook',
              'headline',
              'subheadline',
              'slides',
              'caption',
              'ctaText',
              'hashtags',
              'recommendedPostingTime',
              'designLayoutNotes',
            ],
          },
        },
      });

      rawText = (response.text ?? '').trim();
    }

    if (!rawText) {
      throw new Error('Model tidak mengembalikan output konten.');
    }

    const parsed = extractJsonObject<Omit<GeneratedPostContent, 'flowAgentMasterPrompt'>>(rawText);
    const normalizedSlides = Array.isArray(parsed.slides) && parsed.slides.length > 0
      ? parsed.slides.map((s, idx) => ({
          slideNumber: typeof s.slideNumber === 'number' ? s.slideNumber : idx + 1,
          role: s.role || (idx === 0 ? 'Headline' : `Poin ${idx}`),
          headline: s.headline || parsed.headline || topic.trim(),
          bodyText: s.bodyText || '',
          visualDirection: s.visualDirection || 'Komposisi editorial bersih sesuai palet brand.',
        }))
      : [
          {
            slideNumber: 1,
            role: isNewsInfoMode ? 'Headline Berita' : 'Cover',
            headline: parsed.headline || topic.trim(),
            bodyText: parsed.subheadline || '',
            visualDirection: 'Komposisi editorial bersih sesuai palet brand.',
          },
        ];

    const result: GeneratedPostContent = {
      viralAngle: parsed.viralAngle || '',
      hook: parsed.hook || '',
      headline: parsed.headline || topic.trim(),
      subheadline: parsed.subheadline || '',
      slides: normalizedSlides,
      caption: parsed.caption || '',
      ctaText: parsed.ctaText || client.preferredCta || '',
      hashtags: Array.isArray(parsed.hashtags) ? parsed.hashtags : [],
      recommendedPostingTime: parsed.recommendedPostingTime || 'Selasa & Kamis, 11.30–13.00 WIB',
      designLayoutNotes: parsed.designLayoutNotes || 'Gunakan margin aman dan hierarki teks yang jelas.',
      flowAgentMasterPrompt: DEFAULT_FLOW_MASTER_PROMPT,
      ...(isNewsInfoMode
        ? {
            verificationStatus: parsed.verificationStatus || 'Terverifikasi',
            factCheckSummary: parsed.factCheckSummary || '',
            verifiedSources,
          }
        : {}),
    };
    return NextResponse.json(result);
  } catch (error: unknown) {
    const info = classifyGeminiError(error);
    if (info.isQuotaError || info.isHighDemand) {
      console.warn(`Gemini Post Generation (${info.status}): ${info.rawMessage}`);
    } else {
      console.error('Gemini Post Generation Error:', error);
    }
    return NextResponse.json({ error: info.userMessage }, { status: info.status });
  }
}
