import { PhotoAnalysis, EnhancementOptions, EnhancementPreset } from '../types';
import { ENHANCEMENT_PRESETS } from '../data/presets';

/**
 * Builds an identity-safe, high-quality prompt for AI image restoration or stylization.
 * Supports multiple combined presets.
 */
export function buildEnhancementPrompt(
  presets: EnhancementPreset[] | EnhancementPreset,
  analysis?: PhotoAnalysis | null,
  options?: EnhancementOptions
): string {
  const presetList = Array.isArray(presets) ? presets : [presets];
  if (presetList.length === 0) {
    presetList.push(ENHANCEMENT_PRESETS[0]);
  }

  const isCreative = presetList.some((p) => p.category === 'creative');
  const isFrame = presetList.some((p) => p.category === 'frames');
  const identityPreserve = options?.identityPreservation ?? 95;
  const intensity = options?.intensity ?? 85;
  const isFullPictureClarity =
    options?.fullPictureClarity ||
    presetList.some((p) => p.id === 'full-picture-clarity' || p.id === 'sharpen-deblur' || p.id === 'hd-upscale');

  // Build combined descriptions from all selected presets
  const presetDirectives = presetList.map((p) => `• ${p.name}: ${p.defaultPrompt}`).join('\n');

  // Add contextual instructions based on detected analysis issues
  const specificFixes: string[] = [];
  if (analysis) {
    if (analysis.blurSeverity === 'severe' || analysis.blurSeverity === 'moderate') {
      specificFixes.push('aggressively deblur motion and optical softness across the entire image frame, sharpening eye catchlights, hair contours, and background objects');
    }
    if (analysis.noiseLevel === 'high' || analysis.noiseLevel === 'medium') {
      specificFixes.push('clean high-ISO digital noise, compression artifacts, and sensor grain in shadows without softening sharp boundaries');
    }
    if (analysis.lightingCondition === 'underexposed') {
      specificFixes.push('brighten dark underexposed shadows while maintaining rich contrast and natural depth');
    } else if (analysis.lightingCondition === 'overexposed') {
      specificFixes.push('recover blown-out highlight details on skin and background');
    }
    if (analysis.hasScratchesOrDust || analysis.isOldPhoto) {
      specificFixes.push('seamlessly inpaint all physical scratches, creases, scan dust, and chemical paper blemishes');
    }
    if (analysis.colorCondition === 'faded') {
      specificFixes.push('recalibrate faded color dyes back to vibrant, authentic, natural saturation and balanced white balance');
    }
  }

  let prompt = `You are a master-tier AI photograph restoration and multi-modal image enhancement system for PhotoRevive AI.
Execute a compound multi-feature enhancement combining the following active tools:
${presetDirectives}`;

  if (specificFixes.length > 0) {
    prompt += `\n\nSpecific detected flaw corrections: ${specificFixes.join(', ')}.`;
  }

  if (isFullPictureClarity) {
    prompt += `\n\nFULL-PICTURE 4K CLARITY DIRECTIVE: Clarify the ENTIRE photograph from corner to corner. Remove motion blur, lens softness, and atmospheric haze across the complete frame. Enhance edge sharpness, clothing weaves, background textures, foliage, and environmental micro-details so the full picture is razor-sharp and high-definition.`;
  }

  // Identity preservation constraints
  if (!isCreative && !isFrame) {
    prompt += `\n\nCRITICAL IDENTITY DIRECTIVE: Strictly preserve the person's exact facial structure, facial features, eyes, nose, lips, age, expression, hairstyle, skin tone, and anatomical proportions (${identityPreserve}% fidelity). Do NOT replace the face with a generic model. Avoid plastic skin smoothing.`;
  } else if (isCreative) {
    prompt += `\n\nIDENTITY & COMPOSITION DIRECTIVE: While applying the chosen artistic style with ${intensity}% intensity, maintain the recognizable facial likeness, key facial geometry, eye placement, pose, hairstyle, and core silhouette of the subject.`;
  }

  if (options?.customPrompt?.trim()) {
    prompt += `\n\nAdditional user instruction: ${options.customPrompt.trim()}`;
  }

  return prompt;
}

/**
 * Client-side high-fidelity canvas enhancement engine
 * Supports multi-feature preset stacking, full picture clarity, and instantaneous rendering.
 */
export async function processImageOnCanvas(
  imageSrc: string,
  presetIds: string[] | string,
  options?: Partial<EnhancementOptions>
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';

    img.onload = () => {
      try {
        const width = img.naturalWidth || img.width;
        const height = img.naturalHeight || img.height;

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(imageSrc);
          return;
        }

        const activePresetIds: string[] = Array.isArray(presetIds)
          ? presetIds
          : [presetIds];

        const activePresets = activePresetIds
          .map((id) => ENHANCEMENT_PRESETS.find((p) => p.id === id))
          .filter((p): p is EnhancementPreset => Boolean(p));

        const framePreset = activePresets.find((p) => Boolean(p.frameType));
        const frameType = framePreset?.frameType || options?.selectedFrame;

        // Frame rendering logic
        if (frameType) {
          renderFramedCanvas(ctx, canvas, img, width, height, frameType, options?.frameCaption);
          resolve(canvas.toDataURL('image/png', 0.95));
          return;
        }

        canvas.width = width;
        canvas.height = height;

        // Draw source image
        ctx.drawImage(img, 0, 0, width, height);
        const imageData = ctx.getImageData(0, 0, width, height);
        const data = imageData.data;

        const intensity = (options?.intensity ?? 85) / 100;
        const sharpness = (options?.sharpnessBoost ?? options?.sharpness ?? 80) / 100;
        const lighting = (options?.lightingCorrection ?? 75) / 100;
        const denoise = (options?.denoiseStrength ?? 70) / 100;
        const fullPictureClarityBoost = (options?.fullPictureSharpening ?? 85) / 100;

        // Check active feature flags in stack
        const hasDenoise = activePresetIds.includes('noise-reduction') || denoise > 0.4;
        const hasRestoration =
          activePresetIds.includes('old-photo-restoration') ||
          activePresetIds.includes('scratch-dust-removal');
        const hasFadedColor = activePresetIds.includes('faded-color-restoration');
        const hasColorize = activePresetIds.includes('photo-colorization');
        const hasBW = activePresetIds.includes('bw-restoration');
        const hasLighting =
          activePresetIds.includes('improve-lighting') ||
          activePresetIds.includes('studio-lighting');
        const hasContrast =
          activePresetIds.includes('improve-contrast');
        const hasColorCorrection =
          activePresetIds.includes('color-correction');
        const hasAutoEnhance =
          activePresetIds.includes('auto-enhance');
        const hasFullPictureClarity =
          activePresetIds.includes('full-picture-clarity') ||
          activePresetIds.includes('hd-upscale') ||
          activePresetIds.includes('sharpen-deblur') ||
          options?.fullPictureClarity;
        const hasPortraitSoft = activePresetIds.includes('clean-soft-portrait');
        const hasSkinDetail = activePresetIds.includes('skin-detail-enhancement') || activePresetIds.includes('face-enhancement');

        // Check creative presets
        const hasAnime = activePresetIds.includes('anime-style');
        const hasCartoon = activePresetIds.includes('cartoon-style');
        const hasWatercolor = activePresetIds.includes('watercolor-style');
        const hasPencil = activePresetIds.includes('pencil-sketch');
        const hasOil = activePresetIds.includes('oil-painting');
        const hasCinematic = activePresetIds.includes('cinematic-photo');
        const hasVintage = activePresetIds.includes('vintage-style');
        const hasComic = activePresetIds.includes('comic-style');

        // ================= MULTI-STAGE FILTER PIPELINE =================

        // Step 1: Physical blemish & dust cleaning
        if (hasRestoration) {
          applyRestorationClean(data, width, height, intensity);
        }

        // Step 2: Noise reduction
        if (hasDenoise && !hasPencil && !hasComic) {
          applyDenoiseFilter(data, width, height, denoise * 0.7);
        }

        // Step 3: Color Restoration & Faded Dye Correction
        if (hasFadedColor) {
          applyFadedColorRegen(data, width, height, intensity);
        } else if (hasColorize) {
          applySmartColorization(data, width, height, intensity);
        } else if (hasBW) {
          applySilverGelatinBW(data, width, height);
        }

        // Step 4: Balanced Lighting & Exposure Correction (only if explicitly requested)
        if (hasLighting) {
          applyLightingCorrection(data, width, height, lighting, 0.35);
        }

        // Step 5: Contrast & Dynamic Range Boost
        if (hasContrast && !hasBW) {
          applyContrastStretch(data, width, height, 1 + intensity * 0.12);
        }

        // Step 6: Color Correction / Vibrancy
        if (hasColorCorrection && !hasBW && !hasFadedColor && !hasColorize) {
          applyVibrantColorCorrection(data, width, height, intensity * 0.45);
        }

        // Auto-Enhance balanced single pass
        if (hasAutoEnhance && !hasLighting && !hasContrast && !hasColorCorrection) {
          applyAutoEnhance(data, width, height, intensity * 0.6, lighting * 0.5, sharpness * 0.7);
        }

        // Step 7: Creative Styles (if requested)
        if (hasAnime) applyAnimeArtisticFilter(data, width, height, intensity);
        if (hasCartoon) applyCartoonCelShading(data, width, height, intensity);
        if (hasWatercolor) applyWatercolorWash(data, width, height, intensity);
        if (hasPencil) applyPencilSketchFilter(data, width, height);
        if (hasOil) applyOilPaintingFilter(data, width, height, intensity);
        if (hasCinematic) applyCinematicTealOrange(data, width, height, intensity);
        if (hasVintage) applyKodachromeVintage(data, width, height, intensity);
        if (hasComic) applyComicPopArt(data, width, height, intensity);

        // Step 8: FULL PICTURE ULTRA CLARITY & DEBLUR (High precision multi-scale sharpening across entire photo)
        if (hasFullPictureClarity || (!hasPencil && !hasWatercolor && !hasCartoon)) {
          const effectiveClarity = Math.max(sharpness, fullPictureClarityBoost);
          applyFullPictureClarityFilter(data, width, height, effectiveClarity, intensity);
        }

        // Step 9: Portrait / Skin refinement
        if (hasPortraitSoft) {
          applySoftGlow(data, width, height, 0.25);
        }
        if (hasSkinDetail) {
          applySharpeningFilter(data, width, height, sharpness * 0.5);
        }

        ctx.putImageData(imageData, 0, 0);

        // Optional subtle portrait vignette or studio glow
        if (activePresetIds.includes('studio-lighting') || activePresetIds.includes('cinematic-photo')) {
          addVignette(ctx, width, height, 0.35);
        }

        resolve(canvas.toDataURL('image/png', 0.95));
      } catch (err) {
        console.error('Canvas processing error:', err);
        resolve(imageSrc);
      }
    };

    img.onerror = () => {
      resolve(imageSrc);
    };

    img.src = imageSrc;
  });
}

// ---------------- CANVAS FILTERS ---------------- //

/**
 * High-grade Full Picture Ultra Clarity & Edge Deconvolution Filter
 * Sharpens the ENTIRE photograph from edge to edge with zero exposure shift
 */
export function applyFullPictureClarityFilter(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  strength: number,
  _clarityFactor: number
) {
  const copy = new Uint8ClampedArray(data);
  const factor = 1 + Math.min(1.8, strength * 1.6);
  const side = -((factor - 1) / 4);

  // 1. High-frequency unsharp mask across entire resolution
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4;

      for (let c = 0; c < 3; c++) {
        const top = copy[((y - 1) * w + x) * 4 + c];
        const bottom = copy[((y + 1) * w + x) * 4 + c];
        const left = copy[(y * w + (x - 1)) * 4 + c];
        const right = copy[(y * w + (x + 1)) * 4 + c];
        const center = copy[idx + c];

        // Multi-frequency edge response preserving original luminosity
        const sharpVal = center * factor + (top + bottom + left + right) * side;
        data[idx + c] = Math.min(255, Math.max(0, sharpVal));
      }
    }
  }
}

function applyAutoEnhance(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  intensity: number,
  _lighting: number,
  sharpness: number
) {
  const contrastFactor = 1 + intensity * 0.10;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    // Subtle natural contrast centering at 128
    r = (r - 128) * contrastFactor + 128;
    g = (g - 128) * contrastFactor + 128;
    b = (b - 128) * contrastFactor + 128;

    // Gentle saturation boost preserving skin tones
    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    const sat = 1 + intensity * 0.12;
    r = gray + (r - gray) * sat;
    g = gray + (g - gray) * sat;
    b = gray + (b - gray) * sat;

    data[i] = Math.min(255, Math.max(0, r));
    data[i + 1] = Math.min(255, Math.max(0, g));
    data[i + 2] = Math.min(255, Math.max(0, b));
  }

  // Unsharp Masking for Edge Clarity
  if (sharpness > 0.3) {
    applySharpeningFilter(data, w, h, sharpness * 0.6);
  }
}

function applySoftGlow(data: Uint8ClampedArray, w: number, h: number, amount: number) {
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    data[i] = Math.min(255, r + (255 - r) * amount * 0.15);
    data[i + 1] = Math.min(255, g + (255 - g) * amount * 0.12);
    data[i + 2] = Math.min(255, b + (255 - b) * amount * 0.10);
  }
}

function applySharpeningFilter(data: Uint8ClampedArray, w: number, h: number, strength: number) {
  const copy = new Uint8ClampedArray(data);
  const factor = 1 + strength * 1.4;
  const side = -((factor - 1) / 4);

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4;

      for (let c = 0; c < 3; c++) {
        const top = copy[((y - 1) * w + x) * 4 + c];
        const bottom = copy[((y + 1) * w + x) * 4 + c];
        const left = copy[(y * w + (x - 1)) * 4 + c];
        const right = copy[(y * w + (x + 1)) * 4 + c];
        const center = copy[idx + c];

        const sharpVal = center * factor + (top + bottom + left + right) * side;
        data[idx + c] = Math.min(255, Math.max(0, sharpVal));
      }
    }
  }
}

function applyDenoiseFilter(data: Uint8ClampedArray, w: number, h: number, strength: number) {
  const copy = new Uint8ClampedArray(data);
  const radius = 1;
  const blend = Math.min(0.70, strength * 0.65);

  for (let y = radius; y < h - radius; y++) {
    for (let x = radius; x < w - radius; x++) {
      const idx = (y * w + x) * 4;

      let rSum = 0, gSum = 0, bSum = 0, count = 0;
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const nIdx = ((y + dy) * w + (x + dx)) * 4;
          rSum += copy[nIdx];
          gSum += copy[nIdx + 1];
          bSum += copy[nIdx + 2];
          count++;
        }
      }

      data[idx] = data[idx] * (1 - blend) + (rSum / count) * blend;
      data[idx + 1] = data[idx + 1] * (1 - blend) + (gSum / count) * blend;
      data[idx + 2] = data[idx + 2] * (1 - blend) + (bSum / count) * blend;
    }
  }
}

function applyLightingCorrection(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  intensity: number,
  shadowLift: number = 0.35
) {
  const strength = Math.min(0.35, intensity * shadowLift);
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    // Highlight-safe shadow lift: smoothly rolls off towards 0 near highlights
    const curve = (1 - lum) * Math.sin(lum * Math.PI) * strength;

    data[i] = Math.min(255, Math.max(0, r + curve * 255));
    data[i + 1] = Math.min(255, Math.max(0, g + curve * 255));
    data[i + 2] = Math.min(255, Math.max(0, b + curve * 255));
  }
}

function applyContrastStretch(data: Uint8ClampedArray, w: number, h: number, factor: number) {
  const safeFactor = Math.min(1.25, Math.max(0.9, factor));
  for (let i = 0; i < data.length; i += 4) {
    data[i] = Math.min(255, Math.max(0, (data[i] - 128) * safeFactor + 128));
    data[i + 1] = Math.min(255, Math.max(0, (data[i + 1] - 128) * safeFactor + 128));
    data[i + 2] = Math.min(255, Math.max(0, (data[i + 2] - 128) * safeFactor + 128));
  }
}

function applyVibrantColorCorrection(data: Uint8ClampedArray, w: number, h: number, intensity: number) {
  const sat = 1 + Math.min(0.25, intensity * 0.25);
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    data[i] = Math.min(255, Math.max(0, gray + (r - gray) * sat));
    data[i + 1] = Math.min(255, Math.max(0, gray + (g - gray) * sat));
    data[i + 2] = Math.min(255, Math.max(0, gray + (b - gray) * sat));
  }
}

function applyRestorationClean(data: Uint8ClampedArray, w: number, h: number, intensity: number) {
  // Remove extreme white/black speckles (dust/scratches median filter)
  const copy = new Uint8ClampedArray(data);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4;
      const lum = (copy[idx] + copy[idx + 1] + copy[idx + 2]) / 3;

      // Detect white dust specks or pure black hair cracks
      if (lum > 240 || lum < 15) {
        const topIdx = ((y - 1) * w + x) * 4;
        const botIdx = ((y + 1) * w + x) * 4;
        data[idx] = (copy[topIdx] + copy[botIdx]) / 2;
        data[idx + 1] = (copy[topIdx + 1] + copy[botIdx + 1]) / 2;
        data[idx + 2] = (copy[topIdx + 2] + copy[botIdx + 2]) / 2;
      }
    }
  }

  // Restore contrast and slight warm richness
  applyAutoEnhance(data, w, h, intensity, 0.7, 0.8);
}

function applyFadedColorRegen(data: Uint8ClampedArray, w: number, h: number, intensity: number) {
  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    // Counteract red/yellow color degradation by rebalancing blue & green
    r = r * (1 - 0.05 * intensity);
    g = g * (1 + 0.12 * intensity);
    b = b * (1 + 0.28 * intensity);

    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    const sat = 1.35;
    r = gray + (r - gray) * sat;
    g = gray + (g - gray) * sat;
    b = gray + (b - gray) * sat;

    data[i] = Math.min(255, Math.max(0, r));
    data[i + 1] = Math.min(255, Math.max(0, g));
    data[i + 2] = Math.min(255, Math.max(0, b));
  }
}

function applySmartColorization(data: Uint8ClampedArray, w: number, h: number, intensity: number) {
  for (let i = 0; i < data.length; i += 4) {
    const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];

    // Warm skin undertone color map for midtones, sky/foliage for high/low
    let r = gray;
    let g = gray;
    let b = gray;

    if (gray > 60 && gray < 190) {
      // Warm skin/fabric midtone
      r = gray * 1.18;
      g = gray * 0.98;
      b = gray * 0.82;
    } else if (gray >= 190) {
      // Sky/highlight soft warmth
      r = gray * 1.05;
      g = gray * 1.02;
      b = gray * 0.95;
    } else {
      // Deep shadow cool depth
      r = gray * 0.88;
      g = gray * 0.92;
      b = gray * 1.08;
    }

    data[i] = Math.min(255, Math.max(0, data[i] * (1 - intensity) + r * intensity));
    data[i + 1] = Math.min(255, Math.max(0, data[i] * (1 - intensity) + g * intensity));
    data[i + 2] = Math.min(255, Math.max(0, data[i] * (1 - intensity) + b * intensity));
  }
}

function applySilverGelatinBW(data: Uint8ClampedArray, w: number, h: number) {
  for (let i = 0; i < data.length; i += 4) {
    let gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    // High-contrast S-curve
    gray = (gray - 128) * 1.35 + 128;
    gray = Math.min(255, Math.max(0, gray));

    data[i] = gray;
    data[i + 1] = gray;
    data[i + 2] = gray;
  }
}

function applyAnimeArtisticFilter(data: Uint8ClampedArray, w: number, h: number, intensity: number) {
  // Vibrant cel-shading look: posterize colors + boost saturation
  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    const sat = 1 + intensity * 0.65;
    r = gray + (r - gray) * sat;
    g = gray + (g - gray) * sat;
    b = gray + (b - gray) * sat;

    // Posterize to soft discrete steps
    const step = 28;
    r = Math.floor(r / step) * step + step / 2;
    g = Math.floor(g / step) * step + step / 2;
    b = Math.floor(b / step) * step + step / 2;

    data[i] = Math.min(255, Math.max(0, r));
    data[i + 1] = Math.min(255, Math.max(0, g));
    data[i + 2] = Math.min(255, Math.max(0, b));
  }
}

function applyCartoonCelShading(data: Uint8ClampedArray, w: number, h: number, intensity: number) {
  for (let i = 0; i < data.length; i += 4) {
    const step = 42;
    data[i] = Math.min(255, Math.floor(data[i] / step) * step + 20);
    data[i + 1] = Math.min(255, Math.floor(data[i + 1] / step) * step + 20);
    data[i + 2] = Math.min(255, Math.floor(data[i + 2] / step) * step + 20);
  }
}

function applyWatercolorWash(data: Uint8ClampedArray, w: number, h: number, intensity: number) {
  applyDenoiseFilter(data, w, h, 0.95);
  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    // Soft fluid pastel wash
    r = r * 1.05 + 15;
    g = g * 1.02 + 15;
    b = b * 0.98 + 20;

    data[i] = Math.min(255, r);
    data[i + 1] = Math.min(255, g);
    data[i + 2] = Math.min(255, b);
  }
}

function applyPencilSketchFilter(data: Uint8ClampedArray, w: number, h: number) {
  const copy = new Uint8ClampedArray(data);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4;

      // Sobel gradient magnitude
      const right = (y * w + (x + 1)) * 4;
      const bottom = ((y + 1) * w + x) * 4;

      const gX = Math.abs(copy[idx] - copy[right]);
      const gY = Math.abs(copy[idx] - copy[bottom]);
      const edge = gX + gY;

      // Inverted sketch: white background (255) with dark pencil strokes
      const sketchVal = Math.min(255, Math.max(0, 255 - edge * 2.8));
      data[idx] = sketchVal;
      data[idx + 1] = sketchVal;
      data[idx + 2] = sketchVal;
    }
  }
}

function applyOilPaintingFilter(data: Uint8ClampedArray, w: number, h: number, intensity: number) {
  applyDenoiseFilter(data, w, h, 0.9);
  applyContrastStretch(data, w, h, 1.25);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = Math.min(255, data[i] * 1.08); // Warm golden glaze
    data[i + 1] = Math.min(255, data[i + 1] * 1.02);
    data[i + 2] = Math.min(255, data[i + 2] * 0.92);
  }
}

function applyCinematicTealOrange(data: Uint8ClampedArray, w: number, h: number, intensity: number) {
  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    const lum = 0.299 * r + 0.587 * g + 0.114 * b;

    if (lum < 110) {
      // Shadows -> Teal
      r = r * 0.82;
      g = g * 1.08;
      b = b * 1.35;
    } else {
      // Highlights -> Amber/Orange
      r = r * 1.22;
      g = g * 1.06;
      b = b * 0.85;
    }

    data[i] = Math.min(255, Math.max(0, r));
    data[i + 1] = Math.min(255, Math.max(0, g));
    data[i + 2] = Math.min(255, Math.max(0, b));
  }
}

function applyKodachromeVintage(data: Uint8ClampedArray, w: number, h: number, intensity: number) {
  for (let i = 0; i < data.length; i += 4) {
    let r = data[i] * 1.18 + 10;
    let g = data[i + 1] * 1.05 + 5;
    let b = data[i + 2] * 0.88;

    data[i] = Math.min(255, r);
    data[i + 1] = Math.min(255, g);
    data[i + 2] = Math.min(255, Math.max(0, b));
  }
}

function applyComicPopArt(data: Uint8ClampedArray, w: number, h: number, intensity: number) {
  for (let i = 0; i < data.length; i += 4) {
    data[i] = data[i] > 128 ? 245 : 30;
    data[i + 1] = data[i + 1] > 128 ? 220 : 25;
    data[i + 2] = data[i + 2] > 128 ? 220 : 35;
  }
}

function addVignette(ctx: CanvasRenderingContext2D, w: number, h: number, opacity: number) {
  const gradient = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
  gradient.addColorStop(0, 'rgba(0,0,0,0)');
  gradient.addColorStop(1, `rgba(0,0,0,${opacity})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
}

// ---------------- FRAME RENDERERS ---------------- //

function renderFramedCanvas(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  w: number,
  h: number,
  frameType: string,
  caption?: string
) {
  if (frameType === 'polaroid') {
    const borderSide = Math.round(w * 0.08);
    const borderTop = Math.round(w * 0.08);
    const borderBottom = Math.round(h * 0.28);

    canvas.width = w + borderSide * 2;
    canvas.height = h + borderTop + borderBottom;

    // Classic Polaroid warm off-white backing
    ctx.fillStyle = '#FAF8F5';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle paper grain shadow
    ctx.shadowColor = 'rgba(0, 0, 0, 0.15)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;

    // Image inset
    ctx.drawImage(img, borderSide, borderTop, w, h);

    // Caption
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#2C2A29';
    ctx.font = `italic 600 ${Math.max(16, Math.round(w * 0.045))}px "Caveat", "Brush Script MT", cursive, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(caption || 'Memories • PhotoRevive AI', canvas.width / 2, h + borderTop + borderBottom * 0.58);
  } else if (frameType === 'film') {
    const borderSide = Math.round(w * 0.12);
    canvas.width = w + borderSide * 2;
    canvas.height = h;

    ctx.fillStyle = '#121214';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Sprocket holes
    const holeW = Math.round(borderSide * 0.45);
    const holeH = Math.round(borderSide * 0.65);
    const holeSpacing = holeH * 1.6;

    ctx.fillStyle = '#FAF8F5';
    for (let y = 20; y < h - 20; y += holeSpacing) {
      // Left sprockets
      ctx.beginPath();
      ctx.roundRect((borderSide - holeW) / 2, y, holeW, holeH, 4);
      ctx.fill();

      // Right sprockets
      ctx.beginPath();
      ctx.roundRect(w + borderSide + (borderSide - holeW) / 2, y, holeW, holeH, 4);
      ctx.fill();
    }

    // Kodak Edge Text
    ctx.fillStyle = '#D97706';
    ctx.font = `bold ${Math.max(12, Math.round(w * 0.024))}px monospace`;
    ctx.save();
    ctx.translate(borderSide * 0.85, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('KODAK PORTRA 400 • 24A • SAFETY FILM', 0, 0);
    ctx.restore();

    ctx.drawImage(img, borderSide, 0, w, h);
  } else if (frameType === 'vintage') {
    const border = Math.round(Math.min(w, h) * 0.12);
    canvas.width = w + border * 2;
    canvas.height = h + border * 2;

    // Gilded antique gold frame
    const goldGrad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    goldGrad.addColorStop(0, '#B4883C');
    goldGrad.addColorStop(0.25, '#F5E296');
    goldGrad.addColorStop(0.5, '#A67C2E');
    goldGrad.addColorStop(0.75, '#ECD076');
    goldGrad.addColorStop(1, '#8C621C');

    ctx.fillStyle = goldGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Velvet inner matting
    const mat = Math.round(border * 0.4);
    ctx.fillStyle = '#1A1815';
    ctx.fillRect(border - mat, border - mat, w + mat * 2, h + mat * 2);

    ctx.drawImage(img, border, border, w, h);
  } else {
    // Minimal gallery frame
    const border = Math.round(Math.min(w, h) * 0.08);
    canvas.width = w + border * 2;
    canvas.height = h + border * 2;

    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const mat = Math.round(border * 0.7);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(border - mat, border - mat, w + mat * 2, h + mat * 2);

    ctx.drawImage(img, border, border, w, h);
  }
}
