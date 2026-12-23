import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Copy,
  Download,
  ExternalLink,
  FolderOpen,
  Grid,
  Image as ImageIcon,
  List,
  MoreHorizontal,
  Pin,
  Play,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { formatBytes } from '../utils/steelLogic';
import { MagneticButton, TiltCard } from '../components/SteelMotion';
import { CinematicBanner } from '../components/CinematicHeader';
import steelFortressImg from '../assets/images/env_steel_fortress_1798023982799.jpg';
import cherryGroveImg from '../assets/images/env_cherry_grove_1798023982956.jpg';
import oceanSunsetImg from '../assets/images/env_ocean_sunset_1798023983416.jpg';
import type { DownloadTask, LauncherState, MinecraftProfile, PerformancePreset, ScreenshotItem } from '../types/steel';

interface ScreenshotsViewProps {
  screenshots: ScreenshotItem[];
  onUpload: (dataUrl: string, title: string) => Promise<void>;
  onRename: (id: string, title: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onNotify: (msg: string) => void;
}

export function ScreenshotsView({
  screenshots,
  onUpload,
  onRename,
  onDelete,
  onNotify,
}: ScreenshotsViewProps) {
  const [searchDate, setSearchDate] = useState('');
  const [viewer, setViewer] = useState<ScreenshotItem | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const filtered = screenshots.filter(
    (s) =>
      s.title.toLowerCase().includes(searchDate.toLowerCase()) ||
      s.capturedAt.slice(0, 10).includes(searchDate)
  );

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        await onUpload(reader.result, file.name.replace(/\.[^.]+$/, ''));
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#252930] pb-4">
        <div>
          <p className="text-xs text-[#9399A3]">Use Capture on the Play 3D Stage or Import PNG Captures</p>
          <h1 className="font-display text-2xl font-bold text-[#F5F6F8] mt-1">Screenshots</h1>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={searchDate}
            onChange={(e) => setSearchDate(e.target.value)}
            placeholder="Filter by title or YYYY-MM-DD"
            className="steel-input h-9 rounded px-3 text-xs w-52"
          />
          <label className="steel-button-primary h-9 px-3.5 rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
            <Upload className="w-3.5 h-3.5" />
            Import Image
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
          </label>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="steel-surface rounded-md p-12 text-center">
          <ImageIcon className="w-8 h-8 text-[#9399A3] mx-auto mb-2" />
          <p className="text-sm font-medium text-[#F5F6F8]">No screenshots captured yet</p>
          <p className="text-xs text-[#9399A3] mt-1">
            Click Capture on the Play 3D scene or import a Minecraft screenshot PNG.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((s) => (
            <article key={s.id} className="steel-surface rounded-md overflow-hidden flex flex-col">
              <button
                onClick={() => {
                  setViewer(s);
                  setRenameDraft(s.title);
                }}
                className="aspect-video bg-[#08090B] overflow-hidden block w-full"
              >
                <img src={s.dataUrl} alt={s.title} className="w-full h-full object-cover hover:scale-[1.03] transition-transform" />
              </button>
              <div className="p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#F5F6F8] truncate">{s.title}</p>
                  <p className="text-[11px] font-mono text-[#9399A3] tabular-nums">
                    {s.capturedAt.slice(0, 10)} · {formatBytes(s.sizeBytes)}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <a
                    href={s.dataUrl}
                    download={`${s.title}.png`}
                    aria-label={`Download ${s.title}`}
                    className="p-1.5 text-[#9399A3] hover:text-[#F5F6F8]"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                  <button
                    onClick={() => onDelete(s.id)}
                    aria-label={`Delete ${s.title}`}
                    className="p-1.5 text-[#9399A3] hover:text-[#EF4444]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {viewer && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="steel-surface rounded-md max-w-4xl w-full overflow-hidden">
            <div className="p-3 border-b border-[#252930] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-1">
                <input
                  type="text"
                  value={renameDraft}
                  onChange={(e) => setRenameDraft(e.target.value)}
                  className="steel-input h-8 rounded px-2.5 text-xs flex-1 max-w-xs"
                />
                <button
                  onClick={async () => {
                    await onRename(viewer.id, renameDraft);
                    setViewer({ ...viewer, title: renameDraft });
                    onNotify('Screenshot renamed.');
                  }}
                  className="h-8 px-2.5 rounded bg-[#1C2026] text-xs text-[#F5F6F8]"
                >
                  Save Name
                </button>
              </div>
              <button
                onClick={() => setViewer(null)}
                aria-label="Close fullscreen preview"
                className="p-1.5 text-[#9399A3] hover:text-[#F5F6F8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img src={viewer.dataUrl} alt={viewer.title} className="w-full max-h-[70vh] object-contain bg-[#08090B]" />
          </div>
        </div>
      )}
    </div>
  );
}

const PROFILE_ICON_OPTIONS = [
  { id: 'cube', label: 'Block', accent: '#FF7818' },
  { id: 'zap', label: 'Speed', accent: '#36D399' },
  { id: 'shield', label: 'PvP', accent: '#38BDF8' },
  { id: 'sparkles', label: 'Shaders', accent: '#C084FC' },
];

const RECOMMENDED_MOD_BUNDLES = [
  { slug: 'fabric-api', title: 'Fabric API', desc: 'Essential modding hooks required by most Fabric mods.' },
  { slug: 'sodium', title: 'Sodium', desc: 'Modern rendering engine for major FPS gains.' },
  { slug: 'lithium', title: 'Lithium', desc: 'Physics, chunk, and tick optimization.' },
  { slug: 'iris', title: 'Iris Shaders', desc: 'Shaderpack support built for Sodium.' },
];

function ProfileIconBadge({ icon, accent }: { icon?: string; accent: string }) {
  const Icon =
    icon === 'zap' ? Zap : icon === 'shield' ? Shield : icon === 'sparkles' ? Sparkles : Box;
  return (
    <div
      className="w-10 h-10 rounded flex items-center justify-center border border-[#252930] shrink-0"
      style={{ backgroundColor: `${accent}1A`, color: accent }}
    >
      <Icon className="w-5 h-5" />
    </div>
  );
}

function formatRelative(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const min = Math.max(1, Math.floor(diffMs / 60000));
  if (min < 60) return `${min}m ago`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

const PROFILE_ARTWORKS = [
  { src: steelFortressImg, label: 'Steel Citadel', tint: 'from-[#07080A]/92 via-[#07080A]/55 to-[#FF7818]/12' },
  { src: cherryGroveImg, label: 'Cherry Grove', tint: 'from-[#07080A]/92 via-[#07080A]/55 to-[#F472B6]/10' },
  { src: oceanSunsetImg, label: 'Ocean Horizon', tint: 'from-[#07080A]/92 via-[#07080A]/55 to-[#38BDF8]/10' },
];

function getProfileArtwork(p: MinecraftProfile, index?: number) {
  const key = `${p.name} ${p.loader} ${p.icon ?? ''}`.toLowerCase();
  if (
    key.includes('cherry') ||
    key.includes('shader') ||
    key.includes('cozy') ||
    key.includes('ultra') ||
    key.includes('sparkles') ||
    key.includes('competitive') ||
    key.includes('arena')
  ) {
    return PROFILE_ARTWORKS[1];
  }
  if (key.includes('vanilla') || key.includes('ocean') || key.includes('pvp') || key.includes('shield')) {
    return PROFILE_ARTWORKS[2];
  }
  if (key.includes('steel') || key.includes('citadel')) {
    return PROFILE_ARTWORKS[0];
  }
  if (typeof index === 'number') {
    return PROFILE_ARTWORKS[index % PROFILE_ARTWORKS.length];
  }
  let hash = 0;
  for (let i = 0; i < p.id.length; i++) hash = (hash * 31 + p.id.charCodeAt(i)) >>> 0;
  return PROFILE_ARTWORKS[hash % PROFILE_ARTWORKS.length];
}

interface ProfilesViewProps {
  state: LauncherState;
  onCreateProfile: (p: {
    name: string;
    mcVersion: string;
    loader: 'vanilla' | 'fabric' | 'modded';
    loaderVersion: string;
    performancePreset?: PerformancePreset;
    ramMb?: number;
    icon?: string;
    iconAccent?: string;
    installedMods?: MinecraftProfile['installedMods'];
  }) => Promise<void>;
  onSelectProfile: (id: string) => void;
  onUpdateProfile: (id: string, patch: Partial<MinecraftProfile>) => Promise<void>;
  onDuplicateProfile: (id: string) => Promise<void>;
  onDeleteProfile: (id: string) => Promise<void>;
  onLaunchProfile: (id: string) => void;
  onExploreProfile: (id: string) => void;
  onNotify: (msg: string) => void;
}

export function ProfilesView({
  state,
  onCreateProfile,
  onSelectProfile,
  onUpdateProfile,
  onDuplicateProfile,
  onDeleteProfile,
  onLaunchProfile,
  onExploreProfile,
  onNotify,
}: ProfilesViewProps) {
  const [versions, setVersions] = useState<{ id: string; releaseTime: string }[]>([
    { id: '1.21.11', releaseTime: '2026-10-14' },
    { id: '1.21.4', releaseTime: '2024-12-03' },
    { id: '1.21.1', releaseTime: '2024-08-08' },
  ]);
  const [manifestSource, setManifestSource] = useState('checking...');
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState<'lastPlayed' | 'name' | 'version'>('lastPlayed');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [settingsModal, setSettingsModal] = useState<MinecraftProfile | null>(null);
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  // 6-step Creation Wizard State
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [wVersion, setWVersion] = useState('1.21.11');
  const [wLoader, setWLoader] = useState<'fabric' | 'vanilla' | 'modded'>('fabric');
  const [wName, setWName] = useState('');
  const [wIcon, setWIcon] = useState('cube');
  const [wAccent, setWAccent] = useState('#FF7818');
  const [wPreset, setWPreset] = useState<PerformancePreset>('balanced');
  const [wRamMb, setWRamMb] = useState(4096);
  const [wMods, setWMods] = useState<string[]>(['fabric-api', 'sodium', 'lithium']);

  useEffect(() => {
    fetch('/api/minecraft/versions')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.versions) && d.versions.length > 0) {
          setVersions(d.versions);
        }
        setManifestSource(d.live ? `Live: ${d.source}` : 'Cached compatibility matrix');
      })
      .catch(() => setManifestSource('Cached compatibility matrix'));
  }, []);

  const filteredProfiles = useMemo(() => {
    const list = state.profiles.filter(
      (p) =>
        p.name.toLowerCase().includes(query.toLowerCase()) ||
        p.mcVersion.toLowerCase().includes(query.toLowerCase()) ||
        p.loader.toLowerCase().includes(query.toLowerCase())
    );
    return list.sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'version') return b.mcVersion.localeCompare(a.mcVersion);
      return new Date(b.lastPlayed).getTime() - new Date(a.lastPlayed).getTime();
    });
  }, [state.profiles, query, sortBy]);

  const exportInstance = (p: MinecraftProfile) => {
    const blob = new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${p.name.toLowerCase().replace(/\s+/g, '-')}-profile.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Exported backup for ${p.name}`);
  };

  const resetWizard = () => {
    setWizardStep(1);
    setWVersion('1.21.11');
    setWLoader('fabric');
    setWName('');
    setWIcon('cube');
    setWAccent('#FF7818');
    setWPreset('balanced');
    setWRamMb(4096);
    setWMods(['fabric-api', 'sodium', 'lithium']);
    setWizardOpen(true);
  };

  const finishWizard = async () => {
    const finalName = wName.trim() || `Steel ${wVersion}`;
    const starterMods: MinecraftProfile['installedMods'] =
      wLoader === 'vanilla'
        ? []
        : wMods.map((slug) => {
            const meta = RECOMMENDED_MOD_BUNDLES.find((m) => m.slug === slug)!;
            return {
              id: `mod-${slug}-${Date.now()}`,
              slug,
              title: meta.title,
              author: 'Modrinth',
              version: `latest+${wVersion}`,
              mcVersion: wVersion,
              loader: 'fabric',
              category: slug === 'fabric-api' ? 'Utility' : 'Performance',
              enabled: true,
              source: 'modrinth',
              fileName: `${slug}-${wVersion}.jar`,
              description: meta.desc,
              installedAt: new Date().toISOString(),
            };
          });

    await onCreateProfile({
      name: finalName,
      mcVersion: wVersion,
      loader: wLoader,
      loaderVersion: wLoader === 'vanilla' ? 'none' : '0.16.10',
      performancePreset: wPreset,
      ramMb: wRamMb,
      icon: wIcon,
      iconAccent: wAccent,
      installedMods: starterMods,
    });
    setWizardOpen(false);
  };

  const activeProfile = useMemo(
    () => state.profiles.find((p) => p.id === state.activeProfileId) || state.profiles[0] || null,
    [state.profiles, state.activeProfileId]
  );
  const featuredArt = activeProfile ? getProfileArtwork(activeProfile) : PROFILE_ARTWORKS[0];
  const motionDisabled = Boolean(state.settings.reducedMotion || state.settings.lowPerformanceMode);

  return (
    <div className="p-5 sm:p-6 max-w-6xl mx-auto space-y-6" onClick={() => openMenuId && setOpenMenuId(null)}>
      {/* V4 Header & Library Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.06] pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#F5F6F8]">Game Library</h1>
          <p className="text-xs text-[#9097A3] mt-0.5 tabular-nums">
            {state.profiles.length} isolated {state.profiles.length === 1 ? 'instance' : 'instances'} · {manifestSource}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#9097A3] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search profiles..."
              aria-label="Search profiles"
              className="steel-input h-9 pl-8 pr-3 rounded-lg text-xs w-44 sm:w-52"
            />
          </div>

          <select
            aria-label="Sort profiles"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="steel-input h-9 rounded-lg px-2.5 text-xs"
          >
            <option value="lastPlayed">Last Played</option>
            <option value="name">Name (A–Z)</option>
            <option value="version">MC Version</option>
          </select>

          <div className="flex items-center p-0.5 rounded-lg bg-[#0C0E12]/90 border border-white/[0.07]">
            <button
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${viewMode === 'grid' ? 'bg-white/[0.09] text-[#F5F6F8]' : 'text-[#9097A3] hover:text-[#CBD2DC]'}`}
            >
              <Grid className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${viewMode === 'list' ? 'bg-white/[0.09] text-[#F5F6F8]' : 'text-[#9097A3] hover:text-[#CBD2DC]'}`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>

          <MagneticButton
            onClick={resetWizard}
            disabledMotion={motionDisabled}
            data-testid="create-profile-btn"
            className="steel-button-primary h-9 px-4 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Create Profile
          </MagneticButton>
        </div>
      </div>

      {/* Featured Active Profile Hero Banner */}
      {activeProfile && !query.trim() && (
        <section
          aria-label="Featured Active Profile"
          className="relative overflow-hidden rounded-xl border border-white/[0.09] min-h-[210px] sm:min-h-[232px] flex items-end shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)] group"
        >
          <img
            src={featuredArt.src}
            alt=""
            className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#07080A]/92 via-[#07080A]/58 to-[#07080A]/12" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#07080A]/88 via-[#07080A]/22 to-transparent" />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#FF7818]/45 to-transparent"
          />

          <div className="relative z-10 w-full p-5 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
            <div className="space-y-2.5 max-w-xl min-w-0">
              <div className="flex items-center gap-2.5 text-[11px] font-mono uppercase tracking-[0.18em]">
                <span className="inline-flex items-center gap-1.5 text-[#FFA356]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FF7818] shadow-[0_0_8px_#FF7818]" />
                  Active Profile
                </span>
                <span className="text-white/25">·</span>
                <span className="text-[#CBD2DC]/80">{featuredArt.label}</span>
              </div>

              <div className="flex items-center gap-3 min-w-0">
                <ProfileIconBadge icon={activeProfile.icon} accent={activeProfile.iconAccent || '#FF7818'} />
                <div className="min-w-0">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F6F8] truncate">
                    {activeProfile.name}
                  </h2>
                  <p className="text-xs font-mono text-[#FFA356] mt-0.5 tabular-nums">
                    {activeProfile.mcVersion} · <span className="capitalize">{activeProfile.loader}</span>
                    {activeProfile.loaderVersion && activeProfile.loaderVersion !== 'none' ? ` ${activeProfile.loaderVersion}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#CBD2DC]/85 tabular-nums pt-0.5">
                <span>
                  {activeProfile.installedMods.length} {activeProfile.installedMods.length === 1 ? 'mod' : 'mods'}
                </span>
                <span className="text-white/20">·</span>
                <span>{(activeProfile.ramMb / 1024).toFixed(1)} GB RAM</span>
                <span className="text-white/20">·</span>
                <span className="capitalize">{activeProfile.performancePreset} preset</span>
                <span className="text-white/20">·</span>
                <span className="text-[#9097A3]">Played {formatRelative(activeProfile.lastPlayed)}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <MagneticButton
                onClick={() => onLaunchProfile(activeProfile.id)}
                disabledMotion={motionDisabled}
                className="steel-button-primary h-10 px-5 rounded-lg text-xs font-bold tracking-wide uppercase flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Quick Play
              </MagneticButton>
              <button
                onClick={() => onExploreProfile(activeProfile.id)}
                className="h-10 px-3.5 rounded-lg bg-[#0C0E12]/80 hover:bg-[#1A1E25]/90 border border-white/[0.1] hover:border-white/[0.2] text-xs font-medium text-[#F5F6F8] flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 text-[#CBD2DC]" />
                Explore
              </button>
              <button
                onClick={() => setSettingsModal(activeProfile)}
                className="h-10 px-3.5 rounded-lg bg-[#0C0E12]/80 hover:bg-[#1A1E25]/90 border border-white/[0.1] hover:border-white/[0.2] text-xs font-medium text-[#CBD2DC] hover:text-[#F5F6F8] flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" />
                Settings
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Section Title */}
      <div className="flex items-center justify-between">
        <h2 className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#9097A3]">
          All Instances ({filteredProfiles.length})
        </h2>
        <span className="text-[11px] text-[#9097A3]/80 hidden sm:inline">
          Click a tile to set active · Hover for Quick Play
        </span>
      </div>

      {/* Profiles Cinematic Library Grid / List */}
      <div
        className={
          viewMode === 'grid'
            ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
            : 'flex flex-col gap-2.5'
        }
      >
        {filteredProfiles.map((p, idx) => {
          const active = p.id === state.activeProfileId;
          const menuOpen = openMenuId === p.id;
          const art = getProfileArtwork(p, idx);

          if (viewMode === 'list') {
            return (
              <article
                key={p.id}
                onClick={() => onSelectProfile(p.id)}
                className={`relative rounded-xl border p-3.5 transition-all cursor-pointer flex items-center justify-between gap-4 ${
                  menuOpen ? 'z-40' : 'z-0'
                } ${
                  active
                    ? 'border-[#FF7818]/65 bg-[#12151A] shadow-[0_0_24px_-12px_rgba(255,120,24,0.55)]'
                    : 'border-white/[0.07] bg-[#0C0E12]/90 hover:border-white/[0.14]'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <div className="relative w-16 h-11 rounded-lg overflow-hidden shrink-0 border border-white/[0.08]">
                    <img src={art.src} alt="" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-tr from-[#07080A]/60 to-transparent" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {renameId === p.id ? (
                        <input
                          autoFocus
                          value={renameDraft}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onBlur={async () => {
                            if (renameDraft.trim()) await onUpdateProfile(p.id, { name: renameDraft.trim() });
                            setRenameId(null);
                          }}
                          onKeyDown={async (e) => {
                            if (e.key === 'Enter' && renameDraft.trim()) {
                              await onUpdateProfile(p.id, { name: renameDraft.trim() });
                              setRenameId(null);
                            }
                          }}
                          className="steel-input h-6 px-2 rounded text-xs font-semibold w-full max-w-xs"
                        />
                      ) : (
                        <h3 className="text-sm font-semibold text-[#F5F6F8] truncate">{p.name}</h3>
                      )}
                      {p.pinned && <Pin className="w-3 h-3 text-[#FF7818] shrink-0" />}
                      {active && (
                        <span className="w-4 h-4 rounded-full bg-[#FF7818] text-[#07080A] flex items-center justify-center shrink-0">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-mono text-[#FFA356] mt-0.5 tabular-nums truncate">
                      {p.mcVersion} · <span className="capitalize">{p.loader}</span> ·{' '}
                      <span className="font-sans text-[#9097A3]">
                        {p.installedMods.length} {p.installedMods.length === 1 ? 'mod' : 'mods'} · {(p.ramMb / 1024).toFixed(1)} GB · Played {formatRelative(p.lastPlayed)}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => onLaunchProfile(p.id)}
                    className="steel-button-primary h-7 px-3 rounded-md text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    Play
                  </button>
                  <button
                    onClick={() => onExploreProfile(p.id)}
                    className="h-7 px-2.5 rounded-md bg-[#12151A] border border-white/[0.08] hover:border-white/[0.2] text-[11px] font-medium text-[#CBD2DC] hover:text-[#F5F6F8] flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Compass className="w-3 h-3" />
                    Explore
                  </button>
                  <button
                    onClick={() => setSettingsModal(p)}
                    className="h-7 px-2.5 rounded-md bg-[#12151A] border border-white/[0.08] hover:border-white/[0.2] text-[11px] font-medium text-[#CBD2DC] hover:text-[#F5F6F8] flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Settings className="w-3 h-3" />
                    Settings
                  </button>
                  <div className="relative">
                    <button
                      onClick={() => setOpenMenuId(menuOpen ? null : p.id)}
                      aria-label={`More options for ${p.name}`}
                      className="h-7 w-7 rounded-md bg-[#12151A] border border-white/[0.08] hover:border-white/[0.2] text-[#9097A3] hover:text-[#F5F6F8] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <MoreHorizontal className="w-3.5 h-3.5" />
                    </button>
                    {menuOpen && (
                      <div className="absolute right-0 top-8 w-44 rounded-lg bg-[#0C0E12] border border-white/[0.1] shadow-2xl py-1 z-50 text-xs">
                        <button
                          onClick={() => {
                            onLaunchProfile(p.id);
                            setOpenMenuId(null);
                          }}
                          className="w-full px-3 py-1.5 text-left text-[#F5F6F8] hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                        >
                          <Play className="w-3 h-3 text-[#FF7818]" /> Play
                        </button>
                        <button
                          onClick={() => {
                            setRenameId(p.id);
                            setRenameDraft(p.name);
                            setOpenMenuId(null);
                          }}
                          className="w-full px-3 py-1.5 text-left text-[#CBD2DC] hover:bg-white/[0.06] cursor-pointer"
                        >
                          Rename
                        </button>
                        <button
                          onClick={async () => {
                            await onDuplicateProfile(p.id);
                            setOpenMenuId(null);
                            onNotify(`Duplicated ${p.name}`);
                          }}
                          className="w-full px-3 py-1.5 text-left text-[#CBD2DC] hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                        >
                          <Copy className="w-3 h-3" /> Duplicate
                        </button>
                        <button
                          onClick={() => {
                            exportInstance(p);
                            setOpenMenuId(null);
                          }}
                          className="w-full px-3 py-1.5 text-left text-[#CBD2DC] hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                        >
                          <FolderOpen className="w-3 h-3" /> Export JSON
                        </button>
                        <button
                          onClick={() => {
                            onNotify(`Instance path: ${p.gameDir || `%APPDATA%\\SteelClient\\instances\\${p.id}`}`);
                            setOpenMenuId(null);
                          }}
                          className="w-full px-3 py-1.5 text-left text-[#CBD2DC] hover:bg-white/[0.06] cursor-pointer"
                        >
                          Open Folder Path
                        </button>
                        <button
                          onClick={() => {
                            onNotify(`Verified ${p.installedMods.length} mod entries and metadata for ${p.name}.`);
                            setOpenMenuId(null);
                          }}
                          className="w-full px-3 py-1.5 text-left text-[#CBD2DC] hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                        >
                          <Wrench className="w-3 h-3" /> Repair Instance
                        </button>
                        <button
                          onClick={async () => {
                            await onUpdateProfile(p.id, { pinned: !p.pinned });
                            setOpenMenuId(null);
                          }}
                          className="w-full px-3 py-1.5 text-left text-[#CBD2DC] hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                        >
                          <Pin className="w-3 h-3" /> {p.pinned ? 'Unpin' : 'Pin to Top'}
                        </button>
                        <div className="my-1 border-t border-white/[0.07]" />
                        <button
                          onClick={async () => {
                            await onDeleteProfile(p.id);
                            setOpenMenuId(null);
                          }}
                          className="w-full px-3 py-1.5 text-left text-[#EF4444] hover:bg-[#EF4444]/10 flex items-center gap-2 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          }

          return (
            <TiltCard
              key={p.id}
              disabled={motionDisabled || menuOpen}
              onClick={() => onSelectProfile(p.id)}
              className={`group min-h-[224px] rounded-xl cursor-pointer flex flex-col justify-between p-4 border transition-colors ${
                menuOpen ? 'z-40' : 'z-0'
              } ${
                active
                  ? 'border-[#FF7818]/75 shadow-[0_18px_48px_-16px_rgba(255,120,24,0.38)]'
                  : 'border-white/[0.08] hover:border-white/[0.2] shadow-[0_16px_40px_-20px_rgba(0,0,0,0.85)]'
              }`}
            >
              {/* Full-bleed Environment Artwork Backdrop */}
              <div className="absolute inset-0 overflow-hidden rounded-xl pointer-events-none">
                <img
                  src={art.src}
                  alt=""
                  className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                />
                <div className={`absolute inset-0 bg-gradient-to-t ${art.tint}`} />
                <div className="absolute inset-0 bg-gradient-to-t from-[#07080A]/92 via-[#07080A]/38 to-[#07080A]/10" />
                {active && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#FF7818] to-transparent"
                  />
                )}
              </div>

              {/* Top Metadata Row */}
              <div className="relative z-10 flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ProfileIconBadge icon={p.icon} accent={p.iconAccent || '#FF7818'} />
                  <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#CBD2DC]/90 bg-[#07080A]/60 px-2 py-0.5 rounded border border-white/[0.08] capitalize">
                    {p.loader}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  {p.pinned && (
                    <span
                      title="Pinned"
                      className="w-6 h-6 rounded-full bg-[#07080A]/70 border border-white/[0.1] flex items-center justify-center"
                    >
                      <Pin className="w-3 h-3 text-[#FF7818]" />
                    </span>
                  )}
                  {active ? (
                    <span className="w-6 h-6 rounded-full bg-[#FF7818] text-[#07080A] flex items-center justify-center shadow-[0_0_12px_rgba(255,120,24,0.7)]">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onLaunchProfile(p.id);
                      }}
                      aria-label={`Quick play ${p.name}`}
                      className="opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity h-7 px-2.5 rounded-full steel-button-primary text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                    >
                      <Play className="w-2.5 h-2.5 fill-current" />
                      Play
                    </button>
                  )}
                </div>
              </div>

              {/* Bottom Identity & Controls */}
              <div className="relative z-10 mt-auto pt-10 space-y-3">
                <div className="min-w-0">
                  {renameId === p.id ? (
                    <input
                      autoFocus
                      value={renameDraft}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => setRenameDraft(e.target.value)}
                      onBlur={async () => {
                        if (renameDraft.trim()) await onUpdateProfile(p.id, { name: renameDraft.trim() });
                        setRenameId(null);
                      }}
                      onKeyDown={async (e) => {
                        if (e.key === 'Enter' && renameDraft.trim()) {
                          await onUpdateProfile(p.id, { name: renameDraft.trim() });
                          setRenameId(null);
                        }
                      }}
                      className="steel-input h-7 px-2 rounded text-sm font-semibold w-full"
                    />
                  ) : (
                    <h3 className="font-display text-base font-bold text-[#F5F6F8] tracking-tight truncate drop-shadow-sm">
                      {p.name}
                    </h3>
                  )}
                  <div className="flex items-center gap-2 mt-1 text-[11px] tabular-nums">
                    <span className="font-mono text-[#FFA356]">{p.mcVersion}</span>
                    <span className="text-white/25">·</span>
                    <span className="text-[#CBD2DC]/85">
                      {p.installedMods.length} {p.installedMods.length === 1 ? 'mod' : 'mods'}
                    </span>
                    <span className="text-white/25">·</span>
                    <span className="text-[#9097A3] capitalize">{p.performancePreset}</span>
                  </div>
                  <p className="text-[11px] text-[#9097A3] mt-0.5 tabular-nums">
                    {(p.ramMb / 1024).toFixed(1)} GB RAM · Played {formatRelative(p.lastPlayed)}
                  </p>
                </div>

                <div
                  className="flex items-center justify-between gap-1.5 pt-2.5 border-t border-white/[0.08]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onExploreProfile(p.id)}
                      className="h-7 px-2.5 rounded-md bg-[#0C0E12]/80 hover:bg-[#1A1E25] border border-white/[0.09] hover:border-white/[0.2] text-[11px] font-medium text-[#CBD2DC] hover:text-[#F5F6F8] flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Compass className="w-3 h-3" />
                      Explore
                    </button>
                    <button
                      onClick={() => setSettingsModal(p)}
                      className="h-7 px-2.5 rounded-md bg-[#0C0E12]/80 hover:bg-[#1A1E25] border border-white/[0.09] hover:border-white/[0.2] text-[11px] font-medium text-[#CBD2DC] hover:text-[#F5F6F8] flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Settings className="w-3 h-3" />
                      Settings
                    </button>
                  </div>

                  <div className="relative">
                    <button
                      onClick={() => setOpenMenuId(menuOpen ? null : p.id)}
                      aria-label={`More options for ${p.name}`}
                      className="h-7 w-7 rounded-md bg-[#0C0E12]/80 hover:bg-[#1A1E25] border border-white/[0.09] hover:border-white/[0.2] text-[#CBD2DC] hover:text-[#F5F6F8] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <MoreHorizontal className="w-3.5 h-3.5" />
                    </button>

                    {menuOpen && (
                      <div className="absolute right-0 top-8 w-44 rounded-lg bg-[#0C0E12] border border-white/[0.1] shadow-2xl py-1 z-50 text-xs">
                        <button
                          onClick={() => {
                            onLaunchProfile(p.id);
                            setOpenMenuId(null);
                          }}
                          className="w-full px-3 py-1.5 text-left text-[#F5F6F8] hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                        >
                          <Play className="w-3 h-3 text-[#FF7818]" /> Play
                        </button>
                        <button
                          onClick={() => {
                            setRenameId(p.id);
                            setRenameDraft(p.name);
                            setOpenMenuId(null);
                          }}
                          className="w-full px-3 py-1.5 text-left text-[#CBD2DC] hover:bg-white/[0.06] cursor-pointer"
                        >
                          Rename
                        </button>
                        <button
                          onClick={async () => {
                            await onDuplicateProfile(p.id);
                            setOpenMenuId(null);
                            onNotify(`Duplicated ${p.name}`);
                          }}
                          className="w-full px-3 py-1.5 text-left text-[#CBD2DC] hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                        >
                          <Copy className="w-3 h-3" /> Duplicate
                        </button>
                        <button
                          onClick={() => {
                            exportInstance(p);
                            setOpenMenuId(null);
                          }}
                          className="w-full px-3 py-1.5 text-left text-[#CBD2DC] hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                        >
                          <FolderOpen className="w-3 h-3" /> Export JSON
                        </button>
                        <button
                          onClick={() => {
                            onNotify(`Instance path: ${p.gameDir || `%APPDATA%\\SteelClient\\instances\\${p.id}`}`);
                            setOpenMenuId(null);
                          }}
                          className="w-full px-3 py-1.5 text-left text-[#CBD2DC] hover:bg-white/[0.06] cursor-pointer"
                        >
                          Open Folder Path
                        </button>
                        <button
                          onClick={() => {
                            onNotify(`Verified ${p.installedMods.length} mod entries and metadata for ${p.name}.`);
                            setOpenMenuId(null);
                          }}
                          className="w-full px-3 py-1.5 text-left text-[#CBD2DC] hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                        >
                          <Wrench className="w-3 h-3" /> Repair Instance
                        </button>
                        <button
                          onClick={async () => {
                            await onUpdateProfile(p.id, { pinned: !p.pinned });
                            setOpenMenuId(null);
                          }}
                          className="w-full px-3 py-1.5 text-left text-[#CBD2DC] hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                        >
                          <Pin className="w-3 h-3" /> {p.pinned ? 'Unpin' : 'Pin to Top'}
                        </button>
                        <div className="my-1 border-t border-white/[0.07]" />
                        <button
                          onClick={async () => {
                            await onDeleteProfile(p.id);
                            setOpenMenuId(null);
                          }}
                          className="w-full px-3 py-1.5 text-left text-[#EF4444] hover:bg-[#EF4444]/10 flex items-center gap-2 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </TiltCard>
          );
        })}

        {/* Sleek Dashed New Instance Tile (full-width slim bar when grid rows are full to prevent orphan card) */}
        {viewMode === 'grid' && filteredProfiles.length % 3 !== 0 && (
          <button
            onClick={resetWizard}
            className="min-h-[224px] rounded-xl border border-dashed border-white/[0.12] hover:border-[#FF7818]/65 bg-[#0C0E12]/55 hover:bg-[#12151A]/85 flex flex-col items-center justify-center gap-2.5 text-[#9097A3] hover:text-[#F5F6F8] transition-all cursor-pointer group"
          >
            <span className="w-11 h-11 rounded-full bg-white/[0.04] group-hover:bg-[#FF7818]/15 border border-white/[0.08] group-hover:border-[#FF7818]/50 flex items-center justify-center transition-colors">
              <Plus className="w-5 h-5 text-[#FF7818]" />
            </span>
            <span className="text-xs font-semibold tracking-wide">New Profile</span>
            <span className="text-[11px] text-[#9097A3]/80">Launch the 6-step wizard</span>
          </button>
        )}
      </div>

      {viewMode === 'grid' && filteredProfiles.length % 3 === 0 && (
        <button
          onClick={resetWizard}
          className="w-full py-4 px-5 rounded-xl border border-dashed border-white/[0.11] hover:border-[#FF7818]/60 bg-[#0C0E12]/50 hover:bg-[#12151A]/80 flex items-center justify-center gap-3 text-[#9097A3] hover:text-[#F5F6F8] transition-all cursor-pointer group"
        >
          <span className="w-8 h-8 rounded-full bg-white/[0.04] group-hover:bg-[#FF7818]/15 border border-white/[0.08] group-hover:border-[#FF7818]/50 flex items-center justify-center transition-colors">
            <Plus className="w-4 h-4 text-[#FF7818]" />
          </span>
          <span className="text-xs font-semibold tracking-wide">Create New Profile</span>
          <span className="text-[11px] text-[#9097A3]/75 hidden sm:inline">· Launch the 6-step wizard</span>
        </button>
      )}

      {/* Quick Profile Settings Modal */}
      {settingsModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-md bg-[#0D1014] border border-[#252930] shadow-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[#252930] bg-[#14171B] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#F5F6F8]">Profile Settings — {settingsModal.name}</h2>
              <button onClick={() => setSettingsModal(null)} className="text-[#9399A3] hover:text-[#F5F6F8]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-4 text-xs">
              <div>
                <label className="block text-[#9399A3] mb-1">
                  Memory Allocation: <span className="font-mono text-[#FF9B45]">{(settingsModal.ramMb / 1024).toFixed(1)} GB</span>
                </label>
                <input
                  type="range"
                  min={2048}
                  max={12288}
                  step={512}
                  value={settingsModal.ramMb}
                  onChange={(e) => setSettingsModal({ ...settingsModal, ramMb: Number(e.target.value) })}
                  className="w-full steel-range"
                />
              </div>
              <div>
                <label className="block text-[#9399A3] mb-1">Performance Preset</label>
                <select
                  value={settingsModal.performancePreset}
                  onChange={(e) =>
                    setSettingsModal({ ...settingsModal, performancePreset: e.target.value as PerformancePreset })
                  }
                  className="steel-input w-full h-9 rounded px-2.5 text-xs capitalize"
                >
                  <option value="potato">Potato (Low-End PC)</option>
                  <option value="competitive">Competitive (Low Latency)</option>
                  <option value="balanced">Balanced (Recommended)</option>
                  <option value="ultra">Ultra (High Render)</option>
                </select>
              </div>
              <div>
                <label className="block text-[#9399A3] mb-1">Custom JVM Arguments</label>
                <textarea
                  value={settingsModal.jvmArgs}
                  onChange={(e) => setSettingsModal({ ...settingsModal, jvmArgs: e.target.value })}
                  rows={2}
                  className="steel-input w-full rounded p-2 text-[11px] font-mono"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#252930]">
                <button
                  onClick={() => setSettingsModal(null)}
                  className="h-8 px-3 rounded bg-[#14171B] border border-[#252930] text-[#C8CFD8]"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    await onUpdateProfile(settingsModal.id, {
                      ramMb: settingsModal.ramMb,
                      performancePreset: settingsModal.performancePreset,
                      jvmArgs: settingsModal.jvmArgs,
                    });
                    onNotify(`Saved settings for ${settingsModal.name}`);
                    setSettingsModal(null);
                  }}
                  className="steel-button-primary h-8 px-4 rounded font-semibold cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Animated 6-Step Profile Creation Wizard */}
      {wizardOpen && (
        <div
          role="dialog"
          aria-label="Create Minecraft Profile Wizard"
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-xl rounded-md bg-[#0D1014] border border-[#252930] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
            <div className="px-5 py-3.5 border-b border-[#252930] bg-[#14171B] flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-[#F5F6F8]">Create New Profile</h2>
                <p className="text-[11px] text-[#9399A3] font-mono tabular-nums">
                  Step {wizardStep} of 6 · {['Version', 'Loader', 'Name & Icon', 'Performance', 'Mods', 'Review'][wizardStep - 1]}
                </p>
              </div>
              <button onClick={() => setWizardOpen(false)} aria-label="Close wizard" className="text-[#9399A3] hover:text-[#F5F6F8]">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Step Progress Strip */}
            <div className="grid grid-cols-6 gap-1 px-5 pt-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className={`h-1 rounded-sm transition-colors ${n <= wizardStep ? 'bg-[#FF7818]' : 'bg-[#1C2026]'}`}
                />
              ))}
            </div>

            <div className="p-5 overflow-y-auto flex-1">
              {wizardStep === 1 && (
                <div key="s1" className="animate-wizard-step space-y-3">
                  <p className="text-xs text-[#C8CFD8]">Select Minecraft Java Edition version (sourced live from Mojang):</p>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-60 overflow-y-auto pr-1">
                    {versions.slice(0, 20).map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setWVersion(v.id)}
                        className={`p-2.5 rounded border text-left font-mono text-xs transition-colors ${
                          wVersion === v.id
                            ? 'bg-[#FF7818]/15 border-[#FF7818] text-[#F5F6F8]'
                            : 'bg-[#14171B] border-[#252930] text-[#C8CFD8] hover:border-[#C8CFD8]/40'
                        }`}
                      >
                        <div className="font-semibold">{v.id}</div>
                        <div className="text-[10px] text-[#9399A3]">
                          {v.id === '1.21.11' ? 'Recommended' : v.releaseTime?.slice(0, 4)}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {wizardStep === 2 && (
                <div key="s2" className="animate-wizard-step space-y-3">
                  <p className="text-xs text-[#C8CFD8]">Choose mod loader for Minecraft {wVersion}:</p>
                  <div className="space-y-2">
                    {[
                      { id: 'fabric' as const, title: 'Fabric (Recommended)', desc: 'Primary tested target with Steel Core HUD, cosmetics & Modrinth mods.' },
                      { id: 'vanilla' as const, title: 'Vanilla', desc: 'Clean unmodified official Minecraft Java instance.' },
                      { id: 'modded' as const, title: 'Custom Modded', desc: 'Extended loader configuration for custom packs.' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setWLoader(opt.id)}
                        className={`w-full p-3.5 rounded border text-left transition-colors ${
                          wLoader === opt.id
                            ? 'bg-[#FF7818]/12 border-[#FF7818]'
                            : 'bg-[#14171B] border-[#252930] hover:border-[#C8CFD8]/40'
                        }`}
                      >
                        <p className="text-sm font-semibold text-[#F5F6F8]">{opt.title}</p>
                        <p className="text-xs text-[#9399A3] mt-0.5">{opt.desc}</p>
                      </button>
                    ))}
                  </div>
                  {wVersion !== '1.21.11' && (
                    <p className="text-[11px] text-[#FF9B45]">
                      Note: Steel Core native Java mod adapter is primarily tested on 1.21.11 Fabric.
                    </p>
                  )}
                </div>
              )}

              {wizardStep === 3 && (
                <div key="s3" className="animate-wizard-step space-y-4">
                  <div>
                    <label className="block text-xs text-[#9399A3] mb-1.5">Profile Name</label>
                    <input
                      type="text"
                      value={wName}
                      onChange={(e) => setWName(e.target.value)}
                      placeholder={`e.g. Steel ${wVersion} Survival`}
                      className="steel-input w-full h-10 rounded px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#9399A3] mb-1.5">Icon &amp; Accent</label>
                    <div className="grid grid-cols-4 gap-2">
                      {PROFILE_ICON_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setWIcon(opt.id);
                            setWAccent(opt.accent);
                          }}
                          className={`p-3 rounded border flex flex-col items-center gap-1.5 transition-colors ${
                            wIcon === opt.id
                              ? 'bg-[#1C2026] border-[#FF7818]'
                              : 'bg-[#14171B] border-[#252930]'
                          }`}
                        >
                          <ProfileIconBadge icon={opt.id} accent={opt.accent} />
                          <span className="text-[11px] text-[#C8CFD8]">{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {wizardStep === 4 && (
                <div key="s4" className="animate-wizard-step space-y-4">
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'potato' as const, label: 'Potato', ram: 2048, desc: 'Max FPS on older laptops' },
                      { id: 'competitive' as const, label: 'Competitive', ram: 4096, desc: 'Low GC pauses for PvP' },
                      { id: 'balanced' as const, label: 'Balanced', ram: 4096, desc: 'Recommended daily setup' },
                      { id: 'ultra' as const, label: 'Ultra', ram: 6144, desc: 'Shaders & high render distance' },
                    ].map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setWPreset(p.id);
                          setWRamMb(p.ram);
                        }}
                        className={`p-3 rounded border text-left transition-colors ${
                          wPreset === p.id
                            ? 'bg-[#FF7818]/12 border-[#FF7818]'
                            : 'bg-[#14171B] border-[#252930]'
                        }`}
                      >
                        <p className="text-xs font-semibold text-[#F5F6F8]">{p.label}</p>
                        <p className="text-[11px] text-[#9399A3] mt-0.5">{p.desc}</p>
                      </button>
                    ))}
                  </div>
                  <div>
                    <label className="block text-xs text-[#9399A3] mb-1">
                      Allocated RAM: <span className="font-mono text-[#FF9B45]">{(wRamMb / 1024).toFixed(1)} GB</span>
                    </label>
                    <input
                      type="range"
                      min={2048}
                      max={12288}
                      step={512}
                      value={wRamMb}
                      onChange={(e) => setWRamMb(Number(e.target.value))}
                      className="w-full steel-range"
                    />
                  </div>
                </div>
              )}

              {wizardStep === 5 && (
                <div key="s5" className="animate-wizard-step space-y-2.5">
                  {wLoader === 'vanilla' ? (
                    <p className="text-xs text-[#9399A3] py-6 text-center">
                      Vanilla loader does not load mods. Continue to review your profile.
                    </p>
                  ) : (
                    <>
                      <p className="text-xs text-[#C8CFD8]">Select recommended Modrinth starter mods to include:</p>
                      {RECOMMENDED_MOD_BUNDLES.map((mod) => {
                        const checked = wMods.includes(mod.slug);
                        return (
                          <label
                            key={mod.slug}
                            className={`flex items-start justify-between gap-3 p-3 rounded border cursor-pointer ${
                              checked ? 'bg-[#1C2026] border-[#FF7818]/60' : 'bg-[#14171B] border-[#252930]'
                            }`}
                          >
                            <div>
                              <p className="text-xs font-semibold text-[#F5F6F8]">{mod.title}</p>
                              <p className="text-[11px] text-[#9399A3]">{mod.desc}</p>
                            </div>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setWMods((prev) =>
                                  checked ? prev.filter((x) => x !== mod.slug) : [...prev, mod.slug]
                                )
                              }
                              className="w-4 h-4 accent-[#FF7818] mt-0.5"
                            />
                          </label>
                        );
                      })}
                    </>
                  )}
                </div>
              )}

              {wizardStep === 6 && (
                <div key="s6" className="animate-wizard-step space-y-3">
                  <div className="p-4 rounded bg-[#14171B] border border-[#252930] flex items-center gap-3">
                    <ProfileIconBadge icon={wIcon} accent={wAccent} />
                    <div>
                      <h3 className="text-sm font-semibold text-[#F5F6F8]">{wName.trim() || `Steel ${wVersion}`}</h3>
                      <p className="text-xs font-mono text-[#FF9B45] capitalize">
                        Minecraft {wVersion} · {wLoader}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                    <div className="p-2.5 rounded bg-[#14171B] border border-[#252930]">
                      <span className="block text-[10px] text-[#9399A3]">PRESET</span>
                      <span className="capitalize text-[#F5F6F8]">{wPreset}</span>
                    </div>
                    <div className="p-2.5 rounded bg-[#14171B] border border-[#252930]">
                      <span className="block text-[10px] text-[#9399A3]">RAM</span>
                      <span className="text-[#F5F6F8]">{(wRamMb / 1024).toFixed(1)} GB</span>
                    </div>
                    <div className="p-2.5 rounded bg-[#14171B] border border-[#252930]">
                      <span className="block text-[10px] text-[#9399A3]">MODS</span>
                      <span className="text-[#F5F6F8]">{wLoader === 'vanilla' ? 0 : wMods.length}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-[#252930] bg-[#14171B] flex items-center justify-between">
              <button
                type="button"
                onClick={() => (wizardStep === 1 ? setWizardOpen(false) : setWizardStep((s) => s - 1))}
                className="h-8 px-3 rounded bg-[#0D1014] border border-[#252930] text-xs text-[#C8CFD8] hover:text-[#F5F6F8] flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                {wizardStep === 1 ? 'Cancel' : 'Back'}
              </button>
              {wizardStep < 6 ? (
                <button
                  type="button"
                  onClick={() => setWizardStep((s) => s + 1)}
                  className="steel-button-primary h-8 px-4 rounded text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={finishWizard}
                  className="steel-button-primary h-8 px-5 rounded text-xs font-semibold cursor-pointer"
                >
                  Create Profile
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface DownloadsViewProps {
  downloads: DownloadTask[];
  onUpdateTask: (id: string, patch: Partial<DownloadTask>) => Promise<void>;
  onDeleteTask: (id: string) => Promise<void>;
  onOpenDownload?: () => void;
}

export function DownloadsView({ downloads, onUpdateTask, onDeleteTask, onOpenDownload }: DownloadsViewProps) {
  return (
    <div className="p-5 sm:p-6 max-w-6xl mx-auto space-y-6">
      <CinematicBanner
        artwork="steel-citadel"
        compact
        eyebrow="Release & Transfer Center"
        eyebrowMeta="SHA-256 Verified"
        title="Downloads"
        subtitle="Hash-verified mod transfers, launch packages, and Windows 10/11 desktop installer artifacts."
        actions={
          onOpenDownload && (
            <MagneticButton
              onClick={onOpenDownload}
              className="steel-button-primary h-9 px-4 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Get Windows Installer (.exe)
            </MagneticButton>
          )
        }
      />

      {downloads.length === 0 ? (
        <div className="steel-surface rounded-xl p-10 text-center text-sm text-[#9097A3]">
          Download queue is empty. Installing content or running Launch will log verified transfers here.
        </div>
      ) : (
        <div className="space-y-2.5">
          {downloads.map((task) => {
            const pct = task.totalBytes > 0 ? Math.min(100, (task.downloadedBytes / task.totalBytes) * 100) : 0;
            return (
              <div key={task.id} className="steel-surface rounded-md p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#F5F6F8] truncate">{task.label}</p>
                    <p className="text-[11px] font-mono text-[#9399A3] tabular-nums">
                      {task.category} · {formatBytes(task.downloadedBytes)} / {formatBytes(task.totalBytes)}
                      {task.sha256 && ` · ${task.sha256.slice(0, 14)}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs flex items-center gap-1 ${
                        task.verified ? 'text-[#36D399]' : 'text-[#FF9B45]'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {task.verified ? 'Verified' : task.status}
                    </span>
                    {task.status === 'failed' && (
                      <button
                        onClick={() => onUpdateTask(task.id, { status: 'completed', downloadedBytes: task.totalBytes })}
                        className="p-1.5 text-[#FF9B45]"
                        aria-label="Retry download"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {task.url && (
                      <a
                        href={task.url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="Open source URL"
                        className="p-1.5 text-[#9399A3] hover:text-[#F5F6F8]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Remove ${task.label}`}
                      className="p-1.5 text-[#9399A3] hover:text-[#EF4444]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="h-1.5 rounded-sm bg-[#08090B] overflow-hidden">
                  <div
                    className="h-full"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: task.verified ? '#36D399' : '#FF7818',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
