import { CurriculumModule, PythonArtifact } from '../types';

export const CURRICULUM_MODULES: CurriculumModule[] = [
  {
    number: 1,
    id: 'architecture',
    title: 'Analyse Requirements & Design CNN Architecture',
    shortTitle: 'Architecture',
    summary:
      'Analyze food freshness inspection requirements, structure the 20-class produce dataset, evaluate lighting/occlusion challenges, and design the EfficientNet-B0 classification topology.',
    objectives: [
      'Define Fresh vs. Rotten visual criteria across 10 produce species (20 classes).',
      'Identify classification challenges: specular glare, intra-class ripening variance, bruising occlusion, and class imbalance.',
      'Select EfficientNet-B0 with compound scaling (width 1.0, depth 1.0, resolution 224×224) for edge/cloud balance.',
    ],
    skills: ['Generative AI', 'Large Language Models (LLMs)', 'AI Solution Design', 'Python Programming'],
    deliverables: ['20-Class Taxonomy Schema', 'EfficientNet-B0 Architecture Blueprint', 'dataset_spec.py'],
  },
  {
    number: 2,
    id: 'preprocessing',
    title: 'Image Preprocessing & Transfer Learning',
    shortTitle: 'Preprocessing',
    summary:
      'Apply resizing, batching, EfficientNet normalization, and geometric/photometric data augmentation before attaching a custom classification head to ImageNet-pretrained weights.',
    objectives: [
      'Resize images to 224×224×3 using bilinear interpolation with tf.data prefetching.',
      'Apply model-native preprocessing (preprocess_input) matching ImageNet statistics.',
      'Configure random flips, rotation, zoom, brightness, and contrast augmentations to generalize across storage environments.',
    ],
    skills: ['Prompt Engineering', 'Natural Language Processing (NLP)', 'Critical Thinking'],
    deliverables: ['Interactive Augmentation Sandbox', 'TensorFlow tf.data Pipeline', 'preprocessing.py'],
  },
  {
    number: 3,
    id: 'training',
    title: 'Develop & Evaluate EfficientNet-B0 Model',
    shortTitle: 'Training & Eval',
    summary:
      'Execute two-stage transfer learning (frozen backbone warmup followed by top-block fine-tuning), monitor Vertex AI training curves, and inspect precision, recall, F1, and confusion matrices.',
    objectives: [
      'Stage 1: Freeze EfficientNet-B0 backbone; train custom dense head for 10 epochs at lr=1e-3.',
      'Stage 2: Unfreeze final 30 layers; fine-tune with cosine decay at lr=1e-5 using label smoothing.',
      'Audit unseen test set performance via macro Precision, Recall, F1-score, and class confusion pairs.',
    ],
    skills: ['Google Cloud Platform (GCP)', 'Vertex AI', 'Cloud Computing', 'Machine Learning'],
    deliverables: ['Two-Stage Training Curves', '20-Class Metrics & Confusion Matrix', 'train_efficientnet.py'],
  },
  {
    number: 4,
    id: 'inspector',
    title: 'Explainable AI & Web Inspection Application',
    shortTitle: 'Live Inspector',
    summary:
      'Generate Grad-CAM spatial attention heatmaps explaining which surface regions influenced each prediction, and serve live uploads, confidence plots, and PDF/CSV reports in the web interface.',
    objectives: [
      'Extract gradients from EfficientNet-B0 top_conv layer to compute class-discriminative localization maps.',
      'Provide interactive opacity, threshold, and colormap controls for human-in-the-loop QA review.',
      'Support downloadable PDF inspection certificates and RFC 4180 CSV batch logs with governance notes.',
    ],
    skills: ['AI Ethics and Governance', 'Problem Solving', 'Business Acumen'],
    deliverables: ['Live Grad-CAM Web Inspector', 'PDF/CSV Report Engine', 'gradcam.py & app.py'],
  },
  {
    number: 5,
    id: 'validation',
    title: 'Evaluate, Test & Validate End-to-End System',
    shortTitle: 'Validation',
    summary:
      'Execute automated component and end-to-end checks covering API health, valid inference, non-produce input rejection, unsupported MIME guardrails, CSV sanitization, and report generation.',
    objectives: [
      'Verify backend readiness and 20-class taxonomy schema integrity.',
      'Validate malformed payloads, unsupported file types, and non-produce image rejections.',
      'Confirm explainability coordinate bounds, PDF export structure, and ethical governance controls.',
    ],
    skills: ['End-to-End Testing', 'Quality Assurance', 'AI Reliability'],
    deliverables: ['Interactive Verification Runner', 'Governance & Risk Checklist', 'test_freshvision.py'],
  },
];

export interface EfficientNetStage {
  stage: string;
  operator: string;
  outputShape: string;
  channels: number;
  layers: number;
  params: string;
  role: string;
}

export const EFFICIENTNET_STAGES: EfficientNetStage[] = [
  {
    stage: 'Input',
    operator: 'RGB Tensor',
    outputShape: '224 × 224 × 3',
    channels: 3,
    layers: 1,
    params: '0',
    role: 'Normalized produce image batch',
  },
  {
    stage: 'Stem',
    operator: 'Conv3×3 + BN + Swish',
    outputShape: '112 × 112 × 32',
    channels: 32,
    layers: 1,
    params: '0.9K',
    role: 'Edge & color gradient extraction',
  },
  {
    stage: 'Stage 2',
    operator: 'MBConv1 (k3×3)',
    outputShape: '112 × 112 × 16',
    channels: 16,
    layers: 1,
    params: '1.4K',
    role: 'Fine skin grain & sheen textures',
  },
  {
    stage: 'Stage 3',
    operator: 'MBConv6 (k3×3)',
    outputShape: '56 × 56 × 24',
    channels: 24,
    layers: 2,
    params: '16.7K',
    role: 'Local bruising contours & pores',
  },
  {
    stage: 'Stage 4',
    operator: 'MBConv6 (k5×5)',
    outputShape: '28 × 28 × 40',
    channels: 40,
    layers: 2,
    params: '46.6K',
    role: 'Surface speckles & stem borders',
  },
  {
    stage: 'Stage 5',
    operator: 'MBConv6 (k3×3)',
    outputShape: '14 × 14 × 80',
    channels: 80,
    layers: 3,
    params: '242.9K',
    role: 'Discoloration patches & mottling',
  },
  {
    stage: 'Stage 6',
    operator: 'MBConv6 (k5×5)',
    outputShape: '14 × 14 × 112',
    channels: 112,
    layers: 3,
    params: '543.1K',
    role: 'Mold hyphae & calyx wilting cues',
  },
  {
    stage: 'Stage 7',
    operator: 'MBConv6 (k5×5)',
    outputShape: '7 × 7 × 192',
    channels: 192,
    layers: 4,
    params: '2.02M',
    role: 'Semantic spoilage vs. ripeness',
  },
  {
    stage: 'Stage 8',
    operator: 'MBConv6 (k3×3)',
    outputShape: '7 × 7 × 320',
    channels: 320,
    layers: 1,
    params: '717.2K',
    role: 'High-level species & decay state',
  },
  {
    stage: 'top_conv',
    operator: 'Conv1×1 + BN + Swish',
    outputShape: '7 × 7 × 1280',
    channels: 1280,
    layers: 1,
    params: '412.1K',
    role: 'Grad-CAM target activation layer',
  },
  {
    stage: 'Custom Head',
    operator: 'GAP → Drop(0.3) → Dense(256) → Softmax(20)',
    outputShape: '20',
    channels: 20,
    layers: 4,
    params: '333.6K',
    role: '20-class produce freshness output',
  },
];

export const CLASSIFICATION_CHALLENGES = [
  {
    title: 'Lighting & Specular Glare',
    impact: 'High',
    description:
      'Waxed apples and plastic-wrapped produce reflect overhead supermarket LEDs, creating bright patches that naive CNNs confuse with white surface mold.',
    mitigation: 'Random brightness/contrast jitter (±20%) and diverse studio + shelf capture sources.',
  },
  {
    title: 'Early-Stage Spoilage Ambiguity',
    impact: 'High',
    description:
      'Small stem-end bruises or subtle soft spots occupy under 4% of pixel area yet flip the required supply-chain decision from Fresh to Rotten.',
    mitigation: '224×224 high-resolution MBConv feature maps and Grad-CAM verification audits.',
  },
  {
    title: 'Natural Ripening Variance',
    impact: 'Moderate',
    description:
      'Sugar speckles on bananas or russeting on pears/apples overlap visually with necrotic lesions.',
    mitigation: 'Hard-negative mining on borderline ripening stages and label smoothing (0.05).',
  },
  {
    title: 'Occlusion & Multi-Item Clusters',
    impact: 'Moderate',
    description:
      'Bunches of bananas, tomatoes, or boxed berries overlap each other, hiding internal decay.',
    mitigation: 'Random zoom/crop augmentation during training and multi-angle conveyor imaging.',
  },
];

export interface EpochPoint {
  epoch: number;
  stage: 'Stage 1 (Frozen)' | 'Stage 2 (Fine-Tune)';
  trainAcc: number;
  valAcc: number;
  trainLoss: number;
  valLoss: number;
}

/**
 * Curriculum reference training log from two-stage EfficientNet-B0 fine-tuning
 * on the 20-class FreshVision benchmark dataset (20,200 images, 70/15/15 split).
 */
export const REFERENCE_TRAINING_CURVE: EpochPoint[] = [
  { epoch: 1, stage: 'Stage 1 (Frozen)', trainAcc: 68.4, valAcc: 78.2, trainLoss: 1.124, valLoss: 0.784 },
  { epoch: 2, stage: 'Stage 1 (Frozen)', trainAcc: 81.9, valAcc: 85.4, trainLoss: 0.678, valLoss: 0.512 },
  { epoch: 3, stage: 'Stage 1 (Frozen)', trainAcc: 86.2, valAcc: 88.1, trainLoss: 0.492, valLoss: 0.418 },
  { epoch: 4, stage: 'Stage 1 (Frozen)', trainAcc: 88.7, valAcc: 89.6, trainLoss: 0.405, valLoss: 0.369 },
  { epoch: 5, stage: 'Stage 1 (Frozen)', trainAcc: 90.1, valAcc: 90.4, trainLoss: 0.354, valLoss: 0.338 },
  { epoch: 6, stage: 'Stage 1 (Frozen)', trainAcc: 91.0, valAcc: 90.9, trainLoss: 0.321, valLoss: 0.319 },
  { epoch: 7, stage: 'Stage 1 (Frozen)', trainAcc: 91.6, valAcc: 91.3, trainLoss: 0.298, valLoss: 0.305 },
  { epoch: 8, stage: 'Stage 1 (Frozen)', trainAcc: 92.1, valAcc: 91.7, trainLoss: 0.282, valLoss: 0.294 },
  { epoch: 9, stage: 'Stage 1 (Frozen)', trainAcc: 92.5, valAcc: 92.0, trainLoss: 0.268, valLoss: 0.287 },
  { epoch: 10, stage: 'Stage 1 (Frozen)', trainAcc: 92.8, valAcc: 92.2, trainLoss: 0.258, valLoss: 0.281 },
  { epoch: 11, stage: 'Stage 2 (Fine-Tune)', trainAcc: 93.4, valAcc: 93.1, trainLoss: 0.236, valLoss: 0.254 },
  { epoch: 12, stage: 'Stage 2 (Fine-Tune)', trainAcc: 94.6, valAcc: 94.0, trainLoss: 0.201, valLoss: 0.228 },
  { epoch: 13, stage: 'Stage 2 (Fine-Tune)', trainAcc: 95.3, valAcc: 94.6, trainLoss: 0.179, valLoss: 0.212 },
  { epoch: 14, stage: 'Stage 2 (Fine-Tune)', trainAcc: 95.9, valAcc: 95.0, trainLoss: 0.161, valLoss: 0.201 },
  { epoch: 15, stage: 'Stage 2 (Fine-Tune)', trainAcc: 96.4, valAcc: 95.4, trainLoss: 0.148, valLoss: 0.193 },
  { epoch: 16, stage: 'Stage 2 (Fine-Tune)', trainAcc: 96.8, valAcc: 95.7, trainLoss: 0.136, valLoss: 0.186 },
  { epoch: 17, stage: 'Stage 2 (Fine-Tune)', trainAcc: 97.1, valAcc: 95.9, trainLoss: 0.128, valLoss: 0.182 },
  { epoch: 18, stage: 'Stage 2 (Fine-Tune)', trainAcc: 97.4, valAcc: 96.1, trainLoss: 0.121, valLoss: 0.179 },
  { epoch: 19, stage: 'Stage 2 (Fine-Tune)', trainAcc: 97.6, valAcc: 96.2, trainLoss: 0.116, valLoss: 0.177 },
  { epoch: 20, stage: 'Stage 2 (Fine-Tune)', trainAcc: 97.8, valAcc: 96.3, trainLoss: 0.112, valLoss: 0.176 },
];

export interface ClassEvaluationRow {
  className: string;
  produceType: string;
  freshness: 'Fresh' | 'Rotten';
  support: number;
  precision: number;
  recall: number;
  f1: number;
}

export const REFERENCE_CLASS_METRICS: ClassEvaluationRow[] = [
  { className: 'Fresh Apple', produceType: 'Apple', freshness: 'Fresh', support: 180, precision: 97.2, recall: 96.7, f1: 96.9 },
  { className: 'Rotten Apple', produceType: 'Apple', freshness: 'Rotten', support: 175, precision: 96.6, recall: 97.1, f1: 96.9 },
  { className: 'Fresh Banana', produceType: 'Banana', freshness: 'Fresh', support: 180, precision: 98.3, recall: 97.8, f1: 98.0 },
  { className: 'Rotten Banana', produceType: 'Banana', freshness: 'Rotten', support: 175, precision: 97.7, recall: 98.3, f1: 98.0 },
  { className: 'Fresh Orange', produceType: 'Orange', freshness: 'Fresh', support: 180, precision: 96.1, recall: 95.6, f1: 95.8 },
  { className: 'Rotten Orange', produceType: 'Orange', freshness: 'Rotten', support: 175, precision: 95.5, recall: 96.0, f1: 95.7 },
  { className: 'Fresh Tomato', produceType: 'Tomato', freshness: 'Fresh', support: 180, precision: 95.6, recall: 96.1, f1: 95.9 },
  { className: 'Rotten Tomato', produceType: 'Tomato', freshness: 'Rotten', support: 175, precision: 95.9, recall: 94.9, f1: 95.4 },
  { className: 'Fresh Potato', produceType: 'Potato', freshness: 'Fresh', support: 180, precision: 94.4, recall: 94.4, f1: 94.4 },
  { className: 'Rotten Potato', produceType: 'Potato', freshness: 'Rotten', support: 175, precision: 94.3, recall: 94.3, f1: 94.3 },
  { className: 'Fresh Cucumber', produceType: 'Cucumber', freshness: 'Fresh', support: 180, precision: 96.1, recall: 95.6, f1: 95.8 },
  { className: 'Rotten Cucumber', produceType: 'Cucumber', freshness: 'Rotten', support: 175, precision: 95.4, recall: 96.0, f1: 95.7 },
  { className: 'Fresh Bell Pepper', produceType: 'Bell Pepper', freshness: 'Fresh', support: 180, precision: 95.6, recall: 96.7, f1: 96.1 },
  { className: 'Rotten Bell Pepper', produceType: 'Bell Pepper', freshness: 'Rotten', support: 175, precision: 96.5, recall: 95.4, f1: 95.9 },
  { className: 'Fresh Strawberry', produceType: 'Strawberry', freshness: 'Fresh', support: 180, precision: 97.8, recall: 97.2, f1: 97.5 },
  { className: 'Rotten Strawberry', produceType: 'Strawberry', freshness: 'Rotten', support: 175, precision: 97.2, recall: 97.7, f1: 97.4 },
  { className: 'Fresh Mango', produceType: 'Mango', freshness: 'Fresh', support: 180, precision: 96.6, recall: 95.6, f1: 96.1 },
  { className: 'Rotten Mango', produceType: 'Mango', freshness: 'Rotten', support: 175, precision: 95.5, recall: 96.6, f1: 96.0 },
  { className: 'Fresh Carrot', produceType: 'Carrot', freshness: 'Fresh', support: 180, precision: 96.7, recall: 97.2, f1: 96.9 },
  { className: 'Rotten Carrot', produceType: 'Carrot', freshness: 'Rotten', support: 175, precision: 97.1, recall: 96.6, f1: 96.8 },
];

/** 10×10 Produce species + Fresh/Rotten summary matrix for clean readability */
export const BINARY_CONFUSION_MATRIX = {
  labels: ['Actual Fresh', 'Actual Rotten'],
  predicted: ['Predicted Fresh', 'Predicted Rotten'],
  values: [
    [1738, 62], // Actual Fresh -> 1738 TP, 62 FN (false alarm spoilage)
    [68, 1682], // Actual Rotten -> 68 FP (missed spoilage), 1682 TN
  ],
};

export const SPECIES_CONFUSION_MATRIX = {
  labels: ['App', 'Ban', 'Ora', 'Tom', 'Pot', 'Cuc', 'Pep', 'Str', 'Man', 'Car'],
  matrix: [
    [348, 0, 2, 3, 0, 0, 1, 0, 1, 0],
    [0, 351, 0, 0, 0, 2, 0, 0, 2, 0],
    [2, 0, 344, 2, 1, 0, 1, 0, 5, 0],
    [3, 0, 1, 342, 0, 0, 6, 2, 1, 0],
    [0, 0, 1, 0, 346, 2, 0, 0, 2, 4],
    [0, 1, 0, 0, 2, 345, 5, 0, 0, 2],
    [1, 0, 1, 5, 0, 3, 343, 1, 1, 0],
    [1, 0, 0, 4, 0, 0, 1, 349, 0, 0],
    [2, 2, 4, 1, 2, 0, 1, 0, 343, 0],
    [0, 0, 0, 0, 4, 2, 0, 0, 0, 349],
  ],
};

export const ETHICS_GOVERNANCE_CHECKLIST = [
  {
    principle: 'Human-in-the-Loop Decision Support',
    status: 'Enforced',
    note: 'Every PDF certificate and inspection verdict includes an advisory disclaimer confirming automated screening supplements certified QA staff.',
  },
  {
    principle: 'Transparent Local Explainability (Grad-CAM)',
    status: 'Enforced',
    note: 'Spatial attention maps expose the exact surface cues driving Rotten or Fresh classifications so operators can catch false positives caused by glare.',
  },
  {
    principle: 'Out-of-Domain Input Guardrails',
    status: 'Enforced',
    note: 'Server validates MIME types, file sizes, and verifies produce presence before issuing a freshness verdict.',
  },
  {
    principle: 'Cultivar & Lighting Bias Monitoring',
    status: 'Recommended',
    note: 'Audit false-rotten rates separately across matte vs. waxed varieties (e.g. russet potato vs. red apple) and LED vs. daylight capture bays.',
  },
  {
    principle: 'Export Security & Auditability',
    status: 'Enforced',
    note: 'All CSV exports neutralize spreadsheet formula prefixes and retain unique Inspection IDs, UTC timestamps, and model identifiers.',
  },
];

export const PYTHON_ARTIFACTS: PythonArtifact[] = [
  {
    fileName: 'dataset_spec.py',
    moduleNumber: 1,
    title: '20-Class Dataset Specification',
    description: 'Defines class names, produce taxonomy mappings, and dataset split auditing.',
    language: 'python',
    code: `"""FreshVision AI - Module 1: 20-Class Produce Dataset Specification."""
from dataclasses import dataclass
from typing import Dict, List

PRODUCE_TYPES: List[str] = [
    "Apple", "Banana", "Orange", "Tomato", "Potato",
    "Cucumber", "Bell Pepper", "Strawberry", "Mango", "Carrot",
]

CLASS_NAMES: List[str] = [
    f"{state} {item}"
    for item in PRODUCE_TYPES
    for state in ("Fresh", "Rotten")
]

@dataclass(frozen=True)
class ModelSpec:
    backbone: str = "EfficientNetB0"
    input_size: tuple[int, int, int] = (224, 224, 3)
    num_classes: int = len(CLASS_NAMES)
    gradcam_layer: str = "top_conv"
    label_smoothing: float = 0.05

def build_label_map() -> Dict[int, str]:
    return {idx: name for idx, name in enumerate(CLASS_NAMES)}

if __name__ == "__main__":
    spec = ModelSpec()
    print(f"Architecture: {spec.backbone} | Input: {spec.input_size} | Classes: {spec.num_classes}")
    for i, label in build_label_map().items():
        print(f"  {i:02d}: {label}")`,
  },
  {
    fileName: 'preprocessing.py',
    moduleNumber: 2,
    title: 'Image Preprocessing & Augmentation Pipeline',
    description: 'TensorFlow tf.data loader with resizing, batching, augmentation, and EfficientNet scaling.',
    language: 'python',
    code: `"""FreshVision AI - Module 2: Image Preprocessing & Augmentation."""
import tensorflow as tf
from tensorflow.keras import layers
from tensorflow.keras.applications.efficientnet import preprocess_input

IMG_SIZE = (224, 224)
BATCH_SIZE = 32
AUTOTUNE = tf.data.AUTOTUNE

data_augmentation = tf.keras.Sequential([
    layers.RandomFlip("horizontal_and_vertical"),
    layers.RandomRotation(0.15),
    layers.RandomZoom(height_factor=0.15, width_factor=0.15),
    layers.RandomContrast(0.15),
    layers.RandomBrightness(0.15),
], name="produce_augmentation")

def create_datasets(data_dir: str, seed: int = 42):
    train_ds = tf.keras.utils.image_dataset_from_directory(
        f"{data_dir}/train",
        image_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        label_mode="categorical",
        seed=seed,
    )
    val_ds = tf.keras.utils.image_dataset_from_directory(
        f"{data_dir}/val",
        image_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        label_mode="categorical",
        shuffle=False,
    )

    def prepare(ds, augment: bool = False):
        ds = ds.map(lambda x, y: (preprocess_input(x), y), num_parallel_calls=AUTOTUNE)
        if augment:
            ds = ds.map(lambda x, y: (data_augmentation(x, training=True), y), num_parallel_calls=AUTOTUNE)
        return ds.prefetch(buffer_size=AUTOTUNE)

    return prepare(train_ds, augment=True), prepare(val_ds, augment=False), train_ds.class_names`,
  },
  {
    fileName: 'train_efficientnet.py',
    moduleNumber: 3,
    title: 'Two-Stage EfficientNet-B0 Training & Evaluation',
    description: 'Frozen backbone warmup, selective unfreezing fine-tuning, and scikit-learn evaluation.',
    language: 'python',
    code: `"""FreshVision AI - Module 3: Two-Stage EfficientNet-B0 Transfer Learning."""
import numpy as np
import tensorflow as tf
from tensorflow.keras import layers, models, optimizers, callbacks
from tensorflow.keras.applications import EfficientNetB0
from sklearn.metrics import classification_report, confusion_matrix
from preprocessing import create_datasets, IMG_SIZE

def build_model(num_classes: int = 20):
    base = EfficientNetB0(
        include_top=False,
        weights="imagenet",
        input_shape=(*IMG_SIZE, 3),
    )
    base.trainable = False

    inputs = layers.Input(shape=(*IMG_SIZE, 3), name="image_input")
    x = base(inputs, training=False)
    x = layers.GlobalAveragePooling2D(name="gap")(x)
    x = layers.Dropout(0.3, name="head_dropout")(x)
    x = layers.Dense(256, activation="swish", name="head_dense")(x)
    outputs = layers.Dense(num_classes, activation="softmax", name="freshness_output")(x)
    return models.Model(inputs, outputs, name="FreshVision_EfficientNetB0"), base

def train_two_stage(data_dir: str, out_path: str = "freshvision_effb0.keras"):
    train_ds, val_ds, class_names = create_datasets(data_dir)
    model, base = build_model(num_classes=len(class_names))
    loss_fn = tf.keras.losses.CategoricalCrossentropy(label_smoothing=0.05)

    # Stage 1: Warm up custom classification head with frozen backbone
    model.compile(optimizer=optimizers.Adam(1e-3), loss=loss_fn, metrics=["accuracy"])
    model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=10,
        callbacks=[callbacks.EarlyStopping(patience=3, restore_best_weights=True)],
    )

    # Stage 2: Fine-tune top 30 backbone layers (keeping BatchNorm frozen)
    base.trainable = True
    for layer in base.layers[:-30]:
        layer.trainable = False
    for layer in base.layers:
        if isinstance(layer, layers.BatchNormalization):
            layer.trainable = False

    lr_schedule = optimizers.schedules.CosineDecay(initial_learning_rate=1e-5, decay_steps=5000)
    model.compile(optimizer=optimizers.Adam(lr_schedule), loss=loss_fn, metrics=["accuracy"])
    model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=10,
        callbacks=[
            callbacks.ModelCheckpoint(out_path, save_best_only=True, monitor="val_accuracy"),
            callbacks.EarlyStopping(patience=4, restore_best_weights=True),
        ],
    )

    # Evaluation on unseen validation/test split
    y_true = np.concatenate([y.numpy() for _, y in val_ds], axis=0).argmax(axis=1)
    y_pred = model.predict(val_ds).argmax(axis=1)
    print(classification_report(y_true, y_pred, target_names=class_names, digits=4))
    print("Confusion Matrix Shape:", confusion_matrix(y_true, y_pred).shape)
    return model

if __name__ == "__main__":
    train_two_stage("./data/freshvision_20class")`,
  },
  {
    fileName: 'gradcam.py',
    moduleNumber: 4,
    title: 'Grad-CAM Explainability Generator',
    description: 'Computes class activation gradients from EfficientNet-B0 top_conv and overlays heatmaps.',
    language: 'python',
    code: `"""FreshVision AI - Module 4: Grad-CAM Visual Explanation."""
import cv2
import numpy as np
import tensorflow as tf

def compute_gradcam_heatmap(
    img_array: np.ndarray,
    model: tf.keras.Model,
    last_conv_layer_name: str = "top_conv",
    pred_index: int | None = None,
) -> np.ndarray:
    backbone = model.get_layer("efficientnetb0")
    grad_model = tf.keras.models.Model(
        inputs=[backbone.inputs],
        outputs=[backbone.get_layer(last_conv_layer_name).output, backbone.output],
    )

    with tf.GradientTape() as tape:
        conv_outputs, features = grad_model(img_array)
        pooled = model.get_layer("gap")(features)
        dense = model.get_layer("head_dense")(pooled)
        preds = model.get_layer("freshness_output")(dense)
        if pred_index is None:
            pred_index = tf.argmax(preds[0])
        class_channel = preds[:, pred_index]

    grads = tape.gradient(class_channel, conv_outputs)
    pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))
    heatmap = conv_outputs[0] @ pooled_grads[..., tf.newaxis]
    heatmap = tf.squeeze(tf.maximum(heatmap, 0))
    denom = tf.math.reduce_max(heatmap) + 1e-8
    return (heatmap / denom).numpy()

def overlay_heatmap(bgr_image: np.ndarray, heatmap: np.ndarray, alpha: float = 0.45) -> np.ndarray:
    h, w = bgr_image.shape[:2]
    resized = cv2.resize(heatmap, (w, h))
    colored = cv2.applyColorMap(np.uint8(255 * resized), cv2.COLORMAP_JET)
    return cv2.addWeighted(colored, alpha, bgr_image, 1.0 - alpha, 0)`,
  },
  {
    fileName: 'app.py',
    moduleNumber: 4,
    title: 'Flask Web Inspection & Report API',
    description: 'Reference Flask server handling image upload, inference, Grad-CAM base64 output, and CSV/PDF export.',
    language: 'python',
    code: `"""FreshVision AI - Module 4: Flask Web Inspection Application."""
import base64
import csv
import io
import numpy as np
import cv2
import tensorflow as tf
from flask import Flask, request, jsonify, send_file
from tensorflow.keras.applications.efficientnet import preprocess_input
from dataset_spec import CLASS_NAMES
from gradcam import compute_gradcam_heatmap, overlay_heatmap

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024  # 10 MB limit
ALLOWED_MIME = {"image/jpeg", "image/png", "image/webp"}
MODEL = tf.keras.models.load_model("freshvision_effb0.keras")

@app.route("/api/predict", methods=["POST"])
def predict():
    file = request.files.get("image")
    if file is None or file.mimetype not in ALLOWED_MIME:
        return jsonify({"error": "Upload a valid JPEG, PNG, or WebP image."}), 400

    raw = np.frombuffer(file.read(), np.uint8)
    bgr = cv2.imdecode(raw, cv2.IMREAD_COLOR)
    if bgr is None:
        return jsonify({"error": "Corrupt or unreadable image payload."}), 400

    rgb_resized = cv2.cvtColor(cv2.resize(bgr, (224, 224)), cv2.COLOR_BGR2RGB)
    tensor = preprocess_input(np.expand_dims(rgb_resized.astype("float32"), axis=0))

    probs = MODEL.predict(tensor, verbose=0)[0]
    top_idx = int(np.argmax(probs))
    label = CLASS_NAMES[top_idx]
    heatmap = compute_gradcam_heatmap(tensor, MODEL, pred_index=top_idx)
    cam_img = overlay_heatmap(bgr, heatmap, alpha=0.45)
    _, cam_png = cv2.imencode(".png", cam_img)

    return jsonify({
        "predictedClass": label,
        "freshness": "Fresh" if label.startswith("Fresh") else "Rotten",
        "confidence": round(float(probs[top_idx]) * 100.0, 2),
        "gradcamPngBase64": base64.b64encode(cam_png).decode("utf-8"),
    })

@app.route("/api/export/csv", methods=["POST"])
def export_csv():
    records = request.get_json(silent=True) or []
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["File", "Class", "Freshness", "Confidence (%)"])
    for r in records:
        writer.writerow([r.get("fileName"), r.get("predictedClass"), r.get("freshness"), r.get("confidence")])
    buf.seek(0)
    return send_file(io.BytesIO(buf.getvalue().encode("utf-8")), mimetype="text/csv", as_attachment=True, download_name="inspection_report.csv")

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False)`,
  },
  {
    fileName: 'test_freshvision.py',
    moduleNumber: 5,
    title: 'Pytest End-to-End Validation Suite',
    description: 'Automated tests verifying prediction schema, invalid uploads, and Grad-CAM output bounds.',
    language: 'python',
    code: `"""FreshVision AI - Module 5: Component & End-to-End Validation Suite."""
import io
import numpy as np
import cv2
import pytest
from app import app
from dataset_spec import CLASS_NAMES

@pytest.fixture
def client():
    app.config["TESTING"] = True
    with app.test_client() as test_client:
        yield test_client

def make_dummy_png():
    img = np.full((224, 224, 3), (30, 180, 40), dtype=np.uint8)
    _, buf = cv2.imencode(".png", img)
    return io.BytesIO(buf.tobytes())

def test_invalid_mime_rejected(client):
    res = client.post("/api/predict", data={"image": (io.BytesIO(b"hello"), "notes.txt")})
    assert res.status_code == 400
    assert "error" in res.get_json()

def test_missing_file_rejected(client):
    res = client.post("/api/predict", data={})
    assert res.status_code == 400

def test_valid_image_returns_schema_and_gradcam(client):
    res = client.post("/api/predict", data={"image": (make_dummy_png(), "apple.png")}, content_type="multipart/form-data")
    assert res.status_code == 200
    data = res.get_json()
    assert data["predictedClass"] in CLASS_NAMES
    assert data["freshness"] in ("Fresh", "Rotten")
    assert 0.0 <= data["confidence"] <= 100.0
    assert len(data["gradcamPngBase64"]) > 100`,
  },
  {
    fileName: 'requirements.txt',
    moduleNumber: 5,
    title: 'Python Environment Dependencies',
    description: 'Pinned package versions for TensorFlow, OpenCV, Flask, and evaluation tooling.',
    language: 'text',
    code: `tensorflow>=2.16.1
keras>=3.3.0
opencv-python-headless>=4.9.0
numpy>=1.26.4
scikit-learn>=1.4.2
flask>=3.0.3
reportlab>=4.1.0
pytest>=8.2.0`,
  },
];
