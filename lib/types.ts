export type ClientStatus = 'aktif' | 'jeda' | 'selesai';

export type PostFormat =
  | 'feed_portrait_4_5'
  | 'square_1_1'
  | 'story_reel_9_16'
  | 'carousel_4_5';

export type ContentGoal =
  | 'edukasi'
  | 'informasi_berita'
  | 'promosi'
  | 'awareness'
  | 'engagement'
  | 'testimoni'
  | 'pengumuman'
  | 'lainnya';

export type DesignStyle =
  | 'Editorial Minimalis'
  | 'Bold Typographic'
  | 'Clean Product Focus'
  | 'Storytelling Hangat'
  | 'Modern Luxury'
  | 'Infografis Terstruktur';

export type CommunicationStyle =
  | 'Profesional & Terpercaya'
  | 'Ramah & Percakapan'
  | 'Persuasif & Urgensi'
  | 'Edukatif & Ringan'
  | 'Inspiratif & Emosional';

export interface WeeklyMetricPoint {
  label: string;
  reach: number;
  engagement: number;
  posts: number;
}

export interface ClientMetrics {
  followers: number;
  followerGrowthPct: number;
  engagementRate: number;
  avgReach: number;
  postsThisMonth: number;
  conversions: number;
  weeklyTrend: WeeklyMetricPoint[];
}

export interface Client {
  id: string;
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
  status: ClientStatus;
  // Visual Identity
  logoUrl: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  typographyStyle: string;
  visualStyleNote: string;
  // Brand Strategy
  companyGoal: string;
  instagramGoal: string;
  targetAudience: string;
  audiencePainPoints: string;
  positioning: string;
  keyMessage: string;
  preferredCta: string;
  avoidTopics: string;
  // Performance Metrics
  metrics: ClientMetrics;
  // Meta
  updatedAt: string;
  createdAt: string;
}

export interface AssetFolder {
  id: string;
  clientId: string;
  name: string;
  description: string;
  createdAt: string;
}

export type AssetCategory = 'Logo & Identitas' | 'Foto Produk' | 'Grafis & Template' | 'Lifestyle & Moodboard';

export interface BrandAsset {
  id: string;
  clientId: string;
  folderId: string;
  name: string;
  category: AssetCategory;
  imageUrl: string;
  dimensions: string;
  fileSize: string;
  tags: string[];
  uploadedAt: string;
}

export interface GeneratedSlide {
  slideNumber: number;
  role: string;
  headline: string;
  bodyText: string;
  visualDirection: string;
  flowSlidePrompt?: string;
}

export interface VerifiedSource {
  title: string;
  url: string;
}

export interface GeneratedPostContent {
  viralAngle: string;
  hook: string;
  headline: string;
  subheadline: string;
  slides: GeneratedSlide[];
  caption: string;
  ctaText: string;
  hashtags: string[];
  recommendedPostingTime: string;
  designLayoutNotes: string;
  flowAgentMasterPrompt: string;
  factCheckSummary?: string;
  verificationStatus?: string;
  verifiedSources?: VerifiedSource[];
}

export interface SavedPost {
  id: string;
  clientId: string;
  clientName: string;
  format: PostFormat;
  contentGoal: ContentGoal;
  customGoal?: string;
  topic: string;
  slideCount: number;
  designStyle: DesignStyle;
  communicationStyle: CommunicationStyle;
  selectedAssetIds: string[];
  extraInstructions: string;
  output: GeneratedPostContent;
  createdAt: string;
}

export interface WorkspaceSettings {
  agencyName: string;
  defaultImageLanguage: string;
  defaultFormat: PostFormat;
  spreadsheetId: string;
  spreadsheetTitle: string;
  sheetTabName: string;
  lastSyncedAt: string | null;
}

export interface AgencyDatabase {
  clients: Client[];
  folders: AssetFolder[];
  assets: BrandAsset[];
  posts: SavedPost[];
  settings: WorkspaceSettings;
}

export const FORMAT_META: Record<
  PostFormat,
  { label: string; ratio: string; dimensions: string; aspectClass: string; description: string }
> = {
  feed_portrait_4_5: {
    label: 'Feed Portrait (4:5)',
    ratio: '4:5',
    dimensions: '1080 × 1350 px',
    aspectClass: 'aspect-[4/5]',
    description: 'Paling optimal untuk feed Instagram dengan area layar maksimal.',
  },
  square_1_1: {
    label: 'Square Feed (1:1)',
    ratio: '1:1',
    dimensions: '1080 × 1080 px',
    aspectClass: 'aspect-square',
    description: 'Format klasik simetris untuk pengumuman dan katalog produk.',
  },
  story_reel_9_16: {
    label: 'Story / Reel Cover (9:16)',
    ratio: '9:16',
    dimensions: '1080 × 1920 px',
    aspectClass: 'aspect-[9/16]',
    description: 'Vertikal penuh untuk Instagram Story dan sampul Reels.',
  },
  carousel_4_5: {
    label: 'Carousel Multi-Slide (4:5)',
    ratio: '4:5',
    dimensions: '1080 × 1350 px per slide',
    aspectClass: 'aspect-[4/5]',
    description: 'Konten edukasi & storytelling multi-slide dengan retensi tinggi.',
  },
};

export const CONTENT_GOAL_META: Record<
  ContentGoal,
  { label: string; smartHint: string; recommendedDesign: DesignStyle; recommendedTone: CommunicationStyle }
> = {
  edukasi: {
    label: 'Edukasi',
    smartHint: 'Fokus pada tips praktis, mitos vs fakta, atau panduan langkah demi langkah yang mudah di-save.',
    recommendedDesign: 'Infografis Terstruktur',
    recommendedTone: 'Edukatif & Ringan',
  },
  informasi_berita: {
    label: 'Informasi / Berita',
    smartHint:
      'Agent mencari dan memvalidasi informasi terlebih dahulu via Google Search, merangkum fakta terkonfirmasi, lalu menyusun postingan informatif lengkap dengan sumber tepercaya.',
    recommendedDesign: 'Infografis Terstruktur',
    recommendedTone: 'Profesional & Terpercaya',
  },
  promosi: {
    label: 'Promosi',
    smartHint: 'Soroti nilai manfaat produk, penawaran terbatas, dan ajakan konversi yang jelas.',
    recommendedDesign: 'Clean Product Focus',
    recommendedTone: 'Persuasif & Urgensi',
  },
  awareness: {
    label: 'Awareness',
    smartHint: 'Perkenalkan cerita brand, nilai unik, atau insight industri yang mudah dibagikan ulang.',
    recommendedDesign: 'Editorial Minimalis',
    recommendedTone: 'Inspiratif & Emosional',
  },
  engagement: {
    label: 'Engagement',
    smartHint: 'Gunakan opini pemantik diskusi, perbandingan dua pilihan, atau pertanyaan interaktif.',
    recommendedDesign: 'Bold Typographic',
    recommendedTone: 'Ramah & Percakapan',
  },
  testimoni: {
    label: 'Testimoni',
    smartHint: 'Tampilkan transformasi nyata pelanggan, kutipan jujur, dan bukti hasil penggunaan.',
    recommendedDesign: 'Storytelling Hangat',
    recommendedTone: 'Profesional & Terpercaya',
  },
  pengumuman: {
    label: 'Pengumuman',
    smartHint: 'Sampaikan peluncuran produk, event, atau pembaruan penting dengan hierarki visual tegas.',
    recommendedDesign: 'Modern Luxury',
    recommendedTone: 'Profesional & Terpercaya',
  },
  lainnya: {
    label: 'Lainnya',
    smartHint: 'Sesuaikan tujuan konten khusus untuk kampanye musiman atau kolaborasi brand.',
    recommendedDesign: 'Editorial Minimalis',
    recommendedTone: 'Ramah & Percakapan',
  },
};
