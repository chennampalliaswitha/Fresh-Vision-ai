import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { GradCamColormap, InspectionResult, NavTab, SampleProduceItem } from '../types';
import { SAMPLE_PRODUCE_ITEMS } from '../data/samples';
import { PYTHON_ARTIFACTS } from '../data/curriculum';
import {
  evaluateActivation,
  getColormapCssGradient,
  renderGradCamCanvas,
} from '../utils/gradcam';
import { downloadCsvReport, downloadSinglePdfReport } from '../utils/reports';
import { CodeArtifactCard } from './CodeArtifactCard';

interface LiveInspectorViewProps {
  activeResult: InspectionResult | null;
  onResultReady: (result: InspectionResult) => void;
  onNavigateTab: (tab: NavTab) => void;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.readAsDataURL(file);
  });
}

async function urlToCompressedDataUrl(url: string): Promise<{ dataUrl: string; mimeType: string }> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load sample image (${res.status}).`);
  const blob = await res.blob();
  const mimeType = blob.type || 'image/jpeg';
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ dataUrl: String(reader.result), mimeType });
    reader.onerror = () => reject(new Error('Could not encode sample image.'));
    reader.readAsDataURL(blob);
  });
}

export function LiveInspectorView({
  activeResult,
  onResultReady,
  onNavigateTab,
}: LiveInspectorViewProps) {
  const [selectedImageUrl, setSelectedImageUrl] = useState<string>(
    activeResult?.imageDataUrl ?? SAMPLE_PRODUCE_ITEMS[1].imageUrl
  );
  const [selectedFileName, setSelectedFileName] = useState<string>(
    activeResult?.fileName ?? 'sample_rotten_apple.jpg'
  );
  const [selectedMimeType, setSelectedMimeType] = useState<string>('image/jpeg');
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPythonRef, setShowPythonRef] = useState(false);

  // Grad-CAM controls
  const [viewMode, setViewMode] = useState<'overlay' | 'side-by-side' | 'original'>('overlay');
  const [colormap, setColormap] = useState<GradCamColormap>('jet');
  const [opacity, setOpacity] = useState(0.55);
  const [threshold, setThreshold] = useState(0.18);
  const [showLabels, setShowLabels] = useState(true);
  const [probe, setProbe] = useState<{ x: number; y: number; activation: number } | null>(null);

  // Camera capture
  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);

  // Keep local image preview synced when user selects an old record from Inspection Log
  useEffect(() => {
    if (activeResult) {
      setSelectedImageUrl(activeResult.imageDataUrl);
      setSelectedFileName(activeResult.fileName);
    }
  }, [activeResult?.id]);

  // Clean up camera stream on unmount
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const img = loadedImgRef.current;
    if (!canvas || !img || !img.complete) return;
    renderGradCamCanvas({
      canvas,
      image: img,
      regions: activeResult && activeResult.isProduce ? activeResult.attentionRegions : [],
      colormap,
      opacity,
      threshold,
      showLabels: showLabels && viewMode !== 'original',
      showHeatmap: viewMode !== 'original' && Boolean(activeResult?.isProduce),
      freshness: activeResult?.freshness ?? 'Fresh',
    });
  }, [activeResult, colormap, opacity, threshold, showLabels, viewMode]);

  useEffect(() => {
    if (!selectedImageUrl) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      loadedImgRef.current = img;
      drawCanvas();
    };
    img.src = selectedImageUrl;
  }, [selectedImageUrl, drawCanvas]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const runInspection = async (dataUrl: string, mimeType: string, fileName: string) => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const response = await fetch('/api/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: dataUrl,
          mimeType,
          fileName,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || `Inspection request failed (${response.status}).`);
      }

      const fullResult: InspectionResult = {
        ...payload,
        imageDataUrl: dataUrl,
      };
      onResultReady(fullResult);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to analyze image.');
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelected = async (file: File) => {
    if (!ALLOWED_TYPES.includes(file.type.toLowerCase())) {
      setErrorMsg(`Unsupported file format "${file.type || file.name}". Upload a JPEG, PNG, or WebP image.`);
      return;
    }
    if (file.size > 9 * 1024 * 1024) {
      setErrorMsg('Image exceeds 9 MB limit. Please upload a smaller image.');
      return;
    }
    try {
      setErrorMsg(null);
      const dataUrl = await fileToDataUrl(file);
      setSelectedImageUrl(dataUrl);
      setSelectedFileName(file.name);
      setSelectedMimeType(file.type);
      await runInspection(dataUrl, file.type, file.name);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not read image.');
    }
  };

  const handleSampleClick = async (sample: SampleProduceItem) => {
    try {
      setErrorMsg(null);
      setSelectedImageUrl(sample.imageUrl);
      setSelectedFileName(`${sample.id}.jpg`);
      setSelectedMimeType('image/jpeg');
      const { dataUrl, mimeType } = await urlToCompressedDataUrl(sample.imageUrl);
      await runInspection(dataUrl, mimeType, `${sample.id}.jpg`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load sample.');
    }
  };

  const handleReInspectCurrent = async () => {
    if (!selectedImageUrl) return;
    if (selectedImageUrl.startsWith('data:')) {
      await runInspection(selectedImageUrl, selectedMimeType, selectedFileName);
    } else {
      const { dataUrl, mimeType } = await urlToCompressedDataUrl(selectedImageUrl);
      await runInspection(dataUrl, mimeType, selectedFileName);
    }
  };

  const startCamera = async () => {
    setErrorMsg(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setErrorMsg('Camera access was denied or is unavailable on this device. Please upload an image instead.');
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOpen(false);
  };

  const captureFrame = async () => {
    const video = videoRef.current;
    if (!video) return;
    const cap = document.createElement('canvas');
    cap.width = video.videoWidth || 640;
    cap.height = video.videoHeight || 480;
    const ctx = cap.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, cap.width, cap.height);
    const dataUrl = cap.toDataURL('image/jpeg', 0.9);
    stopCamera();
    setSelectedImageUrl(dataUrl);
    setSelectedFileName(`camera_capture_${Date.now()}.jpg`);
    setSelectedMimeType('image/jpeg');
    await runInspection(dataUrl, 'image/jpeg', `camera_capture_${Date.now()}.jpg`);
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const img = loadedImgRef.current;
    if (!canvas || !img || !activeResult?.isProduce) {
      setProbe(null);
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const act = evaluateActivation(nx, ny, activeResult.attentionRegions);
    setProbe({ x: nx, y: ny, activation: act });
  };

  const handleDownloadGradCamPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = `freshvision-gradcam-${activeResult?.id ?? 'preview'}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadPdf = () => {
    if (!activeResult) return;
    const gradCamDataUrl = canvasRef.current ? canvasRef.current.toDataURL('image/png') : undefined;
    downloadSinglePdfReport(activeResult, gradCamDataUrl);
  };

  const isFresh = activeResult?.freshness === 'Fresh';
  const module4Artifacts = PYTHON_ARTIFACTS.filter((a) => a.moduleNumber === 4);

  return (
    <div className="space-y-6">
      {/* Compact Hero / Context Heading */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 border-b border-[#E2E8F0] pb-5">
        <div className="max-w-3xl">
          <div className="text-xs font-medium text-[#0F766E] mb-1">
            Module 4 · Live Quality Inspection & Explainable AI
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] text-balance">
            Freshness Classification & Grad-CAM Studio
          </h1>
          <p className="text-sm text-[#475569] mt-1.5 leading-relaxed">
            Upload a fruit or vegetable photograph—or select a studio sample below—to identify the produce type across 20 classes, score freshness confidence, inspect attention regions, and export PDF or CSV quality reports.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#475569] shrink-0">
          <button
            type="button"
            onClick={() => setShowPythonRef((prev) => !prev)}
            className="px-3 py-2 text-xs font-medium text-[#0F172A] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F1F5F9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {showPythonRef ? 'Hide Flask & Grad-CAM Code' : 'View Flask & Grad-CAM Code'}
          </button>
        </div>
      </div>

      {/* Main 2-Column Laboratory Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Control Column */}
        <section className="lg:col-span-4 space-y-5">
          {/* Upload Dropzone */}
          <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#0F172A]">Input Specimen</h2>
              <span className="text-xs text-[#64748B] font-mono">JPEG · PNG · WebP</span>
            </div>

            {cameraOpen ? (
              <div className="space-y-2.5">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full aspect-[4/3] object-cover rounded-md bg-[#0F172A]"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={captureFrame}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] transition-colors cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    Capture & Inspect
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-3 py-2 text-xs font-medium text-[#334155] bg-[#F1F5F9] rounded-md hover:bg-[#E2E8F0] transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleFileSelected(file);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`border border-dashed rounded-md p-5 text-center cursor-pointer transition-colors ${
                  isDragging
                    ? 'border-[#0F766E] bg-[#0F766E]/5'
                    : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#94A3B8]'
                }`}
              >
                <Upload className="w-6 h-6 text-[#64748B] mx-auto mb-2" />
                <p className="text-xs font-medium text-[#0F172A]">
                  Drop produce image here or click to browse
                </p>
                <p className="text-[11px] text-[#64748B] mt-1">Max 9 MB · automatically analyzed on upload</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileSelected(file);
                    e.target.value = '';
                  }}
                />
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={handleReInspectCurrent}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#0F172A] rounded-md hover:bg-[#1E293B] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Inspecting...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3.5 h-3.5" />
                    Analyze Current Image
                  </>
                )}
              </button>
              {!cameraOpen && (
                <button
                  type="button"
                  onClick={startCamera}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#334155] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F1F5F9] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Camera
                </button>
              )}
            </div>

            {errorMsg && (
              <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-md text-xs text-[#991B1B] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>

          {/* Built-in Studio Samples */}
          <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#0F172A]">Studio Test Samples</h2>
              <span className="text-xs text-[#64748B]">Click to inspect</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {SAMPLE_PRODUCE_ITEMS.map((sample) => {
                const isSelected = selectedImageUrl === sample.imageUrl;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    disabled={loading}
                    onClick={() => handleSampleClick(sample)}
                    className={`group text-left rounded-md overflow-hidden border transition-colors cursor-pointer disabled:opacity-60 ${
                      isSelected
                        ? 'border-[#0F766E] ring-1 ring-[#0F766E]'
                        : 'border-[#E2E8F0] hover:border-[#94A3B8]'
                    }`}
                  >
                    <div className="aspect-[4/3] bg-[#E2E8F0] overflow-hidden">
                      <img
                        src={sample.imageUrl}
                        alt={sample.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                      />
                    </div>
                    <div className="px-2 py-1.5 bg-white">
                      <div className="text-xs font-medium text-[#0F172A] truncate">{sample.label}</div>
                      <div
                        className={`text-[11px] font-mono ${
                          sample.expectedFreshness === 'Fresh' ? 'text-[#15803D]' : 'text-[#B91C1C]'
                        }`}
                      >
                        Ref: {sample.expectedFreshness}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step-by-step Course Progression Card */}
          <div className="bg-white border border-[#E2E8F0] rounded-lg p-4">
            <h2 className="text-sm font-semibold text-[#0F172A] mb-2">Course Curriculum Stages</h2>
            <ol className="space-y-1.5 text-xs">
              {[
                { num: 1, label: 'Requirements & EfficientNet-B0', tab: 'architecture' as NavTab },
                { num: 2, label: 'Preprocessing & Augmentation Lab', tab: 'preprocessing' as NavTab },
                { num: 3, label: 'Two-Stage Training & Metrics', tab: 'training' as NavTab },
                { num: 4, label: 'Explainable AI & Web Inspector', tab: 'inspector' as NavTab },
                { num: 5, label: 'End-to-End System Validation', tab: 'validation' as NavTab },
              ].map((step) => (
                <li key={step.num}>
                  <button
                    type="button"
                    onClick={() => onNavigateTab(step.tab)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-left transition-colors cursor-pointer ${
                      step.tab === 'inspector'
                        ? 'bg-[#F0FDFA] text-[#0F766E] font-medium'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                    }`}
                  >
                    <span className="truncate">
                      <span className="font-mono tabular-nums mr-2">{step.num}.</span>
                      {step.label}
                    </span>
                    <span className="text-[11px] text-[#94A3B8] shrink-0">
                      {step.tab === 'inspector' ? 'Active' : 'Open'}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Right Inspection Stage & Results */}
        <section className="lg:col-span-8 space-y-5">
          {/* Grad-CAM Canvas Viewport */}
          <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
            {/* Viewport Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC]">
              <div className="flex items-center gap-1 p-0.5 bg-[#E2E8F0] rounded-md">
                {(
                  [
                    { id: 'overlay', label: 'Grad-CAM Overlay' },
                    { id: 'side-by-side', label: 'Side by Side' },
                    { id: 'original', label: 'Original' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setViewMode(mode.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      viewMode === mode.id
                        ? 'bg-white text-[#0F172A]'
                        : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Heatmap colormap"
                  value={colormap}
                  onChange={(e) => setColormap(e.target.value as GradCamColormap)}
                  className="px-2.5 py-1 text-xs font-medium text-[#0F172A] bg-white border border-[#CBD5E1] rounded-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                >
                  <option value="jet">Colormap: Jet</option>
                  <option value="turbo">Colormap: Turbo</option>
                  <option value="inferno">Colormap: Inferno</option>
                  <option value="viridis">Colormap: Viridis</option>
                </select>
                <button
                  type="button"
                  onClick={() => setShowLabels((prev) => !prev)}
                  className={`px-2.5 py-1 text-xs font-medium border rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    showLabels
                      ? 'bg-[#0F172A] text-white border-[#0F172A]'
                      : 'bg-white text-[#334155] border-[#CBD5E1] hover:bg-[#F1F5F9]'
                  }`}
                >
                  {showLabels ? 'Labels On' : 'Labels Off'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadGradCamPng}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#334155] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F1F5F9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Save PNG
                </button>
              </div>
            </div>

            {/* Canvas Display */}
            <div className="p-4 bg-[#F1F5F9]">
              <div
                className={
                  viewMode === 'side-by-side'
                    ? 'grid grid-cols-1 md:grid-cols-2 gap-3'
                    : 'w-full'
                }
              >
                {viewMode === 'side-by-side' && (
                  <div className="relative bg-white border border-[#E2E8F0] rounded overflow-hidden aspect-[4/3]">
                    <img
                      src={selectedImageUrl}
                      alt={selectedFileName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain bg-[#E2E8F0]"
                    />
                    <span className="absolute top-2 left-2 px-2 py-0.5 text-[11px] font-mono bg-[#0F172A]/80 text-white rounded">
                      Original Input
                    </span>
                  </div>
                )}

                <div className="relative bg-[#E2E8F0] border border-[#E2E8F0] rounded overflow-hidden aspect-[4/3]">
                  <canvas
                    ref={canvasRef}
                    width={960}
                    height={720}
                    onMouseMove={handleCanvasMouseMove}
                    onMouseLeave={() => setProbe(null)}
                    className={`w-full h-full block ${activeResult?.isProduce ? 'cursor-crosshair' : ''}`}
                  />

                  {loading && (
                    <div className="absolute inset-0 bg-[#0F172A]/55 flex flex-col items-center justify-center text-white">
                      <Loader2 className="w-7 h-7 animate-spin mb-2" />
                      <span className="text-sm font-medium">Analyzing specimen & localizing attention map...</span>
                    </div>
                  )}

                  {probe && viewMode !== 'original' && activeResult?.isProduce && (
                    <div className="absolute bottom-2 left-2 px-2.5 py-1 text-[11px] font-mono tabular-nums bg-[#0F172A]/85 text-[#F8FAFC] rounded pointer-events-none">
                      x: {probe.x.toFixed(2)} · y: {probe.y.toFixed(2)} · activation: {probe.activation.toFixed(2)}
                    </div>
                  )}

                  {!activeResult && !loading && (
                    <div className="absolute bottom-2 right-2 px-2.5 py-1 text-[11px] font-mono bg-[#0F172A]/80 text-[#F8FAFC] rounded pointer-events-none">
                      Preview — click &ldquo;Analyze Current Image&rdquo; to classify
                    </div>
                  )}
                </div>
              </div>

              {/* Opacity / Threshold Controls + Colormap Legend */}
              <div className="mt-3 pt-3 border-t border-[#E2E8F0] grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                <label className="block">
                  <div className="flex justify-between text-xs text-[#334155] mb-1">
                    <span>Heatmap Opacity</span>
                    <span className="font-mono tabular-nums">{Math.round(opacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={opacity}
                    onChange={(e) => setOpacity(Number(e.target.value))}
                    className="w-full accent-[#0F766E] cursor-pointer"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between text-xs text-[#334155] mb-1">
                    <span>Activation Threshold</span>
                    <span className="font-mono tabular-nums">{threshold.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.7}
                    step={0.02}
                    value={threshold}
                    onChange={(e) => setThreshold(Number(e.target.value))}
                    className="w-full accent-[#0F766E] cursor-pointer"
                  />
                </label>

                <div>
                  <div className="flex justify-between text-[11px] font-mono text-[#475569] mb-1">
                    <span>0.00 Low</span>
                    <span>Grad-CAM Intensity</span>
                    <span>1.00 Peak</span>
                  </div>
                  <div
                    className="h-2.5 w-full rounded-sm border border-[#CBD5E1]"
                    style={{ background: getColormapCssGradient(colormap) }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Classification Verdict & Explainability Panel */}
          {!activeResult ? (
            <div className="bg-white border border-[#E2E8F0] rounded-lg p-8 text-center">
              <ImageIcon className="w-8 h-8 text-[#94A3B8] mx-auto mb-2.5" />
              <h3 className="text-base font-semibold text-[#0F172A]">Ready for Freshness Inspection</h3>
              <p className="text-sm text-[#64748B] max-w-md mx-auto mt-1">
                Click any Studio Test Sample on the left, drop your own produce image, or select <span className="font-medium text-[#0F172A]">Analyze Current Image</span> to run live classification and generate the Grad-CAM overlay.
              </p>
            </div>
          ) : !activeResult.isProduce ? (
            <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-5 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-[#92400E]">Invalid Input Detected — Not a Fruit or Vegetable</h3>
                <p className="text-sm text-[#78350F] mt-1">
                  {activeResult.rejectionReason || 'The uploaded image does not appear to depict produce supported by FreshVision AI.'}
                </p>
                <p className="text-xs text-[#92400E] mt-2 font-mono">
                  Inspection ID: {activeResult.id} · File: {activeResult.fileName} · Verified guard active
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Verdict Header & Export Actions */}
              <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#64748B] font-mono tabular-nums mb-1">
                      <span>{activeResult.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeResult.processingTimeMs} ms</span>
                      <span aria-hidden="true">·</span>
                      <span>{new Date(activeResult.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="text-2xl font-bold text-[#0F172A]">
                        {activeResult.predictedClass}
                      </h2>
                      <span
                        className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                          isFresh ? 'text-[#15803D]' : 'text-[#B91C1C]'
                        }`}
                      >
                        {isFresh ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <XCircle className="w-4 h-4" />
                        )}
                        {activeResult.freshness}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleDownloadPdf}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Download PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadCsvReport([activeResult])}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0F172A] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F1F5F9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      Download CSV
                    </button>
                  </div>
                </div>

                {/* Key Numeric Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-b border-[#E2E8F0]">
                  <div>
                    <div className="text-xs text-[#64748B]">Confidence Score</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-0.5">
                      {activeResult.confidence.toFixed(1)}
                      <span className="text-xs font-normal text-[#64748B] ml-1">%</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#64748B]">Quality Index</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-0.5">
                      {activeResult.qualityScore}
                      <span className="text-xs font-normal text-[#64748B] ml-1">/100</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#64748B]">Shelf Life Estimate</div>
                    <div className="text-sm font-semibold text-[#0F172A] mt-1.5 leading-snug">
                      {activeResult.shelfLifeEstimate}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#64748B]">Recommended Action</div>
                    <div className="text-sm font-semibold text-[#0F172A] mt-1.5 leading-snug">
                      {activeResult.recommendedAction}
                    </div>
                  </div>
                </div>

                {/* Fresh vs Rotten Binary Split Bar */}
                <div className="pt-4">
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums mb-1.5">
                    <span className="text-[#15803D] font-medium">
                      Fresh {activeResult.freshProbability.toFixed(1)}%
                    </span>
                    <span className="text-[#64748B]">Binary Freshness Probability Split</span>
                    <span className="text-[#B91C1C] font-medium">
                      Rotten {activeResult.rottenProbability.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-3 w-full rounded-sm overflow-hidden flex bg-[#E2E8F0]">
                    <div
                      className="h-full bg-[#15803D] transition-all duration-300"
                      style={{ width: `${activeResult.freshProbability}%` }}
                    />
                    <div
                      className="h-full bg-[#B91C1C] transition-all duration-300"
                      style={{ width: `${activeResult.rottenProbability}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Explanation + Top-5 Class Probabilities */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-[#0F172A]">
                    Explainable AI Rationale
                  </h3>
                  <p className="text-sm text-[#334155] leading-relaxed">
                    {activeResult.explanation}
                  </p>
                  {activeResult.visualIndicators.length > 0 && (
                    <div className="pt-2 border-t border-[#E2E8F0]">
                      <div className="text-xs font-medium text-[#64748B] mb-2">
                        Observed Visual Indicators
                      </div>
                      <ul className="space-y-1.5 text-xs text-[#334155]">
                        {activeResult.visualIndicators.map((cue, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="font-mono text-[#0F766E] tabular-nums shrink-0">
                              {idx + 1}.
                            </span>
                            <span>{cue}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 flex flex-col">
                  <h3 className="text-sm font-semibold text-[#0F172A] mb-3">
                    Top-5 Class Probability Distribution
                  </h3>
                  <div className="h-52 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={activeResult.topCandidates}
                        layout="vertical"
                        margin={{ top: 4, right: 20, bottom: 4, left: 4 }}
                      >
                        <XAxis
                          type="number"
                          domain={[0, 100]}
                          tick={{ fontSize: 11, fill: '#64748B' }}
                          tickFormatter={(v) => `${v}%`}
                        />
                        <YAxis
                          type="category"
                          dataKey="className"
                          width={118}
                          tick={{ fontSize: 11, fill: '#0F172A' }}
                        />
                        <Tooltip
                          formatter={(val: unknown) => [`${Number(val).toFixed(1)}%`, 'Probability']}
                          contentStyle={{
                            fontSize: 12,
                            borderColor: '#CBD5E1',
                            borderRadius: 6,
                          }}
                        />
                        <Bar dataKey="probability" radius={[0, 3, 3, 0]}>
                          {activeResult.topCandidates.map((entry, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={entry.freshness === 'Fresh' ? '#15803D' : '#B91C1C'}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <p className="text-[11px] text-[#64748B] mt-auto pt-2">
                    Hover over the Grad-CAM canvas above to probe localized spatial activation intensity from 0.00 to 1.00.
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Optional Expandable Flask & Grad-CAM Python Reference */}
      {showPythonRef && (
        <div className="space-y-4 pt-2 border-t border-[#E2E8F0]">
          <div>
            <h2 className="text-lg font-semibold text-[#0F172A]">
              Module 4 Python Reference: Grad-CAM & Flask Web App
            </h2>
            <p className="text-sm text-[#475569]">
              Download or copy the corresponding TensorFlow Grad-CAM extractor and Flask REST API matching the live inspector above.
            </p>
          </div>
          {module4Artifacts.map((art) => (
            <CodeArtifactCard key={art.fileName} artifact={art} />
          ))}
        </div>
      )}
    </div>
  );
}
