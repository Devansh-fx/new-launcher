import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import steelCitadelImg from '../assets/images/env_steel_fortress_1798023982799.jpg';
import cherryGroveImg from '../assets/images/env_cherry_grove_1798023982956.jpg';
import oceanHorizonImg from '../assets/images/env_ocean_sunset_1798023983416.jpg';

export type ArtworkId = 'steel-citadel' | 'cherry-grove' | 'ocean-horizon';

export const STEEL_ARTWORKS: Record<
  ArtworkId,
  { id: ArtworkId; src: string; label: string; tint: string }
> = {
  'steel-citadel': {
    id: 'steel-citadel',
    src: steelCitadelImg,
    label: 'Steel Citadel',
    tint: 'from-[#07080A]/92 via-[#07080A]/52 to-[#FF7818]/14',
  },
  'cherry-grove': {
    id: 'cherry-grove',
    src: cherryGroveImg,
    label: 'Cherry Grove',
    tint: 'from-[#07080A]/92 via-[#07080A]/52 to-[#F472B6]/12',
  },
  'ocean-horizon': {
    id: 'ocean-horizon',
    src: oceanHorizonImg,
    label: 'Ocean Horizon',
    tint: 'from-[#07080A]/92 via-[#07080A]/52 to-[#38BDF8]/12',
  },
};

export function getArtworkByKey(key?: string): (typeof STEEL_ARTWORKS)[ArtworkId] {
  const k = (key || '').toLowerCase();
  if (
    k.includes('cherry') ||
    k.includes('shader') ||
    k.includes('cozy') ||
    k.includes('ultra') ||
    k.includes('sparkles') ||
    k.includes('competitive') ||
    k.includes('arena') ||
    k.includes('store') ||
    k.includes('looks')
  ) {
    return STEEL_ARTWORKS['cherry-grove'];
  }
  if (
    k.includes('vanilla') ||
    k.includes('ocean') ||
    k.includes('pvp') ||
    k.includes('shield') ||
    k.includes('explore') ||
    k.includes('server') ||
    k.includes('multiplayer')
  ) {
    return STEEL_ARTWORKS['ocean-horizon'];
  }
  return STEEL_ARTWORKS['steel-citadel'];
}

interface CinematicBannerProps {
  artwork?: ArtworkId;
  eyebrow: string;
  eyebrowMeta?: string;
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  compact?: boolean;
  className?: string;
  disabledMotion?: boolean;
}

/**
 * Approved Profiles-page cinematic hero banner extracted as a global Steel Client V5 primitive.
 */
export function CinematicBanner({
  artwork = 'steel-citadel',
  eyebrow,
  eyebrowMeta,
  title,
  subtitle,
  leading,
  meta,
  actions,
  compact = false,
  className = '',
  disabledMotion = false,
}: CinematicBannerProps) {
  const art = STEEL_ARTWORKS[artwork];

  return (
    <motion.section
      initial={disabledMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
      className={`relative overflow-hidden rounded-xl border border-white/[0.09] flex items-end shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)] group ${
        compact ? 'min-h-[146px] sm:min-h-[164px]' : 'min-h-[196px] sm:min-h-[224px]'
      } ${className}`}
    >
      <img
        src={art.src}
        alt=""
        className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.035]"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#07080A]/94 via-[#07080A]/60 to-[#07080A]/14" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#07080A]/90 via-[#07080A]/26 to-transparent" />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#FF7818]/50 to-transparent"
      />

      <div
        className={`relative z-10 w-full flex flex-col lg:flex-row lg:items-end justify-between gap-4 ${
          compact ? 'p-4 sm:p-5' : 'p-5 sm:p-7'
        }`}
      >
        <div className="space-y-2 max-w-2xl min-w-0">
          <div className="flex items-center gap-2 text-[10.5px] font-mono uppercase tracking-[0.18em]">
            <span className="inline-flex items-center gap-1.5 text-[#FFA356]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF7818] shadow-[0_0_8px_#FF7818]" />
              {eyebrow}
            </span>
            {eyebrowMeta && (
              <>
                <span className="text-white/25">·</span>
                <span className="text-[#CBD2DC]/80">{eyebrowMeta}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 min-w-0">
            {leading}
            <div className="min-w-0">
              <h1
                className={`font-display font-bold tracking-tight text-[#F5F6F8] truncate ${
                  compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
                }`}
              >
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-[#CBD2DC]/85 mt-0.5 line-clamp-2">{subtitle}</p>
              )}
            </div>
          </div>

          {meta && <div className="pt-0.5">{meta}</div>}
        </div>

        {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
      </div>
    </motion.section>
  );
}
