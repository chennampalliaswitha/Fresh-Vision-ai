import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const PRODUCE_TYPES = [
  'Apple',
  'Banana',
  'Orange',
  'Tomato',
  'Potato',
  'Cucumber',
  'Bell Pepper',
  'Strawberry',
  'Mango',
  'Carrot',
];

const TWENTY_CLASSES = PRODUCE_TYPES.flatMap((name) => [
  `Fresh ${name}`,
  `Rotten ${name}`,
]);

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const MAX_BASE64_BYTES = 12 * 1024 * 1024; // ~9 MB raw image

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is not configured.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const INSPECTION_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    isProduce: {
      type: 'boolean',
      description: 'True only if the image primarily depicts a fruit or vegetable.',
    },
    rejectionReason: {
      type: 'string',
      description: 'Empty string if isProduce is true; otherwise a short reason explaining why the image cannot be inspected as produce.',
    },
    produceType: {
      type: 'string',
      description: 'Identified fruit or vegetable name (preferring: Apple, Banana, Orange, Tomato, Potato, Cucumber, Bell Pepper, Strawberry, Mango, Carrot; or the specific produce name if another fruit/vegetable). Use "Unknown" if not produce.',
    },
    predictedClass: {
      type: 'string',
      description: 'Combined class label formatted as "Fresh <Produce>" or "Rotten <Produce>". Use "Non-Produce" if not produce.',
    },
    freshness: {
      type: 'string',
      enum: ['Fresh', 'Rotten'],
      description: 'Binary freshness classification.',
    },
    confidence: {
      type: 'number',
      description: 'Confidence score for the primary prediction on a 0 to 100 scale with 1 decimal place.',
    },
    freshProbability: {
      type: 'number',
      description: 'Calibrated probability percentage (0 to 100) that the produce is Fresh.',
    },
    rottenProbability: {
      type: 'number',
      description: 'Calibrated probability percentage (0 to 100) that the produce is Rotten. freshProbability + rottenProbability should sum to 100.',
    },
    qualityScore: {
      type: 'number',
      description: 'Visual quality index from 0 (severely spoiled) to 100 (peak retail freshness).',
    },
    shelfLifeEstimate: {
      type: 'string',
      description: 'Practical remaining shelf-life estimate (e.g. "5–7 days refrigerated", "Expired — immediate disposal").',
    },
    recommendedAction: {
      type: 'string',
      description: 'Concise supply-chain action (e.g. "Approve for retail display", "Route to processing within 24h", "Quarantine and discard").',
    },
    visualIndicators: {
      type: 'array',
      items: { type: 'string' },
      description: '3 to 5 specific visual observations grounded in the image (skin tautness, gloss, bruising, dark mottling, mold hyphae, calyx condition, shriveling).',
    },
    explanation: {
      type: 'string',
      description: '2 to 3 sentence plain-language explainable AI rationale describing why the model reached this Fresh/Rotten verdict.',
    },
    topCandidates: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          className: { type: 'string' },
          freshness: { type: 'string', enum: ['Fresh', 'Rotten'] },
          probability: { type: 'number' },
        },
        required: ['className', 'freshness', 'probability'],
      },
      description: 'Top 5 ranked class probability candidates from the 20-class produce taxonomy, descending by probability, summing roughly to 100.',
    },
    attentionRegions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          x: {
            type: 'number',
            description: 'Normalized horizontal center coordinate [0.05 to 0.95] of the visually decisive region.',
          },
          y: {
            type: 'number',
            description: 'Normalized vertical center coordinate [0.05 to 0.95] of the visually decisive region.',
          },
          radius: {
            type: 'number',
            description: 'Normalized Gaussian radius [0.08 to 0.30] matching the defect or surface zone size.',
          },
          weight: {
            type: 'number',
            description: 'Grad-CAM relative activation intensity [0.35 to 1.0].',
          },
          label: {
            type: 'string',
            description: 'Short 2 to 4 word cue label (e.g., "Surface mold patch", "Intact glossy skin", "Dark bruising spot", "Fresh green calyx").',
          },
        },
        required: ['x', 'y', 'radius', 'weight', 'label'],
      },
      description: '3 to 6 spatial attention coordinates directly located on the produce surface regions that most strongly influenced the freshness prediction.',
    },
  },
  required: [
    'isProduce',
    'rejectionReason',
    'produceType',
    'predictedClass',
    'freshness',
    'confidence',
    'freshProbability',
    'rottenProbability',
    'qualityScore',
    'shelfLifeEstimate',
    'recommendedAction',
    'visualIndicators',
    'explanation',
    'topCandidates',
    'attentionRegions',
  ],
};

function clamp(num: number, min: number, max: number): number {
  if (!Number.isFinite(num)) return min;
  return Math.max(min, Math.min(max, num));
}

function parseJsonSafe(rawText: string): Record<string, unknown> {
  const trimmed = rawText.trim();
  const unfenced = trimmed
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  return JSON.parse(unfenced) as Record<string, unknown>;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  // Health & taxonomy metadata route
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'FreshVision AI Inspection API',
      classesCount: TWENTY_CLASSES.length,
      produceTypes: PRODUCE_TYPES,
      classes: TWENTY_CLASSES,
      timestamp: new Date().toISOString(),
    });
  });

  // Main food freshness vision inspection route
  app.post('/api/inspect', async (req, res) => {
    const startTime = Date.now();
    try {
      const { imageBase64, mimeType, fileName } = req.body ?? {};

      if (typeof imageBase64 !== 'string' || imageBase64.trim().length < 32) {
        res.status(400).json({
          error: 'Invalid image payload. Please upload a valid PNG, JPEG, or WebP produce image.',
          code: 'INVALID_IMAGE_DATA',
        });
        return;
      }

      if (imageBase64.length > MAX_BASE64_BYTES) {
        res.status(413).json({
          error: 'Image file is too large. Please upload an image under 9 MB.',
          code: 'IMAGE_TOO_LARGE',
        });
        return;
      }

      const normalizedMime = typeof mimeType === 'string' ? mimeType.toLowerCase().trim() : '';
      if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
        res.status(400).json({
          error: `Unsupported file type "${normalizedMime || 'unknown'}". Accepted formats: JPEG, PNG, WebP.`,
          code: 'UNSUPPORTED_MIME_TYPE',
        });
        return;
      }

      // Strip data URL prefix if client sent one
      const cleanBase64 = imageBase64.includes(',')
        ? imageBase64.split(',')[1]
        : imageBase64;

      const ai = getGeminiClient();

      const systemInstruction = `You are FreshVision AI, a calibrated computer vision food freshness inspection system trained on a 20-class produce taxonomy:
${TWENTY_CLASSES.join(', ')}.

Analyze the uploaded image objectively as an agricultural quality inspection instrument:
1. First verify whether the image depicts a real fruit or vegetable. If it shows a non-produce object (document, person, electronics, blank frame, car, landscape), set isProduce=false and explain concisely in rejectionReason.
2. Identify the exact produce type and classify freshness strictly as "Fresh" or "Rotten" based on visual spoilage markers (bruising, soft rot, mold mycelium, dark lesions, wrinkling, dehydration, wilted calyx, blackening) versus freshness markers (taut skin, natural luster, uniform ripe pigmentation, crisp stem/calyx).
3. Produce calibrated confidence percentages and top-5 candidate class probabilities from the 20-class taxonomy that sum smoothly to ~100%.
4. Localize 3–6 accurate normalized attentionRegions (x, y in [0, 1] where (0,0) is top-left and (1,1) is bottom-right) positioned directly ON the actual visible defects (if Rotten) or healthy surface/calyx/skin highlights (if Fresh) so the Grad-CAM overlay accurately highlights the decision regions on the image.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: [
          {
            type: 'image',
            mime_type: normalizedMime === 'image/jpg' ? 'image/jpeg' : normalizedMime,
            data: cleanBase64,
          },
          {
            type: 'text',
            text: `Inspect this image (${typeof fileName === 'string' ? fileName : 'uploaded_sample'}) and return the structured JSON freshness classification, probability breakdown, visual cues, and normalized Grad-CAM attention coordinates.`,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: INSPECTION_RESPONSE_SCHEMA,
        },
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const outputText = interaction.output_text;
      if (!outputText) {
        res.status(502).json({
          error: 'Vision model returned an empty response. Please try another image.',
          code: 'EMPTY_MODEL_RESPONSE',
        });
        return;
      }

      const parsed = parseJsonSafe(outputText);
      const freshness: 'Fresh' | 'Rotten' = parsed.freshness === 'Rotten' ? 'Rotten' : 'Fresh';
      const rawFreshProb = clamp(Number(parsed.freshProbability ?? (freshness === 'Fresh' ? 92 : 8)), 0, 100);
      const rawRottenProb = clamp(Number(parsed.rottenProbability ?? (100 - rawFreshProb)), 0, 100);
      const probSum = rawFreshProb + rawRottenProb;
      const freshProbability = probSum > 0 ? Number(((rawFreshProb / probSum) * 100).toFixed(1)) : freshness === 'Fresh' ? 50 : 50;
      const rottenProbability = Number((100 - freshProbability).toFixed(1));

      const attentionRegions = Array.isArray(parsed.attentionRegions)
        ? parsed.attentionRegions.slice(0, 6).map((r: Record<string, unknown>) => ({
            x: clamp(Number(r.x ?? 0.5), 0.04, 0.96),
            y: clamp(Number(r.y ?? 0.5), 0.04, 0.96),
            radius: clamp(Number(r.radius ?? 0.16), 0.06, 0.36),
            weight: clamp(Number(r.weight ?? 0.7), 0.25, 1.0),
            label: String(r.label ?? 'Key feature'),
          }))
        : [];

      const topCandidates = Array.isArray(parsed.topCandidates)
        ? parsed.topCandidates.slice(0, 5).map((c: Record<string, unknown>) => ({
            className: String(c.className ?? parsed.predictedClass ?? 'Unknown'),
            freshness: (c.freshness === 'Rotten' ? 'Rotten' : 'Fresh') as 'Fresh' | 'Rotten',
            probability: Number(clamp(Number(c.probability ?? 0), 0, 100).toFixed(1)),
          }))
        : [];

      const visualIndicators = Array.isArray(parsed.visualIndicators)
        ? parsed.visualIndicators.slice(0, 6).map((v) => String(v))
        : [];

      const processingTimeMs = Date.now() - startTime;

      res.json({
        id: `FVI-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
        timestamp: new Date().toISOString(),
        fileName: typeof fileName === 'string' && fileName.trim() ? fileName.trim().slice(0, 120) : 'sample_upload.jpg',
        isProduce: Boolean(parsed.isProduce),
        rejectionReason: parsed.rejectionReason ? String(parsed.rejectionReason) : undefined,
        produceType: String(parsed.produceType ?? 'Unknown'),
        predictedClass: String(parsed.predictedClass ?? `${freshness} ${String(parsed.produceType ?? 'Produce')}`),
        freshness,
        confidence: Number(clamp(Number(parsed.confidence ?? (freshness === 'Fresh' ? freshProbability : rottenProbability)), 0, 100).toFixed(1)),
        freshProbability,
        rottenProbability,
        qualityScore: Math.round(clamp(Number(parsed.qualityScore ?? freshProbability), 0, 100)),
        shelfLifeEstimate: String(parsed.shelfLifeEstimate ?? (freshness === 'Fresh' ? '4–7 days refrigerated' : 'Expired — discard')),
        recommendedAction: String(parsed.recommendedAction ?? (freshness === 'Fresh' ? 'Approve for retail display' : 'Quarantine and discard')),
        visualIndicators,
        explanation: String(parsed.explanation ?? ''),
        topCandidates,
        attentionRegions,
        processingTimeMs,
        modelEngine: 'FreshVision Vision API (20-class)',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected server error during inspection.';
      const status = message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')
        ? 403
        : message.includes('RESOURCE_EXHAUSTED') || message.includes('429')
        ? 429
        : 500;
      console.error('[/api/inspect] Error:', message);
      res.status(status).json({
        error: message,
        code: 'INSPECTION_FAILED',
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found' });
        return;
      }
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FreshVision AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FreshVision AI server:', err);
  process.exit(1);
});
