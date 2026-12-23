import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Loader2,
  Square,
  Terminal,
  X,
} from 'lucide-react';
import { formatBytes } from '../utils/steelLogic';
import { McFaceAvatar } from './McFaceAvatar';
import { SteelLogo } from './SteelLogo';
import { getArtworkByKey } from './CinematicHeader';

export interface LaunchStageState {
  index: number;
  label: string;
  detail: string;
  progress: number;
  speedBps: number;
  downloadedBytes: number;
  totalBytes: number;
  status: 'idle' | 'running' | 'ready' | 'error' | 'cancelled';
  logs: string[];
  error?: string;
}

export const LAUNCH_STAGES = [
  'Checking game files',
  'Resolving Mojang manifest',
  'Resolving Fabric dependencies',
  'Verifying SHA-1 checksums',
  'Preparing Java 21 runtime',
  'Loading profile mods',
  'Applying optimization flags',
  'Starting Minecraft',
];

interface LaunchDrawerProps {
  launch: LaunchStageState;
  profileName: string;
  mcVersion: string;
  loader: string;
  username: string;
  skinPresetId: string;
  customSkinDataUrl?: string;
  onCancel: () => void;
  onClose: () => void;
  onOpenDownload?: () => void;
}

export function LaunchDrawer({
  launch,
  profileName,
  mcVersion,
  loader,
  username,
  skinPresetId,
  customSkinDataUrl,
  onCancel,
  onClose,
  onOpenDownload,
}: LaunchDrawerProps) {
  const [showLogs, setShowLogs] = useState(false);

  const etaSec =
    launch.speedBps > 0 && launch.totalBytes > launch.downloadedBytes
      ? Math.ceil((launch.totalBytes - launch.downloadedBytes) / launch.speedBps)
      : 0;

  const art = getArtworkByKey(`${profileName} ${loader}`);

  return (
    <AnimatePresence>
      {launch.status !== 'idle' && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Minecraft Launch Progress"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[85] bg-[#07080A] flex flex-col items-center justify-center p-5 overflow-hidden"
        >
          {/* Fullscreen Environment Backdrop */}
          <img
            src={art.src}
            alt=""
            className="absolute inset-0 w-full h-full object-cover object-center opacity-50 scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#07080A] via-[#07080A]/68 to-[#07080A]/75" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute w-[540px] h-[540px] rounded-full opacity-25"
            style={{
              background: 'radial-gradient(circle, rgba(255,120,24,0.3) 0%, transparent 70%)',
            }}
          />

          {/* Top Bar */}
          <div className="absolute top-0 inset-x-0 px-5 py-4 flex items-center justify-between z-20">
            <div className="flex items-center gap-2.5">
              <SteelLogo size={24} animated />
              <span className="text-xs font-semibold tracking-[0.2em] uppercase text-[#F5F6F8]">
                Steel Launch Engine
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowLogs((v) => !v)}
                className="h-8 px-3 rounded-lg bg-[#0C0E12]/80 hover:bg-[#1A1E25] border border-white/[0.1] text-xs font-medium text-[#CBD2DC] hover:text-[#F5F6F8] flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Terminal className="w-3.5 h-3.5" />
                Logs
                {showLogs ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
              {launch.status === 'running' ? (
                <button
                  onClick={onCancel}
                  className="h-8 px-3 rounded-lg bg-[#EF4444]/15 hover:bg-[#EF4444]/25 border border-[#EF4444]/35 text-xs font-medium text-[#FCA5A5] flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Square className="w-3 h-3" />
                  Cancel
                </button>
              ) : (
                <button
                  onClick={onClose}
                  aria-label="Close launch progress panel"
                  className="h-8 px-3 rounded-lg bg-[#0C0E12]/80 hover:bg-[#1A1E25] border border-white/[0.1] text-xs font-medium text-[#CBD2DC] hover:text-[#F5F6F8] flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Close
                </button>
              )}
            </div>
          </div>

          {/* Center Cinematic Launch Module */}
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-xl flex flex-col items-center text-center gap-6"
          >
            <div className="relative">
              <SteelLogo size={64} animated={launch.status === 'running'} />
              <div className="absolute -bottom-2 -right-3 w-9 h-9 rounded-lg overflow-hidden border border-white/[0.16] shadow-xl bg-[#0C0E12]">
                <McFaceAvatar
                  skinPresetId={skinPresetId}
                  customSkinDataUrl={customSkinDataUrl}
                  alt={`${username} avatar`}
                  className="w-full h-full"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.2em] text-[#FFA356]">
                {launch.status === 'running' && <Loader2 className="w-3 h-3 animate-spin" />}
                {launch.status === 'ready' && <CheckCircle2 className="w-3.5 h-3.5 text-[#36D399]" />}
                {(launch.status === 'error' || launch.status === 'cancelled') && (
                  <AlertTriangle className="w-3.5 h-3.5 text-[#EF4444]" />
                )}
                <span>
                  {launch.status === 'running'
                    ? `Stage ${Math.min(launch.index + 1, LAUNCH_STAGES.length)} of ${LAUNCH_STAGES.length}`
                    : launch.status === 'ready'
                    ? 'Launch Verified & Ready'
                    : launch.status === 'cancelled'
                    ? 'Launch Cancelled'
                    : 'Launch Failed'}
                </span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F5F6F8]">
                {profileName}
              </h2>
              <p className="text-xs font-mono text-[#CBD2DC]/85 tabular-nums">
                {username} · Minecraft {mcVersion} · <span className="capitalize">{loader}</span>
              </p>
            </div>

            {/* Progress Bar & Real Transfer Telemetry */}
            <div className="w-full space-y-2.5 text-left">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#F5F6F8] font-medium truncate">{launch.label}</span>
                <span className="font-mono tabular-nums text-[#FFA356] font-semibold">
                  {Math.round(launch.progress)}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/[0.08] overflow-hidden border border-white/[0.06]">
                <motion.div
                  className="h-full rounded-full"
                  initial={false}
                  animate={{ width: `${Math.min(100, Math.max(0, launch.progress))}%` }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                  style={{
                    background:
                      launch.status === 'error' || launch.status === 'cancelled'
                        ? '#EF4444'
                        : launch.status === 'ready'
                        ? '#36D399'
                        : 'linear-gradient(90deg, #FF7818, #FFA356)',
                  }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#9097A3] font-mono tabular-nums">
                <span className="truncate">{launch.detail}</span>
                <span className="shrink-0 ml-2">
                  {formatBytes(launch.downloadedBytes)} / {formatBytes(launch.totalBytes)}
                  {launch.speedBps > 0 && ` · ${formatBytes(launch.speedBps)}/s`}
                  {etaSec > 0 && ` · ~${etaSec}s`}
                </span>
              </div>

              <div className="grid grid-cols-8 gap-1.5 pt-1">
                {LAUNCH_STAGES.map((stageLabel, i) => {
                  const done = launch.status === 'ready' || i < launch.index;
                  const current = launch.status === 'running' && i === launch.index;
                  return (
                    <div
                      key={stageLabel}
                      title={stageLabel}
                      className={`h-1 rounded-full transition-colors ${
                        done ? 'bg-[#36D399]' : current ? 'bg-[#FF7818]' : 'bg-white/[0.1]'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Expandable Console Log Drawer */}
            <AnimatePresence>
              {showLogs && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="w-full overflow-hidden"
                >
                  <div className="rounded-xl bg-[#07080A]/90 border border-white/[0.08] p-3.5 max-h-40 overflow-y-auto font-mono text-[11px] leading-relaxed text-[#CBD2DC] text-left">
                    {launch.logs.map((line, i) => (
                      <div key={i} className="whitespace-pre-wrap break-all">
                        {line}
                      </div>
                    ))}
                    {launch.error && <div className="text-[#EF4444] mt-1">{launch.error}</div>}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Honest Ready Action Bar */}
            {launch.status === 'ready' && (
              <div className="w-full rounded-xl border border-white/[0.1] bg-[#0C0E12]/85 p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-left">
                <p className="text-[11.5px] leading-relaxed text-[#CBD2DC]">
                  Live Mojang &amp; Fabric launch plan verified. Native <span className="font-mono text-[#F5F6F8]">java.exe</span> execution runs in the Windows desktop app.
                </p>
                {onOpenDownload && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenDownload();
                    }}
                    className="steel-button-primary h-9 px-4 rounded-lg text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Get Windows App
                  </button>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
