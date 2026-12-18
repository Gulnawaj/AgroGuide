import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

const DEFAULT_PROFITABILITY = [
  { year: '2020', Wheat: 22500, Rice: 26000, Cotton: 32000, Mustard: 19500 },
  { year: '2021', Wheat: 24800, Rice: 28200, Cotton: 35500, Mustard: 22000 },
  { year: '2022', Wheat: 27500, Rice: 31000, Cotton: 39800, Mustard: 25800 },
  { year: '2023', Wheat: 31000, Rice: 34200, Cotton: 43500, Mustard: 28500 },
  { year: '2024', Wheat: 35000, Rice: 38000, Cotton: 48200, Mustard: 32400 },
];

const CROP_LINES = [
  { key: 'Wheat', color: '#16a34a' },
  { key: 'Rice', color: '#0284c7' },
  { key: 'Cotton', color: '#eab308' },
  { key: 'Mustard', color: '#ea580c' },
];

export default function ProfitabilityChart({ data }) {
  let chartData = DEFAULT_PROFITABILITY;

  if (Array.isArray(data) && data.length > 0) {
    chartData = data;
  }

  // Detect which keys exist besides 'year'
  const availableKeys = chartData.length > 0
    ? Object.keys(chartData[0]).filter((k) => k !== 'year' && k !== 'name' && k !== 'id')
    : [];

  const linesToRender = availableKeys.length > 0
    ? availableKeys.map((key, idx) => ({
        key,
        color: CROP_LINES[idx % CROP_LINES.length]?.color || '#16a34a',
      }))
    : CROP_LINES;

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 rounded-lg shadow-md border border-gray-100 text-xs">
          <p className="font-bold text-gray-800 mb-1.5">Year: {label}</p>
          <div className="space-y-1">
            {payload.map((entry, index) => (
              <div key={index} className="flex items-center justify-between space-x-3">
                <span className="flex items-center space-x-1.5" style={{ color: entry.color }}>
                  <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: entry.color }} />
                  <span className="font-medium text-gray-700">{entry.name}:</span>
                </span>
                <span className="font-bold text-gray-900">
                  ₹{Number(entry.value).toLocaleString('en-IN')} / Ha
                </span>
              </div>
            ))}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={chartData}
          margin={{ top: 20, right: 20, left: 10, bottom: 10 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis
            dataKey="year"
            tick={{ fontSize: 11, fill: '#4b5563' }}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#4b5563' }}
            tickFormatter={(val) => `₹${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            verticalAlign="top"
            height={36}
            formatter={(value) => (
              <span className="text-xs font-medium text-gray-700">{value}</span>
            )}
          />
          {linesToRender.map(({ key, color }) => (
            <Line
              key={key}
              type="monotone"
              dataKey={key}
              stroke={color}
              strokeWidth={2.5}
              dot={{ r: 4, strokeWidth: 1.5, fill: '#ffffff', stroke: color }}
              activeDot={{ r: 6 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
