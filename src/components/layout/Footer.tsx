import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext.js';
import { ShieldCheck, Zap, Mail, Phone, MapPin, Send, CheckCircle2, ArrowUpRight } from 'lucide-react';

interface FooterProps {
  onNavigate: (view: string, slugOrId?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const { siteSettings, showToast } = useStore();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setSubscribed(true);
    showToast('Subscribed to BLEZ Private Launch Radar');
    setEmail('');
  };

  return (
    <footer id="blez-footer" className="bg-[#050505] border-t border-white/[0.06] text-neutral-400 font-sans text-xs">
      {/* Brand Ethos Banner */}
      <div className="border-b border-white/[0.06] bg-white/[0.01] py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-2 backdrop-blur-sm hover:bg-white/[0.04] transition-all">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Zap className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-sm text-white font-mono">100% Original BLEZ</h4>
            <p className="text-neutral-400 leading-relaxed text-[11px]">
              Zero dropshipping. Every acoustic driver, circuit, and enclosure is custom crafted by BLEZ.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-2 backdrop-blur-sm hover:bg-white/[0.04] transition-all">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-sm text-white font-mono">1-Year Dhaka Warranty</h4>
            <p className="text-neutral-400 leading-relaxed text-[11px]">
              Direct doorstep pickup and 48-hour hardware replacement anywhere across all 64 districts.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-2 backdrop-blur-sm hover:bg-white/[0.04] transition-all">
            <div className="w-9 h-9 rounded-xl bg-pink-500/10 border border-pink-500/20 flex items-center justify-center text-pink-400">
              <span className="font-mono font-black text-sm">৳</span>
            </div>
            <h4 className="font-bold text-sm text-white font-mono">bKash & Nagad Gateways</h4>
            <p className="text-neutral-400 leading-relaxed text-[11px]">
              Seamless mobile banking checkout with instant Transaction ID verification and zero hidden fees.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-2 backdrop-blur-sm hover:bg-white/[0.04] transition-all">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <MapPin className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-sm text-white font-mono">Dhaka Fast Dispatch</h4>
            <p className="text-neutral-400 leading-relaxed text-[11px]">
              Next-day express delivery across Dhaka Metro and 48-72h nationwide tracked courier.
            </p>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          
          {/* Brand Col */}
          <div className="lg:col-span-2 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-cyan-500 p-[1.5px]">
                <div className="w-full h-full bg-[#08080a] rounded-[10px] flex items-center justify-center">
                  <span className="font-extrabold text-white font-mono text-base">BLZ</span>
                </div>
              </div>
              <span className="text-2xl font-black tracking-[0.25em] text-white font-mono">
                BLEZ
              </span>
            </div>

            <p className="text-neutral-400 leading-relaxed max-w-sm">
              BLEZ is an independent Bangladeshi hardware & acoustic brand. We design high-fidelity audio sculptures, cybernetic timepieces, and performance tactile gear.
            </p>

            <div className="space-y-2 font-mono text-[11px]">
              <p className="flex items-center gap-2 text-neutral-300">
                <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{siteSettings.store_address || 'Level 6, Tech Tower, Banani C/A, Dhaka-1213, Bangladesh'}</span>
              </p>
              <p className="flex items-center gap-2 text-neutral-300">
                <Phone className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>{siteSettings.support_phone || '+880 9617-BLEZBD (+8809617253923)'}</span>
              </p>
              <p className="flex items-center gap-2 text-neutral-300">
                <Mail className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                <span>{siteSettings.support_email || 'support@blez.com.bd'}</span>
              </p>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h5 className="font-mono font-bold text-white tracking-wider uppercase text-xs">
              ORIGINAL CATALOG
            </h5>
            <ul className="space-y-2 font-mono text-[11px]">
              <li>
                <button onClick={() => onNavigate('shop')} className="hover:text-amber-400 transition-colors">
                  All BLEZ Creations
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('shop', 'acoustic-audio')} className="hover:text-amber-400 transition-colors">
                  Acoustic & Audio Systems
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('shop', 'smart-hardware')} className="hover:text-amber-400 transition-colors">
                  Connected Smart Wearables
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('shop', 'cyber-minimalist')} className="hover:text-amber-400 transition-colors">
                  Cyber Minimal Apparel
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('launches')} className="hover:text-amber-400 transition-colors text-cyan-400">
                  ⚡ Upcoming Launch Radar
                </button>
              </li>
            </ul>
          </div>

          {/* Customer Care */}
          <div className="space-y-3">
            <h5 className="font-mono font-bold text-white tracking-wider uppercase text-xs">
              CUSTOMER CARE
            </h5>
            <ul className="space-y-2 font-mono text-[11px]">
              <li>
                <button onClick={() => onNavigate('track')} className="hover:text-amber-400 transition-colors">
                  Track Delivery Order
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('account')} className="hover:text-amber-400 transition-colors">
                  My BLEZ Account
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('about')} className="hover:text-amber-400 transition-colors">
                  Dhaka Warranty & Returns
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('about')} className="hover:text-amber-400 transition-colors">
                  bKash & Nagad Payment Guide
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('about')} className="hover:text-amber-400 transition-colors">
                  Brand Authenticity Check
                </button>
              </li>
            </ul>
          </div>

          {/* Newsletter Signup */}
          <div className="space-y-3">
            <h5 className="font-mono font-bold text-white tracking-wider uppercase text-xs">
              LAUNCH RADAR VIP
            </h5>
            <p className="text-[11px] text-neutral-400 leading-relaxed">
              Get notified 15 minutes before limited BLEZ batch drops go live in Dhaka.
            </p>

            <form onSubmit={handleSubscribe} className="space-y-2">
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email..."
                  className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-amber-500 font-mono"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg bg-amber-500 text-black hover:bg-amber-400 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>

            <div className="pt-2">
              <p className="text-[10px] font-mono text-neutral-500">
                Payment Gateways Accepted:
              </p>
              <div className="flex items-center gap-2 mt-1.5">
                <span className="px-2 py-1 rounded bg-[#E2136E]/10 text-[#E2136E] border border-[#E2136E]/30 font-mono text-[10px] font-bold">
                  bKash
                </span>
                <span className="px-2 py-1 rounded bg-[#F7941D]/10 text-[#F7941D] border border-[#F7941D]/30 font-mono text-[10px] font-bold">
                  Nagad
                </span>
                <span className="px-2 py-1 rounded bg-white/[0.03] text-neutral-300 border border-white/10 font-mono text-[10px]">
                  BDT (৳)
                </span>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-4 text-neutral-500 text-[11px] font-mono">
          <p>© 2026 BLEZ ORIGINALS (BANGLADESH) LTD. All Rights Reserved.</p>
          <div className="flex items-center gap-4">
            <span>Built with Modern Precision</span>
            <span>•</span>
            <span>Currency: <strong>BDT (৳)</strong></span>
            <span>•</span>
            <button onClick={() => onNavigate('admin')} className="text-neutral-400 hover:text-amber-400">
              Admin Portal
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
