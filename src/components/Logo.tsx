/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export default function Logo({ className = '', size = 'md' }: LogoProps) {
  const sizeClasses = {
    sm: 'h-8 text-lg',
    md: 'h-12 text-2xl',
    lg: 'h-16 text-4xl',
    xl: 'h-24 text-6xl',
  };

  const textSizes = {
    sm: { title: 'text-xl', subtitle: 'text-[7px]' },
    md: { title: 'text-3xl', subtitle: 'text-[9px]' },
    lg: { title: 'text-5xl', subtitle: 'text-[11px]' },
    xl: { title: 'text-7xl', subtitle: 'text-[15px]' },
  };

  return (
    <div className={`flex flex-col items-center justify-center font-sans ${className}`} id="fivelog-logo">
      <div className="flex items-baseline select-none">
        {/* "Five" in serif dark grey */}
        <span
          className="font-serif font-bold text-[#555E65] tracking-tight mr-0.5"
          style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
        >
          Five
        </span>
        {/* "Log" in blue, slab-serif or modern sans variant */}
        <span
          className="font-sans font-extrabold text-[#005bc4] tracking-tight"
          style={{ fontFamily: '"Arial Black", Impact, sans-serif' }}
        >
          L
        </span>
        <span
          className="font-serif font-bold text-[#005bc4] tracking-tight"
          style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
        >
          og
        </span>
      </div>
      <div
        className={`text-gray-400 font-semibold tracking-[0.3em] uppercase -mt-0.5 ${textSizes[size].subtitle}`}
      >
        Logística Inteligente
      </div>
    </div>
  );
}
