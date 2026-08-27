import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { LandingFeatures } from './components/LandingFeatures';
import { ImageUploader } from './components/ImageUploader';
import { ImageAnalyzer } from './components/ImageAnalyzer';
import { RecommendationSection } from './components/RecommendationSection';
import { EnhancementDashboard } from './components/EnhancementDashboard';
import { BeforeAfterSlider } from './components/BeforeAfterSlider';
import { ProcessingProgress } from './components/ProcessingProgress';
import { Gallery } from './components/Gallery';
import { SamplePickerModal } from './components/SamplePickerModal';
import { Footer } from './components/Footer';

import { PhotoAnalysis, EnhancementOptions, ProcessedImage } from './types';
import { ENHANCEMENT_PRESETS } from './data/presets';
import { SAMPLE_PHOTOS } from './data/samples';
import { analyzePhoto, enhancePhoto } from './services/api';
import {
  Sparkles,
  Download,
  RotateCcw,
  Check,
  ChevronDown,
  Layers,
  ArrowUp,
  Image as ImageIcon,
  Share2,
  CheckCircle2,
  FileCheck,
  Zap,
} from 'lucide-react';

interface ActiveImageData {
  dataUrl: string;
  name: string;
  size: number;
  dimensions: { width: number; height: number };
}

export function App() {
  // Image and analysis state
  const [activeImage, setActiveImage] = useState<ActiveImageData | null>(null);
  const [analysis, setAnalysis] = useState<PhotoAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Enhancement execution state (multi-feature stacking)
  const [selectedPresetIds, setSelectedPresetIds] = useState<string[]>([
    'full-picture-clarity',
    'sharpen-deblur',
  ]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);
  const [progressMessage, setProgressMessage] = useState('');
  const [enhancedResult, setEnhancedResult] = useState<{
    enhancedUrl: string;
    usedPrompt: string;
    durationMs: number;
  } | null>(null);

  // Default enhancement parameter options
  const [tuningOptions, setTuningOptions] = useState<EnhancementOptions>({
    presetId: 'full-picture-clarity',
    presetIds: ['full-picture-clarity', 'sharpen-deblur'],
    fullPictureClarity: true,
    fullPictureSharpening: 75,
    intensity: 75,
    identityPreservation: 98,
    denoiseStrength: 60,
    sharpness: 75,
    lightingCorrection: 50,
    customPrompt: '',
    frameCaption: '',
  });

  // History & creations storage
  const [creations, setCreations] = useState<ProcessedImage[]>([]);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [isSamplePickerOpen, setIsSamplePickerOpen] = useState(false);

  // Download options state
  const [downloadFormat, setDownloadFormat] = useState<'png' | 'jpeg' | 'webp'>('png');
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  const studioWorkspaceRef = useRef<HTMLDivElement>(null);

  // Load creations from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('photorevive_creations');
      if (saved) {
        setCreations(JSON.parse(saved));
      }
    } catch (e) {
      console.warn('Failed to load saved creations:', e);
    }
  }, []);

  // Save creations to localStorage
  const saveCreation = useCallback(
    (newCreation: ProcessedImage) => {
      setCreations((prev) => {
        // Keep max 25 recent items to avoid quota issues
        const updated = [newCreation, ...prev.filter((c) => c.id !== newCreation.id)].slice(0, 25);
        try {
          localStorage.setItem('photorevive_creations', JSON.stringify(updated));
        } catch (e) {
          console.warn('Failed to persist creation:', e);
        }
        return updated;
      });
    },
    []
  );

  // Scroll helper
  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Perform full enhancement execution pipeline
  const runEnhancement = useCallback(
    async (
      imageDataUrl: string,
      presetIdsToRun: string[],
      currentOptions: EnhancementOptions,
      currentAnalysis?: PhotoAnalysis | null,
      fileName?: string,
      dimensions?: { width: number; height: number }
    ) => {
      setIsProcessing(true);
      setProgressPercent(5);
      setProgressMessage('Initializing neural processing engine...');

      const effectivePresetIds =
        presetIdsToRun && presetIdsToRun.length > 0 ? presetIdsToRun : ['full-picture-clarity'];

      try {
        const result = await enhancePhoto(
          imageDataUrl,
          { ...currentOptions, presetIds: effectivePresetIds, presetId: effectivePresetIds[0] },
          currentAnalysis,
          (pct, msg) => {
            setProgressPercent(pct);
            setProgressMessage(msg);
          }
        );

        setEnhancedResult(result);

        // Save to creations
        const creationItem: ProcessedImage = {
          id: `creation-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          originalUrl: imageDataUrl,
          enhancedUrl: result.enhancedUrl,
          presetId: effectivePresetIds[0],
          presetIds: effectivePresetIds,
          timestamp: Date.now(),
          options: {
            ...currentOptions,
            presetIds: effectivePresetIds,
            presetId: effectivePresetIds[0],
          },
          dimensions: dimensions || { width: 1200, height: 1200 },
          durationMs: result.durationMs,
        };
        saveCreation(creationItem);

        // Smooth scroll to comparison slider view
        setTimeout(() => {
          studioWorkspaceRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 150);
      } catch (err) {
        console.error('Enhancement error:', err);
      } finally {
        setIsProcessing(false);
      }
    },
    [saveCreation]
  );

  // Handle image upload / selection
  const handleImageSelected = useCallback(
    async (imageData: {
      dataUrl: string;
      file?: File;
      name: string;
      size: number;
      dimensions: { width: number; height: number };
    }) => {
      setActiveImage(imageData);
      setEnhancedResult(null);
      setIsAnalyzing(true);

      // Scroll down to studio
      setTimeout(() => {
        studioWorkspaceRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);

      // Step 1: Run AI analysis
      const analysisResult = await analyzePhoto(imageData.dataUrl, {
        name: imageData.name,
        size: imageData.size,
      });

      setAnalysis(analysisResult);
      setIsAnalyzing(false);

      // Step 2: Combine full-picture clarity with top recommended features
      const recommendedList = analysisResult.recommendedPresetIds || [];
      const defaultStack = Array.from(
        new Set([
          'full-picture-clarity',
          ...(recommendedList.length > 0 ? recommendedList.slice(0, 2) : ['sharpen-deblur']),
        ])
      );

      setSelectedPresetIds(defaultStack);
      const updatedOptions: EnhancementOptions = {
        ...tuningOptions,
        presetId: defaultStack[0],
        presetIds: defaultStack,
        fullPictureClarity: true,
        fullPictureSharpening: 85,
      };
      setTuningOptions(updatedOptions);

      // Step 3: Run automatic multi-feature enhancement
      await runEnhancement(
        imageData.dataUrl,
        defaultStack,
        updatedOptions,
        analysisResult,
        imageData.name,
        imageData.dimensions
      );
    },
    [runEnhancement, tuningOptions]
  );

  // Toggle or add/remove a feature from the active multi-feature stack
  const handleTogglePreset = useCallback(
    (presetId: string) => {
      let newPresetIds: string[];
      if (selectedPresetIds.includes(presetId)) {
        // If clicking an active preset and multiple are selected, remove it
        if (selectedPresetIds.length > 1) {
          newPresetIds = selectedPresetIds.filter((id) => id !== presetId);
        } else {
          // If it's the only one, keep full-picture-clarity
          newPresetIds = ['full-picture-clarity'];
        }
      } else {
        // Add new feature to the active stack
        newPresetIds = [...selectedPresetIds, presetId];
      }

      setSelectedPresetIds(newPresetIds);
      const updatedOptions: EnhancementOptions = {
        ...tuningOptions,
        presetId: newPresetIds[0],
        presetIds: newPresetIds,
      };
      setTuningOptions(updatedOptions);

      if (activeImage) {
        runEnhancement(
          activeImage.dataUrl,
          newPresetIds,
          updatedOptions,
          analysis,
          activeImage.name,
          activeImage.dimensions
        );
      } else {
        scrollToSection('upload-zone');
      }
    },
    [activeImage, analysis, runEnhancement, selectedPresetIds, tuningOptions]
  );

  // Apply all recommended features at once
  const handleApplyAllRecommended = useCallback(
    (recommendedIds: string[]) => {
      const combined = Array.from(new Set(['full-picture-clarity', ...recommendedIds]));
      setSelectedPresetIds(combined);
      const updatedOptions: EnhancementOptions = {
        ...tuningOptions,
        presetId: combined[0],
        presetIds: combined,
      };
      setTuningOptions(updatedOptions);

      if (activeImage) {
        runEnhancement(
          activeImage.dataUrl,
          combined,
          updatedOptions,
          analysis,
          activeImage.name,
          activeImage.dimensions
        );
      }
    },
    [activeImage, analysis, runEnhancement, tuningOptions]
  );

  // Reset to default single clarity preset
  const handleClearAllPresets = useCallback(() => {
    const defaultIds = ['full-picture-clarity'];
    setSelectedPresetIds(defaultIds);
    const updatedOptions = {
      ...tuningOptions,
      presetId: 'full-picture-clarity',
      presetIds: defaultIds,
    };
    setTuningOptions(updatedOptions);

    if (activeImage) {
      runEnhancement(
        activeImage.dataUrl,
        defaultIds,
        updatedOptions,
        analysis,
        activeImage.name,
        activeImage.dimensions
      );
    }
  }, [activeImage, analysis, runEnhancement, tuningOptions]);

  // Handle loading curated sample photo
  const handleTrySample = useCallback(
    async (sampleId: string) => {
      const sample = SAMPLE_PHOTOS.find((s) => s.id === sampleId) || SAMPLE_PHOTOS[0];

      const sampleData: ActiveImageData = {
        dataUrl: sample.originalUrl,
        name: `${sample.title}.jpg`,
        size: 1024 * 1024 * 2.4,
        dimensions: { width: 1200, height: 1200 },
      };

      setActiveImage(sampleData);
      setAnalysis(sample.analysis);

      const sampleStack = Array.from(
        new Set(['full-picture-clarity', sample.recommendedPreset])
      );
      setSelectedPresetIds(sampleStack);

      const targetOptions: EnhancementOptions = {
        ...tuningOptions,
        presetId: sampleStack[0],
        presetIds: sampleStack,
        fullPictureClarity: true,
        fullPictureSharpening: 85,
      };
      setTuningOptions(targetOptions);

      // Scroll to studio
      setTimeout(() => {
        studioWorkspaceRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);

      // Run enhancement
      await runEnhancement(
        sample.originalUrl,
        sampleStack,
        targetOptions,
        sample.analysis,
        sampleData.name,
        sampleData.dimensions
      );
    },
    [runEnhancement, tuningOptions]
  );

  // Handle creation selection from Gallery
  const handleSelectCreation = useCallback((creation: ProcessedImage) => {
    setActiveImage({
      dataUrl: creation.originalUrl,
      name: `Photo_${new Date(creation.timestamp).toLocaleDateString().replace(/\//g, '-')}`,
      size: 1024 * 1024 * 2,
      dimensions: creation.dimensions || { width: 1200, height: 1200 },
    });
    const ids =
      creation.presetIds && creation.presetIds.length > 0
        ? creation.presetIds
        : [creation.presetId];
    setSelectedPresetIds(ids);
    setTuningOptions(creation.options);
    setEnhancedResult({
      enhancedUrl: creation.enhancedUrl,
      usedPrompt: '',
      durationMs: creation.durationMs,
    });

    setTimeout(() => {
      studioWorkspaceRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  }, []);

  // Handle image download in requested format (PNG, JPG, WEBP)
  const handleDownload = useCallback(
    (format: 'png' | 'jpeg' | 'webp' = downloadFormat) => {
      if (!enhancedResult?.enhancedUrl) return;

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(img, 0, 0);

        const mime =
          format === 'jpeg' ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png';
        const finalUrl = canvas.toDataURL(mime, 0.96);

        const link = document.createElement('a');
        link.href = finalUrl;
        const baseName = activeImage?.name ? activeImage.name.replace(/\.[^/.]+$/, '') : 'photo';
        const suffix = selectedPresetIds.slice(0, 3).join('_');
        link.download = `${baseName}_photorevive_${suffix}.${format === 'jpeg' ? 'jpg' : format}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setShowDownloadMenu(false);
      };
      img.src = enhancedResult.enhancedUrl;
    },
    [activeImage, downloadFormat, enhancedResult, selectedPresetIds]
  );

  // Copy shareable link / status
  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  const activePresetsList = selectedPresetIds
    .map((id) => ENHANCEMENT_PRESETS.find((p) => p.id === id))
    .filter((p): p is (typeof ENHANCEMENT_PRESETS)[0] => Boolean(p));

  const activePresetNamesDisplay =
    activePresetsList.map((p) => p.name).join(' + ') || 'Full Picture Clarity';

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#E0E0E0] font-sans transition-colors selection:bg-indigo-500 selection:text-white">
      {/* 1. Global Header Navigation */}
      <Header
        onOpenGallery={() => setIsGalleryOpen(true)}
        onOpenSamplePicker={() => setIsSamplePickerOpen(true)}
        onScrollToSection={scrollToSection}
        creationsCount={creations.length}
        hasActiveImage={Boolean(activeImage)}
        onNewUpload={() => {
          setActiveImage(null);
          setEnhancedResult(null);
          setAnalysis(null);
          scrollToSection('upload-zone');
        }}
      />

      {/* 2. Hero Section (Only prominent when no image loaded) */}
      {!activeImage && (
        <Hero
          onUploadClick={() => scrollToSection('upload-zone')}
          onTryExampleClick={() => setIsSamplePickerOpen(true)}
        />
      )}

      {/* 3. Main Workspace / Studio Zone */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
        {/* Upload Interface (Visible when no active image OR as collapsible banner) */}
        {!activeImage ? (
          <ImageUploader
            onImageSelected={handleImageSelected}
            onTrySample={handleTrySample}
            isLoading={isAnalyzing || isProcessing}
          />
        ) : (
          /* Active Image Workspace */
          <div ref={studioWorkspaceRef} className="space-y-8">
            {/* Active Image Top Summary Bar */}
            <div className="p-4 rounded-2xl bg-[#0F0F11] border border-[#222226] shadow-xs flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src={activeImage.dataUrl}
                  alt="Current Thumbnail"
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-xl object-cover border border-[#222226] shrink-0"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm sm:text-base font-bold text-white truncate max-w-xs sm:max-w-md">
                      {activeImage.name}
                    </h2>
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-mono bg-[#16161A] text-gray-400 border border-[#222226]">
                      {activeImage.dimensions.width} × {activeImage.dimensions.height}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 font-mono flex flex-wrap items-center gap-1.5">
                    <span>Active Features:</span>
                    <strong className="text-indigo-400 font-semibold">{activePresetNamesDisplay}</strong> •{' '}
                    <span>{(activeImage.size / (1024 * 1024)).toFixed(2)} MB</span>
                  </p>
                </div>
              </div>

              {/* Workspace Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setActiveImage(null);
                    setEnhancedResult(null);
                    setAnalysis(null);
                    scrollToSection('upload-zone');
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider text-gray-300 bg-[#16161A] border border-[#222226] hover:text-white hover:border-indigo-500/40 flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>New Photo</span>
                </button>
              </div>
            </div>

            {/* Processing Progress Indicator */}
            {isProcessing && (
              <ProcessingProgress
                percent={progressPercent}
                message={progressMessage}
                presetName={activePresetNamesDisplay}
              />
            )}

            {/* Interactive Before & After Comparison Slider */}
            {enhancedResult && !isProcessing && (
              <div className="space-y-6">
                <BeforeAfterSlider
                  beforeUrl={activeImage.dataUrl}
                  afterUrl={enhancedResult.enhancedUrl}
                  beforeLabel="Original (Uploaded)"
                  afterLabel={`${activePresetNamesDisplay} • 4K`}
                  presetName={activePresetNamesDisplay}
                  onDownload={() => setShowDownloadMenu(true)}
                  onProcessAgain={() =>
                    runEnhancement(
                      activeImage.dataUrl,
                      selectedPresetIds,
                      tuningOptions,
                      analysis,
                      activeImage.name,
                      activeImage.dimensions
                    )
                  }
                  onTryAnotherStyle={() => scrollToSection('presets-dashboard')}
                  onReset={() => setTuningOptions((opt) => ({ ...opt, intensity: 85 }))}
                  isProcessing={isProcessing}
                />

                {/* Download and Share Action Strip */}
                <div className="p-4 rounded-2xl bg-[#0F0F11] border border-[#222226] shadow-xs flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-white uppercase tracking-wider">
                        Restoration Ready
                      </span>
                      <p className="text-[11px] font-mono text-gray-400">
                        Processed in {Math.round(enhancedResult.durationMs / 100) / 10}s • 100% Identity Preserved • Edge-to-Edge Clarity
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 relative">
                    {/* Format selector */}
                    <div className="flex items-center rounded-xl bg-[#16161A] p-1 border border-[#222226] text-xs font-semibold">
                      {(['png', 'jpeg', 'webp'] as const).map((fmt) => (
                        <button
                          key={fmt}
                          onClick={() => setDownloadFormat(fmt)}
                          className={`px-2.5 py-1 rounded-lg uppercase text-[10px] font-mono font-bold cursor-pointer transition-colors ${
                            downloadFormat === fmt
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'text-gray-400 hover:text-white'
                          }`}
                        >
                          {fmt === 'jpeg' ? 'JPG' : fmt}
                        </button>
                      ))}
                    </div>

                    {/* Download Button */}
                    <button
                      id="studio-download-btn"
                      onClick={() => handleDownload()}
                      className="px-5 py-2.5 rounded-xl font-bold font-mono text-xs uppercase tracking-wider text-white bg-indigo-600 hover:bg-indigo-500 shadow-md shadow-indigo-600/30 flex items-center gap-2 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download {downloadFormat.toUpperCase()}</span>
                    </button>

                    {/* Share Link */}
                    <button
                      onClick={handleShare}
                      className="p-2.5 rounded-xl bg-[#16161A] hover:bg-[#1C1C22] text-gray-400 hover:text-white border border-[#222226] cursor-pointer"
                      title="Share app"
                    >
                      {copySuccess ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* AI Photo Diagnostics Analysis Card */}
            {analysis && (
              <ImageAnalyzer
                analysis={analysis}
                onApplyRecommendedPreset={handleTogglePreset}
              />
            )}

            {/* AI Tailored Recommendations Section */}
            {analysis && (
              <RecommendationSection
                recommendedPresetIds={analysis.recommendedPresetIds || []}
                onTogglePreset={handleTogglePreset}
                activePresetIds={selectedPresetIds}
                onApplyAllRecommended={handleApplyAllRecommended}
                isProcessing={isProcessing}
              />
            )}
          </div>
        )}

        {/* 4. Complete Enhancement Modes & Creative Styles Dashboard */}
        <section id="presets-dashboard" className="pt-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
                <span>Enhancement & Creative Suite</span>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  30+ Presets • Multi-Select
                </span>
              </h3>
              <p className="text-xs sm:text-sm text-gray-400">
                Stack multiple features simultaneously — combine full-picture clarity with portraits, lighting, or artistic styles
              </p>
            </div>
          </div>

          <EnhancementDashboard
            selectedPresetIds={selectedPresetIds}
            onTogglePreset={handleTogglePreset}
            onClearAllPresets={handleClearAllPresets}
            isProcessing={isProcessing}
          />
        </section>

        {/* 5. Landing Showcase, Features, FAQ, and Privacy Guarantee (Always accessible) */}
        <LandingFeatures
          onSelectPresetAndUpload={(presetId) => {
            handleTogglePreset(presetId);
            scrollToSection('upload-zone');
          }}
          onTryExample={handleTrySample}
        />
      </main>

      {/* 6. Sample Picker Modal */}
      <SamplePickerModal
        isOpen={isSamplePickerOpen}
        onClose={() => setIsSamplePickerOpen(false)}
        onSelectSample={handleTrySample}
      />

      {/* 7. My Creations History Modal */}
      <Gallery
        isOpen={isGalleryOpen}
        onClose={() => setIsGalleryOpen(false)}
        creations={creations}
        onSelectCreation={handleSelectCreation}
        onDeleteCreation={(id) => {
          setCreations((prev) => {
            const updated = prev.filter((c) => c.id !== id);
            localStorage.setItem('photorevive_creations', JSON.stringify(updated));
            return updated;
          });
        }}
        onClearAll={() => {
          setCreations([]);
          localStorage.removeItem('photorevive_creations');
        }}
      />

      {/* 9. Global Footer */}
      <Footer onScrollToSection={scrollToSection} />
    </div>
  );
}

export default App;
