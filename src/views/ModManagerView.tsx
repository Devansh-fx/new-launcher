import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Download,
  ExternalLink,
  FileArchive,
  PackageCheck,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { detectModConflicts, formatBytes, formatDownloads } from '../utils/steelLogic';
import { CinematicBanner } from '../components/CinematicHeader';
import type { InstalledMod, MinecraftProfile, ModSearchItem } from '../types/steel';

const EXPLORE_TABS = [
  { id: 'mod', label: 'Mods' },
  { id: 'modpack', label: 'Modpacks' },
  { id: 'resourcepack', label: 'Resource packs' },
  { id: 'shader', label: 'Shaders' },
  { id: 'installed', label: 'Installed' },
] as const;

type ExploreTab = (typeof EXPLORE_TABS)[number]['id'];

const MOD_CATEGORIES = [
  'All',
  'Performance',
  'PvP',
  'Utility',
  'Graphics',
  'HUD',
  'Quality of Life',
  'Adventure',
  'Multiplayer',
];

interface ModManagerViewProps {
  activeProfile: MinecraftProfile;
  onInstallMod: (profileId: string, mod: Partial<InstalledMod>) => Promise<void>;
  onToggleMod: (profileId: string, modId: string, enabled: boolean) => Promise<void>;
  onDeleteMod: (profileId: string, modId: string) => Promise<void>;
  onNotify: (msg: string) => void;
}

export function ModManagerView({
  activeProfile,
  onInstallMod,
  onToggleMod,
  onDeleteMod,
  onNotify,
}: ModManagerViewProps) {
  const [tab, setTab] = useState<ExploreTab>('mod');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState<'downloads' | 'updated' | 'newest'>('downloads');
  const [loaderFilter, setLoaderFilter] = useState<'fabric' | 'quilt' | 'all'>('fabric');
  const [versionFilter, setVersionFilter] = useState(activeProfile.mcVersion);

  const [results, setResults] = useState<ModSearchItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [installingSlug, setInstallingSlug] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const conflicts = useMemo(
    () => detectModConflicts(activeProfile.installedMods, activeProfile.mcVersion),
    [activeProfile]
  );

  const installedSlugs = useMemo(
    () => new Set(activeProfile.installedMods.map((m) => m.slug.toLowerCase())),
    [activeProfile.installedMods]
  );

  const searchMarketplace = useCallback(
    async (searchText: string, projectType: Exclude<ExploreTab, 'installed'>) => {
      setLoading(true);
      setError(null);
      setNote(null);
      try {
        const params = new URLSearchParams({
          q: searchText,
          projectType,
          category: projectType === 'mod' && category !== 'All' ? category : '',
          loader: loaderFilter,
          version: versionFilter,
          sort,
        });
        const resp = await fetch(`/api/mods/search?${params.toString()}`);
        const data = (await resp.json()) as {
          live: boolean;
          hits: ModSearchItem[];
          error?: string;
          note?: string;
        };
        if (!resp.ok || !data.live) {
          throw new Error(data.error || 'Could not reach Modrinth API');
        }
        setResults(data.hits || []);
        if (data.note) setNote(data.note);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Search failed');
        setResults([]);
      } finally {
        setLoading(false);
      }
    },
    [category, loaderFilter, versionFilter, sort]
  );

  useEffect(() => {
    if (tab !== 'installed') {
      searchMarketplace(query, tab);
    }
  }, [tab, category, sort, loaderFilter, versionFilter]);

  const handleInstallFromModrinth = async (item: ModSearchItem) => {
    setInstallingSlug(item.slug);
    const ext = tab === 'shader' || tab === 'resourcepack' ? '.zip' : tab === 'modpack' ? '.mrpack' : '.jar';
    try {
      await onInstallMod(activeProfile.id, {
        slug: item.slug,
        title: item.title,
        author: item.author,
        version: item.latest_version || item.versions?.[item.versions.length - 1] || activeProfile.mcVersion,
        mcVersion: activeProfile.mcVersion,
        loader: loaderFilter === 'quilt' ? 'quilt' : 'fabric',
        category:
          tab === 'shader'
            ? 'Shader'
            : tab === 'resourcepack'
            ? 'Resource Pack'
            : tab === 'modpack'
            ? 'Modpack'
            : item.display_categories?.[0] || item.categories?.[0] || 'Utility',
        source: 'modrinth',
        fileName: `${item.slug}-${item.latest_version || activeProfile.mcVersion}${ext}`,
        downloads: item.downloads,
        description: item.description,
        iconUrl: item.icon_url,
        sizeBytes: 920_000,
      });
      onNotify(`Installed ${item.title} to ${activeProfile.name}`);
    } finally {
      setInstallingSlug(null);
    }
  };

  const handleLocalJarFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    for (const file of Array.from(files)) {
      if (!file.name.toLowerCase().endsWith('.jar')) {
        onNotify(`Skipped "${file.name}" — only .jar files are supported.`);
        continue;
      }
      const buffer = await file.arrayBuffer();
      const digest = await crypto.subtle.digest('SHA-256', buffer);
      const sha256 = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      const baseSlug = file.name.replace(/\.jar$/i, '').toLowerCase().replace(/[^a-z0-9-]+/g, '-');
      await onInstallMod(activeProfile.id, {
        slug: baseSlug,
        title: file.name.replace(/\.jar$/i, ''),
        author: 'Local File',
        version: 'local',
        mcVersion: activeProfile.mcVersion,
        loader: 'fabric',
        category: 'Local',
        source: 'local',
        fileName: file.name,
        sha256,
        sizeBytes: file.size,
        description: `Imported locally. SHA-256: ${sha256.slice(0, 16)}... (Not verified by Modrinth)`,
        untrusted: true,
      });
      onNotify(`Imported local JAR: ${file.name}`);
    }
    setTab('installed');
  };

  const handleExportModpack = () => {
    const payload = {
      format: 'steel-modpack-v1',
      profileName: activeProfile.name,
      mcVersion: activeProfile.mcVersion,
      loader: activeProfile.loader,
      exportedAt: new Date().toISOString(),
      mods: activeProfile.installedMods.map((m) => ({
        slug: m.slug,
        title: m.title,
        version: m.version,
        source: m.source,
        enabled: m.enabled,
        sha256: m.sha256,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProfile.name.toLowerCase().replace(/\s+/g, '-')}-modpack.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Modpack manifest exported.');
  };

  const modrinthPath = (slug: string) =>
    tab === 'shader' ? 'shader' : tab === 'resourcepack' ? 'resourcepack' : tab === 'modpack' ? 'modpack' : 'mod';

  return (
    <div
      className="p-6 max-w-6xl mx-auto space-y-5"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        handleLocalJarFiles(e.dataTransfer.files);
      }}
    >
      {/* V5 Cinematic Marketplace Banner */}
      <CinematicBanner
        artwork="ocean-horizon"
        compact
        eyebrow="Live Modrinth API v2"
        eyebrowMeta={`${activeProfile.name} · ${activeProfile.mcVersion}`}
        title="Explore Marketplace"
        subtitle="Discover performance mods, shaders, resource packs, and modpacks tailored to your active profile."
        actions={
          <>
            <label className="h-9 px-3.5 rounded-lg bg-[#0C0E12]/85 hover:bg-[#1A1E25] border border-white/[0.12] hover:border-[#FF7818]/60 text-xs font-medium text-[#F5F6F8] flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap">
              <Upload className="w-3.5 h-3.5 text-[#FF7818]" />
              Import JAR
              <input
                type="file"
                accept=".jar"
                multiple
                className="hidden"
                onChange={(e) => handleLocalJarFiles(e.target.files)}
              />
            </label>
            <button
              onClick={handleExportModpack}
              className="h-9 px-3.5 rounded-lg bg-[#0C0E12]/85 hover:bg-[#1A1E25] border border-white/[0.12] text-xs font-medium text-[#CBD2DC] hover:text-[#F5F6F8] flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <FileArchive className="w-3.5 h-3.5" />
              Export Pack
            </button>
          </>
        }
      />

      {/* V5 Explore Tabs: Mods | Modpacks | Resource packs | Shaders | Installed */}
      <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0C0E12]/90 border border-white/[0.07] overflow-x-auto w-fit max-w-full">
        {EXPLORE_TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-[#FF7818]/18 text-[#FFA356] border border-[#FF7818]/40'
                : 'text-[#9097A3] hover:text-[#F5F6F8] border border-transparent'
            }`}
          >
            {t.id === 'installed' ? `Installed (${activeProfile.installedMods.length})` : t.label}
          </button>
        ))}
      </div>

      {isDragOver && (
        <div className="rounded-md border-2 border-dashed border-[#FF7818] bg-[#FF7818]/10 py-6 text-center text-sm font-medium text-[#FF9B45]">
          Drop .jar mod files here to compute SHA-256 hash and install into {activeProfile.name}
        </div>
      )}

      {conflicts.length > 0 && (
        <div className="rounded-md p-3.5 bg-[#EF4444]/10 border border-[#EF4444]/30 space-y-1">
          {conflicts.map((c, idx) => (
            <div key={idx} className="flex items-start gap-2 text-xs text-[#F5F6F8]">
              <AlertTriangle className="w-3.5 h-3.5 text-[#EF4444] shrink-0 mt-0.5" />
              <span>{c.message}</span>
            </div>
          ))}
        </div>
      )}

      {tab !== 'installed' ? (
        <>
          <div className="flex flex-col md:flex-row gap-2.5">
            <form
              className="flex-1 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                searchMarketplace(query, tab);
              }}
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#9399A3] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Search live Modrinth ${EXPLORE_TABS.find((t) => t.id === tab)?.label.toLowerCase()}...`}
                  aria-label="Search marketplace"
                  className="steel-input w-full h-9 pl-9 pr-3 rounded text-xs sm:text-sm"
                />
              </div>
              <button
                type="submit"
                className="steel-button-primary h-9 px-4 rounded text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                Search
              </button>
            </form>

            <div className="flex items-center gap-2 flex-wrap">
              <select
                aria-label="Sort results"
                value={sort}
                onChange={(e) => setSort(e.target.value as 'downloads' | 'updated' | 'newest')}
                className="steel-input h-9 rounded px-2.5 text-xs"
              >
                <option value="downloads">Popular</option>
                <option value="updated">Recently Updated</option>
                <option value="newest">Newest</option>
              </select>

              {(tab === 'mod' || tab === 'modpack') && (
                <select
                  aria-label="Filter by loader"
                  value={loaderFilter}
                  onChange={(e) => setLoaderFilter(e.target.value as 'fabric' | 'quilt' | 'all')}
                  className="steel-input h-9 rounded px-2.5 text-xs"
                >
                  <option value="fabric">Fabric</option>
                  <option value="quilt">Quilt</option>
                  <option value="all">All Loaders</option>
                </select>
              )}

              <select
                aria-label="Filter by Minecraft version"
                value={versionFilter}
                onChange={(e) => setVersionFilter(e.target.value)}
                className="steel-input h-9 rounded px-2.5 text-xs font-mono"
              >
                <option value="1.21.11">1.21.11</option>
                <option value="1.21.4">1.21.4</option>
                <option value="1.21.1">1.21.1</option>
                <option value="1.20.4">1.20.4</option>
                <option value="all">Any Version</option>
              </select>
            </div>
          </div>

          {tab === 'mod' && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {MOD_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    category === cat
                      ? 'bg-[#FF7818] text-[#07080A] font-semibold'
                      : 'bg-[#0C0E12]/90 border border-white/[0.07] text-[#9097A3] hover:text-[#F5F6F8] hover:border-white/[0.16]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {note && <p className="text-xs text-[#FF9B45]">{note}</p>}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="steel-surface rounded-md p-4 h-28 animate-pulse bg-[#14171B]" />
              ))}
            </div>
          ) : error ? (
            <div className="steel-surface rounded-md p-8 text-center">
              <p className="text-sm font-medium text-[#F5F6F8]">Modrinth API Unavailable</p>
              <p className="text-xs text-[#9399A3] mt-1">{error}</p>
              <button
                onClick={() => searchMarketplace(query, tab)}
                className="mt-4 px-4 py-2 rounded text-xs font-medium bg-[#1C2026] border border-[#252930] text-[#F5F6F8]"
              >
                Retry Search
              </button>
            </div>
          ) : results.length === 0 ? (
            <div className="steel-surface rounded-md p-8 text-center text-sm text-[#9399A3]">
              No matching entries found. Try clearing the search query or switching version filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {results.map((item) => {
                const isInstalled = installedSlugs.has(item.slug.toLowerCase());
                return (
                  <article
                    key={item.project_id}
                    className="steel-surface rounded-xl p-4 flex items-start gap-3.5 hover:border-[#FF7818]/35 transition-colors"
                  >
                    {item.icon_url ? (
                      <img
                        src={item.icon_url}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded object-cover bg-[#08090B] shrink-0 border border-[#252930]"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded bg-[#1C2026] border border-[#252930] flex items-center justify-center text-sm font-bold text-[#C8CFD8] shrink-0">
                        {item.title.slice(0, 2).toUpperCase()}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-[#F5F6F8] truncate">{item.title}</h3>
                          <p className="text-[11px] text-[#9399A3] truncate">
                            by {item.author} ·{' '}
                            <span className="font-mono tabular-nums">
                              {formatDownloads(item.downloads)} downloads
                            </span>
                          </p>
                        </div>
                        <a
                          href={`https://modrinth.com/${modrinthPath(item.slug)}/${item.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`View ${item.title} on Modrinth`}
                          className="p-1 text-[#9399A3] hover:text-[#F5F6F8] shrink-0"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>

                      <p className="text-xs text-[#C8CFD8]/90 line-clamp-2 mt-1.5 leading-relaxed">
                        {item.description}
                      </p>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#9399A3] truncate">
                          {(item.display_categories || item.categories || []).slice(0, 2).join(' · ')}
                        </span>
                        <button
                          onClick={() => handleInstallFromModrinth(item)}
                          disabled={isInstalled || installingSlug === item.slug}
                          className={`h-8 px-3 rounded text-xs font-medium flex items-center gap-1.5 transition-colors shrink-0 ${
                            isInstalled
                              ? 'bg-[#36D399]/15 text-[#36D399] cursor-default'
                              : 'bg-[#FF7818]/15 text-[#FF9B45] hover:bg-[#FF7818] hover:text-[#08090B] cursor-pointer'
                          }`}
                        >
                          {isInstalled ? (
                            <>
                              <PackageCheck className="w-3.5 h-3.5" />
                              Installed
                            </>
                          ) : installingSlug === item.slug ? (
                            'Installing...'
                          ) : (
                            <>
                              <Download className="w-3.5 h-3.5" />
                              Install
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <div className="space-y-2.5">
          {activeProfile.installedMods.length === 0 ? (
            <div className="steel-surface rounded-md p-10 text-center text-sm text-[#9399A3]">
              No content installed in this profile yet. Browse Modrinth or drop a local .jar file.
            </div>
          ) : (
            activeProfile.installedMods.map((mod) => (
              <div
                key={mod.id}
                className="steel-surface rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-semibold text-[#F5F6F8]">{mod.title}</h3>
                    <span className="text-xs font-mono text-[#9399A3] tabular-nums">{mod.version}</span>
                    <span className="text-[11px] text-[#9399A3]">
                      · {mod.category} · {mod.source === 'built-in' ? 'Steel Core' : mod.source === 'local' ? 'Local JAR' : 'Modrinth'}
                    </span>
                  </div>
                  <p className="text-xs text-[#9399A3] mt-1 truncate">{mod.description || mod.fileName}</p>
                  <p className="text-[11px] font-mono text-[#9399A3]/80 mt-1 tabular-nums">
                    {mod.fileName}
                    {mod.sizeBytes ? ` · ${formatBytes(mod.sizeBytes)}` : ''}
                    {mod.sha256 ? ` · sha256:${mod.sha256.slice(0, 12)}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => onToggleMod(activeProfile.id, mod.id, !mod.enabled)}
                    className={`h-8 px-3 rounded text-xs font-medium transition-colors ${
                      mod.enabled
                        ? 'bg-[#36D399]/15 text-[#36D399]'
                        : 'bg-[#1C2026] text-[#9399A3]'
                    }`}
                  >
                    {mod.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                  <button
                    onClick={() => onDeleteMod(activeProfile.id, mod.id)}
                    disabled={mod.source === 'built-in'}
                    aria-label={`Uninstall ${mod.title}`}
                    className="h-8 px-2.5 rounded text-xs text-[#9399A3] hover:text-[#EF4444] hover:bg-[#EF4444]/10 disabled:opacity-30 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
