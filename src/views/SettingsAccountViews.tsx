import { useRef, useState } from 'react';
import {
  CheckCircle2,
  Grid,
  LayoutGrid,
  Lock,
  LogOut,
  Redo2,
  RotateCcw,
  Save,
  Search,
  Shield,
  Sliders,
  Star,
  Trash2,
  Undo2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { normalizeHudPosition, validateMinecraftUsername } from '../utils/steelLogic';
import { renderSkinHeadDataUrl } from '../utils/mcSkinTexture';
import { SteelLogo } from '../components/SteelLogo';
import { CinematicBanner } from '../components/CinematicHeader';
import type {
  AccountProfile,
  HudModuleConfig,
  LauncherState,
  SteelSettings,
  SteelUser,
} from '../types/steel';

interface SettingsViewProps {
  state: LauncherState;
  onUpdateSettings: (patch: Partial<SteelSettings>) => Promise<void>;
  onSaveHud: (modules: HudModuleConfig[]) => Promise<void>;
  onNotify: (msg: string) => void;
}

export function SettingsView({
  state,
  onUpdateSettings,
  onSaveHud,
  onNotify,
}: SettingsViewProps) {
  const [tab, setTab] = useState<'general' | 'hud' | 'ingame' | 'loading' | 'discord'>('general');
  const [draftHud, setDraftHud] = useState<HudModuleConfig[]>(state.hudModules);
  const [undoStack, setUndoStack] = useState<HudModuleConfig[][]>([]);
  const [redoStack, setRedoStack] = useState<HudModuleConfig[][]>([]);
  const [selectedHudId, setSelectedHudId] = useState<string>(state.hudModules[0]?.id || 'fps');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [rshiftSearch, setRshiftSearch] = useState('');
  const [rshiftCat, setRshiftCat] = useState<'All' | 'Favorites' | 'HUD' | 'Visual' | 'QoL'>('All');
  const [favoriteModIds, setFavoriteModIds] = useState<string[]>(['fps', 'cps', 'keystrokes']);
  const canvasRef = useRef<HTMLDivElement>(null);

  const selectedMod = draftHud.find((m) => m.id === selectedHudId);

  const commitHudDraft = (next: HudModuleConfig[], trackUndo = true) => {
    if (trackUndo) {
      setUndoStack((prev) => [...prev.slice(-19), draftHud]);
      setRedoStack([]);
    }
    setDraftHud(next);
  };

  const applyHudPreset = (preset: 'minimal' | 'pvp' | 'survival' | 'streaming') => {
    const enabledMap: Record<string, string[]> = {
      minimal: ['fps', 'ping', 'coords'],
      pvp: ['fps', 'cps', 'ping', 'keystrokes', 'armor', 'crosshair', 'low-fire', 'toggle-sprint'],
      survival: ['fps', 'coords', 'biome', 'armor', 'potions', 'clock', 'toggle-sprint'],
      streaming: ['fps', 'ping', 'clock', 'memory', 'zoom', 'crosshair', 'toggle-sprint'],
    };
    const allowed = new Set(enabledMap[preset]);
    commitHudDraft(draftHud.map((m) => ({ ...m, enabled: allowed.has(m.id) })));
    onNotify(`Applied ${preset.toUpperCase()} HUD preset.`);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((s) => [...s, draftHud]);
    setDraftHud(prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((s) => s.slice(0, -1));
    setUndoStack((s) => [...s, draftHud]);
    setDraftHud(next);
  };

  const updateHudItem = (id: string, patch: Partial<HudModuleConfig>) => {
    setDraftHud((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingId || !canvasRef.current) return;
    const item = draftHud.find((m) => m.id === draggingId);
    if (!item || item.locked) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const rawX = (e.clientX - rect.left) / rect.width;
    const rawY = (e.clientY - rect.top) / rect.height;
    const snapped = normalizeHudPosition(rawX, rawY, state.settings.snapToGrid, 0.02);
    updateHudItem(draggingId, snapped);
  };

  return (
    <div className="p-5 sm:p-6 max-w-6xl mx-auto space-y-6">
      <CinematicBanner
        artwork="steel-citadel"
        compact
        eyebrow="Control Center"
        eyebrowMeta="Steel Core 1.21.11"
        title="Settings"
        subtitle="Rendering limits, HUD customization, native Right Shift modules, custom loading screens, and Discord Rich Presence."
      />

      <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0C0E12]/90 border border-white/[0.07] overflow-x-auto w-fit max-w-full">
        {[
          { id: 'general', label: 'General' },
          { id: 'hud', label: 'HUD Editor' },
          { id: 'ingame', label: 'In-Game Menu (RShift)' },
          { id: 'loading', label: 'In-Game Loading' },
          { id: 'discord', label: 'Discord' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-[#FF7818]/18 text-[#FFA356] border border-[#FF7818]/40'
                : 'text-[#9097A3] hover:text-[#F5F6F8] border border-transparent'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'general' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="steel-surface rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#F4F5F7]">Rendering &amp; Motion</h2>
            {[
              {
                key: 'lowPerformanceMode',
                title: 'Low-Performance 3D Mode',
                desc: 'Replaces real-time Three.js scene with a static backdrop to reduce GPU usage.',
              },
              {
                key: 'animationsEnabled',
                title: 'UI & Character Animations',
                desc: 'Enable idle breathing, cape physics, wings sweep, and page transitions.',
              },
              {
                key: 'reducedMotion',
                title: 'Reduced Motion',
                desc: 'Minimizes motion transitions for accessibility.',
              },
              {
                key: 'ambientParticles',
                title: 'Ambient Scene Particles',
                desc: 'Renders floating biome dust and embers around the character stage.',
              },
              {
                key: 'staticEnvironment',
                title: 'Static Environment Mode',
                desc: 'Disables mouse parallax and CSS biome particles for low-end laptops.',
              },
            ].map((row) => (
              <div key={row.key} className="flex items-start justify-between gap-4 py-2 border-b border-white/[0.05] last:border-b-0">
                <div>
                  <p className="text-xs font-medium text-[#F4F5F7]">{row.title}</p>
                  <p className="text-[11px] text-[#828894] mt-0.5">{row.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(state.settings[row.key as keyof SteelSettings])}
                  onChange={(e) => onUpdateSettings({ [row.key]: e.target.checked })}
                  className="w-4 h-4 accent-[#FF7818] mt-0.5 shrink-0"
                />
              </div>
            ))}
            <div className="pt-2 border-t border-white/[0.05] flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#F5F6F8]">Launcher FPS Limit</p>
                <p className="text-[11px] text-[#9097A3]">Cap 3D preview refresh rate to save GPU/battery.</p>
              </div>
              <select
                value={String(state.settings.launcherFpsLimit ?? 0)}
                onChange={(e) => onUpdateSettings({ launcherFpsLimit: Number(e.target.value) as 30 | 60 | 0 })}
                aria-label="Launcher FPS Limit"
                className="steel-input h-8 rounded px-2.5 text-xs font-mono"
              >
                <option value="0">Unlimited</option>
                <option value="60">60 FPS</option>
                <option value="30">30 FPS</option>
              </select>
            </div>
          </div>

          <div className="steel-surface rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#F4F5F7]">Updates, Privacy &amp; Panorama</h2>
            <div>
              <label className="block text-xs text-[#828894] mb-1">Release Channel</label>
              <select
                value={state.settings.releaseChannel}
                onChange={(e) => onUpdateSettings({ releaseChannel: e.target.value as 'Stable' | 'Beta' })}
                className="steel-input w-full h-9 rounded-lg px-2.5 text-xs"
              >
                <option value="Stable">Stable (Recommended)</option>
                <option value="Beta">Beta Preview</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#828894] mb-1">Cosmetic Visibility</label>
              <select
                value={state.settings.cosmeticVisibility}
                onChange={(e) =>
                  onUpdateSettings({
                    cosmeticVisibility: e.target.value as SteelSettings['cosmeticVisibility'],
                  })
                }
                className="steel-input w-full h-9 rounded-lg px-2.5 text-xs"
              >
                <option value="all">All Steel Client Players</option>
                <option value="friends">Friends Only</option>
                <option value="self">Self Only</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#828894] mb-1">
                Custom Panorama Image URL (Optional)
              </label>
              <input
                type="url"
                value={state.settings.customPanoramaUrl}
                onChange={(e) => onUpdateSettings({ customPanoramaUrl: e.target.value })}
                placeholder="https://..."
                className="steel-input w-full h-9 rounded-lg px-3 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs text-[#828894] mb-1">
                Cosmetic Render Limit: <span className="font-mono text-[#FF9A52]">{state.settings.cosmeticRenderLimit}</span> players
              </label>
              <input
                type="range"
                min={4}
                max={64}
                step={4}
                value={state.settings.cosmeticRenderLimit}
                onChange={(e) => onUpdateSettings({ cosmeticRenderLimit: Number(e.target.value) })}
                className="w-full steel-range"
              />
            </div>
          </div>
        </div>
      )}

      {tab === 'hud' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Interactive Drag-and-Drop HUD Canvas */}
          <div className="lg:col-span-2 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['minimal', 'pvp', 'survival', 'streaming'] as const).map((preset) => (
                  <button
                    key={preset}
                    onClick={() => applyHudPreset(preset)}
                    className="h-7 px-2.5 rounded bg-[#14171B] border border-[#252930] hover:border-[#FF7818]/60 text-[11px] text-[#C8CFD8] capitalize"
                  >
                    {preset === 'pvp' ? 'Competitive PvP' : preset}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleUndo}
                  disabled={undoStack.length === 0}
                  aria-label="Undo HUD change"
                  className="h-8 w-8 rounded bg-[#14171B] border border-[#252930] text-[#C8CFD8] hover:text-[#F5F6F8] disabled:opacity-35 flex items-center justify-center"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={handleRedo}
                  disabled={redoStack.length === 0}
                  aria-label="Redo HUD change"
                  className="h-8 w-8 rounded bg-[#14171B] border border-[#252930] text-[#C8CFD8] hover:text-[#F5F6F8] disabled:opacity-35 flex items-center justify-center"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => onUpdateSettings({ snapToGrid: !state.settings.snapToGrid })}
                  className={`h-8 px-2.5 rounded text-xs flex items-center gap-1 border ${
                    state.settings.snapToGrid
                      ? 'bg-[#FF7818]/15 border-[#FF7818]/50 text-[#FF9B45]'
                      : 'bg-[#0D1014] border-[#252930] text-[#9399A3]'
                  }`}
                >
                  <Grid className="w-3.5 h-3.5" />
                  Snap Grid
                </button>
                <button
                  onClick={async () => {
                    await onSaveHud(draftHud);
                    onNotify('HUD layout persisted.');
                  }}
                  className="steel-button-primary h-8 px-3.5 rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Layout
                </button>
              </div>
            </div>

            <div
              ref={canvasRef}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={() => setDraggingId(null)}
              onPointerLeave={() => setDraggingId(null)}
              data-testid="hud-editor-canvas"
              className="relative aspect-video w-full rounded-xl overflow-hidden border border-[#C7CDD6]/20 select-none"
              style={{
                background: state.settings.snapToGrid
                  ? 'linear-gradient(rgba(184,194,204,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(184,194,204,0.06) 1px, transparent 1px), radial-gradient(circle at 50% 45%, #1E2534 0%, #090B10 85%)'
                  : 'radial-gradient(circle at 50% 45%, #1E2534 0%, #090B10 85%)',
                backgroundSize: state.settings.snapToGrid ? '4% 4%, 4% 4%, 100% 100%' : '100% 100%',
              }}
            >
              {draftHud
                .filter((m) => m.enabled)
                .map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onPointerDown={() => {
                      setSelectedHudId(m.id);
                      if (!m.locked) setDraggingId(m.id);
                    }}
                    style={{
                      left: m.x > 0.7 ? undefined : `${m.x * 100}%`,
                      right: m.x > 0.7 ? `${Math.max(2, (1 - m.x) * 16)}%` : undefined,
                      top: `${m.y * 100}%`,
                      transform: `scale(${m.scale})`,
                      transformOrigin: m.x > 0.7 ? 'top right' : 'top left',
                      color: m.textColor,
                      backgroundColor: m.bgOpacity > 0 ? `rgba(8,9,12,${m.bgOpacity})` : 'transparent',
                      borderRadius: `${m.cornerRadius}px`,
                      fontSize: `${m.fontSize}px`,
                    }}
                    className={`absolute px-2.5 py-1 font-mono whitespace-nowrap cursor-grab active:cursor-grabbing ${
                      selectedHudId === m.id
                        ? 'ring-2 ring-[#FF7818]'
                        : m.outline
                        ? 'border border-white/15'
                        : ''
                    }`}
                  >
                    {m.locked && <Lock className="w-2.5 h-2.5 inline mr-1 opacity-70" />}
                    {m.sampleValue}
                  </button>
                ))}
            </div>
          </div>

          {/* Inspector */}
          <div className="steel-surface rounded-md p-4 space-y-4">
            <h2 className="text-xs font-semibold text-[#F4F5F7]">Modules &amp; Inspector</h2>
            <div className="grid grid-cols-2 gap-1.5">
              {draftHud.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setSelectedHudId(m.id)}
                  className={`px-2 py-1.5 rounded text-left text-[11px] truncate border ${
                    selectedHudId === m.id
                      ? 'bg-[#22252D] border-[#FF7924]/60 text-[#F4F5F7]'
                      : 'bg-[#101114] border-white/[0.06] text-[#828894]'
                  }`}
                >
                  {m.enabled ? '● ' : '○ '}
                  {m.name}
                </button>
              ))}
            </div>

            {selectedMod && (
              <div className="pt-3 border-t border-white/[0.08] space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#F4F5F7]">{selectedMod.name}</span>
                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-1 text-[11px] text-[#C7CDD6]">
                      <input
                        type="checkbox"
                        checked={selectedMod.enabled}
                        onChange={(e) => updateHudItem(selectedMod.id, { enabled: e.target.checked })}
                        className="accent-[#FF7924]"
                      />
                      On
                    </label>
                    <label className="flex items-center gap-1 text-[11px] text-[#C7CDD6]">
                      <input
                        type="checkbox"
                        checked={selectedMod.locked}
                        onChange={(e) => updateHudItem(selectedMod.id, { locked: e.target.checked })}
                        className="accent-[#FF7924]"
                      />
                      Lock
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] text-[#828894]">
                    Scale ({selectedMod.scale.toFixed(1)}x)
                  </label>
                  <input
                    type="range"
                    min={0.7}
                    max={1.6}
                    step={0.1}
                    value={selectedMod.scale}
                    onChange={(e) => updateHudItem(selectedMod.id, { scale: Number(e.target.value) })}
                    className="w-full steel-range"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#828894]">
                    Background Opacity ({Math.round(selectedMod.bgOpacity * 100)}%)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={selectedMod.bgOpacity}
                    onChange={(e) => updateHudItem(selectedMod.id, { bgOpacity: Number(e.target.value) })}
                    className="w-full steel-range"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <label className="text-[11px] text-[#828894]">Text Color</label>
                  <input
                    type="color"
                    value={selectedMod.textColor}
                    onChange={(e) => updateHudItem(selectedMod.id, { textColor: e.target.value })}
                    className="w-8 h-6 bg-transparent border-0 cursor-pointer"
                  />
                </div>
                <p className="font-mono text-[10px] text-[#828894] tabular-nums">
                  Normalized: X={selectedMod.x} · Y={selectedMod.y}
                </p>
                <button
                  onClick={() => updateHudItem(selectedMod.id, { x: 0.04, y: 0.08, scale: 1, bgOpacity: 0.72 })}
                  className="text-[11px] text-[#FF9A52] flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> Reset Position
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'ingame' && (
        <div className="steel-surface rounded-md overflow-hidden border border-[#252930]">
          <div className="px-4 py-3 border-b border-[#252930] bg-[#14171B] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#F5F6F8] flex items-center gap-2">
                <LayoutGrid className="w-4 h-4 text-[#FF7818]" />
                Steel Core In-Game Menu Preview (Right Shift)
              </h2>
              <p className="text-[11px] text-[#9399A3]">
                Interactive preview of the native Java 21 Fabric <span className="font-mono text-[#C8CFD8]">steel-core</span> mod menu. Changes persist to your profile defaults.
              </p>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#0D1014] border border-[#252930] text-[#FF9B45]">
              BIND: RSHIFT
            </span>
          </div>

          <div className="bg-[#08090B] p-4 sm:p-6">
            <div className="rounded-md border border-[#252930] bg-[#0D1014] overflow-hidden flex flex-col md:flex-row min-h-[380px] shadow-2xl">
              {/* Simulated RShift Sidebar */}
              <div className="w-full md:w-44 bg-[#08090B] border-b md:border-b-0 md:border-r border-[#252930] p-3 flex md:flex-col gap-1 overflow-x-auto">
                <div className="hidden md:flex items-center gap-2 px-2 pb-2.5 mb-1 border-b border-[#252930]">
                  <span className="w-2 h-2 rounded-sm bg-[#FF7818]" />
                  <span className="font-mc text-[10px] text-[#F5F6F8]">STEEL HUD</span>
                </div>
                {(['All', 'Favorites', 'HUD', 'Visual', 'QoL'] as const).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setRshiftCat(cat)}
                    className={`px-2.5 py-1.5 rounded text-left text-xs font-medium whitespace-nowrap transition-colors ${
                      rshiftCat === cat
                        ? 'bg-[#1C2026] text-[#FF9B45]'
                        : 'text-[#9399A3] hover:text-[#F5F6F8]'
                    }`}
                  >
                    {cat === 'All' ? 'All Modules' : cat === 'Favorites' ? 'Favorites' : `${cat} Modules`}
                  </button>
                ))}
              </div>

              {/* Search + Module Toggle Grid */}
              <div className="flex-1 p-4 space-y-3 content-start">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#9399A3] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={rshiftSearch}
                    onChange={(e) => setRshiftSearch(e.target.value)}
                    placeholder="Search modules..."
                    className="steel-input w-full h-8 pl-8 pr-3 rounded text-xs"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {draftHud
                    .filter((mod) => {
                      if (rshiftCat === 'Favorites' && !favoriteModIds.includes(mod.id)) return false;
                      if (['HUD', 'Visual', 'QoL'].includes(rshiftCat) && mod.category !== rshiftCat) return false;
                      if (rshiftSearch.trim() && !mod.name.toLowerCase().includes(rshiftSearch.toLowerCase())) return false;
                      return true;
                    })
                    .map((mod) => {
                      const isSelected = mod.id === selectedHudId;
                      const isFav = favoriteModIds.includes(mod.id);
                      return (
                        <div
                          key={mod.id}
                          onClick={() => setSelectedHudId(mod.id)}
                          className={`p-3 rounded border cursor-pointer transition-colors flex items-center justify-between gap-2 ${
                            isSelected
                              ? 'bg-[#1C2026] border-[#FF7818]'
                              : 'bg-[#14171B] border-[#252930] hover:border-[#C8CFD8]/30'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#F5F6F8] truncate">{mod.name}</p>
                            <p className="text-[10px] text-[#9399A3]">
                              {mod.category} · {mod.sampleValue}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setFavoriteModIds((prev) =>
                                  prev.includes(mod.id) ? prev.filter((id) => id !== mod.id) : [...prev, mod.id]
                                );
                              }}
                              aria-label={`Favorite ${mod.name}`}
                              className={`p-1 ${isFav ? 'text-[#FF7818]' : 'text-[#9399A3] hover:text-[#F5F6F8]'}`}
                            >
                              <Star className={`w-3 h-3 ${isFav ? 'fill-current' : ''}`} />
                            </button>
                            <button
                              onClick={async (e) => {
                                e.stopPropagation();
                                const next = draftHud.map((m) => (m.id === mod.id ? { ...m, enabled: !m.enabled } : m));
                                setDraftHud(next);
                                await onSaveHud(next);
                              }}
                              className={`h-6 px-2 rounded text-[10px] font-semibold transition-colors shrink-0 ${
                                mod.enabled ? 'bg-[#36D399]/20 text-[#36D399]' : 'bg-[#0D1014] text-[#9399A3]'
                              }`}
                            >
                              {mod.enabled ? 'ON' : 'OFF'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Right Settings Drawer */}
              {selectedMod && (
                <div className="w-full md:w-64 bg-[#14171B] border-t md:border-t-0 md:border-l border-[#252930] p-4 space-y-3 text-xs shrink-0">
                  <div className="flex items-center justify-between border-b border-[#252930] pb-2">
                    <span className="font-semibold text-[#F5F6F8] truncate">{selectedMod.name}</span>
                    <button
                      onClick={async () => {
                        const next = draftHud.map((m) =>
                          m.id === selectedMod.id ? { ...m, scale: 1, bgOpacity: 0.72, textColor: '#F5F6F8' } : m
                        );
                        setDraftHud(next);
                        await onSaveHud(next);
                        onNotify(`Reset ${selectedMod.name} defaults.`);
                      }}
                      className="text-[10px] text-[#FF9B45] hover:underline"
                    >
                      Reset
                    </button>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#9399A3]">
                      Scale <span className="font-mono text-[#F5F6F8]">{selectedMod.scale.toFixed(1)}x</span>
                    </label>
                    <input
                      type="range"
                      min={0.7}
                      max={1.6}
                      step={0.1}
                      value={selectedMod.scale}
                      onChange={(e) => updateHudItem(selectedMod.id, { scale: Number(e.target.value) })}
                      className="w-full steel-range"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#9399A3]">
                      Background Opacity <span className="font-mono text-[#F5F6F8]">{Math.round(selectedMod.bgOpacity * 100)}%</span>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={selectedMod.bgOpacity}
                      onChange={(e) => updateHudItem(selectedMod.id, { bgOpacity: Number(e.target.value) })}
                      className="w-full steel-range"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="block text-[11px] text-[#9399A3]">Text Color (HEX)</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={selectedMod.textColor}
                        onChange={(e) => updateHudItem(selectedMod.id, { textColor: e.target.value })}
                        className="w-8 h-7 bg-transparent border border-[#252930] rounded cursor-pointer shrink-0"
                      />
                      <input
                        type="text"
                        value={selectedMod.textColor}
                        onChange={(e) => updateHudItem(selectedMod.id, { textColor: e.target.value })}
                        aria-label="Text color HEX"
                        className="steel-input flex-1 h-7 rounded px-2 text-[11px] font-mono uppercase"
                      />
                    </div>
                  </div>
                  <button
                    onClick={async () => {
                      await onSaveHud(draftHud);
                      onNotify(`Saved ${selectedMod.name} settings.`);
                    }}
                    className="steel-button-primary w-full h-8 rounded text-[11px] font-semibold cursor-pointer"
                  >
                    Apply Settings
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'loading' && (
        <div className="steel-surface rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/[0.06] flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#F5F6F8]">In-Game Resource Loading Screen Preview</h2>
              <p className="text-[11px] text-[#9097A3]">
                Steel-branded Fabric reload overlay shown during startup, resource packs, world loads, and dimension transitions.
              </p>
            </div>
            <span className="text-[10px] font-mono text-[#FFA356] px-2 py-0.5 rounded bg-white/[0.04]">
              STEEL CORE HOOK
            </span>
          </div>

          <div className="relative h-[360px] bg-[#07080A] flex flex-col items-center justify-center gap-5 overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute w-[420px] h-[420px] rounded-full opacity-25"
              style={{
                background: 'radial-gradient(circle, rgba(255,120,24,0.28) 0%, transparent 70%)',
              }}
            />
            {Array.from({ length: 10 }).map((_, i) => (
              <span
                key={i}
                aria-hidden="true"
                className="pointer-events-none absolute w-1 h-1 rounded-[1px] bg-[#FFA356]/55"
                style={{
                  left: `${12 + i * 8}%`,
                  top: `${24 + (i % 3) * 22}%`,
                  animation: `subtleDrift ${3.5 + (i % 3)}s ease-in-out ${i * -0.4}s infinite`,
                }}
              />
            ))}
            <div className="relative z-10">
              <SteelLogo size={64} animated={!state.settings.reducedMotion} />
            </div>
            <div className="text-center space-y-1 z-10">
              <p className="text-xs font-semibold tracking-[0.28em] uppercase text-[#F5F6F8]">
                STEEL CLIENT
              </p>
              <p className="text-[11px] font-mono text-[#9097A3]">
                Reloading Minecraft 1.21.11 resources &amp; shader atlas...
              </p>
            </div>
            <div className="w-72 max-w-[82%] h-1.5 rounded-full bg-[#181B22] overflow-hidden relative z-10">
              <div className="h-full w-1/3 rounded-full bg-gradient-to-r from-[#FF7818] via-[#FFA356] to-[#FF7818] animate-resource-shimmer" />
            </div>
            <p className="text-[10px] font-mono text-[#9097A3]/80 z-10">
              Live progress driven by Fabric ReloadableResourceManager on Windows Java 21
            </p>
          </div>
        </div>
      )}

      {tab === 'discord' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="steel-surface rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#F4F5F7]">Discord Rich Presence</h2>
            <label className="flex items-center justify-between text-xs text-[#F4F5F7]">
              <span>Enable Rich Presence</span>
              <input
                type="checkbox"
                checked={state.settings.discordRichPresence}
                onChange={(e) => onUpdateSettings({ discordRichPresence: e.target.checked })}
                className="accent-[#FF7924]"
              />
            </label>
            <label className="flex items-center justify-between text-xs text-[#F4F5F7]">
              <span>Hide server address</span>
              <input
                type="checkbox"
                checked={state.settings.discordHideServer}
                onChange={(e) => onUpdateSettings({ discordHideServer: e.target.checked })}
                className="accent-[#FF7924]"
              />
            </label>
            <label className="flex items-center justify-between text-xs text-[#F4F5F7]">
              <span>Hide player username</span>
              <input
                type="checkbox"
                checked={state.settings.discordHideUsername}
                onChange={(e) => onUpdateSettings({ discordHideUsername: e.target.checked })}
                className="accent-[#FF7924]"
              />
            </label>
            <div>
              <label className="block text-xs text-[#828894] mb-1">Discord OAuth2 Application Client ID</label>
              <input
                type="text"
                value={state.settings.discordClientId}
                onChange={(e) => onUpdateSettings({ discordClientId: e.target.value })}
                placeholder="Configured in .env for production"
                className="steel-input w-full h-9 rounded-lg px-3 text-xs font-mono"
              />
            </div>
          </div>

          <div className="steel-surface rounded-xl p-5 space-y-3">
            <h2 className="text-xs font-semibold text-[#828894]">Live Activity Preview</h2>
            <div className="rounded-lg bg-[#0D0E11] border border-white/[0.08] p-4 flex items-start gap-3">
              <div className="w-12 h-12 rounded-lg bg-[#FF7924]/20 border border-[#FF7924]/50 flex items-center justify-center font-display font-bold text-[#FF9A52]">
                SC
              </div>
              <div>
                <p className="text-sm font-semibold text-[#F4F5F7]">Steel Client</p>
                <p className="text-xs text-[#C7CDD6]">Playing Minecraft 1.21.11</p>
                <p className="text-[11px] text-[#828894] mt-0.5">
                  {state.settings.discordHideServer ? 'Multiplayer (Hidden)' : 'Multiplayer · mc.hypixel.net'}
                </p>
              </div>
            </div>
            <p className="text-[11px] text-[#828894]">
              Rich Presence connects safely through Discord IPC in the Windows desktop build and fails gracefully if Discord is not running.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

interface AccountManagerViewProps {
  state: LauncherState;
  envConfig: { microsoftConfigured: boolean; discordConfigured: boolean };
  onCreateOffline: (username: string, skinType: 'classic' | 'slim') => Promise<{ ok: boolean; error?: string }>;
  onActivateAccount: (id: string) => Promise<void>;
  onDeleteAccount: (id: string) => Promise<void>;
  onSteelAuth: (mode: 'register' | 'login' | 'logout', payload?: { username?: string; email?: string; password?: string }) => Promise<{ ok: boolean; error?: string }>;
  onUpdateSettings: (patch: Partial<SteelSettings>) => Promise<void>;
}

export function AccountManagerView({
  state,
  envConfig,
  onCreateOffline,
  onActivateAccount,
  onDeleteAccount,
  onSteelAuth,
  onUpdateSettings,
}: AccountManagerViewProps) {
  const [offlineName, setOfflineName] = useState('');
  const [skinType, setSkinType] = useState<'classic' | 'slim'>('classic');
  const [offlineErr, setOfflineErr] = useState<string | null>(null);

  const [authMode, setAuthMode] = useState<'login' | 'register'>('register');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [steelName, setSteelName] = useState('');
  const [authErr, setAuthErr] = useState<string | null>(null);

  const steelUser: SteelUser | null = state.steelUser;

  const handleOfflineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateMinecraftUsername(offlineName);
    if (!check.valid) {
      setOfflineErr(check.error || 'Invalid username');
      return;
    }
    const res = await onCreateOffline(offlineName.trim(), skinType);
    if (res.ok) {
      setOfflineName('');
      setOfflineErr(null);
    } else {
      setOfflineErr(res.error || 'Could not create profile');
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="border-b border-white/[0.08] pb-4">
        <p className="text-xs text-[#828894]">Clearly Separated Verified &amp; Offline Identity Namespaces</p>
        <h1 className="font-display text-3xl font-bold text-[#F4F5F7] mt-1">Account Manager</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Microsoft Official OAuth */}
        <section className="steel-surface rounded-xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#F4F5F7] flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#22C55E]" />
                Microsoft Account (Official OAuth)
              </h2>
              <p className="text-xs text-[#828894] mt-1 leading-relaxed">
                Steel Client never asks for your Microsoft password. Verified login uses official Xbox Live &amp; Minecraft entitlement APIs.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-[#101114] border border-white/[0.06] text-xs space-y-2">
            <p className="text-[#C7CDD6]">
              Status:{' '}
              <span className={envConfig.microsoftConfigured ? 'text-[#22C55E]' : 'text-[#FF9A52]'}>
                {envConfig.microsoftConfigured ? 'Azure Client ID Configured' : 'Azure Client ID Required (.env)'}
              </span>
            </p>
            <label className="block text-[11px] text-[#828894]">
              Microsoft Entra / Azure Application Client ID
            </label>
            <input
              type="text"
              value={state.settings.microsoftClientId}
              onChange={(e) => onUpdateSettings({ microsoftClientId: e.target.value })}
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              className="steel-input w-full h-9 rounded-lg px-3 text-xs font-mono"
            />
          </div>
          <p className="text-[11px] text-[#828894]">
            Set <code className="font-mono text-[#C7CDD6]">MICROSOFT_CLIENT_ID</code> in the Windows launcher environment to enable interactive Microsoft sign-in and entitlement checks.
          </p>
        </section>

        {/* Steel Account (Cosmetics / Social Backend) */}
        <section className="steel-surface rounded-xl p-5 space-y-4">
          <h2 className="text-base font-semibold text-[#F4F5F7] flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-[#FF7924]" />
            Steel Client Account
          </h2>
          {steelUser ? (
            <div className="p-4 rounded-lg bg-[#101114] border border-[#22C55E]/30 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#F4F5F7]">{steelUser.username}</p>
                <p className="text-xs text-[#828894]">{steelUser.email} · {steelUser.role}</p>
              </div>
              <button
                onClick={() => onSteelAuth('logout')}
                className="h-8 px-3 rounded-md bg-[#22252D] text-xs text-[#F4F5F7] flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          ) : (
            <form
              className="space-y-3"
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await onSteelAuth(authMode, { username: steelName, email, password });
                if (!res.ok) setAuthErr(res.error || 'Authentication failed');
                else {
                  setAuthErr(null);
                  setPassword('');
                }
              }}
            >
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#101114] border border-white/[0.07] w-fit">
                <button
                  type="button"
                  onClick={() => setAuthMode('register')}
                  className={`px-3 py-1 rounded text-xs ${authMode === 'register' ? 'bg-[#22252D] text-[#F4F5F7]' : 'text-[#828894]'}`}
                >
                  Register
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className={`px-3 py-1 rounded text-xs ${authMode === 'login' ? 'bg-[#22252D] text-[#F4F5F7]' : 'text-[#828894]'}`}
                >
                  Sign In
                </button>
              </div>
              {authMode === 'register' && (
                <input
                  type="text"
                  value={steelName}
                  onChange={(e) => setSteelName(e.target.value)}
                  placeholder="Steel Username"
                  className="steel-input w-full h-9 rounded-lg px-3 text-xs"
                  required
                />
              )}
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="steel-input w-full h-9 rounded-lg px-3 text-xs"
                required
              />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (8+ characters)"
                className="steel-input w-full h-9 rounded-lg px-3 text-xs"
                required
              />
              {authErr && <p className="text-xs text-[#EF4444]">{authErr}</p>}
              <button type="submit" className="steel-button-primary h-9 px-4 rounded-lg text-xs font-semibold cursor-pointer">
                {authMode === 'register' ? 'Create Steel Account' : 'Sign In'}
              </button>
            </form>
          )}
        </section>
      </div>

      {/* Offline / Non-Premium Local Profiles */}
      <section className="steel-surface rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#F4F5F7]">Offline / Local Profiles</h2>
            <p className="text-xs text-[#828894] mt-0.5">
              For permitted local singleplayer/LAN worlds and servers that explicitly allow offline authentication. Clearly labeled as unverified.
            </p>
          </div>
          <form onSubmit={handleOfflineSubmit} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={offlineName}
              onChange={(e) => setOfflineName(e.target.value)}
              placeholder="Local username (3-16)"
              aria-label="New offline username"
              className="steel-input h-9 rounded-lg px-3 text-xs w-44"
            />
            <select
              value={skinType}
              onChange={(e) => setSkinType(e.target.value as 'classic' | 'slim')}
              className="steel-input h-9 rounded-lg px-2 text-xs"
            >
              <option value="classic">Classic</option>
              <option value="slim">Slim</option>
            </select>
            <button type="submit" className="steel-button-primary h-9 px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
              <UserPlus className="w-3.5 h-3.5" />
              Create Profile
            </button>
          </form>
        </div>

        {offlineErr && <p className="text-xs text-[#EF4444]">{offlineErr}</p>}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {state.accounts.map((acc: AccountProfile) => (
            <div
              key={acc.id}
              className={`p-3.5 rounded-lg border flex items-center justify-between gap-3 ${
                acc.active ? 'bg-[#1E2128] border-[#FF7924]/60' : 'bg-[#101114] border-white/[0.06]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={renderSkinHeadDataUrl(acc.skinPresetId, acc.customSkinDataUrl)}
                  alt={`${acc.username} avatar`}
                  className="w-8 h-8 rounded-[3px] pixelated bg-[#08090B] shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-semibold text-[#F4F5F7] truncate">{acc.username}</p>
                    <span className="text-[10px] text-[#FF9A52]">
                      · {acc.verified ? 'Verified' : 'Offline'}
                    </span>
                  </div>
                  <p className="text-[10px] font-mono text-[#828894] truncate mt-0.5">{acc.uuid}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {acc.active ? (
                  <CheckCircle2 className="w-4 h-4 text-[#22C55E]" />
                ) : (
                  <button
                    onClick={() => onActivateAccount(acc.id)}
                    className="h-7 px-2.5 rounded bg-[#22252D] text-[11px] text-[#F4F5F7]"
                  >
                    Use
                  </button>
                )}
                <button
                  onClick={() => onDeleteAccount(acc.id)}
                  aria-label={`Delete account ${acc.username}`}
                  className="p-1.5 text-[#828894] hover:text-[#EF4444]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
