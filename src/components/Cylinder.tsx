import React from 'react';
import { motion } from 'motion/react';
import { CylinderTheme } from '../types';

interface CylinderProps {
  word: string;
  translation: string;
  isFlipped: boolean; // false = showing word (front), true = showing translation (back)
  isSpinning: boolean; // true = rolling like a slot machine
  theme: CylinderTheme;
  customColor1: string; // Front face background color (hex)
  customColor2: string; // Back face background color (hex)
  fontSize: number;
  fontFamily: string;
  spinDurationMs: number;
}

export default function Cylinder({
  word,
  translation,
  isFlipped,
  isSpinning,
  theme,
  customColor1,
  customColor2,
  fontSize,
  fontFamily,
  spinDurationMs,
}: CylinderProps) {

  // Generate theme colors for Front and Back faces
  const getThemeStyles = () => {
    switch (theme) {
      case 'neon':
        return {
          front: {
            body: 'bg-gradient-to-b from-pink-700 via-pink-500 to-pink-800 border-pink-400',
            text: 'text-pink-100 drop-shadow-[0_0_12px_rgba(244,63,94,0.8)]',
            capBg: 'bg-pink-950',
            capBorder: 'border-pink-400',
            badge: 'bg-pink-400 text-pink-950',
          },
          back: {
            body: 'bg-gradient-to-b from-cyan-700 via-cyan-500 to-cyan-800 border-cyan-400',
            text: 'text-cyan-100 drop-shadow-[0_0_12px_rgba(6,182,212,0.8)]',
            capBg: 'bg-cyan-950',
            capBorder: 'border-cyan-400',
            badge: 'bg-cyan-400 text-cyan-950',
          },
        };
      case 'sunset':
        return {
          front: {
            body: 'bg-gradient-to-b from-orange-700 via-orange-500 to-orange-800 border-orange-400',
            text: 'text-orange-50 drop-shadow-[0_2px_4px_rgba(0,0,0,0.4)]',
            capBg: 'bg-orange-950',
            capBorder: 'border-orange-400',
            badge: 'bg-orange-400 text-orange-950',
          },
          back: {
            body: 'bg-gradient-to-b from-purple-700 via-purple-500 to-purple-800 border-purple-400',
            text: 'text-purple-50 drop-shadow-[0_2px_4px_rgba(0,0,0,0.4)]',
            capBg: 'bg-purple-950',
            capBorder: 'border-purple-400',
            badge: 'bg-purple-400 text-purple-950',
          },
        };
      case 'gold':
        return {
          front: {
            body: 'bg-gradient-to-b from-amber-700 via-amber-500 to-amber-800 border-amber-400',
            text: 'text-amber-100 drop-shadow-[0_2px_8px_rgba(245,158,11,0.5)] font-extrabold',
            capBg: 'bg-amber-950',
            capBorder: 'border-amber-400',
            badge: 'bg-amber-400 text-amber-950',
          },
          back: {
            body: 'bg-gradient-to-b from-neutral-800 via-neutral-700 to-neutral-900 border-amber-500',
            text: 'text-amber-400 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)] font-bold',
            capBg: 'bg-neutral-950',
            capBorder: 'border-amber-500',
            badge: 'bg-amber-500 text-neutral-950',
          },
        };
      case 'ocean':
        return {
          front: {
            body: 'bg-gradient-to-b from-blue-800 via-blue-600 to-blue-900 border-blue-400',
            text: 'text-blue-50 drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)]',
            capBg: 'bg-blue-950',
            capBorder: 'border-blue-400',
            badge: 'bg-blue-400 text-blue-950',
          },
          back: {
            body: 'bg-gradient-to-b from-emerald-800 via-emerald-600 to-emerald-900 border-emerald-400',
            text: 'text-emerald-50 drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)]',
            capBg: 'bg-emerald-950',
            capBorder: 'border-emerald-400',
            badge: 'bg-emerald-400 text-emerald-950',
          },
        };
      case 'custom':
        return {
          front: {
            body: 'border-slate-800',
            text: 'text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]',
            capBg: 'bg-slate-900',
            capBorder: 'border-slate-800',
            badge: 'bg-slate-800 text-white',
          },
          back: {
            body: 'border-slate-800',
            text: 'text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]',
            capBg: 'bg-slate-900',
            capBorder: 'border-slate-800',
            badge: 'bg-slate-800 text-white',
          },
        };
      case 'classic':
      default:
        // Cylinder Front is red, Back is green as specified by user
        return {
          front: {
            body: 'bg-gradient-to-b from-red-700 via-red-500 to-red-800 border-slate-900',
            text: 'text-white font-black drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]',
            capBg: 'bg-slate-900',
            capBorder: 'border-slate-800 border-2',
            badge: 'bg-red-950 text-red-200 border border-red-500/30',
          },
          back: {
            body: 'bg-gradient-to-b from-emerald-600 via-emerald-500 to-emerald-700 border-emerald-800',
            text: 'text-white font-black drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]',
            capBg: 'bg-slate-900',
            capBorder: 'border-emerald-700 border-2',
            badge: 'bg-emerald-950 text-emerald-200 border border-emerald-500/30',
          },
        };
    }
  };

  const themeStyles = getThemeStyles();

  // Helper to adjust hex color brightness for 3D gradients in Custom theme
  function adjustColorBrightness(hex: string, percent: number) {
    let R = parseInt(hex.substring(1, 3), 16);
    let G = parseInt(hex.substring(3, 5), 16);
    let B = parseInt(hex.substring(5, 7), 16);

    R = parseInt(((R * (100 + percent)) / 100).toString());
    G = parseInt(((G * (100 + percent)) / 100).toString());
    B = parseInt(((B * (100 + percent)) / 100).toString());

    R = R < 255 ? R : 255;
    G = G < 255 ? G : 255;
    B = B < 255 ? B : 255;

    R = R > 0 ? R : 0;
    G = G > 0 ? G : 0;
    B = B > 0 ? B : 0;

    const rHex = R.toString(16).padStart(2, '0');
    const gHex = G.toString(16).padStart(2, '0');
    const bHex = B.toString(16).padStart(2, '0');

    return `#${rHex}${gHex}${bHex}`;
  }

  // Generate inline gradient styles for Custom theme
  const customFrontStyle =
    theme === 'custom'
      ? {
          background: `linear-gradient(to bottom, ${adjustColorBrightness(customColor1, -20)}, ${customColor1}, ${adjustColorBrightness(customColor1, -40)})`,
        }
      : {};

  const customBackStyle =
    theme === 'custom'
      ? {
          background: `linear-gradient(to bottom, ${adjustColorBrightness(customColor2, -20)}, ${customColor2}, ${adjustColorBrightness(customColor2, -40)})`,
        }
      : {};

  // Compute 3D rotation based on state
  // When isSpinning is active, we can rotate at high degrees.
  // When isFlipped is true, we rotate rotateX to 180 degrees to show the back.
  // When false, we go back to 0 degrees to show the front.
  const rotateXValue = isSpinning
    ? [0, 360, 720, 1080] // fast multiple spins
    : isFlipped
    ? 180
    : 0;

  return (
    <div
      className="relative w-full py-6 select-none"
      id="single-3d-cylinder-container"
      style={{ perspective: '1600px' }}
    >
      {/* Subtle bottom shadow representing a physical device structure */}
      <div className="absolute inset-x-8 bottom-3 h-4 bg-black/35 blur-xl rounded-full" />

      {/* Main Cylinder Wrapper */}
      <div className="relative flex items-center h-44 sm:h-52 w-full">
        
        {/* LEFT CAP (Static Metallic 3D Ellipse) */}
        <div
          className={`absolute left-0 w-12 sm:w-16 h-full rounded-full border-4 z-20 flex items-center justify-center shadow-2xl overflow-hidden ${themeStyles.front.capBorder} ${themeStyles.front.capBg}`}
          id="cylinder-left-cap"
        >
          {/* Inner metallic depth ring */}
          <div className="w-4/5 h-4/5 rounded-full bg-gradient-to-br from-slate-700 via-slate-800 to-black border border-slate-600/30 flex items-center justify-center">
            <div className="w-3.5 h-3.5 rounded-full bg-slate-900 border border-slate-700/50 shadow-inner" />
          </div>
        </div>

        {/* 3D CYLINDER ROTATING CONTAINER */}
        <div
          className="relative flex-1 h-[90%] mx-6 sm:mx-8 border-y-4 border-slate-900 z-10 overflow-visible"
          id="cylinder-body-3d-window"
        >
          {/* Static physical shine/reflection overlay on top of the rotating drum */}
          <div className="absolute inset-x-0 -top-1 h-[25%] bg-gradient-to-b from-white/20 via-white/5 to-transparent pointer-events-none z-30 rounded-t-lg" />
          <div className="absolute inset-x-0 -bottom-1 h-[30%] bg-gradient-to-t from-black/45 via-black/10 to-transparent pointer-events-none z-30 rounded-b-lg" />
          
          {/* Lateral shadow overlays inside caps */}
          <div className="absolute left-0 top-0 bottom-0 w-6 bg-gradient-to-r from-black/60 to-transparent pointer-events-none z-30" />
          <div className="absolute right-0 top-0 bottom-0 w-6 bg-gradient-to-l from-black/60 to-transparent pointer-events-none z-30" />

          {/* THE ROTATING 3D DRUM */}
          <motion.div
            className="w-full h-full relative"
            style={{ transformStyle: 'preserve-3d' }}
            animate={{
              rotateX: rotateXValue,
            }}
            transition={
              isSpinning
                ? {
                    duration: spinDurationMs / 1000,
                    ease: 'easeOut',
                  }
                : {
                    type: 'spring',
                    stiffness: 140,
                    damping: 15,
                    mass: 0.9,
                  }
            }
          >
            {/* FRONT FACE (German / Foreign Word) */}
            <div
              className={`absolute inset-0 w-full h-full flex items-center justify-center border-y-2 border-black/30 shadow-inner ${themeStyles.front.body}`}
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transform: 'rotateX(0deg)',
                ...customFrontStyle,
              }}
              id="cylinder-front-face"
            >
              {/* Cylinder Grooves on Front Face */}
              <div className="absolute inset-x-0 top-[20%] h-[1px] bg-white/10 pointer-events-none" />
              <div className="absolute inset-x-0 bottom-[20%] h-[1px] bg-black/20 pointer-events-none" />

              {/* Text Container */}
              <div
                className={`px-6 text-center select-none break-all line-clamp-2 max-w-[90%] ${themeStyles.front.text}`}
                style={{
                  fontSize: `${fontSize}px`,
                  fontFamily: fontFamily,
                }}
              >
                {word || '...'}
              </div>

              {/* Number Badge 1 (Front Side) */}
              <div className={`absolute bottom-3 right-6 px-3 py-0.5 rounded-full text-[10px] font-mono font-black shadow-md z-20 ${themeStyles.front.badge}`}>
                کلمه اصلی (۱)
              </div>
            </div>

            {/* BACK FACE (Persian Translation) */}
            <div
              className={`absolute inset-0 w-full h-full flex items-center justify-center border-y-2 border-black/30 shadow-inner ${themeStyles.back.body}`}
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transform: 'rotateX(180deg)',
                ...customBackStyle,
              }}
              id="cylinder-back-face"
            >
              {/* Cylinder Grooves on Back Face */}
              <div className="absolute inset-x-0 top-[20%] h-[1px] bg-white/10 pointer-events-none" />
              <div className="absolute inset-x-0 bottom-[20%] h-[1px] bg-black/20 pointer-events-none" />

              {/* Text Container */}
              <div
                className={`px-6 text-center select-none break-all line-clamp-2 max-w-[90%] ${themeStyles.back.text} dir-rtl`}
                style={{
                  fontSize: `${fontSize}px`,
                  fontFamily: fontFamily,
                }}
              >
                {translation || '...'}
              </div>

              {/* Number Badge 2 (Back Side) */}
              <div className={`absolute bottom-3 right-6 px-3 py-0.5 rounded-full text-[10px] font-mono font-black shadow-md z-20 ${themeStyles.back.badge}`}>
                معنی واژه (۲)
              </div>
            </div>

          </motion.div>
        </div>

        {/* RIGHT CAP (Static Metallic 3D Ellipse) */}
        <div
          className={`absolute right-0 w-12 sm:w-16 h-full rounded-full border-4 z-20 flex items-center justify-center shadow-2xl overflow-hidden ${themeStyles.front.capBorder} ${themeStyles.front.capBg}`}
          id="cylinder-right-cap"
        >
          {/* Inner metallic depth ring */}
          <div className="w-4/5 h-4/5 rounded-full bg-gradient-to-br from-slate-700 via-slate-800 to-black border border-slate-600/30 flex items-center justify-center">
            <div className="w-3.5 h-3.5 rounded-full bg-slate-900 border border-slate-700/50 shadow-inner" />
          </div>
        </div>
      </div>
    </div>
  );
}
