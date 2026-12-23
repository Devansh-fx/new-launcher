import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  HardDrive,
  Info,
  Package,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { CinematicBanner } from './CinematicHeader';
import { MagneticButton } from './SteelMotion';
import { formatBytes } from '../utils/steelLogic';

export interface ReleaseArtifactStatus {
  id: 'setup-exe' | 'portable-exe' | 'core-jar' | 'workflow-yml';
  fileName: string;
  label: string;
  description: string;
  platform: string;
  available: boolean;
  version?: string;
  sizeBytes?: number;
  sha256?: string;
  downloadUrl?: string;
  external?: boolean;
}

export interface ReleaseStatusPayload {
  version: string;
  source?: 'local' | 'github' | 'external' | 'none';
  githubRepo?: string | null;
  releaseUrl?: string | null;
  githubError?: string | null;
  hostPlatform: string;
  hostArch: string;
  tauriProjectReady?: boolean;
  fabricProjectReady?: boolean;
  workflowReady?: boolean;
  releaseDirExists: boolean;
  externalBaseUrl: string | null;
  artifacts: ReleaseArtifactStatus[];
}

interface WindowsDownloadModalProps {
  open: boolean;
  onClose: () => void;
  onNotify: (msg: string) => void;
  disabledMotion?: boolean;
}

const STORAGE_REPO_KEY = 'steel_github_release_repo';

export function WindowsDownloadModal({
  open,
  onClose,
  onNotify,
  disabledMotion = false,
}: WindowsDownloadModalProps) {
  const [status, setStatus] = useState<ReleaseStatusPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [repoInput, setRepoInput] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_REPO_KEY) || '';
    } catch {
      return '';
    }
  });

  const fetchStatus = useCallback(async (repoOverride?: string) => {
    setLoading(true);
    const repo = (repoOverride ?? repoInput).trim();
    const qs = repo ? `?repo=${encodeURIComponent(repo)}` : '';
    try {
      const resp = await fetch(`/api/release/status${qs}`);
      const data = (await resp.json()) as ReleaseStatusPayload;
      setStatus(data);
    } catch {
      setStatus(null);
    } finally {
      setLoading(false);
    }
  }, [repoInput]);

  useEffect(() => {
    if (!open) return;
    fetchStatus();
  }, [open]);

  const handleCheckRepo = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = repoInput.trim();
    try {
      if (clean) localStorage.setItem(STORAGE_REPO_KEY, clean);
      else localStorage.removeItem(STORAGE_REPO_KEY);
    } catch {
      // ignore storage errors
    }
    await fetchStatus(clean);
  };

  const handleCopy = (key: string, text: string, label: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    onNotify(label);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleDownload = (art: ReleaseArtifactStatus) => {
    if (!art.available || !art.downloadUrl) return;
    const a = document.createElement('a');
    a.href = art.downloadUrl;
    a.download = art.fileName;
    if (art.external) {
      a.target = '_blank';
      a.rel = 'noreferrer';
    }
    document.body.appendChild(a);
    a.click();
    a.remove();
    onNotify(`Starting download: ${art.fileName}`);
  };

  const binaries = (status?.artifacts || []).filter((a) => a.id !== 'workflow-yml');
  const workflowArt = (status?.artifacts || []).find((a) => a.id === 'workflow-yml');
  const anyBinaryReady = binaries.some((a) => a.available);

  const releaseCommands = `git tag v5.0.0 && git push origin v5.0.0`;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Download Steel Client Windows Installer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[90] bg-black/80 flex items-center justify-center p-4"
        >
          <motion.div
            initial={disabledMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl bg-[#0A0C10] border border-white/[0.1] shadow-[0_32px_90px_-20px_rgba(0,0,0,0.95)] overflow-hidden max-h-[90vh] flex flex-col"
          >
            <div className="p-4 pb-0 relative">
              <button
                onClick={onClose}
                aria-label="Close download modal"
                className="absolute right-6 top-6 z-20 w-8 h-8 rounded-lg bg-[#07080A]/75 hover:bg-[#1A1E25] border border-white/[0.1] text-[#CBD2DC] hover:text-[#F5F6F8] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <CinematicBanner
                artwork="steel-citadel"
                compact
                disabledMotion={disabledMotion}
                eyebrow="Windows 10 / 11 x64"
                eyebrowMeta={status?.version ? `${status.version}` : 'Release Center'}
                title="Download Steel Client"
                subtitle="Native Tauri 2 installer, standalone portable executable, and Steel Core Fabric 1.21.11 mod."
              />
            </div>

            <div className="px-5 py-4 overflow-y-auto space-y-3">
              {/* Connect GitHub Release Repo */}
              <form
                onSubmit={handleCheckRepo}
                className="rounded-xl border border-white/[0.08] bg-[#0C0E12]/90 p-2.5 flex flex-col sm:flex-row sm:items-center gap-2"
              >
                <input
                  type="text"
                  value={repoInput}
                  onChange={(e) => setRepoInput(e.target.value)}
                  placeholder="GitHub repo (e.g. yourname/steel-client)"
                  aria-label="GitHub repository for releases"
                  className="steel-input flex-1 h-8 px-3 rounded-lg text-xs font-mono"
                />
                <button
                  type="submit"
                  className="h-8 px-3 rounded-lg bg-[#1A1E25] hover:bg-[#232833] border border-white/[0.1] text-xs font-medium text-[#F5F6F8] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
                  Check Releases
                </button>
                {status?.releaseUrl && (
                  <a
                    href={status.releaseUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="h-8 px-2.5 rounded-lg bg-[#FF7818]/12 border border-[#FF7818]/35 text-[11px] font-medium text-[#FFA356] flex items-center gap-1 whitespace-nowrap"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Release
                  </a>
                )}
              </form>

              {status?.githubError && (
                <p className="text-[11px] text-[#FCA5A5] font-mono px-1">{status.githubError}</p>
              )}

              {/* Real Build Project Readiness */}
              {status && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] px-1">
                  {[
                    { ok: status.tauriProjectReady, label: 'src-tauri/ (Tauri 2)' },
                    { ok: status.fabricProjectReady, label: 'steel-core/ (Fabric 1.21.11)' },
                    { ok: status.workflowReady, label: 'windows-release.yml (CI)' },
                  ].map((check) => (
                    <span
                      key={check.label}
                      className={`inline-flex items-center gap-1 font-mono ${
                        check.ok ? 'text-[#36D399]' : 'text-[#9097A3]'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {check.label}
                    </span>
                  ))}
                </div>
              )}

              {loading && !status ? (
                <div className="space-y-2">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="h-[68px] rounded-xl bg-white/[0.03] border border-white/[0.06] animate-pulse"
                    />
                  ))}
                </div>
              ) : (
                <>
                  {/* Release Artifacts */}
                  <div className="space-y-2">
                    {binaries.map((art) => (
                      <div
                        key={art.id}
                        className={`rounded-xl border px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                          art.available
                            ? 'border-[#36D399]/45 bg-[#12151A]'
                            : 'border-white/[0.07] bg-[#0C0E12]/90'
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
                              art.available
                                ? 'bg-[#36D399]/12 border-[#36D399]/40 text-[#36D399]'
                                : 'bg-white/[0.04] border-white/[0.08] text-[#9097A3]'
                            }`}
                          >
                            {art.id === 'core-jar' ? (
                              <Package className="w-5 h-5" />
                            ) : (
                              <HardDrive className="w-5 h-5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-semibold text-[#F5F6F8] font-mono truncate">
                                {art.fileName}
                              </p>
                              <span
                                className={`text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                                  art.available
                                    ? 'bg-[#36D399]/12 border-[#36D399]/40 text-[#36D399]'
                                    : 'bg-white/[0.04] border-white/[0.08] text-[#9097A3]'
                                }`}
                              >
                                {art.available ? 'AVAILABLE' : 'NOT BUILT'}
                              </span>
                            </div>
                            <p className="text-xs text-[#9097A3] mt-0.5">{art.description}</p>
                            {art.available ? (
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] font-mono text-[#CBD2DC]/80 mt-1 tabular-nums">
                                {art.version && <span>{art.version}</span>}
                                {art.sizeBytes ? <span>· {formatBytes(art.sizeBytes)}</span> : null}
                                {art.sha256 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopy(art.id, art.sha256!, `Copied SHA-256 for ${art.fileName}`)
                                    }
                                    className="text-[#FFA356] hover:underline cursor-pointer"
                                    title={art.sha256}
                                  >
                                    · SHA-256 {art.sha256.slice(0, 12)}…
                                  </button>
                                )}
                              </div>
                            ) : (
                              <p className="text-[10.5px] font-mono text-[#9097A3]/80 mt-1">
                                Target: {art.platform}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="shrink-0">
                          {art.available ? (
                            <MagneticButton
                              disabledMotion={disabledMotion}
                              onClick={() => handleDownload(art)}
                              className="steel-button-primary h-9 px-4 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                            >
                              {art.external ? (
                                <ExternalLink className="w-3.5 h-3.5" />
                              ) : (
                                <Download className="w-3.5 h-3.5" />
                              )}
                              Download
                            </MagneticButton>
                          ) : (
                            <button
                              disabled
                              className="h-9 px-3.5 rounded-lg bg-white/[0.03] border border-white/[0.07] text-[11px] font-medium text-[#9097A3]/70 cursor-not-allowed whitespace-nowrap"
                            >
                              Awaiting CI Release
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Honest Environment Notice + One-Click Release Instructions */}
                  {!anyBinaryReady ? (
                    <div className="rounded-xl border border-[#FF7818]/25 bg-[#FF7818]/[0.05] p-4 space-y-3">
                      <div className="flex items-start gap-2.5">
                        <Info className="w-4 h-4 text-[#FFA356] shrink-0 mt-0.5" />
                        <div className="text-xs text-[#CBD2DC] space-y-1 leading-relaxed">
                          <p className="font-semibold text-[#F5F6F8]">
                            Build projects are ready — push to GitHub to compile real Windows binaries.
                          </p>
                          <p className="text-[#9097A3]">
                            This cloud runtime is <span className="font-mono text-[#CBD2DC]">{status?.hostPlatform} ({status?.hostArch})</span> without Rust, Java 21, Gradle, or NSIS, so binaries cannot be compiled here. Export this app to GitHub, run <span className="font-mono text-[#CBD2DC]">{releaseCommands}</span>, and enter your <span className="font-mono text-[#CBD2DC]">owner/repo</span> above (or set <span className="font-mono text-[#CBD2DC]">STEEL_GITHUB_REPO</span>) so all three buttons switch to <span className="text-[#36D399] font-mono">AVAILABLE</span> automatically.
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {workflowArt?.available && (
                          <button
                            onClick={() => handleDownload(workflowArt)}
                            className="steel-button-primary h-8 px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                          >
                            <FileCode2 className="w-3.5 h-3.5" />
                            Download windows-release.yml
                          </button>
                        )}
                        <button
                          onClick={() =>
                            handleCopy('tag', releaseCommands, 'Copied git tag release command.')
                          }
                          className="h-8 px-3 rounded-lg bg-[#0C0E12] hover:bg-[#1A1E25] border border-white/[0.1] text-xs font-medium text-[#CBD2DC] hover:text-[#F5F6F8] flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          {copiedKey === 'tag' ? (
                            <Check className="w-3.5 h-3.5 text-[#36D399]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          {copiedKey === 'tag' ? 'Copied' : 'Copy Tag Command'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-xs text-[#36D399] pt-1">
                      <ShieldCheck className="w-4 h-4" />
                      <span>
                        Live compiled release assets loaded from{' '}
                        <span className="font-mono">{status?.source === 'github' ? status.githubRepo : 'this server'}</span>.
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
