import React from 'react';

/**
 * Custom Professional Brand SVG Logo Mark — SetuPay
 * Geometric "bridge / arch" representing direct peer-to-merchant UPI flow.
 */
export function SetuPayLogo({ size = 34, showWordmark = true, subtitle = '' }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className="relative flex items-center justify-center rounded-xl shrink-0"
        style={{
          width: size,
          height: size,
          background: 'linear-gradient(145deg, #10b981 0%, #059669 52%, #0f766e 100%)',
          boxShadow: '0 8px 18px -6px rgba(5,150,105,0.6), inset 0 1px 1px rgba(255,255,255,0.35)',
        }}
      >
        <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <path
            d="M4 19.5C4 13.701 8.477 9 14 9C19.523 9 24 13.701 24 19.5"
            stroke="#FFFFFF"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M8.5 19.5C8.5 16.462 10.962 14 14 14C17.038 14 19.5 16.462 19.5 19.5"
            stroke="#A7F3D0"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="14" cy="19.5" r="2.2" fill="#FFFFFF" />
          <path d="M19.5 6.5L23.5 10.5M23.5 6.5V10.5H19.5" stroke="#ECFDF5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      {showWordmark && (
        <div className="leading-tight">
          <div className="font-extrabold tracking-tight text-[1.08rem] text-[var(--text)]">
            Setu<span className="text-[var(--brand)]">Pay</span>
          </div>
          {subtitle && (
            <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Custom 3D Isometric Fintech Hero Illustration (Pure Crisp SVG)
 * Depicts zero fund-holding: customer UPI -> encrypted SetuPay verification bridge -> merchant bank account.
 */
export function Hero3DIllustration() {
  return (
    <div className="relative w-full max-w-[540px] mx-auto select-none">
      {/* Ambient layered glow */}
      <div
        className="absolute -inset-6 rounded-full blur-3xl opacity-30 pointer-events-none"
        style={{
          background: 'radial-gradient(circle at 40% 35%, #10b981 0%, #0d9488 38%, transparent 72%)',
        }}
      />

      <svg
        viewBox="0 0 560 440"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative w-full h-auto drop-shadow-[0_28px_45px_rgba(5,150,105,0.18)]"
      >
        <defs>
          <linearGradient id="spCardGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0f1f33" />
            <stop offset="100%" stopColor="#081220" />
          </linearGradient>
          <linearGradient id="spEmerald" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="50%" stopColor="#059669" />
            <stop offset="100%" stopColor="#0f766e" />
          </linearGradient>
          <linearGradient id="spGlass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#ecfdf5" stopOpacity="0.9" />
          </linearGradient>
          <linearGradient id="spPlate" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0.06" />
          </linearGradient>
        </defs>

        {/* Isometric Base Platform */}
        <path d="M280 398L64 282L280 176L496 282L280 398Z" fill="url(#spPlate)" stroke="#10b981" strokeOpacity="0.28" strokeWidth="1.5" />
        <path d="M280 412L64 296V282L280 398V412Z" fill="#059669" fillOpacity="0.12" />
        <path d="M280 412L496 296V282L280 398V412Z" fill="#0f766e" fillOpacity="0.18" />

        {/* Data flow arches */}
        <path d="M135 245C175 182 225 162 272 178" stroke="#10b981" strokeWidth="2.5" strokeDasharray="6 6" strokeOpacity="0.7" />
        <path d="M350 218C405 232 432 248 452 276" stroke="#06b6d4" strokeWidth="2.5" strokeDasharray="6 6" strokeOpacity="0.75" />

        {/* Main 3D Floating Terminal Card */}
        <g className="animate-float-slow">
          <rect x="160" y="66" width="236" height="270" rx="22" fill="url(#spCardGrad)" stroke="#1e3a5f" strokeWidth="1.5" />
          <rect x="168" y="74" width="220" height="254" rx="16" fill="#0b1829" stroke="#34d399" strokeOpacity="0.22" strokeWidth="1" />

          {/* Top Bar */}
          <circle cx="192" cy="98" r="5" fill="#10b981" />
          <rect x="206" y="94" width="72" height="8" rx="4" fill="#cbd5e1" fillOpacity="0.85" />
          <rect x="330" y="91" width="42" height="14" rx="7" fill="#059669" fillOpacity="0.28" stroke="#34d399" strokeWidth="0.8" />
          <text x="351" y="101" textAnchor="middle" fill="#6ee7b7" fontSize="8" fontWeight="700" fontFamily="Inter, sans-serif">LIVE</text>

          {/* Amount Display */}
          <text x="190" y="135" fill="#94a3b8" fontSize="10" fontWeight="600" fontFamily="Inter, sans-serif">DIRECT TO MERCHANT UPI</text>
          <text x="190" y="164" fill="#ffffff" fontSize="28" fontWeight="800" fontFamily="Inter, sans-serif">₹1,499.00</text>

          {/* Embedded QR Frame */}
          <rect x="206" y="180" width="144" height="110" rx="14" fill="#ffffff" />
          {/* Crisp geometric QR representation */}
          <g fill="#0b1220">
            <rect x="220" y="194" width="28" height="28" rx="5" />
            <rect x="225" y="199" width="18" height="18" rx="3" fill="#ffffff" />
            <rect x="229" y="203" width="10" height="10" rx="2" fill="#059669" />

            <rect x="308" y="194" width="28" height="28" rx="5" />
            <rect x="313" y="199" width="18" height="18" rx="3" fill="#ffffff" />
            <rect x="317" y="203" width="10" height="10" rx="2" fill="#059669" />

            <rect x="220" y="248" width="28" height="28" rx="5" />
            <rect x="225" y="253" width="18" height="18" rx="3" fill="#ffffff" />
            <rect x="229" y="257" width="10" height="10" rx="2" fill="#0b1220" />

            {/* QR matrix dots */}
            <rect x="256" y="196" width="8" height="8" rx="1.5" />
            <rect x="270" y="196" width="8" height="8" rx="1.5" />
            <rect x="284" y="196" width="16" height="8" rx="1.5" fill="#059669" />
            <rect x="256" y="210" width="16" height="8" rx="1.5" />
            <rect x="284" y="210" width="8" height="8" rx="1.5" />
            <rect x="294" y="224" width="14" height="8" rx="1.5" fill="#059669" />
            <rect x="256" y="228" width="8" height="14" rx="1.5" />
            <rect x="270" y="226" width="16" height="10" rx="1.5" />
            <rect x="256" y="250" width="14" height="8" rx="1.5" />
            <rect x="278" y="248" width="10" height="12" rx="1.5" fill="#059669" />
            <rect x="294" y="246" width="18" height="8" rx="1.5" />
            <rect x="256" y="266" width="22" height="8" rx="1.5" />
            <rect x="286" y="264" width="14" height="10" rx="1.5" />
            <rect x="308" y="262" width="12" height="12" rx="2" fill="#059669" />
            <rect x="326" y="250" width="10" height="24" rx="2" />
          </g>

          {/* Bottom status pill */}
          <rect x="198" y="302" width="160" height="14" rx="7" fill="#064e3b" />
          <text x="278" y="312" textAnchor="middle" fill="#a7f3d0" fontSize="8" fontWeight="600" fontFamily="JetBrains Mono, monospace">kaveridigital@paytm</text>
        </g>

        {/* Left Floating 3D Compliance Shield Badge */}
        <g className="animate-float-alt">
          <rect x="44" y="182" width="148" height="74" rx="16" fill="url(#spGlass)" stroke="#a7f3d0" strokeWidth="1.5" />
          <rect x="58" y="198" width="40" height="40" rx="12" fill="url(#spEmerald)" />
          <path d="M78 208L86 211.5V218C86 223.2 82.6 227.6 78 229.2C73.4 227.6 70 223.2 70 218V211.5L78 208Z" stroke="#ffffff" strokeWidth="2" strokeLinejoin="round" />
          <path d="M74.5 218.5L77 221L82 215.5" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <text x="108" y="214" fill="#0b1220" fontSize="11" fontWeight="700" fontFamily="Inter, sans-serif">0% Pool</text>
          <text x="108" y="230" fill="#475569" fontSize="9.5" fontWeight="500" fontFamily="Inter, sans-serif">No Funds Held</text>
        </g>

        {/* Right Floating 3D Verified Webhook Pill */}
        <g className="animate-float-alt" style={{ animationDelay: '1.2s' }}>
          <rect x="366" y="130" width="154" height="72" rx="16" fill="url(#spGlass)" stroke="#a7f3d0" strokeWidth="1.5" />
          <rect x="380" y="146" width="38" height="38" rx="11" fill="#0f172a" />
          <path d="M393 165L397.5 169.5L406 160.5" stroke="#34d399" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <text x="428" y="161" fill="#0b1220" fontSize="11" fontWeight="700" fontFamily="Inter, sans-serif">UTR Locked</text>
          <text x="428" y="177" fill="#059669" fontSize="9.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">HMAC 200 OK</text>
        </g>

        {/* Right Bottom Mini Firestore Badge */}
        <g className="animate-float-slow" style={{ animationDelay: '0.8s' }}>
          <rect x="368" y="274" width="144" height="60" rx="14" fill="#0f172a" stroke="#1e3a5f" strokeWidth="1.2" />
          <path d="M388 313L394 294L400 306L406 298L412 313H388Z" fill="#f59e0b" />
          <text x="422" y="301" fill="#f8fafc" fontSize="10.5" fontWeight="700" fontFamily="Inter, sans-serif">Hybrid Sync</text>
          <text x="422" y="316" fill="#94a3b8" fontSize="8.8" fontWeight="500" fontFamily="JetBrains Mono, monospace">SQL + Firestore</text>
        </g>
      </svg>
    </div>
  );
}
