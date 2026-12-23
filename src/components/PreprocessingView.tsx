import { useEffect, useRef, useState } from 'react';
import { RefreshCw, RotateCcw, Shuffle } from 'lucide-react';
import { CURRICULUM_MODULES, PYTHON_ARTIFACTS } from '../data/curriculum';
import { SAMPLE_PRODUCE_ITEMS } from '../data/samples';
import { CodeArtifactCard } from './CodeArtifactCard';

export function PreprocessingView() {
  const mod = CURRICULUM_MODULES[1];
  const artifacts = PYTHON_ARTIFACTS.filter((a) => a.moduleNumber === 2);

  const [sampleId, setSampleId] = useState(SAMPLE_PRODUCE_ITEMS[0].id);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [rotation, setRotation] = useState(0); // degrees
  const [zoom, setZoom] = useState(1.0); // 1.0 to 1.4
  const [brightness, setBrightness] = useState(100); // %
  const [contrast, setContrast] = useState(100); // %
  const [showGrid, setShowGrid] = useState(true);
  const [stats, setStats] = useState({
    meanR: 0,
    meanG: 0,
    meanB: 0,
    normMeanR: 0,
    normMeanG: 0,
    normMeanB: 0,
  });

  const augCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeSample = SAMPLE_PRODUCE_ITEMS.find((s) => s.id === sampleId) ?? SAMPLE_PRODUCE_ITEMS[0];

  useEffect(() => {
    const canvas = augCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const size = 224;
      canvas.width = size;
      canvas.height = size;
      ctx.save();
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(0, 0, size, size);

      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
      ctx.translate(size / 2, size / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(flipH ? -zoom : zoom, flipV ? -zoom : zoom);

      // Center-crop square draw matching EfficientNet 224x224 resize
      const minDim = Math.min(img.naturalWidth, img.naturalHeight);
      const sx = (img.naturalWidth - minDim) / 2;
      const sy = (img.naturalHeight - minDim) / 2;
      ctx.drawImage(img, sx, sy, minDim, minDim, -size / 2, -size / 2, size, size);
      ctx.restore();

      // Compute RGB and normalized tensor channel means
      try {
        const pixels = ctx.getImageData(0, 0, size, size).data;
        let sr = 0;
        let sg = 0;
        let sb = 0;
        const count = size * size;
        for (let i = 0; i < pixels.length; i += 4) {
          sr += pixels[i];
          sg += pixels[i + 1];
          sb += pixels[i + 2];
        }
        const meanR = sr / count;
        const meanG = sg / count;
        const meanB = sb / count;
        setStats({
          meanR,
          meanG,
          meanB,
          normMeanR: meanR / 127.5 - 1,
          normMeanG: meanG / 127.5 - 1,
          normMeanB: meanB / 127.5 - 1,
        });
      } catch {
        // Ignore taint if cross-origin
      }

      if (showGrid) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 1;
        const step = size / 7; // 7x7 matches EfficientNet top_conv spatial grid
        for (let i = 1; i < 7; i++) {
          const p = Math.round(i * step) + 0.5;
          ctx.beginPath();
          ctx.moveTo(p, 0);
          ctx.lineTo(p, size);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, p);
          ctx.lineTo(size, p);
          ctx.stroke();
        }
        ctx.restore();
      }
    };
    img.src = activeSample.imageUrl;
  }, [activeSample.imageUrl, flipH, flipV, rotation, zoom, brightness, contrast, showGrid]);

  const randomizeAugmentation = () => {
    setFlipH(Math.random() > 0.5);
    setFlipV(Math.random() > 0.65);
    setRotation(Math.round((Math.random() - 0.5) * 60));
    setZoom(Number((1 + Math.random() * 0.3).toFixed(2)));
    setBrightness(Math.round(80 + Math.random() * 40));
    setContrast(Math.round(85 + Math.random() * 35));
  };

  const resetAugmentation = () => {
    setFlipH(false);
    setFlipV(false);
    setRotation(0);
    setZoom(1);
    setBrightness(100);
    setContrast(100);
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E2E8F0] pb-5">
        <div className="text-xs font-medium text-[#0F766E] mb-1">
          Module 2 · {mod.skills.join(' · ')}
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] text-balance">
          {mod.title}
        </h1>
        <p className="text-sm text-[#475569] mt-1.5 max-w-3xl leading-relaxed">
          {mod.summary}
        </p>
      </div>

      {/* Interactive Augmentation Sandbox */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0F172A]">Augmentation Controls</h2>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={randomizeAugmentation}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-[#0F766E] rounded hover:bg-[#115E59] transition-colors cursor-pointer"
              >
                <Shuffle className="w-3 h-3" />
                Randomize
              </button>
              <button
                type="button"
                onClick={resetAugmentation}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#334155] bg-[#F1F5F9] rounded hover:bg-[#E2E8F0] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-[#334155] block mb-1">Sample Specimen</span>
            <select
              value={sampleId}
              onChange={(e) => setSampleId(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            >
              {SAMPLE_PRODUCE_ITEMS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label} ({s.expectedFreshness})
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-center gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
              <input
                type="checkbox"
                checked={flipH}
                onChange={(e) => setFlipH(e.target.checked)}
                className="accent-[#0F766E]"
              />
              Horizontal Flip
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
              <input
                type="checkbox"
                checked={flipV}
                onChange={(e) => setFlipV(e.target.checked)}
                className="accent-[#0F766E]"
              />
              Vertical Flip
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
              <input
                type="checkbox"
                checked={showGrid}
                onChange={(e) => setShowGrid(e.target.checked)}
                className="accent-[#0F766E]"
              />
              7×7 Grid
            </label>
          </div>

          <div className="space-y-3 pt-2 border-t border-[#E2E8F0]">
            <label className="block">
              <div className="flex justify-between text-xs text-[#334155] mb-1">
                <span>RandomRotation</span>
                <span className="font-mono tabular-nums">{rotation}°</span>
              </div>
              <input
                type="range"
                min={-45}
                max={45}
                value={rotation}
                onChange={(e) => setRotation(Number(e.target.value))}
                className="w-full accent-[#0F766E] cursor-pointer"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-xs text-[#334155] mb-1">
                <span>RandomZoom</span>
                <span className="font-mono tabular-nums">{zoom.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                min={1}
                max={1.4}
                step={0.02}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-[#0F766E] cursor-pointer"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-xs text-[#334155] mb-1">
                <span>RandomBrightness</span>
                <span className="font-mono tabular-nums">{brightness}%</span>
              </div>
              <input
                type="range"
                min={70}
                max={130}
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="w-full accent-[#0F766E] cursor-pointer"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-xs text-[#334155] mb-1">
                <span>RandomContrast</span>
                <span className="font-mono tabular-nums">{contrast}%</span>
              </div>
              <input
                type="range"
                min={70}
                max={135}
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
                className="w-full accent-[#0F766E] cursor-pointer"
              />
            </label>
          </div>
        </div>

        {/* Before / After Tensor Stage */}
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="text-xs font-medium text-[#475569] mb-2">
                Raw Input Image (Original Aspect)
              </div>
              <div className="aspect-square bg-[#E2E8F0] border border-[#E2E8F0] rounded overflow-hidden">
                <img
                  src={activeSample.imageUrl}
                  alt={activeSample.label}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-[#0F766E] mb-2 flex items-center justify-between">
                <span>Augmented 224×224 Tensor</span>
                <span className="font-mono text-[11px] text-[#64748B]">float32</span>
              </div>
              <div className="aspect-square bg-[#E2E8F0] border border-[#0F766E]/40 rounded overflow-hidden">
                <canvas
                  ref={augCanvasRef}
                  className="w-full h-full block"
                  style={{ imageRendering: 'auto' }}
                />
              </div>
            </div>
          </div>

          {/* Live Normalization Telemetry */}
          <div className="pt-4 border-t border-[#E2E8F0]">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold text-[#0F172A]">
                Live Channel Normalization Readout
              </h3>
              <span className="text-[11px] font-mono text-[#64748B] flex items-center gap-1">
                <RefreshCw className="w-3 h-3" />
                Live from 224×224 canvas
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs font-mono tabular-nums">
              <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded">
                <div className="text-[#B91C1C] font-medium">Channel R</div>
                <div className="text-[#0F172A] mt-1">Raw: {stats.meanR.toFixed(1)}</div>
                <div className="text-[#64748B]">Scaled: {stats.normMeanR.toFixed(3)}</div>
              </div>
              <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded">
                <div className="text-[#15803D] font-medium">Channel G</div>
                <div className="text-[#0F172A] mt-1">Raw: {stats.meanG.toFixed(1)}</div>
                <div className="text-[#64748B]">Scaled: {stats.normMeanG.toFixed(3)}</div>
              </div>
              <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded">
                <div className="text-[#1D4ED8] font-medium">Channel B</div>
                <div className="text-[#0F172A] mt-1">Raw: {stats.meanB.toFixed(1)}</div>
                <div className="text-[#64748B]">Scaled: {stats.normMeanB.toFixed(3)}</div>
              </div>
            </div>
            <p className="text-[11px] text-[#64748B] mt-2">
              Note: EfficientNet-B0 Keras applications bundle internal rescaling when using <code className="font-mono">preprocess_input</code>. The overlaid 7×7 grid visualizes the final spatial resolution emitted by <code className="font-mono">top_conv</code> before Global Average Pooling.
            </p>
          </div>
        </div>
      </section>

      {/* Module 2 Python Code */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[#0F172A]">Module 2 Source Code</h2>
        {artifacts.map((art) => (
          <CodeArtifactCard key={art.fileName} artifact={art} />
        ))}
      </section>
    </div>
  );
}
