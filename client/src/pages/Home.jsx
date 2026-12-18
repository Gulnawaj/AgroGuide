import React from 'react';
import HeroSection from '../components/HeroSection';
import WeatherWidget from '../components/WeatherWidget';
import MandiWidget from '../components/MandiWidget';
import { ShieldCheck, MessageSquare, LineChart, CloudSun } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Hero Header */}
      <HeroSection />

      {/* Main Widgets Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 w-full">
        <div className="mb-8">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Real-Time Agricultural Intelligence
          </h2>
          <p className="text-sm sm:text-base text-gray-600 mt-1">
            Hyperlocal meteorological tracking and daily commodity market benchmarks
          </p>
        </div>

        {/* Widgets Grid: Weather and Mandi Prices */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          <div className="h-full">
            <WeatherWidget district="Delhi" />
          </div>
          <div className="h-full">
            <MandiWidget />
          </div>
        </div>

        {/* Feature Cards Showcase */}
        <div className="mt-16 pt-12 border-t border-gray-200">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h3 className="text-xl sm:text-2xl font-bold text-gray-900">
              Why Indian Farmers Trust AgroGuide
            </h3>
            <p className="text-sm text-gray-500 mt-2">
              Combining on-device neural processing with cloud intelligence to safeguard harvests
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Link
              to="/cropscan"
              className="p-6 bg-white rounded-xl border border-gray-200 hover:border-green-500 hover:shadow-lg transition-all group"
            >
              <div className="w-12 h-12 bg-green-50 text-green-700 rounded-xl flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-gray-900 mb-2">
                Vision Crop Diagnostics
              </h4>
              <p className="text-sm text-gray-600 leading-relaxed">
                Photograph infected plant leaves or stems. Our AI Computer Vision Engine scans and pinpoints pathologies with organic and chemical treatment remedies.
              </p>
            </Link>

            <Link
              to="/ask-ai"
              className="p-6 bg-white rounded-xl border border-gray-200 hover:border-green-500 hover:shadow-lg transition-all group"
            >
              <div className="w-12 h-12 bg-blue-50 text-blue-700 rounded-xl flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                <MessageSquare className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-gray-900 mb-2">
                Bilingual Agronomic Chat
              </h4>
              <p className="text-sm text-gray-600 leading-relaxed">
                Consult with our bilingual Smart AI Advisory in Hindi or English for seed selection, pesticide dosages, and seasonal planting calendars.
              </p>
            </Link>

            <Link
              to="/dashboard"
              className="p-6 bg-white rounded-xl border border-gray-200 hover:border-green-500 hover:shadow-lg transition-all group"
            >
              <div className="w-12 h-12 bg-amber-50 text-amber-700 rounded-xl flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                <LineChart className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-gray-900 mb-2">
                State Agricultural Hub
              </h4>
              <p className="text-sm text-gray-600 leading-relaxed">
                Analyze state-by-state fertility distributions, 5-year crop profitability curves, soil compositions, and aggregate yield metrics.
              </p>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
