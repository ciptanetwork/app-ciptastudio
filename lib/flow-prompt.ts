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
} from './types';

export const DEFAULT_FLOW_MASTER_PROMPT =
  'Editorial cutout photography collage, layered photo cutouts, tactile paper texture and subtle grain, bold organic shapes, experimental typography, warm paper palette with vivid accent colors, balanced editorial composition, 16:9 aspect ratio. No people, characters, mascots, or faces. Any visible supporting text must be correctly spelled Bahasa Indonesia only; never English, other languages, random letters, or gibberish. Keep text short and legible, and omit it if it cannot be rendered accurately. Make less mosques picture or islamic elements.';

export function buildFormattedFlowBrief(params: {
  client: Client;
  format: PostFormat;
  contentGoal: ContentGoal;
  customGoal?: string;
  designStyle: DesignStyle;
  communicationStyle: CommunicationStyle;
  selectedAssets: BrandAsset[];
  output: GeneratedPostContent;
}): string {
  const {
    client,
    format,
    contentGoal,
    customGoal,
    designStyle,
    communicationStyle,
    selectedAssets,
    output,
  } = params;

  const formatMeta = FORMAT_META[format];
  const goalLabel =
    contentGoal === 'lainnya' && customGoal ? customGoal : CONTENT_GOAL_META[contentGoal].label;

  const assetText =
    selectedAssets.length > 0
      ? selectedAssets.map((a) => `${a.name} (${a.category})`).join(', ')
      : 'Gunakan gaya fotografi/visual resmi brand';

  const masterPrompt = output.flowAgentMasterPrompt?.trim() || DEFAULT_FLOW_MASTER_PROMPT;

  const slidesSummary = output.slides
    .map(
      (s) =>
        `Slide ${s.slideNumber} (${s.role}): "${s.headline}" — ${s.bodyText}`
    )
    .join('\n');

  const sourcesBlock =
    output.verifiedSources && output.verifiedSources.length > 0
      ? `\n6. RINGKASAN VALIDASI & SUMBER TEPERCAYA\n${
          output.factCheckSummary ? `Ringkasan Validasi: ${output.factCheckSummary}\n` : ''
        }${output.verifiedSources
          .map((src, i) => `${i + 1}. ${src.title} — ${src.url}`)
          .join('\n')}\n`
      : '';

  return `============================================================
BRIEF & MASTER PROMPT GOOGLE FLOW AI AGENT — ${client.brandName.toUpperCase()}
============================================================

1. SPESIFIKASI WAJIB (NON-NEGOTIABLE)
- Bahasa Teks di Dalam Gambar : WAJIB 100% BAHASA INDONESIA (jelas, natural, bebas typo)
- Format & Dimensi Instagram  : ${formatMeta.label} — ${formatMeta.dimensions} (Rasio ${formatMeta.ratio})
- Jumlah Slide                : ${output.slides.length} slide
- Tujuan Konten               : ${goalLabel}
- Gaya Desain & Komunikasi    : ${designStyle} / ${communicationStyle}

2. BRIEF UTUH IDENTITAS & WARNA PERUSAHAAN
- Nama Brand                  : ${client.brandName} (${client.instagramHandle || client.website})
- Warna Utama (Primary)       : ${client.primaryColor} (untuk teks judul utama & elemen dominan 60%)
- Warna Sekunder (Secondary)  : ${client.secondaryColor} (untuk aksen sorotan, tombol CTA & penekanan 30%)
- Warna Aksen / Latar (Accent): ${client.accentColor} (untuk ruang latar bersih & keterbacaan 10%)
- Gaya Tipografi              : ${client.typographyStyle}
- Mood & Arahan Visual        : ${client.visualStyleNote}
- Aset Referensi              : ${assetText}
- Batasan / Larangan Brand    : ${client.avoidTopics || 'Tidak ada larangan khusus'}

3. MASTER PROMPT GOOGLE FLOW AI AGENT
${masterPrompt}

4. RINGKASAN TEKS SLIDE (BAHASA INDONESIA)
${slidesSummary}

5. CAPTION & HASHTAG PENDAMPING
${output.caption}

CTA: ${output.ctaText}
Hashtag: ${output.hashtags.join(' ')}
${sourcesBlock}`;
}
