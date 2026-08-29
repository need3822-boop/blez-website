import React from 'react';
import { Sparkles, Cpu, ShieldCheck, MapPin, Zap, CheckCircle2, Truck } from 'lucide-react';

interface AboutViewProps {
  onNavigate: (view: string, slugOrId?: string) => void;
}

export const AboutView: React.FC<AboutViewProps> = ({ onNavigate }) => {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-16">
      
      {/* Brand Hero */}
      <div className="text-center space-y-4 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 font-mono text-xs">
          <Sparkles className="w-3.5 h-3.5" />
          <span>ORIGINAL BRAND MANIFESTO • DHAKA 2026</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-white font-mono tracking-tight leading-tight">
          ARCHITECTING BANGLADESH'S FIRST ORIGINAL HARDWARE LEGACY.
        </h1>
        <p className="text-sm sm:text-base text-neutral-400 leading-relaxed font-sans">
          BLEZ was founded on a singular conviction: Bangladeshi hardware enthusiasts deserve original, bespoke industrial design—not rebranded white-label imports or generic dropshipping clones.
        </p>
      </div>

      {/* Core Tenets */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-8 rounded-3xl bg-white/[0.02] border border-white/[0.06] space-y-4 backdrop-blur-sm">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Cpu className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-white font-mono">100% Original Tooling</h3>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Every curve, milled aluminum frame, diaphragm thickness, and circuit layout is engineered directly under BLEZ direction in Dhaka.
          </p>
        </div>

        <div className="p-8 rounded-3xl bg-white/[0.02] border border-white/[0.06] space-y-4 backdrop-blur-sm">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-white font-mono">1-Year Doorstep Warranty</h3>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Direct replacement warranty across all 64 districts in Bangladesh with zero hidden deductions or third-party service delays.
          </p>
        </div>

        <div className="p-8 rounded-3xl bg-white/[0.02] border border-white/[0.06] space-y-4 backdrop-blur-sm">
          <div className="w-12 h-12 rounded-2xl bg-pink-500/10 border border-pink-500/30 flex items-center justify-center text-pink-400 font-mono font-bold text-xl">
            ৳
          </div>
          <h3 className="text-lg font-bold text-white font-mono">bKash & Nagad Gateways</h3>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Instant Bangladesh mobile banking verification with automated order matching and transparent BDT pricing.
          </p>
        </div>
      </div>

      {/* Origin Story Narrative */}
      <div className="p-8 sm:p-12 rounded-3xl bg-white/[0.02] border border-white/[0.06] space-y-6 backdrop-blur-sm">
        <h2 className="text-xl sm:text-2xl font-bold text-white font-mono">
          FROM BANANI PROTOTYPE TO NATIONWIDE SCALE
        </h2>
        <div className="space-y-4 text-xs sm:text-sm text-neutral-300 leading-relaxed">
          <p>
            In late 2024, our industrial engineering team in Banani, Dhaka set out to solve a pervasive problem: almost all consumer electronics available in Bangladesh were either overpriced third-party imports or generic low-grade clones with zero warranty integrity.
          </p>
          <p>
            We invested in our own CAD tooling, CNC die casts, acoustic dampening materials, and titanium alloy frames to build BLEZ. Today, BLEZ products are dispatched directly from our Dhaka central fulfillment facility to every corner of Bangladesh in secure, tamper-evident security boxes.
          </p>
        </div>

        <div className="pt-6 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-4 font-mono text-xs text-neutral-400">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-amber-400" />
            <span>Banani, Dhaka-1213, Bangladesh</span>
          </div>
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-cyan-400" />
            <span>Nationwide Express Dispatch</span>
          </div>
        </div>
      </div>

      {/* Call to Action */}
      <div className="text-center space-y-4 pt-4">
        <h3 className="text-xl font-bold text-white font-mono">READY TO EXPERIENCE BLEZ HARDWARE?</h3>
        <button
          onClick={() => onNavigate('shop')}
          className="px-8 py-3.5 rounded-xl bg-amber-500 text-black font-mono font-bold text-xs uppercase tracking-wider hover:bg-amber-400 transition-colors cursor-pointer shadow-xl shadow-amber-500/20"
        >
          Explore All BLEZ Products
        </button>
      </div>

    </div>
  );
};
