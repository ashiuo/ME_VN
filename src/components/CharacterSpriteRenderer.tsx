import React from 'react';
import { CharacterSprite, Expression } from '../types/game';

interface Props {
  sprites: CharacterSprite[];
}

export const CharacterSpriteRenderer: React.FC<Props> = ({ sprites }) => {
  const leftSprite = sprites.find(s => s.position === 'left');
  const rightSprite = sprites.find(s => s.position === 'right');

  return (
    <div className="absolute inset-0 pointer-events-none flex justify-between items-end px-4 sm:px-12 md:px-24 pb-28 sm:pb-36 z-10 overflow-hidden">
      {/* Left Sprite Container */}
      <div className="w-1/2 max-w-sm sm:max-w-md h-[70vh] flex items-end justify-start">
        {leftSprite ? (
          <div
            key={leftSprite.id}
            className="w-full h-full flex flex-col justify-end items-center transition-all duration-300 transform translate-y-0 opacity-100"
            style={{
              animation: 'slideInLeft 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <SpriteGraphic sprite={leftSprite} />
            <div className="mt-2 px-3 py-1 bg-slate-950/80 border border-slate-700/80 backdrop-blur text-xs font-display tracking-widest text-slate-300 uppercase me-corner-clip-top">
              {leftSprite.name} <span className="text-amber-400 font-mono text-[10px] ml-1">[{leftSprite.expression}]</span>
            </div>
          </div>
        ) : null}
      </div>

      {/* Right Sprite Container */}
      <div className="w-1/2 max-w-sm sm:max-w-md h-[70vh] flex items-end justify-end">
        {rightSprite ? (
          <div
            key={rightSprite.id}
            className="w-full h-full flex flex-col justify-end items-center transition-all duration-300 transform translate-y-0 opacity-100"
            style={{
              animation: 'slideInRight 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <SpriteGraphic sprite={rightSprite} />
            <div className="mt-2 px-3 py-1 bg-slate-950/80 border border-slate-700/80 backdrop-blur text-xs font-display tracking-widest text-slate-300 uppercase me-corner-clip-top">
              {rightSprite.name} <span className="text-amber-400 font-mono text-[10px] ml-1">[{rightSprite.expression}]</span>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

const SpriteGraphic: React.FC<{ sprite: CharacterSprite }> = ({ sprite }) => {
  const { id, name, expression, customAvatarUrl } = sprite;

  if (customAvatarUrl) {
    return (
      <div className="relative w-full h-[85%] max-h-[500px] flex items-end justify-center">
        <img
          src={customAvatarUrl}
          alt={name}
          className="h-full object-contain filter drop-shadow-[0_10px_20px_rgba(0,0,0,0.8)]"
        />
        <ExpressionAura expression={expression} />
      </div>
    );
  }

  const nameLower = (name + ' ' + id).toLowerCase();
  const isTurian = nameLower.includes('turian') || nameLower.includes('vaelus') || nameLower.includes('garrus') || nameLower.includes('detective');
  const isQuarian = nameLower.includes('quarian') || nameLower.includes('lia') || nameLower.includes('tali');
  const isVolus = nameLower.includes('volus') || nameLower.includes('doran') || nameLower.includes('broker');
  const isAsari = nameLower.includes('asari') || nameLower.includes('eclipse') || nameLower.includes('vanguard') || nameLower.includes('samara');
  const isKrogan = nameLower.includes('krogan') || nameLower.includes('wrex') || nameLower.includes('grunt') || nameLower.includes('merc');
  const isSalarian = nameLower.includes('salarian') || nameLower.includes('mordin') || nameLower.includes('stg');

  return (
    <div className="relative w-full h-[88%] max-h-[540px] flex items-end justify-center">
      {/* Expression Halo / Combat Indicator */}
      <ExpressionAura expression={expression} />

      {/* Stylized SVG Character Sprites */}
      <svg
        viewBox="0 0 320 480"
        className="w-full h-full object-contain filter drop-shadow-[0_15px_30px_rgba(0,0,0,0.9)]"
      >
        <defs>
          <linearGradient id="turianCarapace" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4a5568" />
            <stop offset="50%" stopColor="#2d3748" />
            <stop offset="100%" stopColor="#1a202c" />
          </linearGradient>
          <linearGradient id="quarianFabric" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6b46c1" />
            <stop offset="60%" stopColor="#44337a" />
            <stop offset="100%" stopColor="#231b3e" />
          </linearGradient>
          <linearGradient id="asariSkin" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4299e1" />
            <stop offset="70%" stopColor="#2b6cb0" />
            <stop offset="100%" stopColor="#1a365d" />
          </linearGradient>
          <linearGradient id="volusSuit" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#d69e2e" />
            <stop offset="60%" stopColor="#975a16" />
            <stop offset="100%" stopColor="#5f370e" />
          </linearGradient>
          <linearGradient id="kroganPlate" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#9b2c2c" />
            <stop offset="60%" stopColor="#742a2a" />
            <stop offset="100%" stopColor="#4a1515" />
          </linearGradient>
          <linearGradient id="csecBlue" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#3182ce" />
            <stop offset="100%" stopColor="#00b4d8" />
          </linearGradient>
        </defs>

        {isTurian ? (
          <TurianVector expression={expression} />
        ) : isQuarian ? (
          <QuarianVector expression={expression} />
        ) : isVolus ? (
          <VolusVector expression={expression} />
        ) : isAsari ? (
          <AsariVector expression={expression} />
        ) : isKrogan ? (
          <KroganVector expression={expression} />
        ) : isSalarian ? (
          <SalarianVector expression={expression} />
        ) : (
          <HumanOperativeVector expression={expression} />
        )}
      </svg>
    </div>
  );
};

const ExpressionAura: React.FC<{ expression: Expression }> = ({ expression }) => {
  const expr = expression.toLowerCase();
  if (expr.includes('aim') || expr.includes('combat') || expr.includes('hostile')) {
    return (
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-48 h-48 border border-red-500/40 rounded-full animate-ping pointer-events-none" />
    );
  }
  if (expr.includes('injur') || expr.includes('hurt') || expr.includes('bleed')) {
    return (
      <div className="absolute inset-0 bg-red-950/20 border-2 border-red-600/50 animate-pulse-subtle pointer-events-none rounded-xl" />
    );
  }
  if (expr.includes('tense') || expr.includes('focus') || expr.includes('guard') || expr.includes('alert')) {
    return (
      <div className="absolute top-12 left-1/2 -translate-x-1/2 w-36 h-36 border border-amber-500/30 rounded-full pointer-events-none" />
    );
  }
  return null;
};

// SVG Sub-components for Species:
const TurianVector: React.FC<{ expression: Expression }> = ({ expression }) => {
  const isAiming = expression === 'aiming';
  return (
    <g>
      {/* Torso & C-Sec Armor Plate */}
      <path d="M70 280 L160 250 L250 280 L230 480 L90 480 Z" fill="url(#turianCarapace)" stroke="#2b6cb0" strokeWidth="2" />
      <path d="M110 270 L160 255 L210 270 L195 380 L125 380 Z" fill="#1a202c" stroke="#3182ce" strokeWidth="1.5" />
      
      {/* C-Sec Crest Blue Decal */}
      <path d="M140 280 L180 280 L170 330 L150 330 Z" fill="url(#csecBlue)" />

      {/* Shoulders & Arms */}
      <path d="M50 290 L100 275 L80 430 L35 400 Z" fill="#2d3748" stroke="#4a5568" strokeWidth="1.5" />
      {isAiming ? (
        // Raised arm holding Carnifex pistol
        <g>
          <path d="M220 275 L300 240 L315 270 L250 320 Z" fill="#2d3748" />
          {/* Heavy Pistol */}
          <rect x="290" y="220" width="30" height="40" fill="#111" stroke="#e2e8f0" strokeWidth="1" />
          <line x1="320" y1="230" x2="420" y2="230" stroke="#ff3344" strokeWidth="1.5" strokeDasharray="4 2" />
        </g>
      ) : (
        <path d="M270 290 L220 275 L240 430 L285 400 Z" fill="#2d3748" stroke="#4a5568" strokeWidth="1.5" />
      )}

      {/* Neck & Mandible Flares */}
      <path d="M130 255 L160 230 L190 255 Z" fill="#1a202c" />
      <path d="M115 170 L95 240 L135 230 Z" fill="#4a5568" stroke="#2d3748" />
      <path d="M205 170 L225 240 L185 230 Z" fill="#4a5568" stroke="#2d3748" />

      {/* Turian Head Crest */}
      <path d="M120 180 Q160 100 200 180 L190 220 L130 220 Z" fill="url(#turianCarapace)" stroke="#4a5568" strokeWidth="2" />
      <path d="M135 110 L160 60 L185 110 Z" fill="#2d3748" stroke="#4a5568" />
      
      {/* Colony Facial Tattoos (White & Crimson Marks) */}
      <line x1="140" y1="130" x2="155" y2="180" stroke="#e53e3e" strokeWidth="3" />
      <line x1="180" y1="130" x2="165" y2="180" stroke="#e53e3e" strokeWidth="3" />
      <line x1="160" y1="100" x2="160" y2="150" stroke="#ffffff" strokeWidth="2.5" />

      {/* Optic Eyepiece (Cyan Holographic) */}
      <circle cx="145" cy="165" r="9" fill="#00e5ff" opacity="0.8" />
      <circle cx="175" cy="165" r="7" fill="#ecc94b" />
      <line x1="125" y1="165" x2="155" y2="165" stroke="#00e5ff" strokeWidth="2" />

      {/* Mandibles */}
      <path d="M135 195 L145 220 L160 215 L175 220 L185 195 Z" fill="#2d3748" stroke="#1a202c" />
    </g>
  );
};

const QuarianVector: React.FC<{ expression: Expression }> = ({ expression }) => {
  const isInjured = expression === 'injured';
  return (
    <g>
      {/* Quarian Hood & Flowing Veil */}
      <path d="M80 240 Q160 180 240 240 L260 480 L60 480 Z" fill="url(#quarianFabric)" stroke="#805ad5" strokeWidth="2" />
      
      {/* Suit Seams & Geometric Fabric Patterns */}
      <path d="M100 260 L160 220 L220 260 L200 480 L120 480 Z" fill="#2d3748" stroke="#d69e2e" strokeWidth="1" />
      <line x1="130" y1="290" x2="190" y2="290" stroke="#d69e2e" strokeWidth="1.5" />
      <line x1="125" y1="330" x2="195" y2="330" stroke="#d69e2e" strokeWidth="1.5" />

      {/* Quarian Head & Dark Curved Faceplate */}
      <ellipse cx="160" cy="160" rx="50" ry="60" fill="#0f0b18" stroke="#6b46c1" strokeWidth="2.5" />

      {/* Glowing Twin Visor Eyes */}
      <ellipse cx="142" cy="155" rx="7" ry="4" fill="#d6bcfa" filter="drop-shadow(0 0 6px #b794f4)" />
      <ellipse cx="178" cy="155" rx="7" ry="4" fill="#d6bcfa" filter="drop-shadow(0 0 6px #b794f4)" />

      {/* Breather & Filter Ports */}
      <circle cx="160" cy="195" r="8" fill="#4a5568" stroke="#a0aec0" strokeWidth="1.5" />
      <line x1="160" y1="203" x2="160" y2="240" stroke="#718096" strokeWidth="4" />

      {/* Omni-Tool on Wrist */}
      <rect x="235" y="360" width="30" height="25" rx="4" fill="#ff9900" opacity="0.8" />
      <line x1="225" y1="372" x2="275" y2="372" stroke="#ffcc00" strokeWidth="2" />

      {isInjured ? (
        <g>
          <line x1="120" y1="280" x2="140" y2="300" stroke="#ff3344" strokeWidth="3" />
          <circle cx="130" cy="290" r="10" fill="none" stroke="#ff3344" strokeWidth="1" strokeDasharray="3 3" />
        </g>
      ) : null}
    </g>
  );
};

const VolusVector: React.FC<{ expression: Expression }> = () => {
  return (
    <g>
      {/* Broad Round Pressurized Suit Body */}
      <ellipse cx="160" cy="360" rx="100" ry="90" fill="url(#volusSuit)" stroke="#d69e2e" strokeWidth="2" />
      <ellipse cx="160" cy="340" rx="70" ry="60" fill="#4a5568" stroke="#ecc94b" strokeWidth="1.5" />

      {/* Encounter Suit Collar */}
      <path d="M100 240 Q160 270 220 240 L210 280 Q160 300 110 280 Z" fill="#2d3748" stroke="#ecc94b" />

      {/* Spherical Helmet */}
      <circle cx="160" cy="180" r="55" fill="#1a202c" stroke="#d69e2e" strokeWidth="3" />

      {/* Dual Eye Slits */}
      <rect x="125" y="160" width="25" height="8" rx="4" fill="#38a169" filter="drop-shadow(0 0 5px #48bb78)" />
      <rect x="170" y="160" width="25" height="8" rx="4" fill="#38a169" filter="drop-shadow(0 0 5px #48bb78)" />

      {/* Large Breather Mask & Pressure Regulator */}
      <rect x="140" y="185" width="40" height="25" rx="6" fill="#718096" stroke="#e2e8f0" strokeWidth="1.5" />
      <line x1="145" y1="195" x2="175" y2="195" stroke="#1a202c" strokeWidth="2" />
      <line x1="145" y1="202" x2="175" y2="202" stroke="#1a202c" strokeWidth="2" />
      
      {/* Ammonia Exhaust Hose */}
      <path d="M160 210 Q140 250 130 300" fill="none" stroke="#a0aec0" strokeWidth="6" />
      <path d="M160 210 Q180 250 190 300" fill="none" stroke="#a0aec0" strokeWidth="6" />
    </g>
  );
};

const AsariVector: React.FC<{ expression: Expression }> = ({ expression }) => {
  return (
    <g>
      {/* Biotic Aura Glow */}
      <ellipse cx="160" cy="240" rx="110" ry="170" fill="none" stroke="#3b82f6" strokeWidth="1.5" opacity="0.4" strokeDasharray="8 4" />

      {/* Slender Shoulders & Eclipse Merc Armor */}
      <path d="M85 280 L160 240 L235 280 L220 480 L100 480 Z" fill="#1e1e38" stroke="#6366f1" strokeWidth="2" />
      <path d="M120 270 L160 250 L200 270 L190 380 L130 380 Z" fill="#312e81" stroke="#818cf8" strokeWidth="1" />
      
      {/* Eclipse Crescent Insignia */}
      <path d="M150 280 A 15 15 0 0 0 170 300 A 12 12 0 0 1 150 280" fill="#fbbf24" />

      {/* Neck & Asari Head */}
      <path d="M140 250 L160 220 L180 250 Z" fill="#2b6cb0" />
      <ellipse cx="160" cy="180" rx="42" ry="50" fill="url(#asariSkin)" stroke="#2b6cb0" strokeWidth="1.5" />

      {/* Sculpted Scalp Tentacle Crest */}
      <path d="M125 155 Q135 90 160 90 Q185 90 195 155" fill="none" stroke="#2c5282" strokeWidth="12" strokeLinecap="round" />
      <path d="M115 170 Q120 115 140 100" fill="none" stroke="#2b6cb0" strokeWidth="8" strokeLinecap="round" />
      <path d="M205 170 Q200 115 180 100" fill="none" stroke="#2b6cb0" strokeWidth="8" strokeLinecap="round" />

      {/* Facial Features (Eyes, Eyebrow Markings) */}
      <ellipse cx="145" cy="175" rx="6" ry="3" fill="#00e5ff" />
      <ellipse cx="175" cy="175" rx="6" ry="3" fill="#00e5ff" />
      <path d="M136 166 Q145 162 154 166" fill="none" stroke="#1a365d" strokeWidth="2" />
      <path d="M166 166 Q175 162 184 166" fill="none" stroke="#1a365d" strokeWidth="2" />

      {/* Raised Biotic Hand if Aiming */}
      {expression === 'aiming' ? (
        <circle cx="250" cy="270" r="22" fill="#6366f1" opacity="0.6" filter="drop-shadow(0 0 15px #818cf8)" />
      ) : null}
    </g>
  );
};

const KroganVector: React.FC<{ expression: Expression }> = () => {
  return (
    <g>
      {/* Massive Back Hump */}
      <path d="M50 200 Q160 100 270 200 L300 480 L20 480 Z" fill="url(#kroganPlate)" stroke="#742a2a" strokeWidth="3" />
      
      {/* Armor Plating */}
      <path d="M80 260 L160 230 L240 260 L220 480 L100 480 Z" fill="#2d3748" stroke="#e53e3e" strokeWidth="2" />

      {/* Wide Krogan Head & Scaled Crest */}
      <path d="M100 210 Q160 140 220 210 L200 260 L120 260 Z" fill="#742a2a" stroke="#9b2c2c" strokeWidth="2" />
      
      {/* Wide-set Eyes (Lateral) */}
      <circle cx="115" cy="210" r="7" fill="#ecc94b" stroke="#744210" strokeWidth="1.5" />
      <circle cx="205" cy="210" r="7" fill="#ecc94b" stroke="#744210" strokeWidth="1.5" />

      {/* Heavy Plated Jaw & Tusk Sockets */}
      <path d="M125 240 L160 255 L195 240 L185 270 L135 270 Z" fill="#4a1515" stroke="#9b2c2c" />
    </g>
  );
};

const SalarianVector: React.FC<{ expression: Expression }> = () => {
  return (
    <g>
      {/* Slender Neck & Tall Collar */}
      <path d="M100 270 L160 240 L220 270 L205 480 L115 480 Z" fill="#2d3748" stroke="#38a169" strokeWidth="2" />
      <path d="M130 250 L160 220 L190 250 Z" fill="#22543d" />

      {/* Sleek Salarian Head & Horns */}
      <path d="M125 180 Q160 110 195 180 L180 240 L140 240 Z" fill="#2f855a" stroke="#22543d" strokeWidth="1.5" />
      <path d="M135 125 L145 70 L155 120 Z" fill="#276749" />
      <path d="M165 120 L175 70 L185 125 Z" fill="#276749" />

      {/* Large Amphibian Eyes */}
      <ellipse cx="140" cy="170" rx="14" ry="18" fill="#1a202c" stroke="#48bb78" strokeWidth="2" />
      <ellipse cx="180" cy="170" rx="14" ry="18" fill="#1a202c" stroke="#48bb78" strokeWidth="2" />
      <circle cx="142" cy="168" r="4" fill="#ffffff" />
      <circle cx="178" cy="168" r="4" fill="#ffffff" />
    </g>
  );
};

const HumanOperativeVector: React.FC<{ expression: Expression }> = ({ expression }) => {
  return (
    <g>
      {/* Tactical Alliance / N7 Body Armor */}
      <path d="M85 270 L160 240 L235 270 L215 480 L105 480 Z" fill="#1a202c" stroke="#4a5568" strokeWidth="2" />
      <path d="M185 260 L205 260 L205 480 L185 480 Z" fill="#e53e3e" />
      <path d="M205 260 L215 260 L215 480 L205 480 Z" fill="#ffffff" />

      {/* Head & Tactical Headset */}
      <ellipse cx="160" cy="175" rx="36" ry="46" fill="#dd6b20" opacity="0.8" />
      <ellipse cx="146" cy="170" rx="5" ry="3" fill="#2b6cb0" />
      <ellipse cx="174" cy="170" rx="5" ry="3" fill="#2b6cb0" />
      <path d="M124 165 Q130 140 160 140 Q190 140 196 165" fill="#2d3748" />

      {/* Tactical Visor Projection */}
      {expression === 'aiming' || expression === 'tense' ? (
        <rect x="135" y="162" width="50" height="15" rx="3" fill="#00e5ff" opacity="0.6" />
      ) : null}
    </g>
  );
};
