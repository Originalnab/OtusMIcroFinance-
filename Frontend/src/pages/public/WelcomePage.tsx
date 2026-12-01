import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Sparkles } from 'lucide-react'

export const WelcomePage: React.FC = () => {
  const navigate = useNavigate()

  React.useEffect(() => {
    // If accessed on full screen desktop, automatically redirect to the primary desktop landing/login experience
    if (window.innerWidth >= 1024) {
      navigate('/', { replace: true })
    }
  }, [navigate])

  return (
    <div className="min-h-screen bg-[#F8FAF9] flex items-center justify-center font-sans selection:bg-[#DCF5E2] selection:text-[#06472F] p-0 sm:p-4">
      {/* Container Box: Full screen on mobile, elegant mobile frame on desktop */}
      <div className="w-full sm:max-w-[480px] min-h-screen sm:min-h-[840px] bg-white sm:rounded-[36px] sm:shadow-2xl sm:border border-[#E5EBE6] relative flex flex-col justify-between overflow-hidden">
        {/* 0. Ambient SVG Background (Top glow, Top-right pixel blocks, Bottom waves) */}
        <div className="absolute inset-0 pointer-events-none z-0">
          <img
            src="/assets/backgrounds/mobile_welcome_background.svg"
            alt=""
            className="w-full h-full object-cover"
          />
        </div>

        {/* 1. Top Section: Official Brand Logo & Top-right digital pixel squares */}
        <header className="px-6 pt-6 pb-2 flex items-start justify-between relative z-10">
          <Link to="/" className="flex items-center">
            <img
              src="/assets/brand/otus_approved_green_logo.png"
              alt="OTUS Micro Finance"
              className="h-11 sm:h-12 w-auto object-contain"
            />
          </Link>

          {/* Top-Right 3 Floating Green Pixel Squares matching the image */}
          <div className="flex flex-col items-end gap-1.5 pt-1 pr-1">
            <div className="w-4 h-4 rounded-xs bg-[#075B38]"></div>
            <div className="flex items-center gap-1.5">
              <div className="w-3.5 h-3.5 rounded-xs bg-[#169C58]"></div>
              <div className="w-2.5 h-2.5 rounded-xs bg-[#73C91B]"></div>
            </div>
          </div>
        </header>

        {/* 2. Middle Hero: Text & Ghanaian Market Trader Woman */}
        <div className="px-6 py-2 relative z-10 flex-1 flex flex-col justify-center">
          {/* Top Half of Content: Headline + Woman Portrait Composition */}
          <div className="relative min-h-[300px] flex items-center">
            {/* Left Headline & Subtitle */}
            <div className="w-3/5 z-10 space-y-2 pr-2">
              <h1 className="text-2xl sm:text-3xl font-black text-[#053524] tracking-tight leading-[1.12]">
                Welcome to <br />
                <span className="text-4xl sm:text-[42px] text-[#169C58] block mt-0.5">
                  OTUS
                </span>
                Micro Finance
              </h1>

              {/* Exact Lime Horizontal Bar */}
              <div className="w-12 h-1.5 bg-[#73C91B] rounded-full mt-1.5 mb-2.5"></div>

              <p className="text-xs text-[#526458] leading-relaxed max-w-[190px]">
                Save, borrow, grow and manage your finances with confidence.
              </p>
            </div>

            {/* Right Side: Market Trader Woman Image blending into background */}
            <div className="absolute right-[-10px] sm:right-[-15px] top-[-10px] w-3/5 h-full max-h-[340px] pointer-events-none flex items-end justify-end">
              <img
                src="/assets/hero/ghanaian_market_trader.png"
                alt="Ghanaian Market Trader"
                className="w-full h-auto max-h-[320px] object-cover object-top mask-image"
                style={{
                  maskImage: 'linear-gradient(to right, transparent 0%, black 22%, black 100%)',
                  WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 22%, black 100%)',
                }}
              />
            </div>
          </div>

          {/* Bottom Half: 3 Feature Pillars with Dividing Lines */}
          <div className="mt-8 pt-4 pb-2 border-t border-[#EDF2EE] grid grid-cols-3 gap-2 text-center relative z-10">
            {/* Pillar 1: Save Securely */}
            <div className="flex flex-col items-center space-y-2 px-1">
              <div className="w-12 h-12 rounded-2xl bg-[#E8F8EE] flex items-center justify-center text-[#169C58] shadow-2xs">
                {/* Piggy Bank Icon */}
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h1a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2h-2c-.5-1-1.5-1-2-1Z" />
                  <circle cx="6" cy="11" r="1" />
                </svg>
              </div>
              <span className="text-xs font-bold text-[#14251B] leading-tight block">
                Save <br /> Securely
              </span>
            </div>

            {/* Pillar 2: Access Loans (Center with subtle vertical dividers) */}
            <div className="flex flex-col items-center space-y-2 px-1 border-x border-[#E5EBE6]">
              <div className="w-12 h-12 rounded-2xl bg-[#E8F8EE] flex items-center justify-center text-[#169C58] shadow-2xs">
                {/* Layered Coins Icon */}
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <ellipse cx="12" cy="6" rx="8" ry="3"/>
                  <path d="M4 6v6c0 1.66 3.58 3 8 3s8-1.34 8-3V6"/>
                  <path d="M4 12v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6"/>
                </svg>
              </div>
              <span className="text-xs font-bold text-[#14251B] leading-tight block">
                Access <br /> Loans
              </span>
            </div>

            {/* Pillar 3: Grow Your Business */}
            <div className="flex flex-col items-center space-y-2 px-1">
              <div className="w-12 h-12 rounded-2xl bg-[#E8F8EE] flex items-center justify-center text-[#169C58] shadow-2xs">
                {/* Trend Up Bar Chart Icon */}
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="20" x2="18" y2="10"/>
                  <line x1="12" y1="20" x2="12" y2="4"/>
                  <line x1="6" y1="20" x2="6" y2="14"/>
                  <path d="m3 11 5-5 4 4 8-8"/>
                </svg>
              </div>
              <span className="text-xs font-bold text-[#14251B] leading-tight block">
                Grow <br /> Your Business
              </span>
            </div>
          </div>
        </div>

        {/* 3. Bottom Action Buttons matching image */}
        <div className="px-6 pb-8 pt-4 space-y-3 relative z-10 text-center">
          {/* Primary CTA: Get Started → */}
          <Link
            to="/register"
            className="w-full py-4 px-6 rounded-full bg-[#075B38] hover:bg-[#05462A] text-white font-black text-base shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <span>Get Started</span>
            <ArrowRight className="w-5 h-5 text-white" />
          </Link>

          {/* Secondary Link: Already have an account? Sign In */}
          <div className="text-xs text-[#14251B]">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-bold text-[#075B38] underline hover:text-[#05462A]"
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
