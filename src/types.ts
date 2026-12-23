export type FreshnessLabel = 'Fresh' | 'Rotten';

export type NavTab =
  | 'inspector'
  | 'architecture'
  | 'preprocessing'
  | 'training'
  | 'validation';

export type GradCamColormap = 'jet' | 'turbo' | 'inferno' | 'viridis';

export interface AttentionRegion {
  /** Normalized center X coordinate [0, 1] */
  x: number;
  /** Normalized center Y coordinate [0, 1] */
  y: number;
  /** Normalized Gaussian radius [0.05, 0.45] */
  radius: number;
  /** Activation weight [0.1, 1.0] */
  weight: number;
  /** Short cue label explaining why this region influenced the prediction */
  label: string;
}

export interface ClassCandidate {
  className: string;
  freshness: FreshnessLabel;
  probability: number; // 0 to 100
}

export interface InspectionResult {
  id: string;
  timestamp: string;
  fileName: string;
  imageDataUrl: string;
  isProduce: boolean;
  rejectionReason?: string;
  produceType: string;
  predictedClass: string;
  freshness: FreshnessLabel;
  confidence: number; // 0 to 100
  freshProbability: number; // 0 to 100
  rottenProbability: number; // 0 to 100
  qualityScore: number; // 0 to 100
  shelfLifeEstimate: string;
  recommendedAction: string;
  visualIndicators: string[];
  explanation: string;
  topCandidates: ClassCandidate[];
  attentionRegions: AttentionRegion[];
  processingTimeMs: number;
  modelEngine: string;
}

export interface SampleProduceItem {
  id: string;
  label: string;
  expectedClass: string;
  expectedFreshness: FreshnessLabel;
  imageUrl: string;
  description: string;
}

export interface CurriculumModule {
  number: number;
  id: NavTab;
  title: string;
  shortTitle: string;
  summary: string;
  objectives: string[];
  skills: string[];
  deliverables: string[];
}

export interface PythonArtifact {
  fileName: string;
  moduleNumber: number;
  title: string;
  description: string;
  language: string;
  code: string;
}

export interface ValidationCheckResult {
  id: string;
  name: string;
  category: 'Backend' | 'Inference' | 'Input Guard' | 'Explainability' | 'Reporting';
  status: 'idle' | 'running' | 'passed' | 'failed';
  durationMs?: number;
  detail?: string;
}
