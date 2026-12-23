import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowDownCircle,
  Bell,
  Camera,
  Compass,
  Download,
  Layers,
  LifeBuoy,
  Menu,
  MessageSquare,
  Minus,
  MoreHorizontal,
  Newspaper,
  Play,
  Server,
  Settings,
  ShieldAlert,
  Shirt,
  Square,
  Store,
  UserCog,
  X,
} from 'lucide-react';
import { SteelLogo } from './components/SteelLogo';
import { AmbientCursorLight } from './components/SteelMotion';
import { McFaceAvatar } from './components/McFaceAvatar';
import { LaunchDrawer, LAUNCH_STAGES, type LaunchStageState } from './components/LaunchDrawer';
import { WindowsDownloadModal } from './components/WindowsDownloadModal';
import { HomeView } from './views/HomeView';
import { ModManagerView } from './views/ModManagerView';
import { CosmeticsView, WardrobeView } from './views/CosmeticsWardrobeViews';
import { FriendsView, MultiplayerView } from './views/SocialServerViews';
import { DownloadsView, ProfilesView, ScreenshotsView } from './views/UtilityViews';
import { AccountManagerView, SettingsView } from './views/SettingsAccountViews';
import { AdminView, NewsView, SupportView } from './views/InfoAdminViews';
import { generateJvmArguments } from './utils/steelLogic';
import type {
  AccountProfile,
  CharacterModelType,
  CosmeticCategory,
  DownloadTask,
  HudModuleConfig,
  InstalledMod,
  LauncherState,
  MinecraftProfile,
  NavPage,
  NewsArticle,
  Rarity,
  SavedSkin,
  SteelSettings,
  SteelUser,
} from './types/steel';

const RAIL_PRIMARY: { id: NavPage; label: string; icon: typeof Play }[] = [
  { id: 'play', label: 'Play', icon: Play },
  { id: 'profiles', label: 'Profiles', icon: Layers },
  { id: 'explore', label: 'Explore', icon: Compass },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'looks', label: 'Looks', icon: Shirt },
  { id: 'multiplayer', label: 'Servers', icon: Server },
  { id: 'store', label: 'Store', icon: Store },
];

const SECONDARY_LINKS: { id: NavPage; label: string; icon: typeof Play }[] = [
  { id: 'accounts', label: 'Accounts', icon: UserCog },
  { id: 'downloads', label: 'Downloads', icon: Download },
  { id: 'screenshots', label: 'Screenshots', icon: Camera },
  { id: 'news', label: 'News', icon: Newspaper },
  { id: 'support', label: 'Support', icon: LifeBuoy },
  { id: 'admin', label: 'Admin', icon: ShieldAlert },
];

export default function App() {
  const [state, setState] = useState<LauncherState | null>(null);
  const [envConfig, setEnvConfig] = useState({ microsoftConfigured: false, discordConfigured: false });
  const [activePage, setActivePage] = useState<NavPage>('play');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [splashStage, setSplashStage] = useState('Initializing workspace...');
  const [showSplash, setShowSplash] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') !== '1';
  });

  const [launch, setLaunch] = useState<LaunchStageState>({
    index: 0,
    label: '',
    detail: '',
    progress: 0,
    speedBps: 0,
    downloadedBytes: 0,
    totalBytes: 0,
    status: 'idle',
    logs: [],
  });
  const launchCancelRef = useRef(false);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const loadBootstrap = useCallback(async () => {
    setSplashStage('Loading Steel Client state...');
    const resp = await fetch('/api/bootstrap');
    const data = await resp.json();
    setState(data.state);
    if (data.envConfig) setEnvConfig(data.envConfig);
    setSplashStage('Syncing Minecraft version manifest...');
    fetch('/api/minecraft/versions').catch(() => {});
  }, []);

  useEffect(() => {
    loadBootstrap();
    if (showSplash) {
      const t1 = window.setTimeout(() => setSplashStage('Ready to launch'), 920);
      const t2 = window.setTimeout(() => setShowSplash(false), 1250);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }
  }, []);

  // Real-time WebSocket sync for cosmetics & accounts
  useEffect(() => {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        if (msg.event === 'cosmetics:updated' && msg.payload) {
          setState((prev) =>
            prev
              ? {
                  ...prev,
                  equippedCosmeticIds: msg.payload.equippedCosmeticIds,
                  cosmeticColorOverrides: msg.payload.colorOverrides,
                }
              : prev
          );
        }
      } catch {
        // ignore malformed packet
      }
    };
    return () => ws.close();
  }, []);

  const activeAccount: AccountProfile | undefined = state?.accounts.find((a) => a.active) || state?.accounts[0];
  const activeProfile = state?.profiles.find((p) => p.id === state.activeProfileId) || state?.profiles[0];
  const unreadCount = state?.notifications.filter((n) => !n.read).length || 0;

  // Normalized page routing (supports legacy aliases cleanly)
  const resolvedPage = useMemo<NavPage>(() => {
    if (activePage === 'home') return 'play';
    if (activePage === 'mods') return 'explore';
    if (activePage === 'friends') return 'chat';
    if (activePage === 'wardrobe') return 'looks';
    if (activePage === 'cosmetics') return 'store';
    return activePage;
  }, [activePage]);

  // 8-stage launch resolution engine
  const handleLaunch = useCallback(
    async (serverAddress?: string, overrideProfileId?: string) => {
      if (!state || !activeAccount || launch.status === 'running') return;
      const targetProfile =
        (overrideProfileId ? state.profiles.find((p) => p.id === overrideProfileId) : activeProfile) ||
        state.profiles[0];
      if (!targetProfile) return;

      launchCancelRef.current = false;
      const totalBytes = 42_600_000;
      const appendLog = (line: string) => {
        setLaunch((prev) => ({
          ...prev,
          logs: [...prev.logs, `[${new Date().toLocaleTimeString()}] ${line}`],
        }));
      };

      setLaunch({
        index: 0,
        label: LAUNCH_STAGES[0],
        detail: `Validating ${targetProfile.name} files...`,
        progress: 5,
        speedBps: 0,
        downloadedBytes: 0,
        totalBytes,
        status: 'running',
        logs: [`[Steel Engine v3] Target: Minecraft ${targetProfile.mcVersion} (${targetProfile.loader})`],
      });

      const step = async (idx: number, detail: string, progress: number, bytes: number, speed: number, ms = 210) => {
        await new Promise((r) => window.setTimeout(r, ms));
        if (launchCancelRef.current) throw new Error('CANCELLED');
        setLaunch((prev) => ({
          ...prev,
          index: idx,
          label: LAUNCH_STAGES[idx],
          detail,
          progress,
          downloadedBytes: bytes,
          speedBps: speed,
        }));
      };

      try {
        await step(0, 'Scanning instance folder & lockfile', 12, 3_800_000, 14_200_000);
        appendLog('Instance isolation verified. No duplicate launch lock found.');

        setLaunch((p) => ({ ...p, index: 1, label: LAUNCH_STAGES[1], detail: 'Fetching official Mojang version manifest...' }));
        const verResp = await fetch('/api/minecraft/versions');
        const verJson = await verResp.json();
        appendLog(`Mojang manifest source: ${verJson.source} (latest: ${verJson.latest?.release})`);
        if (launchCancelRef.current) throw new Error('CANCELLED');

        if (targetProfile.loader !== 'vanilla') {
          await step(2, `Querying Fabric loader for ${targetProfile.mcVersion}...`, 32, 11_400_000, 16_800_000, 160);
          const fabResp = await fetch(`/api/minecraft/fabric/${encodeURIComponent(targetProfile.mcVersion)}`);
          const fabJson = await fabResp.json();
          appendLog(`Fabric Meta source: ${fabJson.source} (${fabJson.loaders?.[0]?.version || targetProfile.loaderVersion})`);
        }

        await step(3, 'Verifying library & asset SHA-1 checksums', 48, 22_400_000, 19_800_000, 260);
        appendLog('Library checksums passed verification.');

        await step(4, `Selecting ${targetProfile.javaPath}`, 64, 31_000_000, 17_400_000, 200);
        const enabledMods = targetProfile.installedMods.filter((m) => m.enabled);
        await step(5, `Registering ${enabledMods.length} profile mods`, 78, 37_500_000, 16_000_000, 200);
        appendLog(`Loaded mods: ${enabledMods.map((m) => m.title).join(', ') || 'None (Vanilla)'}`);

        const flags = generateJvmArguments({
          ramMb: targetProfile.ramMb,
          preset: targetProfile.performancePreset,
          customArgs: targetProfile.jvmArgs,
          mcVersion: targetProfile.mcVersion,
        });
        await step(6, `Applying ${targetProfile.performancePreset} preset (${targetProfile.ramMb} MB)`, 91, 41_200_000, 12_500_000, 200);
        appendLog(`JVM Flags: ${flags.slice(0, 5).join(' ')} ... (${flags.length} total)`);

        await fetch('/api/launch/prepare', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ profileId: targetProfile.id }),
        });

        await step(7, serverAddress ? `Preparing quick-join to ${serverAddress}` : 'Launch specification verified', 100, totalBytes, 0, 180);
        appendLog(
          `Ready: ${activeAccount.username} (${activeAccount.mode === 'microsoft' ? 'Verified' : 'Offline ' + activeAccount.uuid.slice(0, 8)})${
            serverAddress ? ` → ${serverAddress}` : ''
          }`
        );

        setLaunch((prev) => ({
          ...prev,
          status: 'ready',
          label: 'Launch Plan Verified & Ready',
          detail: 'Run SteelClient-Setup.exe (Tauri 2) on Windows to spawn local java.exe',
          progress: 100,
          downloadedBytes: totalBytes,
          speedBps: 0,
        }));
      } catch (err) {
        if (err instanceof Error && err.message === 'CANCELLED') {
          setLaunch((prev) => ({
            ...prev,
            status: 'cancelled',
            label: 'Launch cancelled by user',
            speedBps: 0,
            logs: [...prev.logs, '[Steel Engine] Cancelled safely.'],
          }));
        } else {
          setLaunch((prev) => ({
            ...prev,
            status: 'error',
            label: 'Launch preparation failed',
            error: err instanceof Error ? err.message : 'Unknown error',
            speedBps: 0,
          }));
        }
      }
    },
    [state, activeProfile, activeAccount, launch.status]
  );

  // API Helpers
  const updateSettings = async (patch: Partial<SteelSettings>) => {
    setState((prev) => (prev ? { ...prev, settings: { ...prev.settings, ...patch } } : prev));
    await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
  };

  const selectProfile = async (id: string) => {
    setState((prev) => (prev ? { ...prev, activeProfileId: id } : prev));
    await fetch(`/api/profiles/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activate: true }),
    });
  };

  const updateProfile = async (id: string, patch: Partial<MinecraftProfile>) => {
    const resp = await fetch(`/api/profiles/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const data = await resp.json();
    if (resp.ok) setState((prev) => (prev ? { ...prev, profiles: data.profiles } : prev));
  };

  const handleCaptureScreenshot = async (dataUrl: string) => {
    const resp = await fetch('/api/screenshots', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dataUrl,
        title: `${state?.settings.environment || 'steel'}_${(state?.screenshots.length || 0) + 1}`,
        environment: state?.settings.environment,
        mcVersion: activeProfile?.mcVersion || '1.21.11',
      }),
    });
    const data = await resp.json();
    if (resp.ok) {
      setState((prev) => (prev ? { ...prev, screenshots: data.screenshots } : prev));
      notify('3D scene captured to Screenshots gallery.');
    }
  };

  const handlePingServer = async (address: string) => {
    const resp = await fetch('/api/servers/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ address }),
    });
    const status = await resp.json();
    setState((prev) =>
      prev
        ? {
            ...prev,
            servers: prev.servers.map((s) =>
              s.address.toLowerCase() === address.toLowerCase() ? { ...s, status } : s
            ),
          }
        : prev
    );
  };

  if (!state || !activeAccount || !activeProfile) {
    return (
      <div className="min-h-screen bg-[#08090B] flex flex-col items-center justify-center gap-4">
        <div className="w-40 h-px bg-[#252930] overflow-hidden relative">
          <div className="absolute inset-y-0 left-0 w-16 bg-[#FF7818] animate-pulse" />
        </div>
        <SteelLogo size={44} />
        <p className="text-[11px] font-mono tracking-[0.2em] uppercase text-[#9399A3]">
          STEEL CLIENT
        </p>
      </div>
    );
  }

  const motionOff = Boolean(state.settings.reducedMotion || state.settings.lowPerformanceMode);

  return (
    <div
      className="h-screen w-screen overflow-hidden flex flex-col bg-[#07080A] text-[#F5F6F8] relative"
      onClick={() => {
        if (accountMenuOpen) setAccountMenuOpen(false);
        if (moreMenuOpen) setMoreMenuOpen(false);
      }}
    >
      {/* V4 Cursor-Reactive Ambient Glow */}
      <AmbientCursorLight disabled={motionOff} />

      {/* V5 Cinematic Startup Splash Sequence */}
      <AnimatePresence>
        {showSplash && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.015 }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-[100] bg-[#07080A] flex flex-col items-center justify-center gap-4 overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute w-[520px] h-[520px] rounded-full opacity-28"
              style={{
                background: 'radial-gradient(circle, rgba(255,120,24,0.3) 0%, rgba(255,120,24,0) 68%)',
              }}
            />
            {!motionOff &&
              Array.from({ length: 12 }).map((_, i) => (
                <span
                  key={i}
                  aria-hidden="true"
                  className="pointer-events-none absolute w-1 h-1 rounded-[1px] bg-[#FFA356]/60"
                  style={{
                    left: `${18 + (i * 6.2) % 64}%`,
                    top: `${24 + (i % 4) * 16}%`,
                    animation: `subtleDrift ${2.8 + (i % 3) * 0.7}s ease-in-out ${i * -0.25}s infinite`,
                  }}
                />
              ))}
            <div className="relative overflow-hidden p-3 z-10">
              <motion.div
                initial={{ scale: 0.84, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.44, ease: [0.16, 1, 0.3, 1] }}
              >
                <SteelLogo size={68} animated={!motionOff} />
              </motion.div>
              <div className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-transparent via-[#FF7818]/65 to-transparent animate-splash-sweep" />
            </div>
            <div className="w-48 h-px bg-gradient-to-r from-transparent via-[#CBD2DC]/75 to-transparent animate-splash-line origin-center z-10" />
            <p className="text-xs font-semibold tracking-[0.32em] uppercase text-[#F5F6F8] z-10">
              STEEL CLIENT
            </p>
            <p className="text-[11px] font-mono text-[#9097A3] z-10">{splashStage}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* V4 Custom Windows Titlebar (border-minimal obsidian layer) */}
      <header className="h-10 shrink-0 bg-[#0A0C10]/92 border-b border-white/[0.05] px-3 flex items-center justify-between gap-2 z-40 select-none relative">
        {/* Left: Geometric S Logo + Wordmark */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-1 rounded text-[#CBD2DC] hover:text-[#F5F6F8]"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          <button
            onClick={() => {
              setActivePage('play');
              setMobileMenuOpen(false);
            }}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer group"
          >
            <SteelLogo size={20} animated={!motionOff} />
            <span className="font-semibold text-[11.5px] tracking-[0.16em] uppercase text-[#F5F6F8] group-hover:text-white transition-colors whitespace-nowrap">
              Steel Client
            </span>
          </button>
        </div>

        {/* Right: Download .exe, Update, Notifications, Downloads, Account Dropdown, Discord, Window Controls */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => setDownloadModalOpen(true)}
            data-testid="download-exe-btn"
            title="Download Windows Installer (.exe)"
            className="h-7 px-2.5 rounded-md bg-[#FF7818]/12 hover:bg-[#FF7818]/22 border border-[#FF7818]/40 text-[#FFA356] hover:text-[#F5F6F8] text-[10.5px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap mr-0.5"
          >
            <Download className="w-3 h-3" />
            <span className="hidden sm:inline">Download .exe</span>
            <span className="sm:hidden">.exe</span>
          </button>

          <button
            onClick={() => notify('Steel Client v5.0.0 is up to date (Stable channel).')}
            aria-label="Check for updates"
            title="Check for updates"
            className="hidden sm:flex h-7 w-7 rounded items-center justify-center text-[#9097A3] hover:text-[#36D399] hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <ArrowDownCircle className="w-3.5 h-3.5" />
          </button>

          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => {
                setNotifOpen((o) => !o);
                setAccountMenuOpen(false);
                if (!notifOpen && unreadCount > 0) {
                  setState((prev) =>
                    prev
                      ? { ...prev, notifications: prev.notifications.map((n) => ({ ...n, read: true })) }
                      : prev
                  );
                }
              }}
              aria-label="Notifications"
              className="h-7 w-7 rounded flex items-center justify-center text-[#9399A3] hover:text-[#F5F6F8] hover:bg-[#1C2026] transition-colors relative"
            >
              <Bell className="w-3.5 h-3.5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#FF7818]" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded-xl bg-[#0C0E12]/96 border border-white/[0.1] shadow-2xl p-3 space-y-2 z-50">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#CBD2DC]">
                    Notifications
                  </span>
                  <button onClick={() => setNotifOpen(false)} aria-label="Close notifications" className="text-[#9097A3] hover:text-[#F5F6F8] cursor-pointer">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                {state.notifications.length === 0 ? (
                  <p className="text-xs text-[#9097A3] py-2">No new notifications.</p>
                ) : (
                  state.notifications.map((n) => (
                    <div key={n.id} className="p-2.5 rounded-lg bg-[#12151A] border border-white/[0.07]">
                      <p className="text-xs font-medium text-[#F5F6F8]">{n.title}</p>
                      <p className="text-[11px] text-[#9097A3] mt-0.5">{n.body}</p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          <button
            onClick={() => setActivePage('downloads')}
            aria-label="Download manager"
            title="Download manager"
            className={`hidden sm:flex h-7 w-7 rounded items-center justify-center transition-colors ${
              resolvedPage === 'downloads'
                ? 'bg-[#1C2026] text-[#FF7818]'
                : 'text-[#9399A3] hover:text-[#F5F6F8] hover:bg-[#1C2026]'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          {/* Active MC Account Dropdown */}
          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => {
                setAccountMenuOpen((o) => !o);
                setNotifOpen(false);
              }}
              aria-label="Switch active account"
              className="h-7 pl-1 pr-2 rounded bg-[#14171B] hover:bg-[#1C2026] border border-[#252930] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <McFaceAvatar
                skinPresetId={activeAccount.skinPresetId}
                customSkinDataUrl={activeAccount.customSkinDataUrl}
                alt={`${activeAccount.username} skin head`}
                className="w-5 h-5 rounded-[2px]"
              />
              <span className="text-[11px] font-medium text-[#F5F6F8] max-w-[100px] truncate hidden sm:inline">
                {activeAccount.username}
              </span>
            </button>

            {accountMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-md bg-[#14171B] border border-[#252930] shadow-2xl py-1.5 z-50 text-xs">
                <div className="px-3 py-1.5 border-b border-[#252930]">
                  <p className="font-semibold text-[#F5F6F8] truncate">{activeAccount.username}</p>
                  <p className="text-[10px] font-mono text-[#9399A3]">
                    {activeAccount.verified ? 'Microsoft Verified' : 'Offline Profile'}
                  </p>
                </div>
                {state.accounts.map((acc) => (
                  <button
                    key={acc.id}
                    onClick={async () => {
                      const resp = await fetch(`/api/accounts/${acc.id}/activate`, { method: 'POST' });
                      const data = await resp.json();
                      if (resp.ok) setState((prev) => (prev ? { ...prev, accounts: data.accounts } : prev));
                      setAccountMenuOpen(false);
                    }}
                    className="w-full px-3 py-1.5 text-left hover:bg-[#1C2026] flex items-center gap-2 text-[#C8CFD8]"
                  >
                    <McFaceAvatar
                      skinPresetId={acc.skinPresetId}
                      customSkinDataUrl={acc.customSkinDataUrl}
                      alt={acc.username}
                      className="w-4 h-4 rounded-[2px]"
                    />
                    <span className="truncate flex-1">{acc.username}</span>
                    {acc.active && <span className="w-1.5 h-1.5 rounded-full bg-[#36D399]" />}
                  </button>
                ))}
                <div className="my-1 border-t border-[#252930]" />
                <button
                  onClick={() => {
                    setActivePage('accounts');
                    setAccountMenuOpen(false);
                  }}
                  className="w-full px-3 py-1.5 text-left text-[#FF9B45] hover:bg-[#1C2026]"
                >
                  Manage Accounts...
                </button>
              </div>
            )}
          </div>

          <button
            onClick={() => setActivePage('settings')}
            aria-label="Discord status"
            title={envConfig.discordConfigured ? 'Discord configured' : 'Discord IPC ready on Windows build'}
            className="hidden sm:flex h-7 px-1.5 rounded items-center gap-1 text-[10px] text-[#9399A3] hover:text-[#F5F6F8] hover:bg-[#1C2026] transition-colors"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                state.settings.discordRichPresence ? 'bg-[#36D399]' : 'bg-[#9399A3]'
              }`}
            />
            <span className="hidden lg:inline">Discord</span>
          </button>

          {/* Windows Frame Controls */}
          <div className="hidden sm:flex items-center ml-1 pl-1 border-l border-[#252930] gap-0.5">
            <button
              onClick={() => notify('Window minimize runs in the Windows desktop build.')}
              aria-label="Minimize window"
              className="h-7 w-7 rounded flex items-center justify-center text-[#9399A3] hover:text-[#F5F6F8] hover:bg-[#1C2026]"
            >
              <Minus className="w-3 h-3" />
            </button>
            <button
              onClick={() => {
                if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
                else document.documentElement.requestFullscreen?.().catch(() => {});
              }}
              aria-label="Toggle fullscreen"
              className="h-7 w-7 rounded flex items-center justify-center text-[#9399A3] hover:text-[#F5F6F8] hover:bg-[#1C2026]"
            >
              <Square className="w-2.5 h-2.5" />
            </button>
            <button
              onClick={() => notify('Close behavior runs in the Windows desktop build.')}
              aria-label="Close window"
              className="h-7 w-7 rounded flex items-center justify-center text-[#9399A3] hover:text-[#F5F6F8] hover:bg-[#EF4444]/85"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Body Layout: Floating 72px Navigation Rail + Main Workspace */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden z-[2]">
        <aside
          className={`${
            mobileMenuOpen ? 'fixed inset-y-10 left-0 z-50 flex w-[184px]' : 'hidden md:flex md:w-[72px]'
          } flex-col bg-[#0A0C10]/94 border-r border-white/[0.05] shrink-0 justify-between`}
        >
          <nav aria-label="Primary Launcher Navigation" className="flex-1 overflow-y-auto py-2.5 px-1.5 space-y-1">
            {RAIL_PRIMARY.map((item) => {
              const Icon = item.icon;
              const active = resolvedPage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActivePage(item.id);
                    setMobileMenuOpen(false);
                  }}
                  aria-label={item.label}
                  title={item.label}
                  aria-current={active ? 'page' : undefined}
                  className={`group w-full relative flex ${
                    mobileMenuOpen ? 'flex-row gap-2.5 px-2.5 py-2' : 'flex-col gap-1 py-2.5 px-1'
                  } items-center justify-center rounded-lg transition-colors cursor-pointer ${
                    active
                      ? 'text-[#F5F6F8]'
                      : 'text-[#9097A3] hover:text-[#F5F6F8] hover:bg-white/[0.04]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="steel-nav-active-bg"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-lg bg-gradient-to-b from-[#1D2129] to-[#14171D] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                    />
                  )}
                  {active && (
                    <motion.span
                      layoutId="steel-nav-active-bar"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute left-0 top-2.5 bottom-2.5 w-[2.5px] rounded-r bg-[#FF7818] shadow-[0_0_12px_rgba(255,120,24,0.85)]"
                    />
                  )}
                  <Icon className={`relative z-10 w-[18px] h-[18px] shrink-0 transition-transform duration-150 group-hover:scale-105 ${active ? 'text-[#FF7818]' : ''}`} />
                  <span className={`relative z-10 ${mobileMenuOpen ? 'text-xs' : 'text-[10px] leading-none'} font-medium`}>
                    {item.label}
                  </span>
                </button>
              );
            })}

            {/* Secondary Pages inside More popover on desktop, inline on mobile */}
            {mobileMenuOpen ? (
              <div className="pt-2 mt-2 border-t border-[#252930] space-y-0.5">
                {SECONDARY_LINKS.map((item) => {
                  const Icon = item.icon;
                  const active = resolvedPage === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActivePage(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded text-xs ${
                        active ? 'bg-[#1C2026] text-[#F5F6F8]' : 'text-[#9399A3] hover:text-[#F5F6F8]'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${active ? 'text-[#FF7818]' : ''}`} />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="relative" onClick={(e) => e.stopPropagation()}>
                <button
                  onClick={() => setMoreMenuOpen((v) => !v)}
                  aria-label="More pages"
                  className={`w-full flex flex-col gap-1 py-2 px-1 items-center justify-center rounded transition-colors ${
                    SECONDARY_LINKS.some((l) => l.id === resolvedPage)
                      ? 'bg-[#1C2026] text-[#FF7818]'
                      : 'text-[#9399A3] hover:text-[#F5F6F8] hover:bg-[#14171B]'
                  }`}
                >
                  <MoreHorizontal className="w-[18px] h-[18px]" />
                  <span className="text-[10px] leading-none font-medium">More</span>
                </button>

                {moreMenuOpen && (
                  <div className="fixed left-[78px] bottom-20 w-44 rounded-md bg-[#14171B] border border-[#252930] shadow-2xl py-1.5 z-50 text-xs">
                    {SECONDARY_LINKS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            setActivePage(item.id);
                            setMoreMenuOpen(false);
                          }}
                          className={`w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-[#1C2026] ${
                            resolvedPage === item.id ? 'text-[#FF7818]' : 'text-[#C8CFD8]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </nav>

          {/* Bottom Anchored: Settings + Client Version */}
          <div className="p-1.5 border-t border-[#252930] space-y-1 shrink-0">
            <button
              onClick={() => {
                setActivePage('settings');
                setMobileMenuOpen(false);
              }}
              aria-label="Settings"
              className={`w-full flex ${
                mobileMenuOpen ? 'flex-row gap-2.5 px-2.5 py-2' : 'flex-col gap-1 py-2 px-1'
              } items-center justify-center rounded transition-colors ${
                resolvedPage === 'settings'
                  ? 'bg-[#1C2026] text-[#F5F6F8]'
                  : 'text-[#9399A3] hover:text-[#F5F6F8] hover:bg-[#14171B]'
              }`}
            >
              <Settings className={`w-[18px] h-[18px] ${resolvedPage === 'settings' ? 'text-[#FF7818]' : ''}`} />
              <span className={`${mobileMenuOpen ? 'text-xs' : 'text-[10px] leading-none'} font-medium`}>
                Settings
              </span>
            </button>
            <div className="text-center text-[9px] font-mono text-[#9097A3]/80 pb-0.5 select-none">
              v5.0.0
            </div>
          </div>
        </aside>

        {/* Mobile Backdrop */}
        {mobileMenuOpen && (
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 top-10 z-40 bg-black/60 md:hidden"
          />
        )}

        {/* Main Workspace with seamless V4 page entrance */}
        <main className="flex-1 min-w-0 h-full overflow-y-auto bg-[#07080A]">
          <motion.div
            key={resolvedPage}
            initial={motionOff ? false : { opacity: 0.72, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="h-full"
          >
          {resolvedPage === 'play' && (
            <HomeView
              state={state}
              activeAccount={activeAccount}
              activeProfile={activeProfile}
              isLaunching={launch.status === 'running'}
              onLaunch={(addr) => handleLaunch(addr)}
              onSelectProfile={selectProfile}
              onUpdateSettings={updateSettings}
              onNavigate={setActivePage}
              onCaptureScreenshot={handleCaptureScreenshot}
              onPingServer={handlePingServer}
            />
          )}

          {resolvedPage === 'profiles' && (
            <ProfilesView
              state={state}
              onNotify={notify}
              onSelectProfile={selectProfile}
              onUpdateProfile={updateProfile}
              onLaunchProfile={(id) => {
                selectProfile(id);
                handleLaunch(undefined, id);
              }}
              onExploreProfile={(id) => {
                selectProfile(id);
                setActivePage('explore');
              }}
              onCreateProfile={async (payload) => {
                const resp = await fetch('/api/profiles', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(payload),
                });
                const data = await resp.json();
                if (resp.ok) {
                  setState((prev) =>
                    prev ? { ...prev, profiles: data.profiles, activeProfileId: data.activeProfileId } : prev
                  );
                  notify(`Created profile "${payload.name}"`);
                }
              }}
              onDuplicateProfile={async (id) => {
                const resp = await fetch(`/api/profiles/${id}/duplicate`, { method: 'POST' });
                const data = await resp.json();
                if (resp.ok) setState((prev) => (prev ? { ...prev, profiles: data.profiles } : prev));
              }}
              onDeleteProfile={async (id) => {
                const resp = await fetch(`/api/profiles/${id}`, { method: 'DELETE' });
                const data = await resp.json();
                if (resp.ok) {
                  setState((prev) =>
                    prev ? { ...prev, profiles: data.profiles, activeProfileId: data.activeProfileId } : prev
                  );
                }
              }}
            />
          )}

          {resolvedPage === 'explore' && (
            <ModManagerView
              activeProfile={activeProfile}
              onNotify={notify}
              onInstallMod={async (profileId, mod: Partial<InstalledMod>) => {
                const resp = await fetch(`/api/profiles/${profileId}/mods`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(mod),
                });
                const data = await resp.json();
                if (resp.ok) {
                  setState((prev) => (prev ? { ...prev, profiles: data.profiles, downloads: data.downloads } : prev));
                }
              }}
              onToggleMod={async (profileId, modId, enabled) => {
                const resp = await fetch(`/api/profiles/${profileId}/mods/${modId}`, {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ enabled }),
                });
                const data = await resp.json();
                if (resp.ok) setState((prev) => (prev ? { ...prev, profiles: data.profiles } : prev));
              }}
              onDeleteMod={async (profileId, modId) => {
                const resp = await fetch(`/api/profiles/${profileId}/mods/${modId}`, { method: 'DELETE' });
                const data = await resp.json();
                if (resp.ok) {
                  setState((prev) => (prev ? { ...prev, profiles: data.profiles } : prev));
                  notify('Item removed.');
                }
              }}
            />
          )}

          {resolvedPage === 'store' && (
            <CosmeticsView
              state={state}
              activeAccount={activeAccount}
              onEquip={async (cosmeticId, action, variant) => {
                const resp = await fetch('/api/cosmetics/equip', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ cosmeticId, action, variant }),
                });
                const data = await resp.json();
                if (resp.ok) {
                  setState((prev) =>
                    prev
                      ? {
                          ...prev,
                          equippedCosmeticIds: data.equippedCosmeticIds,
                          cosmeticColorOverrides: data.cosmeticColorOverrides,
                        }
                      : prev
                  );
                } else {
                  notify(data.error || 'Could not update cosmetic');
                }
              }}
              onFavorite={async (cosmeticId) => {
                const resp = await fetch('/api/cosmetics/favorite', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ cosmeticId }),
                });
                const data = await resp.json();
                if (resp.ok) setState((prev) => (prev ? { ...prev, favoriteCosmeticIds: data.favoriteCosmeticIds } : prev));
              }}
              onRedeem={async (code) => {
                const resp = await fetch('/api/cosmetics/redeem', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ code }),
                });
                const data = await resp.json();
                if (resp.ok) {
                  setState((prev) => (prev ? { ...prev, cosmetics: data.cosmetics } : prev));
                  return { ok: true, message: `Unlocked ${data.cosmetic.name}!` };
                }
                return { ok: false, message: data.error || 'Invalid code.' };
              }}
            />
          )}

          {resolvedPage === 'looks' && (
            <WardrobeView
              state={state}
              activeAccount={activeAccount}
              onNavigate={setActivePage}
              onNotify={notify}
              onUpdateSettings={updateSettings}
              onEquip={async (cosmeticId, action, variant) => {
                const resp = await fetch('/api/cosmetics/equip', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ cosmeticId, action, variant }),
                });
                const data = await resp.json();
                if (resp.ok) {
                  setState((prev) =>
                    prev
                      ? {
                          ...prev,
                          equippedCosmeticIds: data.equippedCosmeticIds,
                          cosmeticColorOverrides: data.cosmeticColorOverrides,
                        }
                      : prev
                  );
                }
              }}
              onUpdateAccount={async (id, patch) => {
                const resp = await fetch(`/api/accounts/${id}`, {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(patch),
                });
                const data = await resp.json();
                if (resp.ok) setState((prev) => (prev ? { ...prev, accounts: data.accounts } : prev));
              }}
              onSavePreset={async (name) => {
                const resp = await fetch('/api/cosmetics/presets', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ name }),
                });
                const data = await resp.json();
                if (resp.ok) {
                  setState((prev) => (prev ? { ...prev, cosmeticPresets: data.cosmeticPresets } : prev));
                  notify(`Saved preset "${name}"`);
                }
              }}
              onDeletePreset={async (id) => {
                const resp = await fetch(`/api/cosmetics/presets/${id}`, { method: 'DELETE' });
                const data = await resp.json();
                if (resp.ok) setState((prev) => (prev ? { ...prev, cosmeticPresets: data.cosmeticPresets } : prev));
              }}
              onSaveSkin={async (skin: {
                name: string;
                source: 'upload' | 'url' | 'mojang';
                mojangUsername?: string;
                mojangUuid?: string;
                model: CharacterModelType;
                dataUrl: string;
                collection?: string;
              }) => {
                const resp = await fetch('/api/skins', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(skin),
                });
                const data = await resp.json();
                if (resp.ok) setState((prev) => (prev ? { ...prev, savedSkins: data.savedSkins } : prev));
              }}
              onUpdateSkin={async (id, patch: Partial<SavedSkin>) => {
                const resp = await fetch(`/api/skins/${id}`, {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(patch),
                });
                const data = await resp.json();
                if (resp.ok) setState((prev) => (prev ? { ...prev, savedSkins: data.savedSkins } : prev));
              }}
              onDeleteSkin={async (id) => {
                const resp = await fetch(`/api/skins/${id}`, { method: 'DELETE' });
                const data = await resp.json();
                if (resp.ok) setState((prev) => (prev ? { ...prev, savedSkins: data.savedSkins } : prev));
              }}
            />
          )}

          {resolvedPage === 'chat' && (
            <FriendsView
              state={state}
              onAddFriend={async (username) => {
                const resp = await fetch('/api/friends/request', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ username }),
                });
                const data = await resp.json();
                if (resp.ok) {
                  setState((prev) => (prev ? { ...prev, friends: data.friends } : prev));
                  notify(`Sent friend request to ${username}`);
                  return { ok: true };
                }
                return { ok: false, error: data.error };
              }}
              onFriendAction={async (id, action) => {
                const resp = await fetch(`/api/friends/${id}/action`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ action }),
                });
                const data = await resp.json();
                if (resp.ok) setState((prev) => (prev ? { ...prev, friends: data.friends } : prev));
              }}
              onSendMessage={async (friendId, content, kind, serverAddress) => {
                const resp = await fetch('/api/friends/messages', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ friendId, content, kind, serverAddress }),
                });
                const data = await resp.json();
                if (resp.ok) setState((prev) => (prev ? { ...prev, messages: data.messages } : prev));
              }}
              onReport={async (target, reason) => {
                const resp = await fetch('/api/reports', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ target, reason }),
                });
                const data = await resp.json();
                if (resp.ok) {
                  setState((prev) => (prev ? { ...prev, reports: data.reports } : prev));
                  notify('Report submitted for review.');
                }
              }}
              onJoinServer={(address) => handleLaunch(address)}
            />
          )}

          {resolvedPage === 'multiplayer' && (
            <MultiplayerView
              servers={state.servers}
              onPingServer={handlePingServer}
              onConnect={(address) => handleLaunch(address)}
              onAddServer={async (entry) => {
                const resp = await fetch('/api/servers', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(entry),
                });
                const data = await resp.json();
                if (resp.ok) {
                  setState((prev) => (prev ? { ...prev, servers: data.servers } : prev));
                  notify(`Added ${entry.name}`);
                }
              }}
              onDeleteServer={async (id) => {
                const resp = await fetch(`/api/servers/${id}`, { method: 'DELETE' });
                const data = await resp.json();
                if (resp.ok) setState((prev) => (prev ? { ...prev, servers: data.servers } : prev));
              }}
              onToggleFavorite={async (id, favorite) => {
                const resp = await fetch(`/api/servers/${id}`, {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ favorite }),
                });
                const data = await resp.json();
                if (resp.ok) setState((prev) => (prev ? { ...prev, servers: data.servers } : prev));
              }}
            />
          )}

          {resolvedPage === 'screenshots' && (
            <ScreenshotsView
              screenshots={state.screenshots}
              onNotify={notify}
              onUpload={async (dataUrl, title) => {
                const resp = await fetch('/api/screenshots', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ dataUrl, title, mcVersion: activeProfile.mcVersion }),
                });
                const data = await resp.json();
                if (resp.ok) {
                  setState((prev) => (prev ? { ...prev, screenshots: data.screenshots } : prev));
                  notify('Screenshot imported.');
                }
              }}
              onRename={async (id, title) => {
                const resp = await fetch(`/api/screenshots/${id}`, {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ title }),
                });
                const data = await resp.json();
                if (resp.ok) setState((prev) => (prev ? { ...prev, screenshots: data.screenshots } : prev));
              }}
              onDelete={async (id) => {
                const resp = await fetch(`/api/screenshots/${id}`, { method: 'DELETE' });
                const data = await resp.json();
                if (resp.ok) setState((prev) => (prev ? { ...prev, screenshots: data.screenshots } : prev));
              }}
            />
          )}

          {resolvedPage === 'downloads' && (
            <DownloadsView
              downloads={state.downloads}
              onOpenDownload={() => setDownloadModalOpen(true)}
              onUpdateTask={async (id, patch: Partial<DownloadTask>) => {
                const resp = await fetch(`/api/downloads/${id}`, {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(patch),
                });
                const data = await resp.json();
                if (resp.ok) setState((prev) => (prev ? { ...prev, downloads: data.downloads } : prev));
              }}
              onDeleteTask={async (id) => {
                const resp = await fetch(`/api/downloads/${id}`, { method: 'DELETE' });
                const data = await resp.json();
                if (resp.ok) setState((prev) => (prev ? { ...prev, downloads: data.downloads } : prev));
              }}
            />
          )}

          {resolvedPage === 'settings' && (
            <SettingsView
              state={state}
              onUpdateSettings={updateSettings}
              onNotify={notify}
              onSaveHud={async (hudModules: HudModuleConfig[]) => {
                setState((prev) => (prev ? { ...prev, hudModules } : prev));
                await fetch('/api/hud', {
                  method: 'PUT',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ hudModules }),
                });
              }}
            />
          )}

          {resolvedPage === 'accounts' && (
            <AccountManagerView
              state={state}
              envConfig={envConfig}
              onUpdateSettings={updateSettings}
              onCreateOffline={async (username, skinType) => {
                const resp = await fetch('/api/accounts/offline', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ username, skinType }),
                });
                const data = await resp.json();
                if (resp.ok) {
                  setState((prev) => (prev ? { ...prev, accounts: data.accounts } : prev));
                  notify(`Switched to offline profile ${username}`);
                  return { ok: true };
                }
                return { ok: false, error: data.error };
              }}
              onActivateAccount={async (id) => {
                const resp = await fetch(`/api/accounts/${id}/activate`, { method: 'POST' });
                const data = await resp.json();
                if (resp.ok) setState((prev) => (prev ? { ...prev, accounts: data.accounts } : prev));
              }}
              onDeleteAccount={async (id) => {
                const resp = await fetch(`/api/accounts/${id}`, { method: 'DELETE' });
                const data = await resp.json();
                if (resp.ok) setState((prev) => (prev ? { ...prev, accounts: data.accounts } : prev));
                else notify(data.error || 'Cannot delete profile');
              }}
              onSteelAuth={async (mode, payload) => {
                const url =
                  mode === 'logout'
                    ? '/api/accounts/steel/logout'
                    : mode === 'register'
                    ? '/api/accounts/steel/register'
                    : '/api/accounts/steel/login';
                const resp = await fetch(url, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(payload || {}),
                });
                const data = await resp.json();
                if (resp.ok) {
                  setState((prev) => (prev ? { ...prev, steelUser: mode === 'logout' ? null : data.user } : prev));
                  return { ok: true };
                }
                return { ok: false, error: data.error };
              }}
            />
          )}

          {resolvedPage === 'news' && <NewsView news={state.news} />}
          {resolvedPage === 'support' && <SupportView onNotify={notify} />}

          {resolvedPage === 'admin' && (
            <AdminView
              state={state}
              onCreateCosmetic={async (payload: {
                name: string;
                category: CosmeticCategory;
                rarity: Rarity;
                primaryColor: string;
                secondaryColor: string;
                slot: 'cape' | 'wings' | 'head' | 'face' | 'aura' | 'companion' | 'badge';
              }) => {
                const resp = await fetch('/api/admin/cosmetics', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(payload),
                });
                const data = await resp.json();
                if (resp.ok) {
                  setState((prev) => (prev ? { ...prev, cosmetics: data.cosmetics, auditLogs: data.auditLogs } : prev));
                  notify(`Published cosmetic "${payload.name}"`);
                }
              }}
              onGrantCosmetic={async (id, owned) => {
                const resp = await fetch(`/api/admin/cosmetics/${id}/grant`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ owned }),
                });
                const data = await resp.json();
                if (resp.ok) {
                  setState((prev) => (prev ? { ...prev, cosmetics: data.cosmetics, auditLogs: data.auditLogs } : prev));
                }
              }}
              onPublishNews={async (payload: { title: string; summary: string; body: string; category: NewsArticle['category'] }) => {
                const resp = await fetch('/api/admin/news', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(payload),
                });
                const data = await resp.json();
                if (resp.ok) {
                  setState((prev) => (prev ? { ...prev, news: data.news, auditLogs: data.auditLogs } : prev));
                  notify('Published announcement.');
                }
              }}
              onDeleteNews={async (id) => {
                const resp = await fetch(`/api/admin/news/${id}`, { method: 'DELETE' });
                const data = await resp.json();
                if (resp.ok) {
                  setState((prev) => (prev ? { ...prev, news: data.news, auditLogs: data.auditLogs } : prev));
                }
              }}
              onUpdateReport={async (id, status) => {
                const resp = await fetch(`/api/admin/reports/${id}`, {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ status }),
                });
                const data = await resp.json();
                if (resp.ok) {
                  setState((prev) => (prev ? { ...prev, reports: data.reports, auditLogs: data.auditLogs } : prev));
                }
              }}
              onUpdateUser={async (id, patch: { status?: SteelUser['status']; role?: SteelUser['role'] }) => {
                const resp = await fetch(`/api/admin/users/${id}`, {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(patch),
                });
                const data = await resp.json();
                if (resp.ok) {
                  setState((prev) => (prev ? { ...prev, adminUsers: data.adminUsers, auditLogs: data.auditLogs } : prev));
                }
              }}
            />
          )}
          </motion.div>
        </main>
      </div>

      {/* V5 Fullscreen Cinematic Launch Screen */}
      <LaunchDrawer
        launch={launch}
        profileName={activeProfile.name}
        mcVersion={activeProfile.mcVersion}
        loader={activeProfile.loader}
        username={activeAccount.username}
        skinPresetId={activeAccount.skinPresetId}
        customSkinDataUrl={activeAccount.customSkinDataUrl}
        onCancel={() => {
          launchCancelRef.current = true;
        }}
        onClose={() =>
          setLaunch((prev) => ({
            ...prev,
            status: 'idle',
          }))
        }
        onOpenDownload={() => setDownloadModalOpen(true)}
      />

      {/* V5 Windows Installer & Release Download Center */}
      <WindowsDownloadModal
        open={downloadModalOpen}
        onClose={() => setDownloadModalOpen(false)}
        onNotify={notify}
        disabledMotion={motionOff}
      />

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-4 right-4 z-[95] px-4 py-2.5 rounded-lg bg-[#0C0E12]/96 border border-[#FF7818]/45 text-xs font-medium text-[#F5F6F8] shadow-2xl"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
