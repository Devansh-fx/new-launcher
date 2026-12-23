import { useMemo } from 'react';
import { Cpu, HardDrive, Play, ShieldCheck, Sliders, Terminal } from 'lucide-react';
import {
  computeSafeRamMb,
  detectModConflicts,
  generateJvmArguments,
  recommendPerformancePreset,
} from '../utils/steelLogic';
import type {
  AccountProfile,
  HardwareInfo,
  LauncherState,
  MinecraftProfile,
  PerformancePreset,
} from '../types/steel';

interface PlayViewProps {
  state: LauncherState;
  activeAccount: AccountProfile;
  activeProfile: MinecraftProfile;
  hardware: HardwareInfo;
  isLaunching: boolean;
  onLaunch: () => void;
  onUpdateProfile: (id: string, patch: Partial<MinecraftProfile>) => void;
  onSelectProfile: (id: string) => void;
  onUpdateSettings: (patch: Partial<LauncherState['settings']>) => void;
}

const PRESETS: { id: PerformancePreset; name: string; summary: string }[] = [
  { id: 'potato', name: 'Potato Mode', summary: 'Minimal particles, low render distance, disabled shaders, safe for Windows 10 iGPUs.' },
  { id: 'competitive', name: 'Competitive Mode', summary: 'Low visual distractions, stable frame pacing, lightweight HUD.' },
  { id: 'balanced', name: 'Balanced Mode', summary: 'Automatic hardware-tuned rendering quality and smooth memory profile.' },
  { id: 'ultra', name: 'Ultra Mode', summary: 'Extended render distance, optional shaders, full animated cosmetics.' },
];

export function PlayView({
  state,
  activeAccount,
  activeProfile,
  hardware,
  isLaunching,
  onLaunch,
  onUpdateProfile,
  onSelectProfile,
  onUpdateSettings,
}: PlayViewProps) {
  const recommended = useMemo(() => recommendPerformancePreset(hardware), [hardware]);
  const jvmFlags = useMemo(
    () =>
      generateJvmArguments({
        ramMb: activeProfile.ramMb,
        preset: activeProfile.performancePreset,
        customArgs: activeProfile.jvmArgs,
        mcVersion: activeProfile.mcVersion,
      }),
    [activeProfile]
  );

  const conflicts = useMemo(
    () => detectModConflicts(activeProfile.installedMods, activeProfile.mcVersion),
    [activeProfile]
  );

  const maxRamMb = hardware.deviceMemoryGb ? Math.min(12288, Math.max(4096, hardware.deviceMemoryGb * 768)) : 8192;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <p className="text-xs text-[#828894]">Launch Center · Minecraft Java Edition</p>
          <h1 className="font-display text-3xl font-bold text-[#F4F5F7] mt-1">
            {activeProfile.name}
          </h1>
          <p className="text-xs text-[#C7CDD6] mt-1 font-mono tabular-nums">
            {activeProfile.mcVersion} · {activeProfile.loader} {activeProfile.loaderVersion} ·{' '}
            {activeProfile.installedMods.filter((m) => m.enabled).length} enabled mods ·{' '}
            {activeAccount.username} ({activeAccount.mode})
          </p>
        </div>

        <button
          onClick={onLaunch}
          disabled={isLaunching}
          className="steel-button-primary h-12 px-8 rounded-lg font-display font-bold text-base flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          {isLaunching ? 'Preparing Launch...' : `Launch ${activeProfile.mcVersion}`}
        </button>
      </div>

      {/* Hardware Detection Readout */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="steel-surface rounded-xl p-4">
          <div className="flex items-center gap-2 text-xs text-[#828894]">
            <Cpu className="w-3.5 h-3.5 text-[#FF7924]" />
            CPU Logical Cores
          </div>
          <p className="mt-2 font-mono text-xl font-semibold text-[#F4F5F7] tabular-nums">
            {hardware.cpuCores} cores
          </p>
          <p className="text-[11px] text-[#828894] mt-1 truncate">{hardware.platform}</p>
        </div>
        <div className="steel-surface rounded-xl p-4">
          <div className="flex items-center gap-2 text-xs text-[#828894]">
            <HardDrive className="w-3.5 h-3.5 text-[#FF7924]" />
            Memory Estimate
          </div>
          <p className="mt-2 font-mono text-xl font-semibold text-[#F4F5F7] tabular-nums">
            {hardware.deviceMemoryGb ? `${hardware.deviceMemoryGb} GB` : 'Standard'}
          </p>
          <p className="text-[11px] text-[#828894] mt-1">
            Safe cap: {computeSafeRamMb(hardware.deviceMemoryGb, activeProfile.performancePreset)} MB
          </p>
        </div>
        <div className="steel-surface rounded-xl p-4 md:col-span-2">
          <div className="flex items-center gap-2 text-xs text-[#828894]">
            <Sliders className="w-3.5 h-3.5 text-[#FF7924]" />
            GPU / Renderer &amp; Display
          </div>
          <p className="mt-2 font-mono text-sm font-medium text-[#F4F5F7] truncate">
            {hardware.gpuRenderer}
          </p>
          <p className="text-[11px] text-[#828894] mt-1 font-mono tabular-nums">
            {hardware.screenResolution} · Expected {hardware.javaExpected} · Recommended:{' '}
            <span className="text-[#FF9A52] capitalize">{recommended}</span>
          </p>
        </div>
      </div>

      {/* Conflict Alert if any */}
      {conflicts.length > 0 && (
        <div className="rounded-xl p-4 bg-[#EF4444]/10 border border-[#EF4444]/30 space-y-1">
          <p className="text-xs font-semibold text-[#EF4444]">
            Pre-launch Check: {conflicts.length} mod warning(s)
          </p>
          {conflicts.map((c, i) => (
            <p key={i} className="text-xs text-[#F4F5F7]/90">
              {c.message}
            </p>
          ))}
        </div>
      )}

      {/* Profile Selector & Presets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          <div className="steel-surface rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#F4F5F7]">Performance Presets</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PRESETS.map((preset) => {
                const selected = activeProfile.performancePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() =>
                      onUpdateProfile(activeProfile.id, {
                        performancePreset: preset.id,
                        ramMb: computeSafeRamMb(hardware.deviceMemoryGb, preset.id),
                      })
                    }
                    className={`text-left p-3.5 rounded-lg border transition-colors ${
                      selected
                        ? 'bg-[#FF7924]/12 border-[#FF7924]/60 text-[#F4F5F7]'
                        : 'bg-[#101114] border-white/[0.07] text-[#C7CDD6] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{preset.name}</span>
                      {preset.id === recommended && (
                        <span className="text-[10px] text-[#FF9A52]">Recommended</span>
                      )}
                    </div>
                    <p className="text-xs text-[#828894] mt-1 leading-relaxed">{preset.summary}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Memory & Launch Behavior */}
          <div className="steel-surface rounded-xl p-5 space-y-5">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="ram-slider" className="text-sm font-medium text-[#F4F5F7]">
                  Allocated Memory (RAM)
                </label>
                <span className="font-mono text-sm text-[#FF9A52] tabular-nums">
                  {activeProfile.ramMb} MB ({(activeProfile.ramMb / 1024).toFixed(1)} GB)
                </span>
              </div>
              <input
                id="ram-slider"
                type="range"
                min={2048}
                max={maxRamMb}
                step={512}
                value={Math.min(activeProfile.ramMb, maxRamMb)}
                onChange={(e) => onUpdateProfile(activeProfile.id, { ramMb: Number(e.target.value) })}
                className="w-full steel-range"
              />
              <p className="text-[11px] text-[#828894] mt-1">
                Steel Client automatically caps RAM below total system memory to prevent Windows paging freezes.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="launch-behavior" className="block text-xs text-[#828894] mb-1.5">
                  When Minecraft Starts
                </label>
                <select
                  id="launch-behavior"
                  value={state.settings.launchBehavior}
                  onChange={(e) =>
                    onUpdateSettings({
                      launchBehavior: e.target.value as LauncherState['settings']['launchBehavior'],
                    })
                  }
                  className="steel-input w-full h-9 rounded-lg px-2.5 text-xs"
                >
                  <option value="minimize">Minimize launcher</option>
                  <option value="keep-open">Keep launcher open</option>
                  <option value="close">Close launcher</option>
                </select>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-[#101114] border border-white/[0.06]">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#22C55E]" />
                  <div>
                    <p className="text-xs font-medium text-[#F4F5F7]">Server-Safe Mode</p>
                    <p className="text-[10px] text-[#828894]">Locks restricted modules</p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  aria-label="Toggle server-safe mode"
                  checked={activeProfile.serverSafeMode}
                  onChange={(e) =>
                    onUpdateProfile(activeProfile.id, { serverSafeMode: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#FF7924]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Profile List & JVM Flags */}
        <div className="space-y-5">
          <div className="steel-surface rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#F4F5F7]">Instances</h2>
            <div className="space-y-2">
              {state.profiles.map((p) => (
                <button
                  key={p.id}
                  onClick={() => onSelectProfile(p.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors ${
                    p.id === activeProfile.id
                      ? 'bg-[#1E2128] border-[#FF7924]/50 text-[#F4F5F7]'
                      : 'bg-[#101114] border-white/[0.06] text-[#C7CDD6] hover:border-white/20'
                  }`}
                >
                  <p className="text-xs font-semibold truncate">{p.name}</p>
                  <p className="text-[11px] font-mono text-[#828894] tabular-nums">
                    {p.mcVersion} · {p.loader} · {p.installedMods.length} mods
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="steel-surface rounded-xl p-5 space-y-2">
            <h2 className="text-xs font-semibold text-[#F4F5F7] flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-[#FF7924]" />
              Generated Java 21 Arguments
            </h2>
            <pre className="rounded-lg bg-[#08090B] border border-white/[0.07] p-3 text-[10px] leading-relaxed font-mono text-[#C7CDD6] overflow-x-auto max-h-56">
              {jvmFlags.join('\n')}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
