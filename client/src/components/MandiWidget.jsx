import React, { useState, useEffect } from 'react';
import { TrendingUp, RefreshCw, AlertCircle, ShoppingBag, ArrowUpRight } from 'lucide-react';
import { getMandiPrices } from '../lib/api';
import Skeleton from './Skeleton';

const FALLBACK_COMMODITIES = [
  { commodity: 'Wheat (गेहूं)', modal_price: 2275, min_price: 2150, max_price: 2390, market: 'Khanna', state: 'Punjab' },
  { commodity: 'Paddy / Rice (धान)', modal_price: 2183, min_price: 2050, max_price: 2250, market: 'Karnal', state: 'Haryana' },
  { commodity: 'Mustard (सरसों)', modal_price: 5450, min_price: 5200, max_price: 5650, market: 'Alwar', state: 'Rajasthan' },
  { commodity: 'Soybean (सोयाबीन)', modal_price: 4892, min_price: 4600, max_price: 5100, market: 'Indore', state: 'Madhya Pradesh' },
  { commodity: 'Cotton (कपास)', modal_price: 7120, min_price: 6800, max_price: 7450, market: 'Rajkot', state: 'Gujarat' },
  { commodity: 'Tomato (टमाटर)', modal_price: 1850, min_price: 1400, max_price: 2200, market: 'Nashik', state: 'Maharashtra' },
];

export default function MandiWidget() {
  const [commodities, setCommodities] = useState([]);
  const [isMock, setIsMock] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchPrices = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await getMandiPrices();
      const raw = response?.data?.data || response?.data || {};

      const mockFlag = Boolean(
        raw.isMock ||
        raw.mock ||
        raw.is_mock ||
        response?.data?.isMock
      );

      let items = [];
      if (Array.isArray(raw.prices) && raw.prices.length > 0) {
        items = raw.prices;
      } else if (Array.isArray(raw.mockPrices) && raw.mockPrices.length > 0) {
        items = raw.mockPrices;
      } else if (Array.isArray(raw.data) && raw.data.length > 0) {
        items = raw.data;
      } else if (Array.isArray(raw.records) && raw.records.length > 0) {
        items = raw.records;
      } else if (Array.isArray(raw) && raw.length > 0) {
        items = raw;
      }

      if (!items || items.length === 0) {
        items = FALLBACK_COMMODITIES;
        setIsMock(true);
      } else {
        setIsMock(mockFlag);
      }

      setCommodities(items.slice(0, 6));
    } catch (err) {
      console.error('Mandi prices fetch error:', err);
      // Fallback gracefully so farmers still get indicative sample data
      setCommodities(FALLBACK_COMMODITIES);
      setIsMock(true);
      setError(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPrices();
  }, []);

  return (
    <div className="bg-white rounded-xl shadow-md border border-gray-100 p-6 flex flex-col justify-between h-full">
      {/* Header */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-amber-50 text-amber-700 rounded-lg">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-lg font-bold text-gray-900">Today's Market Prices</h3>
                {isMock && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                    Sample Data
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500">
                APMC mandi modal prices across Indian agricultural hubs
              </p>
            </div>
          </div>

          <button
            onClick={fetchPrices}
            disabled={isLoading}
            className="p-1.5 text-gray-400 hover:text-gray-600 rounded-md hover:bg-gray-100 transition-colors"
            title="Refresh prices"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-amber-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-2">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="p-3 bg-gray-50 rounded-lg border border-gray-100 space-y-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-6 w-20" />
              <Skeleton className="h-3 w-32" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="p-6 bg-red-50/70 border border-red-200 rounded-xl text-center my-auto">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
          <p className="text-sm font-medium text-red-800 mb-3">{error}</p>
          <button
            onClick={fetchPrices}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-amber-700 text-white text-xs font-semibold rounded-md hover:bg-amber-800 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Try Again</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-2">
          {commodities.map((item, index) => {
            const name = item.commodity || item.commodity_name || item.name || 'Commodity';
            const modalPrice = item.modal_price ?? item.modalPrice ?? item.price ?? 0;
            const minPrice = item.min_price ?? item.minPrice ?? (typeof modalPrice === 'number' ? Math.round(modalPrice * 0.92) : 0);
            const maxPrice = item.max_price ?? item.maxPrice ?? (typeof modalPrice === 'number' ? Math.round(modalPrice * 1.08) : 0);
            const location = item.market ? `${item.market}${item.state ? `, ${item.state}` : ''}` : (item.state || 'Agri APMC');

            return (
              <div
                key={index}
                className="p-3.5 rounded-xl border border-gray-100 bg-gradient-to-br from-amber-50/30 via-white to-gray-50/50 hover:border-amber-300 hover:shadow-sm transition-all"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-1.5">
                    <ShoppingBag className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                    <h4 className="text-sm font-bold text-gray-800 truncate" title={name}>
                      {name}
                    </h4>
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 ml-1" />
                </div>

                <div className="mt-2 flex items-baseline justify-between">
                  <div>
                    <span className="text-xs text-gray-500">Modal Rate: </span>
                    <span className="text-base font-extrabold text-green-700">
                      ₹{Number(modalPrice).toLocaleString('en-IN')}
                    </span>
                    <span className="text-[11px] text-gray-500"> / qtl</span>
                  </div>
                </div>

                <div className="mt-1 flex items-center justify-between text-[11px] text-gray-500">
                  <span>Range: ₹{Number(minPrice).toLocaleString('en-IN')} - ₹{Number(maxPrice).toLocaleString('en-IN')}</span>
                  <span className="text-gray-400 truncate max-w-[100px]" title={location}>{location}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Footer */}
      <div className="mt-4 pt-3 border-t border-gray-100 text-[11px] text-gray-400 flex items-center justify-between">
        <span>Source: Data.gov.in & CEDA Agmarknet</span>
        <span>Standard Unit: ₹/Quintal</span>
      </div>
    </div>
  );
}
