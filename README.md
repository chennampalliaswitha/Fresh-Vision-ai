# FreshVision AI — Intelligent Food Freshness Detection & Quality Inspection System

FreshVision AI is an image-based food quality inspection web application that identifies fruit and vegetable types across a 20-class taxonomy, classifies freshness as **Fresh** or **Rotten**, calculates confidence scores, generates interactive **Grad-CAM** visual explanations, and exports downloadable **PDF** and **CSV** inspection reports.

## Live Application

- **Frontend URL:** [https://ais-pre-lmmvvgj4ozyxpagrbmfa25-119577508467.asia-east1.run.app](https://ais-pre-lmmvvgj4ozyxpagrbmfa25-119577508467.asia-east1.run.app)

> **Note:** Make sure the app is published from the Publish panel so the shared URL remains up to date with the latest build.

---

## Key Features

- **Live Freshness Inspector:** Upload JPEG, PNG, or WebP produce photos, capture live frames via camera, or test instantly using 6 built-in studio produce samples.
- **20-Class Produce Taxonomy:** Detects Fresh and Rotten states for Apple, Banana, Orange, Tomato, Potato, Cucumber, Bell Pepper, Strawberry, Mango, and Carrot.
- **Interactive Grad-CAM Explainability:** HTML5 Canvas attention heatmap overlay with Overlay / Side-by-Side / Original modes, selectable colormaps (`Jet`, `Turbo`, `Inferno`, `Viridis`), opacity and threshold sliders, region cue labels, crosshair intensity probe, and PNG snapshot export.
- **Downloadable PDF & CSV Reports:** Generate single-sample PDF inspection certificates (embedding both original and Grad-CAM images) and batch PDF/CSV quality logs with formula-injection neutralization.
- **Inspection Log:** Persists recent inspection history in browser `localStorage` with search, Fresh/Rotten filtering, reopen, delete, and batch export tools.
- **5-Stage Course Curriculum Workbench:** Interactive modules covering requirements & CNN design, preprocessing & live data augmentation, two-stage EfficientNet-B0 training curves & confusion matrices, Grad-CAM & Flask web integration, and automated end-to-end validation.
- **Downloadable Python Project Bundle:** Copy, inspect, or download `dataset_spec.py`, `preprocessing.py`, `train_efficientnet.py`, `gradcam.py`, `app.py`, `test_freshvision.py`, and `requirements.txt` individually or as a single `.zip` archive from the **Validation** tab.

---

## Course Curriculum Modules

| Module | Tab | Highlights |
| --- | --- | --- |
| 1. Requirements & CNN Design | **Architecture** | 20-class dataset schema, classification challenges, interactive EfficientNet-B0 layer explorer, `dataset_spec.py` |
| 2. Preprocessing & Transfer Learning | **Preprocessing** | Interactive 224×224 flip/rotation/zoom/brightness/contrast sandbox with live RGB normalization readout, `preprocessing.py` |
| 3. Model Development & Evaluation | **Training & Eval** | Two-stage convergence curves, Fresh/Rotten & 10-species confusion matrices, sortable per-class Precision/Recall/F1 table, `train_efficientnet.py` |
| 4. Explainable AI & Web App | **Live Inspector** | Real-time image classification, interactive Grad-CAM canvas, confidence distribution chart, PDF/CSV reports, `gradcam.py`, `app.py` |
| 5. System Evaluation & Validation | **Validation** | Live API & guardrail verification runner, AI ethics & governance checklist, full Python `.zip` bundle, `test_freshvision.py` |

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Recharts, Lucide Icons, HTML5 Canvas
- **Backend:** Node.js, Express 4 (`server.ts`), `@google/genai` (server-side vision classification via `GEMINI_API_KEY`)
- **Reporting & Packaging:** `jsPDF`, `jspdf-autotable`, `JSZip`, RFC 4180 CSV exporter
- **Reference ML Package (downloadable inside app):** Python, TensorFlow/Keras (EfficientNet-B0), OpenCV, scikit-learn, Flask, pytest

---

## API Endpoints

- `GET /api/health` — Returns service status and the 20-class produce taxonomy.
- `POST /api/inspect` — Accepts `{ imageBase64, mimeType, fileName }`, validates MIME type and payload size (max 9 MB), verifies produce presence, and returns structured freshness predictions, probability splits, visual cues, and normalized Grad-CAM attention coordinates.

---

## Local Development

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and set your API key:
   ```bash
   cp .env.example .env
   ```
   ```env
   GEMINI_API_KEY="your_api_key_here"
   ```

3. **Run the development server**
   ```bash
   npm run dev
   ```
   The full-stack Express + Vite app starts on `http://localhost:3000`.

4. **Type-check and build for production**
   ```bash
   npm run lint
   npm run build
   npm start
   ```

---

## Reference Python / Flask Training Pipeline

To run the standalone TensorFlow/Keras EfficientNet-B0 training pipeline and Flask server locally or on Vertex AI:

1. Open the **Validation** tab in FreshVision AI.
2. Click **Download Full Python Project (.zip)**.
3. Extract the archive and follow:
   ```bash
   pip install -r requirements.txt
   python train_efficientnet.py
   python app.py
   ```

---

## Governance & Disclaimer

FreshVision AI is an automated visual screening and educational inspection tool. It is designed to supplement—and not replace—certified human food quality assurance or microbiological food safety testing.
