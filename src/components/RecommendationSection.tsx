import React from 'react';
import { ENHANCEMENT_PRESETS } from '../data/presets';
import {
  Sparkles,
  Focus,
  UserCheck,
  History,
  Droplets,
  Tv,
  Film,
  Zap,
  Wand2,
  Smile,
  ShieldAlert,
  SunMedium,
  Maximize2,
  Feather,
  PenTool,
  Camera,
  ArrowRight,
  Check,
  Plus,
  Layers,
} from 'lucide-react';

interface RecommendationSectionProps {
  recommendedPresetIds: string[];
  onTogglePreset: (presetId: string) => void;
  activePresetIds: string[];
  onApplyAllRecommended?: (presetIds: string[]) => void;
  isProcessing?: boolean;
}

// Icon mapper for dynamic icon strings
const iconMap: Record<string, React.FC<{ className?: string }>> = {
  Sparkles,
  Focus,
  UserCheck,
  History,
  Droplets,
  Tv,
  Film,
  Zap,
  Wand2,
  Smile,
  ShieldAlert,
  SunMedium,
  Maximize2,
  Feather,
  PenTool,
  Camera,
};

export const RecommendationSection: React.FC<RecommendationSectionProps> = ({
  recommendedPresetIds,
  onTogglePreset,
  activePresetIds,
  onApplyAllRecommended,
  isProcessing,
}) => {
  // Find recommended preset objects
  const recommendedPresets = recommendedPresetIds
    .map((id) => ENHANCEMENT_PRESETS.find((p) => p.id === id))
    .filter((p): p is typeof ENHANCEMENT_PRESETS[0] => Boolean(p));

  // Fallback if none found
  const displayPresets = recommendedPresets.length > 0
    ? recommendedPresets
    : ENHANCEMENT_PRESETS.slice(0, 4);

  const displayPresetIds = displayPresets.map((p) => p.id);
  const allRecommendedActive = displayPresetIds.every((id) => activePresetIds.includes(id));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
              <span>AI Recommended Improvements</span>
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded-full border border-amber-500/20">
                Tailored
              </span>
            </h3>
            <p className="text-xs text-gray-400">
              Matched automatically to the defects and opportunities in your photo. Combine them freely.
            </p>
          </div>
        </div>

        {onApplyAllRecommended && displayPresetIds.length > 1 && (
          <button
            onClick={() => onApplyAllRecommended(displayPresetIds)}
            disabled={isProcessing || allRecommendedActive}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              allRecommendedActive
                ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                : 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-md shadow-indigo-600/25'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{allRecommendedActive ? '✓ All Recommended Active' : 'Apply All Recommended'}</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {displayPresets.map((preset) => {
          const Icon = iconMap[preset.iconName] || Sparkles;
          const isActive = activePresetIds.includes(preset.id);

          return (
            <div
              key={preset.id}
              onClick={() => !isProcessing && onTogglePreset(preset.id)}
              className={`group p-4 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col justify-between ${
                isActive
                  ? 'bg-[#16161A] border-indigo-500 shadow-lg shadow-indigo-500/10 ring-1 ring-indigo-500/30'
                  : 'bg-[#0F0F11] border-[#222226] hover:border-indigo-500/40 hover:bg-[#121216]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <div className={`w-9 h-9 rounded-xl bg-gradient-to-tr ${preset.accentColor} text-white flex items-center justify-center shadow-xs`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  {isActive ? (
                    <span className="flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-600 text-white">
                      <Check className="w-3 h-3" />
                      Applied
                    </span>
                  ) : preset.badge ? (
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      {preset.badge}
                    </span>
                  ) : null}
                </div>

                <h4 className="font-bold text-sm text-gray-200 group-hover:text-white transition-colors">
                  {preset.name}
                </h4>
                <p className="text-xs text-gray-400 mt-1 line-clamp-2 leading-relaxed">
                  {preset.shortDescription}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#222226] flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-gray-400">
                  {preset.category}
                </span>
                <button
                  type="button"
                  disabled={isProcessing}
                  className={`text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-[#16161A] text-gray-300 border border-[#222226] group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-500'
                  }`}
                >
                  {isActive ? (
                    <>
                      <Check className="w-3 h-3" />
                      <span>Applied</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-3 h-3" />
                      <span>Apply / Add</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
