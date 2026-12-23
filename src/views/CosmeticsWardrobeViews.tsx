import { useMemo, useState } from 'react';
import {
  Check,
  Download,
  Edit3,
  Heart,
  KeyRound,
  Layers,
  Link2,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { MinecraftScene } from '../components/MinecraftScene';
import { McFaceAvatar } from '../components/McFaceAvatar';
import { CinematicBanner } from '../components/CinematicHeader';
import { TiltCard } from '../components/SteelMotion';
import { SKIN_PRESETS } from '../data/seedData';
import { generateMcSkinCanvas, renderSkinHeadDataUrl } from '../utils/mcSkinTexture';
import type {
  AccountProfile,
  CharacterAnimation,
  CharacterModelType,
  CosmeticCategory,
  CosmeticItem,
  LauncherState,
  NavPage,
  SavedSkin,
} from '../types/steel';

const CATEGORIES: ('All' | CosmeticCategory)[] = [
  'All',
  'Cape',
  'Wings',
  'Crown',
  'Halo',
  'Helmet',
  'Mask',
  'Aura',
  'Companion',
  'Badge',
];

const RARITY_COLOR: Record<CosmeticItem['rarity'], string> = {
  Common: 'text-[#C8CFD8]',
  Rare: 'text-[#38BDF8]',
  Epic: 'text-[#C084FC]',
  Legendary: 'text-[#FF9B45]',
  Founder: 'text-[#FF7818]',
  Developer: 'text-[#36D399]',
};

interface CosmeticsViewProps {
  state: LauncherState;
  activeAccount: AccountProfile;
  onEquip: (id: string, action: 'equip' | 'unequip' | 'reset', variant?: { primary: string; secondary: string }) => Promise<void>;
  onFavorite: (id: string) => Promise<void>;
  onRedeem: (code: string) => Promise<{ ok: boolean; message: string }>;
}

export function CosmeticsView({
  state,
  activeAccount,
  onEquip,
  onFavorite,
  onRedeem,
}: CosmeticsViewProps) {
  const [cat, setCat] = useState<'All' | CosmeticCategory>('All');
  const [filterMode, setFilterMode] = useState<'all' | 'owned' | 'favorites' | 'locked'>('all');
  const [promoCode, setPromoCode] = useState('');
  const [promoMsg, setPromoMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [manifestData, setManifestData] = useState<string | null>(null);

  const items = useMemo(() => {
    return state.cosmetics.filter((c) => {
      if (cat !== 'All' && c.category !== cat) return false;
      if (filterMode === 'owned' && !c.owned) return false;
      if (filterMode === 'locked' && c.owned) return false;
      if (filterMode === 'favorites' && !state.favoriteCosmeticIds.includes(c.id)) return false;
      return true;
    });
  }, [state.cosmetics, state.favoriteCosmeticIds, cat, filterMode]);

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoCode.trim()) return;
    const res = await onRedeem(promoCode.trim());
    setPromoMsg({ ok: res.ok, text: res.message });
    if (res.ok) setPromoCode('');
  };

  const inspectManifest = async () => {
    const resp = await fetch(`/api/cosmetics/manifest/${encodeURIComponent(activeAccount.uuid)}`);
    const data = await resp.json();
    setManifestData(JSON.stringify(data, null, 2));
  };

  return (
    <div className="p-5 sm:p-6 max-w-6xl mx-auto space-y-6">
      <CinematicBanner
        artwork="cherry-grove"
        compact
        eyebrow="Cosmetic Collection"
        eyebrowMeta="HMAC-Signed Sync"
        title="Steel Store"
        subtitle="Original capes, animated wings, crowns, masks, and auras synced cleanly across Steel Client players."
        actions={
          <form onSubmit={handleRedeem} className="flex items-center gap-2">
            <div className="relative">
              <KeyRound className="w-3.5 h-3.5 text-[#9097A3] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                placeholder="Code (STEELFOUNDER)"
                aria-label="Promotional cosmetic code"
                className="steel-input h-9 pl-8 pr-3 rounded-lg text-xs w-48 uppercase"
              />
            </div>
            <button
              type="submit"
              className="steel-button-primary h-9 px-4 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              Redeem
            </button>
          </form>
        }
      />

      {promoMsg && (
        <p className={`text-xs ${promoMsg.ok ? 'text-[#36D399]' : 'text-[#EF4444]'}`}>
          {promoMsg.text}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                cat === c
                  ? 'bg-[#FF7818] text-[#07080A] font-semibold'
                  : 'bg-[#0C0E12]/90 border border-white/[0.07] text-[#9097A3] hover:text-[#F5F6F8] hover:border-white/[0.16]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#0C0E12]/90 border border-white/[0.07]">
          {(['all', 'owned', 'favorites', 'locked'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setFilterMode(m)}
              className={`px-2.5 py-1 text-xs rounded-md capitalize transition-colors cursor-pointer ${
                filterMode === m ? 'bg-white/[0.1] text-[#F5F6F8]' : 'text-[#9097A3] hover:text-[#CBD2DC]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item) => {
          const equipped = state.equippedCosmeticIds.includes(item.id);
          const favorited = state.favoriteCosmeticIds.includes(item.id);
          return (
            <TiltCard
              key={item.id}
              maxTilt={2.5}
              className={`steel-surface rounded-xl p-4 flex flex-col justify-between transition-colors ${
                equipped ? 'border-[#FF7818]/75 shadow-[0_14px_38px_-16px_rgba(255,120,24,0.4)]' : ''
              }`}
            >
              <div>
                <div
                  className="h-28 rounded-lg mb-3 relative overflow-hidden flex items-center justify-center border border-white/[0.08]"
                  style={{
                    background: `radial-gradient(circle at 50% 45%, ${item.secondaryColor}40, #07080A 78%)`,
                  }}
                >
                  <div
                    className="w-9 h-9 rounded rotate-45 border-2"
                    style={{
                      backgroundColor: item.primaryColor,
                      borderColor: item.secondaryColor,
                      boxShadow: `0 0 22px ${item.secondaryColor}45`,
                    }}
                  />
                  <button
                    onClick={() => onFavorite(item.id)}
                    aria-label={`Favorite ${item.name}`}
                    className={`absolute top-2 right-2 p-1.5 rounded bg-[#08090B]/80 transition-colors ${
                      favorited ? 'text-[#FF7818]' : 'text-[#9399A3] hover:text-[#F5F6F8]'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${favorited ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <div className="flex items-center justify-between text-[11px]">
                  <span className={`font-medium ${RARITY_COLOR[item.rarity]}`}>
                    {item.rarity} · {item.category}
                  </span>
                  <span className="text-[#9399A3]">{item.animated ? 'Animated' : 'Static'}</span>
                </div>

                <h3 className="text-sm font-semibold text-[#F5F6F8] mt-1">{item.name}</h3>
                <p className="text-xs text-[#9399A3] mt-1 leading-relaxed">{item.description}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-white/[0.07] flex items-center justify-between">
                <span className="text-xs font-mono text-[#CBD2DC]">
                  {item.owned ? 'Owned' : item.priceLabel}
                </span>
                {item.owned ? (
                  <button
                    onClick={() => onEquip(item.id, equipped ? 'unequip' : 'equip')}
                    className={`h-8 px-3 rounded-md text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer ${
                      equipped
                        ? 'bg-[#36D399]/15 text-[#36D399]'
                        : 'bg-[#FF7818]/15 text-[#FFA356] hover:bg-[#FF7818] hover:text-[#07080A]'
                    }`}
                  >
                    {equipped ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Equipped
                      </>
                    ) : (
                      'Equip'
                    )}
                  </button>
                ) : (
                  <span className="text-xs text-[#9097A3] flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    Locked
                  </span>
                )}
              </div>
            </TiltCard>
          );
        })}
      </div>

      <div className="steel-surface rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#F5F6F8] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#36D399]" />
              Cross-Player Sync Manifest (HMAC-SHA256)
            </h2>
            <p className="text-xs text-[#9399A3] mt-0.5">
              Other Steel Client players verify this signed payload so unverified accounts cannot spoof ownership.
            </p>
          </div>
          <button
            onClick={inspectManifest}
            className="h-8 px-3 rounded bg-[#1C2026] border border-[#252930] text-xs font-medium text-[#F5F6F8] hover:border-[#C8CFD8]/40 transition-colors"
          >
            Inspect Live Manifest
          </button>
        </div>
        {manifestData && (
          <pre className="rounded bg-[#08090B] border border-[#252930] p-3 text-[11px] font-mono text-[#C8CFD8] overflow-x-auto">
            {manifestData}
          </pre>
        )}
      </div>
    </div>
  );
}

type LooksSection = 'cosmetics' | 'skins' | 'capes' | 'emotes' | 'effects';

interface WardrobeViewProps {
  state: LauncherState;
  activeAccount: AccountProfile;
  onEquip: (id: string, action: 'equip' | 'unequip' | 'reset', variant?: { primary: string; secondary: string }) => Promise<void>;
  onUpdateAccount: (id: string, patch: Partial<AccountProfile>) => Promise<void>;
  onUpdateSettings: (patch: Partial<LauncherState['settings']>) => Promise<void>;
  onSavePreset: (name: string) => Promise<void>;
  onDeletePreset: (id: string) => Promise<void>;
  onSaveSkin: (skin: {
    name: string;
    source: 'upload' | 'url' | 'mojang';
    mojangUsername?: string;
    mojangUuid?: string;
    model: CharacterModelType;
    dataUrl: string;
    collection?: string;
  }) => Promise<void>;
  onUpdateSkin: (id: string, patch: Partial<SavedSkin>) => Promise<void>;
  onDeleteSkin: (id: string) => Promise<void>;
  onNavigate: (page: NavPage) => void;
  onNotify: (msg: string) => void;
}

export function WardrobeView({
  state,
  activeAccount,
  onEquip,
  onUpdateAccount,
  onUpdateSettings,
  onSavePreset,
  onDeletePreset,
  onSaveSkin,
  onUpdateSkin,
  onDeleteSkin,
  onNavigate,
  onNotify,
}: WardrobeViewProps) {
  const [section, setSection] = useState<LooksSection>('cosmetics');
  const [search, setSearch] = useState('');
  const [animMode, setAnimMode] = useState<CharacterAnimation>('idle');
  const [paused, setPaused] = useState(false);
  const [cameraReq, setCameraReq] = useState<{ view: 'front' | 'back' | 'reset'; nonce: number }>({
    view: 'reset',
    nonce: 0,
  });
  const [presetName, setPresetName] = useState('');

  // Real Mojang Username Lookup state
  const [mojangQuery, setMojangQuery] = useState('');
  const [mojangLoading, setMojangLoading] = useState(false);
  const [mojangResult, setMojangResult] = useState<{
    username: string;
    uuid: string;
    model: CharacterModelType;
    proxiedSkinUrl: string;
    skinUrl: string;
  } | null>(null);
  const [mojangError, setMojangError] = useState<string | null>(null);
  const [skinUrlInput, setSkinUrlInput] = useState('');
  const [skinUrlErr, setSkinUrlErr] = useState<string | null>(null);
  const [skinFilter, setSkinFilter] = useState<'all' | 'favorites' | 'Mojang' | 'Uploads' | 'URL'>('all');
  const [editingSkinId, setEditingSkinId] = useState<string | null>(null);
  const [editingSkinName, setEditingSkinName] = useState('');

  const showOuterLayers = state.settings.showOuterLayers !== false;

  const flatPreviewUrl = useMemo(() => {
    if (activeAccount.customSkinDataUrl) return activeAccount.customSkinDataUrl;
    try {
      return generateMcSkinCanvas(activeAccount.skinPresetId, activeAccount.skinType === 'slim').toDataURL('image/png');
    } catch {
      return renderSkinHeadDataUrl(activeAccount.skinPresetId);
    }
  }, [activeAccount.customSkinDataUrl, activeAccount.skinPresetId, activeAccount.skinType]);

  const handleCamera = (view: 'front' | 'back' | 'reset') => {
    setCameraReq((prev) => ({ view, nonce: prev.nonce + 1 }));
  };

  const handleSkinUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        const cleanName = file.name.replace(/\.png$/i, '') || 'Imported Skin';
        await onUpdateAccount(activeAccount.id, { customSkinDataUrl: reader.result });
        await onSaveSkin({
          name: cleanName,
          source: 'upload',
          model: activeAccount.skinType,
          dataUrl: reader.result,
          collection: 'Uploads',
        });
        onNotify(`Saved and applied skin "${cleanName}"`);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleMojangLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mojangQuery.trim()) return;
    setMojangLoading(true);
    setMojangError(null);
    setMojangResult(null);
    try {
      const resp = await fetch(`/api/minecraft/profile/${encodeURIComponent(mojangQuery.trim())}`);
      const data = await resp.json();
      if (!resp.ok) {
        setMojangError(data.error || 'Player not found.');
        return;
      }
      setMojangResult(data);
    } catch {
      setMojangError('Unable to reach Mojang API proxy.');
    } finally {
      setMojangLoading(false);
    }
  };

  const ownedCosmetics = useMemo(() => {
    return state.cosmetics.filter((c) => {
      if (!c.owned) return false;
      if (section === 'capes' && c.category !== 'Cape') return false;
      if (section === 'effects' && c.category !== 'Aura') return false;
      if (section === 'cosmetics' && (c.category === 'Cape' || c.category === 'Aura')) return false;
      if (search.trim() && !c.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [state.cosmetics, section, search]);

  return (
    <div className="flex flex-col lg:flex-row h-full min-h-0 overflow-y-auto lg:overflow-hidden bg-[#08090B]">
      {/* Left Column: Search, Category Items, Bottom Section Switcher */}
      <aside className="w-full lg:w-[400px] xl:w-[430px] shrink-0 bg-[#0D1014] border-b lg:border-b-0 lg:border-r border-[#252930] flex flex-col min-h-0">
        <div className="p-4 border-b border-[#252930] space-y-3 shrink-0">
          <div className="flex items-center justify-between">
            <h1 className="font-display text-lg font-bold text-[#F5F6F8]">Looks</h1>
            <button
              onClick={() => onNavigate('store')}
              className="text-xs text-[#FF9B45] hover:text-[#FF7818] transition-colors"
            >
              Browse Store &rarr;
            </button>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#9399A3] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={section === 'skins' ? 'Filter saved skins...' : 'Search my items...'}
              className="steel-input w-full h-9 pl-8 pr-3 rounded text-xs"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {section === 'skins' ? (
            <>
              {/* Real Mojang Official Username Lookup */}
              <div className="p-3.5 rounded-md bg-[#14171B] border border-[#252930] space-y-2.5">
                <p className="text-xs font-semibold text-[#F5F6F8]">Search Mojang Skin</p>
                <form onSubmit={handleMojangLookup} className="flex gap-2">
                  <input
                    type="text"
                    value={mojangQuery}
                    onChange={(e) => setMojangQuery(e.target.value)}
                    placeholder="Java username (e.g. Notch)"
                    aria-label="Lookup Mojang username"
                    className="steel-input flex-1 h-8 rounded px-2.5 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={mojangLoading}
                    className="steel-button-primary h-8 px-3 rounded text-xs font-semibold cursor-pointer"
                  >
                    {mojangLoading ? '...' : 'Lookup'}
                  </button>
                </form>
                {mojangError && <p className="text-[11px] text-[#EF4444]">{mojangError}</p>}
                {mojangResult && (
                  <div className="flex items-center justify-between gap-2.5 pt-2 border-t border-[#252930]">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <McFaceAvatar
                        skinPresetId={activeAccount.skinPresetId}
                        customSkinDataUrl={mojangResult.proxiedSkinUrl}
                        alt={mojangResult.username}
                        className="w-9 h-9 rounded-[2px] border border-[#252930]"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#F5F6F8] truncate">{mojangResult.username}</p>
                        <p className="text-[10px] font-mono text-[#9399A3] capitalize">{mojangResult.model} model</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={async () => {
                          await onUpdateAccount(activeAccount.id, {
                            customSkinDataUrl: mojangResult.proxiedSkinUrl,
                            skinType: mojangResult.model,
                          });
                          await onSaveSkin({
                            name: mojangResult.username,
                            source: 'mojang',
                            mojangUsername: mojangResult.username,
                            mojangUuid: mojangResult.uuid,
                            model: mojangResult.model,
                            dataUrl: mojangResult.proxiedSkinUrl,
                            collection: 'Mojang',
                          });
                          onNotify(`Applied official Mojang skin: ${mojangResult.username}`);
                        }}
                        className="h-7 px-2.5 rounded bg-[#FF7818] text-[#08090B] text-[11px] font-semibold cursor-pointer"
                      >
                        Apply &amp; Save
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Import PNG & Model Switch */}
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex-1 h-8 px-3 rounded bg-[#14171B] border border-[#252930] hover:border-[#FF7818]/60 text-xs text-[#F5F6F8] flex items-center justify-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#FF7818]" />
                  Import Skin PNG
                  <input
                    type="file"
                    accept="image/png"
                    className="hidden"
                    onChange={(e) => handleSkinUpload(e.target.files?.[0])}
                  />
                </label>
                <div className="flex items-center p-0.5 rounded bg-[#14171B] border border-[#252930]">
                  {(['classic', 'slim'] as CharacterModelType[]).map((t) => (
                    <button
                      key={t}
                      onClick={() => onUpdateAccount(activeAccount.id, { skinType: t })}
                      className={`px-2.5 py-1 text-[11px] capitalize rounded-[3px] ${
                        activeAccount.skinType === t ? 'bg-[#1C2026] text-[#F5F6F8] font-medium' : 'text-[#9399A3]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Import from Official Skin URL */}
              <div className="p-3 rounded-md bg-[#14171B] border border-[#252930] space-y-2">
                <p className="text-[11px] font-semibold text-[#F5F6F8] flex items-center gap-1.5">
                  <Link2 className="w-3.5 h-3.5 text-[#FF7818]" />
                  Import from Skin URL
                </p>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setSkinUrlErr(null);
                    const raw = skinUrlInput.trim();
                    if (!raw) return;
                    try {
                      const parsed = new URL(raw);
                      if (parsed.protocol !== 'https:' || parsed.hostname !== 'textures.minecraft.net') {
                        setSkinUrlErr('Only https://textures.minecraft.net/ URLs are supported for security.');
                        return;
                      }
                      const proxied = `/api/minecraft/skin-image?url=${encodeURIComponent(parsed.toString())}`;
                      await onUpdateAccount(activeAccount.id, { customSkinDataUrl: proxied });
                      await onSaveSkin({
                        name: `URL ${parsed.pathname.slice(-8) || 'Skin'}`,
                        source: 'url',
                        model: activeAccount.skinType,
                        dataUrl: proxied,
                        collection: 'URL',
                      });
                      setSkinUrlInput('');
                      onNotify('Imported skin from official textures URL.');
                    } catch {
                      setSkinUrlErr('Enter a valid https://textures.minecraft.net/texture/... URL.');
                    }
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="url"
                    value={skinUrlInput}
                    onChange={(e) => setSkinUrlInput(e.target.value)}
                    placeholder="https://textures.minecraft.net/texture/..."
                    aria-label="Import skin from URL"
                    className="steel-input flex-1 h-8 rounded px-2.5 text-[11px] font-mono"
                  />
                  <button
                    type="submit"
                    className="h-8 px-2.5 rounded bg-[#1C2026] border border-[#252930] hover:border-[#FF7818] text-[11px] text-[#F5F6F8] font-medium cursor-pointer"
                  >
                    Import
                  </button>
                </form>
                {skinUrlErr && <p className="text-[10.5px] text-[#EF4444]">{skinUrlErr}</p>}
              </div>

              {/* Saved Skin Library */}
              {state.savedSkins.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#9399A3]">
                      Saved Skins ({state.savedSkins.length})
                    </h2>
                    <div className="flex items-center gap-1 overflow-x-auto">
                      {(['all', 'favorites', 'Mojang', 'Uploads', 'URL'] as const).map((f) => (
                        <button
                          key={f}
                          onClick={() => setSkinFilter(f)}
                          className={`px-1.5 py-0.5 rounded text-[10px] capitalize whitespace-nowrap ${
                            skinFilter === f ? 'bg-[#FF7818] text-[#08090B] font-semibold' : 'text-[#9399A3] hover:text-[#F5F6F8]'
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    {state.savedSkins
                      .filter((sk) => {
                        if (search.trim() && !sk.name.toLowerCase().includes(search.toLowerCase())) return false;
                        if (skinFilter === 'favorites' && !sk.favorite) return false;
                        if (['Mojang', 'Uploads', 'URL'].includes(skinFilter) && sk.collection !== skinFilter) return false;
                        return true;
                      })
                      .map((sk) => {
                        const isApplied = activeAccount.customSkinDataUrl === sk.dataUrl;
                        const isEditing = editingSkinId === sk.id;
                        return (
                          <div
                            key={sk.id}
                            className={`p-2.5 rounded border flex items-center justify-between gap-2 ${
                              isApplied ? 'bg-[#1C2026] border-[#FF7818]' : 'bg-[#14171B] border-[#252930]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <McFaceAvatar
                                skinPresetId={activeAccount.skinPresetId}
                                customSkinDataUrl={sk.dataUrl}
                                alt={sk.name}
                                className="w-8 h-8 rounded-[2px] border border-[#252930] shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                {isEditing ? (
                                  <form
                                    className="flex items-center gap-1"
                                    onSubmit={async (e) => {
                                      e.preventDefault();
                                      if (editingSkinName.trim()) {
                                        await onUpdateSkin(sk.id, { name: editingSkinName.trim() });
                                      }
                                      setEditingSkinId(null);
                                    }}
                                  >
                                    <input
                                      type="text"
                                      value={editingSkinName}
                                      onChange={(e) => setEditingSkinName(e.target.value)}
                                      className="steel-input h-6 px-1.5 rounded text-xs w-full"
                                      autoFocus
                                    />
                                    <button type="submit" aria-label="Save name" className="text-[#36D399] p-0.5">
                                      <Check className="w-3.5 h-3.5" />
                                    </button>
                                    <button type="button" onClick={() => setEditingSkinId(null)} aria-label="Cancel rename" className="text-[#9399A3] p-0.5">
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </form>
                                ) : (
                                  <>
                                    <p className="text-xs font-medium text-[#F5F6F8] truncate">{sk.name}</p>
                                    <p className="text-[10px] text-[#9399A3] capitalize">
                                      {sk.source} · {sk.model} · {sk.collection}
                                    </p>
                                  </>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() => onUpdateSkin(sk.id, { favorite: !sk.favorite })}
                                aria-label="Favorite skin"
                                className={`p-1 ${sk.favorite ? 'text-[#FF7818]' : 'text-[#9399A3] hover:text-[#F5F6F8]'}`}
                              >
                                <Star className={`w-3.5 h-3.5 ${sk.favorite ? 'fill-current' : ''}`} />
                              </button>
                              <button
                                onClick={() => {
                                  setEditingSkinId(sk.id);
                                  setEditingSkinName(sk.name);
                                }}
                                aria-label={`Rename ${sk.name}`}
                                className="p-1 text-[#9399A3] hover:text-[#F5F6F8]"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <a
                                href={sk.dataUrl}
                                download={`${sk.name.toLowerCase().replace(/\s+/g, '-')}.png`}
                                aria-label={`Export ${sk.name} PNG`}
                                className="p-1 text-[#9399A3] hover:text-[#F5F6F8]"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>
                              <button
                                onClick={() =>
                                  onUpdateAccount(activeAccount.id, {
                                    customSkinDataUrl: sk.dataUrl,
                                    skinType: sk.model,
                                  })
                                }
                                className="h-7 px-2 rounded bg-[#FF7818]/15 text-[#FF9B45] hover:bg-[#FF7818] hover:text-[#08090B] text-[11px] font-medium"
                              >
                                {isApplied ? 'Active' : 'Apply'}
                              </button>
                              <button
                                onClick={() => onDeleteSkin(sk.id)}
                                aria-label={`Delete ${sk.name}`}
                                className="p-1 text-[#9399A3] hover:text-[#EF4444]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </section>
              )}

              {/* Built-in Base Presets */}
              <section className="space-y-2">
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#9399A3]">
                  Base Steel Presets
                </h2>
                <div className="grid grid-cols-2 gap-2">
                  {SKIN_PRESETS.map((skin) => (
                    <button
                      key={skin.id}
                      onClick={() =>
                        onUpdateAccount(activeAccount.id, {
                          skinPresetId: skin.id,
                          customSkinDataUrl: '',
                        })
                      }
                      className={`p-2.5 rounded text-left border transition-colors ${
                        activeAccount.skinPresetId === skin.id && !activeAccount.customSkinDataUrl
                          ? 'bg-[#1C2026] border-[#FF7818] text-[#F5F6F8]'
                          : 'bg-[#14171B] border-[#252930] text-[#C8CFD8]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <img
                          src={renderSkinHeadDataUrl(skin.id)}
                          alt={`${skin.name} avatar`}
                          className="w-7 h-7 rounded-[2px] pixelated bg-[#08090B] shrink-0"
                        />
                        <div className="min-w-0">
                          <span className="text-xs font-medium block truncate">{skin.name}</span>
                          <p className="text-[10px] text-[#9399A3] truncate">{skin.role}</p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            </>
          ) : section === 'emotes' ? (
            <section className="space-y-2">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#9399A3]">
                Character Animations &amp; Emotes
              </h2>
              <div className="grid grid-cols-2 gap-2">
                {(['idle', 'walk', 'run', 'sneak', 'wave', 'sit', 'dance', 'sword', 'inspect'] as CharacterAnimation[]).map(
                  (m) => (
                    <button
                      key={m}
                      onClick={() => setAnimMode(m)}
                      className={`p-3 rounded border text-left text-xs capitalize transition-colors ${
                        animMode === m
                          ? 'bg-[#1C2026] border-[#FF7818] text-[#F5F6F8] font-semibold'
                          : 'bg-[#14171B] border-[#252930] text-[#C8CFD8] hover:border-[#C8CFD8]/40'
                      }`}
                    >
                      {m}
                    </button>
                  )
                )}
              </div>
            </section>
          ) : (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#9399A3]">
                  My Items ({ownedCosmetics.length})
                </h2>
              </div>

              {ownedCosmetics.length === 0 ? (
                <div className="py-10 px-4 rounded-md bg-[#14171B] border border-[#252930] text-center space-y-3">
                  <Sparkles className="w-6 h-6 text-[#9399A3] mx-auto" />
                  <p className="text-xs text-[#9399A3]">No matching items in this category.</p>
                  <button
                    onClick={() => onNavigate('store')}
                    className="steel-button-primary h-8 px-4 rounded text-xs font-semibold cursor-pointer"
                  >
                    Browse Cosmetics
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {ownedCosmetics.map((item) => {
                    const isEquipped = state.equippedCosmeticIds.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        className={`p-3 rounded border transition-colors ${
                          isEquipped ? 'bg-[#1C2026] border-[#FF7818]' : 'bg-[#14171B] border-[#252930]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#F5F6F8] truncate">{item.name}</p>
                            <p className="text-[10px] text-[#9399A3]">
                              {item.category} · {item.rarity}
                            </p>
                          </div>
                          <button
                            onClick={() => onEquip(item.id, isEquipped ? 'unequip' : 'equip')}
                            className={`h-7 px-2.5 rounded text-[11px] font-medium cursor-pointer shrink-0 ${
                              isEquipped
                                ? 'bg-[#36D399]/18 text-[#36D399]'
                                : 'bg-[#FF7818]/15 text-[#FF9B45] hover:bg-[#FF7818] hover:text-[#08090B]'
                            }`}
                          >
                            {isEquipped ? 'Equipped' : 'Equip'}
                          </button>
                        </div>

                        {item.colorVariants.length > 1 && isEquipped && (
                          <div className="mt-2 pt-2 border-t border-[#252930] flex items-center gap-1.5 flex-wrap">
                            {item.colorVariants.map((v) => (
                              <button
                                key={v.name}
                                onClick={() =>
                                  onEquip(item.id, 'equip', { primary: v.primary, secondary: v.secondary })
                                }
                                className="px-2 py-0.5 rounded bg-[#08090B] border border-[#252930] text-[10px] text-[#C8CFD8] hover:border-[#FF7818] flex items-center gap-1"
                              >
                                <span
                                  className="w-2 h-2 rounded-full"
                                  style={{ backgroundColor: v.secondary }}
                                />
                                {v.name}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Saved Outfit Presets */}
              <div className="pt-4 border-t border-[#252930] space-y-2.5">
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#9399A3]">
                  Outfit Presets
                </h2>
                <form
                  className="flex gap-2"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!presetName.trim()) return;
                    await onSavePreset(presetName.trim());
                    setPresetName('');
                  }}
                >
                  <input
                    type="text"
                    value={presetName}
                    onChange={(e) => setPresetName(e.target.value)}
                    placeholder="Save current outfit as..."
                    className="steel-input flex-1 h-8 rounded px-2.5 text-xs"
                  />
                  <button
                    type="submit"
                    aria-label="Save outfit preset"
                    className="h-8 px-2.5 rounded bg-[#1C2026] border border-[#252930] text-[#F5F6F8] hover:border-[#FF7818] transition-colors flex items-center gap-1 text-xs"
                  >
                    <Save className="w-3.5 h-3.5" />
                  </button>
                </form>

                <div className="space-y-1.5">
                  {state.cosmeticPresets.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between px-3 py-2 rounded bg-[#14171B] border border-[#252930]"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#F5F6F8] truncate">{p.name}</p>
                        <p className="text-[10px] text-[#9399A3]">{p.equippedIds.length} items</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={async () => {
                            await onEquip('', 'reset');
                            for (const cid of p.equippedIds) {
                              await onEquip(cid, 'equip', p.colorOverrides?.[cid]);
                            }
                          }}
                          className="px-2 py-1 text-[11px] rounded text-[#FF9B45] hover:bg-[#FF7818]/15"
                        >
                          Load
                        </button>
                        <button
                          onClick={() => onDeletePreset(p.id)}
                          aria-label={`Delete preset ${p.name}`}
                          className="p-1 text-[#9399A3] hover:text-[#EF4444]"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Bottom Looks Section Switcher */}
        <div className="p-2 border-t border-[#252930] bg-[#08090B] grid grid-cols-5 gap-1 shrink-0">
          {(['cosmetics', 'skins', 'capes', 'emotes', 'effects'] as LooksSection[]).map((sec) => (
            <button
              key={sec}
              onClick={() => setSection(sec)}
              className={`py-2 rounded text-[11px] font-medium capitalize transition-colors ${
                section === sec
                  ? 'bg-[#1C2026] text-[#FF9B45] border border-[#FF7818]/40'
                  : 'text-[#9399A3] hover:text-[#F5F6F8] border border-transparent'
              }`}
            >
              {sec}
            </button>
          ))}
        </div>
      </aside>

      {/* Right Column: Large Live 3D Player Preview */}
      <div className="relative flex-1 min-h-[460px] lg:min-h-0 bg-[#08090B]">
        <MinecraftScene
          environment={state.settings.environment}
          customPanoramaUrl={state.settings.customPanoramaUrl}
          timeOfDay={state.settings.timeOfDay}
          ambientParticles={state.settings.ambientParticles}
          lowPerformanceMode={state.settings.lowPerformanceMode}
          animationsEnabled={state.settings.animationsEnabled && !state.settings.reducedMotion}
          animationMode={animMode}
          showFriends={false}
          showOuterLayers={showOuterLayers}
          showNameplate={state.settings.showNameplate !== false}
          paused={paused}
          cameraViewRequest={cameraReq}
          singleMode
          primaryCharacter={{
            id: activeAccount.id,
            username: activeAccount.username,
            skinPresetId: activeAccount.skinPresetId,
            skinType: activeAccount.skinType,
            equippedCosmeticIds: state.equippedCosmeticIds,
            customSkinDataUrl: activeAccount.customSkinDataUrl,
          }}
          colorOverrides={state.cosmeticColorOverrides}
        />

        {/* Top Overlay Controls (z-20 above canvas) */}
        <div className="absolute inset-0 z-20 pointer-events-none">
          <div className="absolute top-3 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
            <div className="pointer-events-auto flex items-center gap-1 p-0.5 rounded bg-[#0D1014]/92 border border-[#252930]">
              <button
                onClick={() => handleCamera('front')}
                className="px-2.5 py-1 text-[11px] text-[#C8CFD8] hover:text-[#F5F6F8] hover:bg-[#1C2026] rounded-[3px]"
              >
                Front
              </button>
              <button
                onClick={() => handleCamera('back')}
                className="px-2.5 py-1 text-[11px] text-[#C8CFD8] hover:text-[#F5F6F8] hover:bg-[#1C2026] rounded-[3px]"
              >
                Back
              </button>
              <button
                onClick={() => handleCamera('reset')}
                className="px-2.5 py-1 text-[11px] text-[#C8CFD8] hover:text-[#F5F6F8] hover:bg-[#1C2026] rounded-[3px]"
              >
                Reset
              </button>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Resume animation' : 'Pause animation'}
                className="h-7 px-2.5 rounded bg-[#0D1014]/92 border border-[#252930] text-[11px] text-[#C8CFD8] hover:text-[#F5F6F8] flex items-center gap-1"
              >
                {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                {paused ? 'Play' : 'Pause'}
              </button>
              <button
                onClick={() => onUpdateSettings({ showOuterLayers: !showOuterLayers })}
                className={`h-7 px-2.5 rounded border text-[11px] flex items-center gap-1 ${
                  showOuterLayers
                    ? 'bg-[#14171B]/92 border-[#252930] text-[#F5F6F8]'
                    : 'bg-[#0D1014]/92 border-[#252930] text-[#9399A3]'
                }`}
              >
                <Layers className={`w-3 h-3 ${showOuterLayers ? 'text-[#FF7818]' : ''}`} />
                Outer Layers
              </button>
            </div>
          </div>

          <div className="absolute bottom-3 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
            <div className="pointer-events-auto flex items-center gap-0.5 p-0.5 rounded bg-[#0D1014]/92 border border-[#252930] overflow-x-auto max-w-full">
              {(['idle', 'walk', 'run', 'sneak', 'wave', 'sit', 'dance', 'sword', 'inspect'] as CharacterAnimation[]).map(
                (m) => (
                  <button
                    key={m}
                    onClick={() => setAnimMode(m)}
                    className={`px-2 py-1 text-[11px] rounded-[3px] capitalize transition-colors whitespace-nowrap ${
                      animMode === m
                        ? 'bg-[#FF7818] text-[#08090B] font-semibold'
                        : 'text-[#9399A3] hover:text-[#F5F6F8]'
                    }`}
                  >
                    {m}
                  </button>
                )
              )}
            </div>

            <button
              onClick={() => onEquip('', 'reset')}
              className="pointer-events-auto h-7 px-3 rounded bg-[#0D1014]/92 border border-[#252930] text-[11px] text-[#C8CFD8] hover:text-[#EF4444] flex items-center gap-1.5"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Outfit
            </button>
          </div>

          {/* Flat 64x64 Skin UV Sheet Preview (visible in Skins tab) */}
          {section === 'skins' && (
            <div className="pointer-events-auto hidden sm:block absolute bottom-14 right-4 p-2 rounded bg-[#0D1014]/92 border border-[#252930] space-y-1">
              <div className="flex items-center justify-between gap-2 text-[9.5px] font-mono text-[#9399A3]">
                <span>UV SHEET</span>
                <span className="capitalize text-[#C8CFD8]">{activeAccount.skinType}</span>
              </div>
              <img
                src={flatPreviewUrl}
                alt="Flat Minecraft skin texture sheet"
                className="w-28 h-28 object-contain pixelated bg-[#08090B] border border-[#252930] rounded-[2px]"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
