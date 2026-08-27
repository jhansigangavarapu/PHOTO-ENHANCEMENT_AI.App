import React, { useState, useMemo } from 'react';
import { ENHANCEMENT_PRESETS, CATEGORIES_CONFIG } from '../data/presets';
import { PresetCategory, EnhancementPreset } from '../types';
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
  Search,
  Check,
  Layers,
  Heart,
  Fingerprint,
  Aperture,
  BadgeCheck,
  Paintbrush,
  Image,
  Brush,
  Square,
  Shield,
  Maximize,
  Layout,
  Gift,
  HeartHandshake,
  Sparkle,
  X,
  Plus,
} from 'lucide-react';

interface EnhancementDashboardProps {
  selectedPresetIds: string[];
  onTogglePreset: (presetId: string) => void;
  onClearAllPresets?: () => void;
  isProcessing?: boolean;
}

// Icon mapping dictionary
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
  Heart,
  Fingerprint,
  Aperture,
  BadgeCheck,
  Paintbrush,
  Image,
  Brush,
  Square,
  Shield,
  Maximize,
  Layout,
  Gift,
  HeartHandshake,
  Sparkle,
};

export const EnhancementDashboard: React.FC<EnhancementDashboardProps> = ({
  selectedPresetIds,
  onTogglePreset,
  onClearAllPresets,
  isProcessing,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredPresets = useMemo(() => {
    return ENHANCEMENT_PRESETS.filter((preset) => {
      const matchesCategory = selectedCategory === 'all' || preset.category === selectedCategory;
      const matchesSearch =
        searchQuery.trim() === '' ||
        preset.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        preset.shortDescription.toLowerCase().includes(searchQuery.toLowerCase()) ||
        preset.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  const activePresets = useMemo(() => {
    return selectedPresetIds
      .map((id) => ENHANCEMENT_PRESETS.find((p) => p.id === id))
      .filter((p): p is EnhancementPreset => Boolean(p));
  }, [selectedPresetIds]);

  return (
    <div className="space-y-6">
      {/* Active Multi-Feature Stack Bar */}
      <div className="p-4 rounded-2xl bg-[#0F0F11] border border-[#222226] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white">Active Enhancement Stack</span>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-indigo-600 text-white">
                  {activePresets.length} {activePresets.length === 1 ? 'Feature' : 'Features'} Active
                </span>
              </div>
              <p className="text-[11px] text-gray-400">
                You can select multiple features simultaneously to combine sharpening, lighting, clarity, and restoration.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activePresets.length > 1 && onClearAllPresets && (
              <button
                onClick={onClearAllPresets}
                disabled={isProcessing}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-gray-400 hover:text-white hover:bg-white/5 border border-[#222226] cursor-pointer transition-colors"
              >
                Reset to Default
              </button>
            )}
          </div>
        </div>

        {/* Stacked active feature pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#1C1C20]">
          {activePresets.map((preset) => {
            const Icon = iconMap[preset.iconName] || Sparkles;
            return (
              <span
                key={preset.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#16161A] border border-indigo-500/40 text-xs text-indigo-200 font-medium group"
              >
                <Icon className="w-3.5 h-3.5 text-indigo-400" />
                <span>{preset.name}</span>
                {activePresets.length > 1 && (
                  <button
                    onClick={() => !isProcessing && onTogglePreset(preset.id)}
                    className="p-0.5 rounded-full hover:bg-indigo-500/20 text-gray-400 hover:text-white cursor-pointer transition-colors"
                    title={`Remove ${preset.name}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </span>
            );
          })}
        </div>
      </div>

      {/* Category Tabs & Search Bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-2">
        {/* Horizontal Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 scrollbar-none">
          {CATEGORIES_CONFIG.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                selectedCategory === cat.id
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                  : 'bg-[#0F0F11] text-gray-400 border border-[#222226] hover:bg-[#16161A] hover:text-white'
              }`}
            >
              <span>{cat.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  selectedCategory === cat.id
                    ? 'bg-white/20 text-white'
                    : 'bg-[#16161A] text-gray-400 border border-[#222226]'
                }`}
              >
                {cat.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search Bar */}
        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search features (clarity, portrait)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl bg-[#0F0F11] border border-[#222226] text-gray-200 placeholder:text-gray-500 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* Preset Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredPresets.map((preset) => {
          const Icon = iconMap[preset.iconName] || Sparkles;
          const isSelected = selectedPresetIds.includes(preset.id);

          return (
            <div
              key={preset.id}
              onClick={() => !isProcessing && onTogglePreset(preset.id)}
              className={`group p-4 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col justify-between ${
                isSelected
                  ? 'bg-[#16161A] border-indigo-500 shadow-lg shadow-indigo-500/10 ring-1 ring-indigo-500/30'
                  : 'bg-[#0F0F11] border-[#222226] hover:border-indigo-500/40 hover:bg-[#121216]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div
                    className={`w-9 h-9 rounded-xl bg-gradient-to-tr ${preset.accentColor} text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  {isSelected ? (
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
                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-lg uppercase tracking-wider transition-colors flex items-center gap-1 ${
                    isSelected
                      ? 'bg-indigo-600 text-white'
                      : 'text-indigo-400 group-hover:bg-indigo-500/10'
                  }`}
                >
                  {isSelected ? (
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
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {filteredPresets.length === 0 && (
        <div className="p-12 text-center rounded-2xl bg-[#0F0F11] border border-[#222226]">
          <Search className="w-8 h-8 text-gray-500 mx-auto mb-3" />
          <p className="text-sm font-bold text-gray-200">No enhancement modes found</p>
          <p className="text-xs text-gray-400 mt-1">Try clearing your search query or choosing another category.</p>
        </div>
      )}
    </div>
  );
};
