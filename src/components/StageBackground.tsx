import React from 'react';

interface Props {
  backgroundId: string;
  customBackgroundUrl?: string;
}

export const BACKGROUND_MAP: Record<string, string> = {
  omega_dockside: '/src/assets/images/omega_dockside_market_1798302407217.jpg',
  omega_market: '/src/assets/images/omega_dockside_market_1798302407217.jpg',
  district4_tunnels: '/src/assets/images/district4_tunnels_1798302409032.jpg',
  afterlife_bar: '/src/assets/images/afterlife_bar_1798302408565.jpg',
  citadel_presidium: '/src/assets/images/citadel_presidium_1798302407968.jpg',
};

export const StageBackground: React.FC<Props> = ({ backgroundId, customBackgroundUrl }) => {
  const imageSrc = customBackgroundUrl || BACKGROUND_MAP[backgroundId] || BACKGROUND_MAP['omega_dockside'];

  return (
    <div className="absolute inset-0 overflow-hidden select-none bg-[#070b12]">
      <img
        key={imageSrc}
        src={imageSrc}
        alt="Scene Location"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover object-center filter brightness-[0.82] contrast-[1.12] transition-opacity duration-500 ease-in-out"
        onError={(e) => {
          (e.target as HTMLElement).style.display = 'none';
        }}
      />

      {/* Atmospheric vignetting */}
      <div className="absolute inset-0 bg-radial from-transparent via-black/40 to-black/85 pointer-events-none" />

      {/* Subtle scanlines */}
      <div className="absolute inset-0 me-scanlines opacity-30 pointer-events-none" />

      {/* Cinematic top and bottom legibility gradients */}
      <div className="absolute top-0 left-0 right-0 h-20 bg-gradient-to-b from-black/80 to-transparent pointer-events-none" />
      <div className="absolute bottom-0 left-0 right-0 h-56 bg-gradient-to-t from-black via-black/85 to-transparent pointer-events-none" />
    </div>
  );
};
