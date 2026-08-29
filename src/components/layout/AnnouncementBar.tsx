import React from 'react';
import { useStore } from '../../context/StoreContext.js';
import { Zap, ShieldCheck } from 'lucide-react';

export const AnnouncementBar: React.FC = () => {
  const { siteSettings } = useStore();
  const text = siteSettings.announcement_bar_text || '⚡ FREE EXPRESS DELIVERY ACROSS BANGLADESH ON ORDERS OVER ৳5,000 | bKash & Nagad INSTANT VERIFIED GATEWAY';
  const isEnabled = siteSettings.announcement_bar_enabled !== 'false';

  if (!isEnabled) return null;

  return (
    <div id="blez-announcement-bar" className="bg-[#08080a]/90 backdrop-blur-md text-white text-[11px] sm:text-xs font-mono py-2 px-4 border-b border-white/[0.06] shadow-sm">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-hidden whitespace-nowrap">
          <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0 animate-pulse" />
          <span className="truncate tracking-wider text-neutral-200">{text}</span>
        </div>
        <div className="hidden md:flex items-center gap-4 text-neutral-400 text-[11px] shrink-0 font-sans">
          <span className="flex items-center gap-1 text-emerald-400 font-mono">
            <ShieldCheck className="w-3.5 h-3.5" /> 100% Original BLEZ Hardware
          </span>
          <span className="text-white/20">•</span>
          <span>Official Currency: <strong className="text-white font-mono">BDT (৳)</strong></span>
        </div>
      </div>
    </div>
  );
};
