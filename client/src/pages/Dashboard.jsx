import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  MapPin,
  AlertCircle,
  BarChart3,
  PieChart as PieIcon,
  TrendingUp,
  Layers,
  X,
  Sparkles,
  FileSpreadsheet,
  ChevronDown,
} from 'lucide-react';
import { getStates, getStateData, getStateCropStats } from '../lib/api';
import FertilityChart from '../components/charts/FertilityChart';
import ProductionChart from '../components/charts/ProductionChart';
import SoilChart from '../components/charts/SoilChart';
import ProfitabilityChart from '../components/charts/ProfitabilityChart';
import StateFertileMap from '../components/StateFertileMap';
import Skeleton from '../components/Skeleton';

const ALL_INDIAN_STATES = [
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

const POPULAR_STATES = ['Punjab', 'Maharashtra', 'Uttar Pradesh', 'Gujarat', 'Haryana', 'Madhya Pradesh'];

const METRIC_FILTERS = [
  { label: 'All Metrics', value: 'All' },
  { label: 'Production', value: 'Production' },
  { label: 'Area', value: 'Area' },
  { label: 'Productivity', value: 'Productivity' },
];

export default function Dashboard() {
  const [statesList, setStatesList] = useState(ALL_INDIAN_STATES);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedState, setSelectedState] = useState('');
  const [filteredStates, setFilteredStates] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [stateData, setStateData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  // Official Govt Crop Statistics (crop_stats) state
  const [metricFilter, setMetricFilter] = useState('All');
  const [cropStats, setCropStats] = useState([]);
  const [isStatsLoading, setIsStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState(null);

  const dropdownRef = useRef(null);

  // Fetch states list from API on mount
  useEffect(() => {
    const fetchStates = async () => {
      try {
        const response = await getStates();
        const raw = response?.data?.states || response?.data?.data || response?.data;
        if (Array.isArray(raw) && raw.length > 0) {
          const list = raw
            .map((s) => (typeof s === 'string' ? s : s.name || s.state))
            .filter(Boolean);
          setStatesList(list);
        }
      } catch (err) {
        console.warn('Using local Indian states list fallback:', err);
      }
    };
    fetchStates();
  }, []);

  // Filter autocomplete dropdown options when searchQuery changes
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredStates([]);
      return;
    }
    const q = searchQuery.toLowerCase();
    const matches = statesList.filter((s) => s.toLowerCase().includes(q));
    setFilteredStates(matches.slice(0, 8));
  }, [searchQuery, statesList]);

  // Handle clicking outside autocomplete dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch Official Govt Crop Statistics whenever selectedState or metricFilter changes
  useEffect(() => {
    if (!selectedState) return;
    let cancelled = false;

    const fetchCropStats = async () => {
      setIsStatsLoading(true);
      setStatsError(null);
      try {
        const response = await getStateCropStats(selectedState, metricFilter);
        if (!cancelled) {
          setCropStats(response?.data?.records || []);
        }
      } catch (err) {
        if (!cancelled) {
          setStatsError(
            err.response?.data?.error || 'Could not load official crop statistics for this state.'
          );
          setCropStats([]);
        }
      } finally {
        if (!cancelled) {
          setIsStatsLoading(false);
        }
      }
    };

    fetchCropStats();
    return () => {
      cancelled = true;
    };
  }, [selectedState, metricFilter]);

  // Fetch state agricultural data
  const handleFetchStateData = async (stateName) => {
    const target = stateName.trim();
    if (!target) return;

    setShowDropdown(false);
    setSearchQuery(target);
    setSelectedState(target);
    setIsLoading(true);
    setHasSearched(true);
    setErrorMessage(null);

    try {
      const response = await getStateData(target);
      const data = response?.data?.data || response?.data || {};

      if (!data || (Object.keys(data).length === 0 && !Array.isArray(data))) {
        throw new Error(`No agricultural metrics recorded for ${target}.`);
      }

      setStateData(data);
      if (data.state) {
        setSelectedState(data.state);
        setSearchQuery(data.state);
      }
    } catch (err) {
      console.error('State data fetch error:', err);
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        `State "${target}" not found or data is unavailable. Please choose another state.`;
      setErrorMessage(msg);
      setStateData(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      handleFetchStateData(searchQuery.trim());
    }
  };

  const handleSelectSuggestion = (stateName) => {
    setSearchQuery(stateName);
    setShowDropdown(false);
    handleFetchStateData(stateName);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header & Search Bar */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sm:p-8">
          <div className="max-w-3xl mx-auto text-center mb-6">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              State Agricultural Intelligence Dashboard
            </h1>
            <p className="text-sm text-gray-500 mt-2">
              Explore state-wise land fertility, soil distribution, major crop yields, and multi-year profitability trends
            </p>
          </div>

          {/* Autocomplete Search Input */}
          <div className="max-w-2xl mx-auto relative" ref={dropdownRef}>
            <form onSubmit={handleSearchSubmit} className="flex gap-2">
              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <MapPin className="w-5 h-5 text-green-600" />
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowDropdown(true);
                  }}
                  onFocus={() => {
                    if (searchQuery.trim()) setShowDropdown(true);
                  }}
                  placeholder="Search Indian state (e.g. Punjab, Maharashtra, Uttar Pradesh)..."
                  className="w-full pl-10 pr-10 py-3 text-sm sm:text-base border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-transparent bg-gray-50/50 shadow-inner"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setShowDropdown(false);
                    }}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading || !searchQuery.trim()}
                className="px-6 py-3 bg-green-700 hover:bg-green-800 disabled:bg-gray-300 text-white font-semibold text-sm rounded-xl transition-all shadow-md flex items-center space-x-2"
              >
                <Search className="w-4 h-4" />
                <span>Search</span>
              </button>
            </form>

            {/* Autocomplete Dropdown */}
            {showDropdown && filteredStates.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-gray-200 rounded-xl shadow-xl z-50 overflow-hidden max-h-60 overflow-y-auto">
                {filteredStates.map((stateName) => (
                  <button
                    key={stateName}
                    type="button"
                    onClick={() => handleSelectSuggestion(stateName)}
                    className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-green-50 hover:text-green-800 flex items-center justify-between transition-colors border-b border-gray-100 last:border-b-0"
                  >
                    <span className="font-medium">{stateName}</span>
                    <span className="text-[11px] text-gray-400">View Data →</span>
                  </button>
                ))}
              </div>
            )}

            {/* Popular State Chips */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-gray-500">
              <span className="font-semibold text-gray-600 flex items-center space-x-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Popular:</span>
              </span>
              {POPULAR_STATES.map((state) => (
                <button
                  key={state}
                  type="button"
                  onClick={() => handleSelectSuggestion(state)}
                  className={`px-3 py-1 rounded-full border transition-all text-xs ${
                    selectedState === state
                      ? 'bg-green-100 text-green-800 border-green-300 font-semibold'
                      : 'bg-white hover:bg-gray-100 border-gray-200 text-gray-700'
                  }`}
                >
                  {state}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Dynamic Display Area */}
        {isLoading ? (
          /* Skeletons for 4 chart areas in 2x2 grid */
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[
              'Fertility Distribution',
              'Crop Production Volumes',
              'Soil Composition Profile',
              '5-Year Crop Profitability',
            ].map((title, i) => (
              <div
                key={i}
                className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <Skeleton className="h-5 w-48" />
                  <Skeleton className="h-4 w-16" />
                </div>
                <Skeleton className="h-72 w-full rounded-xl" />
              </div>
            ))}
          </div>
        ) : errorMessage ? (
          /* Error State */
          <div className="bg-red-50 border border-red-200 rounded-2xl p-8 text-center max-w-xl mx-auto shadow-sm">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-red-900 mb-1">State Data Unavailable</h3>
            <p className="text-sm text-red-700 mb-5">{errorMessage}</p>
            <div className="flex items-center justify-center space-x-3">
              <button
                onClick={() => handleFetchStateData(selectedState || 'Punjab')}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg transition-colors"
              >
                Retry Search
              </button>
              <button
                onClick={() => {
                  setErrorMessage(null);
                  setSearchQuery('');
                  setHasSearched(false);
                }}
                className="px-4 py-2 bg-white border border-gray-300 text-gray-700 text-xs font-semibold rounded-lg hover:bg-gray-50 transition-colors"
              >
                Clear Search
              </button>
            </div>
          </div>
        ) : !hasSearched && !stateData ? (
          /* Empty State Before Search */
          <div className="bg-white rounded-2xl border-2 border-dashed border-gray-300 p-12 text-center max-w-2xl mx-auto shadow-sm">
            <div className="w-16 h-16 bg-green-50 text-green-700 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <BarChart3 className="w-8 h-8" />
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-gray-800 mb-2">
              Search for an Indian state to view agricultural data
            </h3>
            <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
              Enter any Indian state in the search bar above or choose a quick suggestion to visualize soil types, fertile acreage, production outputs, and economics.
            </p>
            <button
              onClick={() => handleSelectSuggestion('Punjab')}
              className="inline-flex items-center space-x-2 px-5 py-2.5 bg-green-700 hover:bg-green-800 text-white text-sm font-semibold rounded-xl shadow-md transition-all"
            >
              <MapPin className="w-4 h-4" />
              <span>Explore Punjab State (Sample)</span>
            </button>
          </div>
        ) : (
          /* Responsive 2x2 Grid of 4 Charts + Official Govt Crop Statistics Table */
          <div className="space-y-6">
            {/* Top Currently Viewing Bar with Direct State Selector Dropdown */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white px-6 py-3.5 rounded-xl border border-gray-200 shadow-sm">
              <div className="flex flex-wrap items-center gap-2">
                <MapPin className="w-5 h-5 text-green-700 flex-shrink-0" />
                <span className="text-sm text-gray-500">Currently Viewing:</span>
                <span className="text-lg font-bold text-gray-900">{selectedState}</span>
              </div>

              <div className="flex items-center gap-3">
                <div className="relative">
                  <select
                    aria-label="Switch Indian State"
                    value={selectedState}
                    onChange={(e) => handleFetchStateData(e.target.value)}
                    className="appearance-none bg-gray-50 hover:bg-gray-100 border border-gray-300 text-gray-800 text-xs sm:text-sm font-medium rounded-lg pl-3 pr-8 py-1.5 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-transparent cursor-pointer"
                  >
                    {!statesList.includes(selectedState) && selectedState && (
                      <option value={selectedState}>{selectedState}</option>
                    )}
                    {statesList.map((stateName) => (
                      <option key={stateName} value={stateName}>
                        {stateName}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-gray-500 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
                </div>

                <span className="hidden md:inline-block text-xs text-green-800 bg-green-100/70 border border-green-200 px-3 py-1 rounded-full font-medium">
                  Live State Agronomics
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* 1. Fertility Chart (Top-Left) */}
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 flex flex-col justify-between">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    <div className="p-2 bg-green-50 text-green-700 rounded-lg">
                      <PieIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-gray-900">
                        Fertile vs Non-Fertile Land
                      </h3>
                      <p className="text-xs text-gray-500">
                        Proportional arable land area breakdown
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] text-gray-400 font-medium">Acreage %</span>
                </div>
                <FertilityChart data={stateData?.fertility || stateData?.landFertility} />
              </div>

              {/* 2. Production Chart (Top-Right) */}
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 flex flex-col justify-between">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    <div className="p-2 bg-emerald-50 text-emerald-700 rounded-lg">
                      <BarChart3 className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-gray-900">
                        Major Crop Production
                      </h3>
                      <p className="text-xs text-gray-500">
                        Annual harvest tonnage across dominant crops
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] text-gray-400 font-medium">Metric Tonnes</span>
                </div>
                <ProductionChart data={stateData?.production || stateData?.cropProduction} />
              </div>

              {/* 3. Soil Chart (Bottom-Left) */}
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 flex flex-col justify-between">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    <div className="p-2 bg-amber-50 text-amber-700 rounded-lg">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-gray-900">
                        Soil Composition Types
                      </h3>
                      <p className="text-xs text-gray-500">
                        Dominant pedological profiles & agricultural properties
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] text-gray-400 font-medium">Composition %</span>
                </div>
                <SoilChart data={stateData?.soil || stateData?.soilComposition} />
              </div>

              {/* 4. Profitability Chart (Bottom-Right) */}
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 flex flex-col justify-between">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    <div className="p-2 bg-blue-50 text-blue-700 rounded-lg">
                      <TrendingUp className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-gray-900">
                        5-Year Profitability Trajectory
                      </h3>
                      <p className="text-xs text-gray-500">
                        Net farmer earnings per hectare over time (INR)
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] text-gray-400 font-medium">INR / Hectare</span>
                </div>
                <ProfitabilityChart data={stateData?.profitability || stateData?.cropProfitability} />
              </div>
            </div>

            {/* State Fertile Land Interactive Map Card */}
            <StateFertileMap
              stateName={selectedState}
              fertility={stateData?.fertility || stateData?.landFertility}
              soil={stateData?.soil || stateData?.soilComposition}
            />

            {/* Official Govt Crop Statistics (crop_stats) Card */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
                <div className="flex items-center space-x-2.5">
                  <div className="p-2 bg-green-50 text-green-700 rounded-lg">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-gray-900">
                      Official Govt Crop Statistics
                    </h3>
                    <p className="text-xs text-gray-500">
                      State-wise crop records from Ministry / DA&amp;FW datasets for {selectedState}
                    </p>
                  </div>
                </div>

                {/* Metric Filter Pills */}
                <div className="flex flex-wrap items-center gap-1.5 bg-gray-100 p-1 rounded-xl">
                  {METRIC_FILTERS.map((filter) => (
                    <button
                      key={filter.value}
                      type="button"
                      onClick={() => setMetricFilter(filter.value)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        metricFilter === filter.value
                          ? 'bg-green-700 text-white shadow-sm'
                          : 'text-gray-600 hover:text-gray-900 hover:bg-white/70'
                      }`}
                    >
                      {filter.label}
                    </button>
                  ))}
                </div>
              </div>

              {isStatsLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-9 w-full rounded-lg" />
                  <Skeleton className="h-9 w-full rounded-lg" />
                  <Skeleton className="h-9 w-full rounded-lg" />
                  <Skeleton className="h-9 w-full rounded-lg" />
                </div>
              ) : statsError ? (
                <div className="p-6 bg-red-50 border border-red-200 rounded-xl text-center text-xs text-red-700">
                  {statsError}
                </div>
              ) : cropStats.length === 0 ? (
                <div className="p-8 bg-gray-50 border border-dashed border-gray-200 rounded-xl text-center">
                  <p className="text-sm font-medium text-gray-700">
                    No official government crop statistics available for {selectedState}
                    {metricFilter !== 'All' ? ` (${metricFilter})` : ''}.
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Try selecting another metric filter or switching to a major agricultural state.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto border border-gray-200 rounded-xl">
                  <table className="min-w-full divide-y divide-gray-200 text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Crop
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Metric
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Value
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Unit
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Year
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Source
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-100">
                      {cropStats.map((row) => (
                        <tr key={row.id} className="hover:bg-green-50/40 transition-colors">
                          <td className="px-4 py-2.5 font-medium text-gray-900 whitespace-nowrap">
                            {row.crop}
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                                row.metric === 'Production'
                                  ? 'bg-green-100 text-green-800'
                                  : row.metric === 'Area'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-blue-100 text-blue-800'
                              }`}
                            >
                              {row.metric === 'Yield' ? 'Productivity (Yield)' : row.metric}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-right font-semibold text-gray-900 whitespace-nowrap tabular-nums">
                            {row.value !== null && row.value !== undefined
                              ? Number(row.value).toLocaleString('en-IN')
                              : '—'}
                          </td>
                          <td className="px-4 py-2.5 text-gray-600 whitespace-nowrap">
                            {row.unit || '—'}
                          </td>
                          <td className="px-4 py-2.5 text-gray-600 whitespace-nowrap">
                            {row.year}
                          </td>
                          <td className="px-4 py-2.5 text-gray-500 whitespace-nowrap">
                            {row.source || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
