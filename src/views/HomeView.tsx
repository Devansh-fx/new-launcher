import {
  Camera,
  ChevronRight,
  Layers,
  Moon,
  Newspaper,
  PanelRightClose,
  PanelRightOpen,
  Play,
  RefreshCw,
  Server,
  Sparkles,
  Sun,
  UserPlus,
  Users,
  Wifi,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { ENVIRONMENT_META, MinecraftScene } from '../components/MinecraftScene';
import { McFaceAvatar } from '../components/McFaceAvatar';
import { MagneticButton } from '../components/SteelMotion';
import type {
  AccountProfile,
  CharacterAnimation,
  FriendItem,
  LauncherState,
  MinecraftProfile,
  NavPage,
  SceneEnvironment,
} from '../types/steel';

const ENVIRONMENTS = (Object.keys(ENVIRONMENT_META) as SceneEnvironment[]).map((id) => ({
  id,
  label: ENVIRONMENT_META[id].label,
}));

const ANIMATIONS: CharacterAnimation[] = [
  'idle',
  'walk',
  'run',
  'sneak',
  'wave',
  'sit',
  'dance',
  'sword',
  'inspect',
];

interface HomeViewProps {
  state: LauncherState;
  activeAccount: AccountProfile;
  activeProfile: MinecraftProfile;
  isLaunching: boolean;
  onLaunch: (serverAddress?: string) => void;
  onSelectProfile: (id: string) => void;
  onUpdateSettings: (patch: Partial<LauncherState['settings']>) => void;
  onNavigate: (page: NavPage) => void;
  onCaptureScreenshot: (dataUrl: string) => void;
  onPingServer: (address: string) => Promise<void>;
}

export function HomeView({
  state,
  activeAccount,
  activeProfile,
  isLaunching,
  onLaunch,
  onSelectProfile,
  onUpdateSettings,
  onNavigate,
  onCaptureScreenshot,
  onPingServer,
}: HomeViewProps) {
  const [animMode, setAnimMode] = useState<CharacterAnimation>('idle');
  const [capturing, setCapturing] = useState(false);
  const [pingingId, setPingingId] = useState<string | null>(null);
  const captureHandleRef = useRef<(() => string | null) | null>(null);

  const visibleFriends = state.friends.filter((f) => !f.pending && !f.blocked).slice(0, 5);
  const onlineFriendsCount = visibleFriends.filter((f) => f.status !== 'offline').length;
  const sceneFriends: FriendItem[] = visibleFriends.filter((f) => f.status !== 'offline').slice(0, 2);

  const sidebarCollapsed = Boolean(state.settings.rightSidebarCollapsed);
  const showOuterLayers = state.settings.showOuterLayers !== false;
  const showNameplate = state.settings.showNameplate !== false;

  const handleCapture = () => {
    const fn = captureHandleRef.current;
    if (!fn) return;
    setCapturing(true);
    try {
      const dataUrl = fn();
      if (dataUrl) onCaptureScreenshot(dataUrl);
    } finally {
      window.setTimeout(() => setCapturing(false), 350);
    }
  };

  const handleRefreshServer = async (id: string, address: string) => {
    setPingingId(id);
    await onPingServer(address);
    setPingingId(null);
  };

  const isDay = state.settings.timeOfDay >= 7 && state.settings.timeOfDay <= 18;

  return (
    <div className="flex flex-col lg:flex-row h-full min-h-0 overflow-y-auto lg:overflow-hidden bg-[#08090B]">
      {/* Central Full-Bleed Interactive Minecraft Scene */}
      <section className="relative flex-1 min-w-0 min-h-[500px] lg:min-h-0 flex flex-col overflow-hidden">
        <div className="absolute inset-0">
          <MinecraftScene
            environment={state.settings.environment}
            customPanoramaUrl={state.settings.customPanoramaUrl}
            timeOfDay={state.settings.timeOfDay}
            ambientParticles={state.settings.ambientParticles}
            lowPerformanceMode={state.settings.lowPerformanceMode}
            animationsEnabled={state.settings.animationsEnabled && !state.settings.reducedMotion}
            animationMode={animMode}
            showFriends={state.settings.showFriendsInScene}
            showOuterLayers={showOuterLayers}
            showNameplate={showNameplate}
            launcherFpsLimit={state.settings.launcherFpsLimit ?? 0}
            staticEnvironment={Boolean(state.settings.staticEnvironment)}
            primaryCharacter={{
              id: activeAccount.id,
              username: activeAccount.username,
              skinPresetId: activeAccount.skinPresetId,
              skinType: activeAccount.skinType,
              equippedCosmeticIds: state.equippedCosmeticIds,
              customSkinDataUrl: activeAccount.customSkinDataUrl,
            }}
            friends={sceneFriends.map((f) => ({
              id: f.id,
              username: f.username,
              skinPresetId: f.skinPresetId,
              skinType: f.skinType,
              equippedCosmeticIds: f.equippedCosmetics,
            }))}
            colorOverrides={state.cosmeticColorOverrides}
            captureHandleRef={captureHandleRef}
          />
        </div>

        {/* Bottom-only fade so launch dock reads crisply without dimming the sky */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-44 z-[12]"
          style={{
            background:
              'linear-gradient(0deg, rgba(8,9,11,0.94) 0%, rgba(8,9,11,0.48) 54%, rgba(8,9,11,0) 100%)',
          }}
        />

        {/* Minimal Floating Scene Controls */}
        <div className="relative z-20 flex items-center justify-between gap-2 px-4 pt-3">
          <div className="flex items-center gap-1.5">
            <label htmlFor="env-select" className="sr-only">
              Biome Environment
            </label>
            <select
              id="env-select"
              value={state.settings.environment}
              onChange={(e) => onUpdateSettings({ environment: e.target.value as SceneEnvironment })}
              className="h-8 rounded px-2.5 text-xs font-medium bg-[#0D1014]/92 border border-[#252930] text-[#F5F6F8] focus:outline-none focus:border-[#FF7818]"
            >
              {ENVIRONMENTS.map((env) => (
                <option key={env.id} value={env.id} className="bg-[#0D1014] text-[#F5F6F8]">
                  {env.label}
                </option>
              ))}
            </select>

            <button
              onClick={() => onUpdateSettings({ timeOfDay: isDay ? 21 : 12 })}
              aria-label={isDay ? 'Switch to night lighting' : 'Switch to day lighting'}
              className="h-8 px-2.5 rounded bg-[#0D1014]/92 border border-[#252930] text-[#C8CFD8] hover:text-[#F5F6F8] hover:bg-[#1C2026] transition-colors flex items-center gap-1.5 text-xs"
            >
              {isDay ? <Sun className="w-3.5 h-3.5 text-[#FF9B45]" /> : <Moon className="w-3.5 h-3.5 text-[#C8CFD8]" />}
              <span className="hidden sm:inline">{isDay ? 'Day' : 'Night'}</span>
            </button>

            <button
              onClick={() => onUpdateSettings({ showOuterLayers: !showOuterLayers })}
              aria-label="Toggle skin outer layers"
              title="Toggle skin outer layers (hat, jacket, sleeves, pants)"
              className={`h-8 px-2.5 rounded border transition-colors flex items-center gap-1.5 text-xs ${
                showOuterLayers
                  ? 'bg-[#14171B]/92 border-[#252930] text-[#F5F6F8]'
                  : 'bg-[#0D1014]/92 border-[#252930] text-[#9399A3]'
              }`}
            >
              <Layers className={`w-3.5 h-3.5 ${showOuterLayers ? 'text-[#FF7818]' : ''}`} />
              <span className="hidden md:inline">Layers</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onNavigate('looks')}
              className="lg:hidden h-8 px-2.5 rounded bg-[#0D1014]/92 border border-[#252930] text-[#C8CFD8] hover:text-[#FF7818] transition-colors flex items-center gap-1.5 text-xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#FF7818]" />
              Looks
            </button>

            <button
              onClick={handleCapture}
              disabled={state.settings.lowPerformanceMode || capturing}
              aria-label="Capture 3D scene screenshot"
              className="h-8 px-2.5 rounded bg-[#0D1014]/92 border border-[#252930] text-[#C8CFD8] hover:text-[#F5F6F8] hover:bg-[#1C2026] disabled:opacity-45 transition-colors flex items-center gap-1.5 text-xs"
            >
              <Camera className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{capturing ? 'Saved' : 'Capture'}</span>
            </button>

            <button
              onClick={() => onUpdateSettings({ rightSidebarCollapsed: !sidebarCollapsed })}
              aria-label={sidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}
              title={sidebarCollapsed ? 'Expand right sidebar' : 'Collapse right sidebar'}
              className="hidden lg:flex h-8 w-8 rounded bg-[#0D1014]/92 border border-[#252930] text-[#C8CFD8] hover:text-[#F5F6F8] hover:bg-[#1C2026] transition-colors items-center justify-center"
            >
              {sidebarCollapsed ? <PanelRightOpen className="w-3.5 h-3.5" /> : <PanelRightClose className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Bottom Anchored Controls & Primary Launch Dock */}
        <div className="relative z-20 mt-auto px-4 pb-4 pt-2 flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-0.5 p-0.5 rounded bg-[#0D1014]/92 border border-[#252930] overflow-x-auto max-w-full">
              {ANIMATIONS.map((mode) => (
                <button
                  key={mode}
                  onClick={() => setAnimMode(mode)}
                  className={`px-2 py-1 rounded-[3px] text-[11px] capitalize transition-colors whitespace-nowrap ${
                    animMode === mode
                      ? 'bg-[#1C2026] text-[#F5F6F8] font-medium'
                      : 'text-[#9399A3] hover:text-[#C8CFD8]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            {state.friends.length > 0 && (
              <button
                onClick={() => onUpdateSettings({ showFriendsInScene: !state.settings.showFriendsInScene })}
                className="text-[11px] text-[#C8CFD8] hover:text-[#F5F6F8] bg-[#0D1014]/90 border border-[#252930] px-2.5 py-1 rounded transition-colors whitespace-nowrap"
              >
                {state.settings.showFriendsInScene ? 'Hide Friends' : 'Show Friends'}
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-xl bg-[#0A0C10]/88 border border-white/[0.06] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)]">
            <div className="flex-1 min-w-0">
              <label htmlFor="home-profile-select" className="sr-only">
                Active Profile &amp; Version
              </label>
              <select
                id="home-profile-select"
                value={activeProfile.id}
                onChange={(e) => onSelectProfile(e.target.value)}
                className="steel-input w-full h-10 rounded-lg px-3 text-xs sm:text-sm font-medium bg-[#07080A]/90 border-white/[0.07]"
              >
                {state.profiles.map((p) => (
                  <option key={p.id} value={p.id} className="bg-[#0C0E12] text-[#F5F6F8]">
                    {p.name} · {p.mcVersion} ({p.loader})
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => onNavigate('profiles')}
              className="hidden xl:flex flex-col items-start justify-center px-3.5 h-10 rounded-lg bg-white/[0.03] hover:bg-white/[0.06] transition-colors text-left font-mono tabular-nums shrink-0"
            >
              <span className="text-[9px] text-[#9097A3] uppercase tracking-wider">RAM / Preset</span>
              <span className="text-[11px] text-[#F5F6F8] capitalize leading-tight">
                {(activeProfile.ramMb / 1024).toFixed(1)} GB · {activeProfile.performancePreset}
              </span>
            </button>

            <MagneticButton
              onClick={() => onLaunch()}
              disabled={isLaunching}
              disabledMotion={Boolean(state.settings.reducedMotion || state.settings.lowPerformanceMode)}
              data-testid="home-play-button"
              className="steel-button-primary h-11 px-8 rounded-lg font-semibold text-sm tracking-wide flex items-center justify-center gap-2 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              {isLaunching ? 'Launching...' : `Play ${activeProfile.mcVersion}`}
            </MagneticButton>
          </div>
        </div>
      </section>

      {/* Collapsible Right Sidebar: Layered Obsidian Panel */}
      {!sidebarCollapsed && (
        <aside className="w-full lg:w-[288px] xl:w-[304px] shrink-0 bg-[#0A0C10]/94 border-t lg:border-t-0 lg:border-l border-white/[0.05] flex flex-col divide-y divide-white/[0.05] overflow-y-auto">
          {/* Friends */}
          <div className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#C8CFD8] flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#FF7818]" />
                Friends
                {visibleFriends.length > 0 && (
                  <span className="font-mono text-[10px] text-[#36D399] ml-0.5 tabular-nums">
                    ({onlineFriendsCount})
                  </span>
                )}
              </h2>
              <button
                onClick={() => onNavigate('chat')}
                className="text-[11px] text-[#9399A3] hover:text-[#FF7818] flex items-center gap-0.5 transition-colors"
              >
                Open <ChevronRight className="w-3 h-3" />
              </button>
            </div>

            {visibleFriends.length === 0 ? (
              <div className="py-5 px-3 rounded bg-[#14171B] border border-[#252930] text-center space-y-2">
                <p className="text-xs text-[#9399A3]">No friends added yet.</p>
                <button
                  onClick={() => onNavigate('chat')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1C2026] hover:bg-[#FF7818] text-[#F5F6F8] hover:text-[#08090B] border border-[#252930] hover:border-[#FF7818] text-xs font-medium transition-colors"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Add Friend
                </button>
              </div>
            ) : (
              <div className="space-y-1">
                {visibleFriends.map((friend) => (
                  <button
                    key={friend.id}
                    onClick={() => onNavigate('chat')}
                    className="w-full text-left flex items-center gap-2.5 px-2 py-2 rounded hover:bg-[#14171B] transition-colors"
                  >
                    <div className="relative shrink-0">
                      <McFaceAvatar
                        skinPresetId={friend.skinPresetId}
                        alt={`${friend.username} avatar`}
                        className="w-7 h-7 rounded-[2px]"
                      />
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#0D1014] ${
                          friend.status === 'offline' ? 'bg-[#9399A3]' : 'bg-[#36D399]'
                        }`}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#F5F6F8] truncate">
                          {friend.username}
                        </span>
                        <span className="text-[10px] text-[#9399A3] shrink-0 capitalize">
                          {friend.status === 'in-game' ? 'In Game' : friend.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#9399A3] truncate">{friend.activity}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Featured Servers */}
          <div className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#C8CFD8] flex items-center gap-1.5">
                <Server className="w-3.5 h-3.5 text-[#FF7818]" />
                Featured Servers
              </h2>
              <button
                onClick={() => onNavigate('multiplayer')}
                className="text-[11px] text-[#9399A3] hover:text-[#FF7818] flex items-center gap-0.5 transition-colors"
              >
                All <ChevronRight className="w-3 h-3" />
              </button>
            </div>
            <div className="space-y-1.5">
              {state.servers.slice(0, 3).map((srv) => (
                <div
                  key={srv.id}
                  className="px-2.5 py-2 rounded bg-[#14171B] border border-[#252930] hover:border-[#C8CFD8]/25 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#F5F6F8] truncate">{srv.name}</p>
                      <p className="text-[10.5px] font-mono text-[#9399A3] truncate">{srv.address}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => handleRefreshServer(srv.id, srv.address)}
                        aria-label={`Ping ${srv.name}`}
                        className="p-1 text-[#9399A3] hover:text-[#F5F6F8] transition-colors"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${pingingId === srv.id ? 'animate-spin' : ''}`} />
                      </button>
                      <button
                        onClick={() => onLaunch(srv.address)}
                        aria-label={`Join ${srv.name}`}
                        className="px-2 py-1 rounded text-[11px] font-medium bg-[#FF7818]/15 text-[#FF9B45] hover:bg-[#FF7818] hover:text-[#08090B] transition-colors"
                      >
                        Join
                      </button>
                    </div>
                  </div>
                  {srv.status && (
                    <div className="mt-1 flex items-center justify-between text-[10.5px] font-mono tabular-nums text-[#9399A3]">
                      <span className={srv.status.online ? 'text-[#36D399]' : 'text-[#9399A3]'}>
                        {srv.status.online && srv.status.playersOnline !== null
                          ? `${srv.status.playersOnline.toLocaleString()} online`
                          : 'Offline'}
                      </span>
                      <span className="flex items-center gap-1">
                        <Wifi className="w-3 h-3" />
                        {srv.status.pingMs !== null ? `${srv.status.pingMs} ms` : '—'}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Latest News */}
          <div className="p-4 flex-1">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#C8CFD8] flex items-center gap-1.5">
                <Newspaper className="w-3.5 h-3.5 text-[#FF7818]" />
                Latest News
              </h2>
              <button
                onClick={() => onNavigate('news')}
                className="text-[11px] text-[#9399A3] hover:text-[#FF7818] flex items-center gap-0.5 transition-colors"
              >
                Read <ChevronRight className="w-3 h-3" />
              </button>
            </div>
            <div className="space-y-3">
              {state.news.slice(0, 3).map((item) => (
                <button
                  key={item.id}
                  onClick={() => onNavigate('news')}
                  className="w-full text-left group pb-2.5 border-b border-[#252930] last:border-b-0 last:pb-0"
                >
                  <p className="text-[10px] text-[#FF7818] font-medium">
                    {item.category}
                  </p>
                  <h3 className="text-xs font-medium text-[#F5F6F8] group-hover:text-[#FF7818] transition-colors mt-0.5 leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-[11px] text-[#9399A3] line-clamp-2 mt-0.5">{item.summary}</p>
                </button>
              ))}
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
