export type FashionCategory = 'mens' | 'womens' | 'unisex';
export type HeightUnit = 'cm' | 'ft_in';
export type PhotoType = 'face' | 'body' | 'garment';
export type TryOnJobStatus = 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled';

export interface UserStyleProfile {
  uid: string;
  onboardingCompleted: boolean;
  ageRange?: string;
  gender?: string;
  fashionCategory: FashionCategory;
  heightValue?: string;
  heightUnit?: HeightUnit;
  bodyType?: string;
  bodyTypeSource?: 'manual' | 'ai_estimated' | 'skipped';
  skinToneDepth?: string;
  undertone?: string;
  hairTexture?: string;
  hairLength?: string;
  stylePreferences?: string[];
  fitPreferences?: string[];
  clothingCategories?: string[];
  spectaclesUsage?: string;
  frameStyles?: string[];
  accessories?: string[];
  footwear?: string[];
  occasions?: string[];
  photoConsent: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPhotoRecord {
  id: string;
  uid: string;
  photoType: PhotoType;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  fileName: string;
  sizeBytes: number;
  qualityStatus: 'good' | 'fair' | 'needs_retake';
  qualityNotes?: string;
  createdAt?: unknown;
}

export interface FaceAnalysis {
  id: string;
  uid: string;
  photoId: string;
  faceShape: string;
  confidenceNote: string;
  visibleProportions?: string;
  spectacleRecommendations?: Array<{ frameStyle: string; reason: string }>;
  sunglassesRecommendations?: Array<{ frameStyle: string; reason: string }>;
  hairstyleSuggestions?: Array<{ styleName: string; reason: string }>;
  disclaimer: string;
  createdAt?: unknown;
}

export interface BodyAnalysis {
  id: string;
  uid: string;
  photoId: string;
  estimatedBodyType: string;
  shoulderProportion?: string;
  waistHipRelationship?: string;
  torsoLegBalance?: string;
  postureObservations?: string;
  fitSuggestions?: string[];
  silhouetteRecommendations?: string[];
  disclaimer: string;
  createdAt?: unknown;
}

export interface ColorSwatch {
  name: string;
  hex: string;
  category: string;
  explanation: string;
  clothingPairing: string;
}

export interface ColorCombination {
  title: string;
  colors: string[];
  occasion: string;
  note: string;
}

export interface SkinColorAnalysis {
  id: string;
  uid: string;
  photoId?: string;
  skinToneDepth: string;
  undertone: string;
  colorDirection: string;
  sampledHex?: string;
  lightingNote: string;
  palette?: ColorSwatch[];
  combinations?: ColorCombination[];
  createdAt?: unknown;
}

export interface OutfitItem {
  slot: string;
  name: string;
  fit: string;
  color: string;
}

export interface SavedOutfit {
  id: string;
  uid: string;
  title: string;
  occasion: string;
  fashionCategory?: string;
  aesthetic?: string;
  whyItWorks: string;
  items: OutfitItem[];
  createdAt?: unknown;
}

export interface VirtualTryOnJob {
  id: string;
  uid: string;
  jobType: 'virtual_tryon' | 'color_preview';
  bodyPhotoId: string;
  garmentCategory: string;
  garmentTitle: string;
  targetColor?: string;
  status: TryOnJobStatus;
  statusMessage?: string;
  fitGuidance?: string;
  resultDataUrl?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatConversation {
  id: string;
  uid: string;
  title: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessageRecord {
  id: string;
  uid: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt?: unknown;
}

export interface ClothingRecommendation {
  id: string;
  name: string;
  category: string;
  style: string;
  suggestedColor: string;
  colorHex: string;
  fit: string;
  occasion: string;
  explanation: string;
}
