import React from 'react';
import { Link } from 'react-router-dom';
import { Bot, BarChart3, Sparkles, ShieldCheck, CloudSun } from 'lucide-react';

export default function HeroSection() {
  return (
    <div className="relative overflow-hidden bg-gradient-to-br from-green-950 via-green-900 to-emerald-950 text-white py-20 sm:py-28 lg:py-32">
      {/* Subtle background decorative shapes */}
      <div className="absolute inset-0 opacity-15 pointer-events-none">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-green-500 rounded-full blur-3xl" />
        <div className="absolute top-1/2 -right-24 w-96 h-96 bg-emerald-400 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-lime-500 rounded-full blur-3xl" />
      </div>

      {/* Dark translucent overlay */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px]" />

      {/* Content */}
      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        {/* Top Tagline Badge */}
        <div className="inline-flex items-center space-x-2 bg-green-800/80 border border-green-600/50 px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium text-green-200 mb-6 shadow-sm">
          <Sparkles className="w-4 h-4 text-yellow-300" />
          <span>Next-Generation Agritech for Indian Agriculture</span>
        </div>

        {/* Heading */}
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white mb-6 leading-tight">
          Welcome to <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-300 via-emerald-200 to-lime-300">AgroGuide</span>
        </h1>

        {/* Subtitle */}
        <p className="text-xl sm:text-2xl md:text-3xl font-medium text-green-100 mb-4 max-w-3xl mx-auto">
          AI-powered agricultural companion for Indian farmers
        </p>

        <p className="text-sm sm:text-base text-green-200/90 max-w-2xl mx-auto mb-10 leading-relaxed">
          Access real-time mandi prices, hyperlocal weather forecasts, instant vision-based crop disease diagnosis, and 24/7 bilingual advisory tailored to your soil and crops.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-5">
          <Link
            to="/ask-ai"
            className="w-full sm:w-auto inline-flex items-center justify-center space-x-2.5 px-8 py-3.5 rounded-lg bg-green-600 hover:bg-green-500 text-white font-semibold text-base shadow-lg hover:shadow-green-900/50 transition-all transform hover:-translate-y-0.5"
          >
            <Bot className="w-5 h-5 text-green-100" />
            <span>Ask AgroGuide</span>
          </Link>

          <Link
            to="/dashboard"
            className="w-full sm:w-auto inline-flex items-center justify-center space-x-2.5 px-8 py-3.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold text-base border border-green-400/30 backdrop-blur-sm shadow-md transition-all transform hover:-translate-y-0.5"
          >
            <BarChart3 className="w-5 h-5 text-green-300" />
            <span>Explore Dashboard</span>
          </Link>
        </div>

        {/* Highlights Strip */}
        <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-4 pt-10 border-t border-green-800/60 text-left">
          <div className="flex items-center space-x-3 text-xs sm:text-sm text-green-100">
            <div className="p-2 rounded-lg bg-green-800/80 text-green-300">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <p className="font-semibold text-white">Smart AI Advisory</p>
              <p className="text-green-300/80 text-xs">Bilingual &amp; Vision AI</p>
            </div>
          </div>

          <div className="flex items-center space-x-3 text-xs sm:text-sm text-green-100">
            <div className="p-2 rounded-lg bg-green-800/80 text-green-300">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <p className="font-semibold text-white">Crop Diagnostics</p>
              <p className="text-green-300/80 text-xs">Vision Disease Scan</p>
            </div>
          </div>

          <div className="flex items-center space-x-3 text-xs sm:text-sm text-green-100">
            <div className="p-2 rounded-lg bg-green-800/80 text-green-300">
              <CloudSun className="w-4 h-4" />
            </div>
            <div>
              <p className="font-semibold text-white">Hyperlocal Weather</p>
              <p className="text-green-300/80 text-xs">District 3-Day Forecast</p>
            </div>
          </div>

          <div className="flex items-center space-x-3 text-xs sm:text-sm text-green-100">
            <div className="p-2 rounded-lg bg-green-800/80 text-green-300">
              <BarChart3 className="w-4 h-4" />
            </div>
            <div>
              <p className="font-semibold text-white">Live Mandi Prices</p>
              <p className="text-green-300/80 text-xs">Data.gov.in & APMC</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
