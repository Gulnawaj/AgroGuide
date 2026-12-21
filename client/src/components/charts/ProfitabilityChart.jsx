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

const CROP_COLORS = [
  '#16a34a',
  '#0284c7',
  '#eab308',
  '#ea580c',
  '#7c3aed',
  '#0d9488',
];

export default function ProfitabilityChart({ data }) {
  const chartData = Array.isArray(data) ? data : [];

  if (chartData.length === 0) {
    return (
      <div className="w-full h-72 flex items-center justify-center bg-gray-50 rounded-xl border border-dashed border-gray-200 text-xs text-gray-500">
        No multi-year profitability data recorded for this state.
      </div>
    );
  }

  // Collect all unique crop keys across all year entries
  const keysSet = new Set();
  for (const row of chartData) {
    if (row && typeof row === 'object') {
      Object.keys(row).forEach((k) => {
        if (k !== 'year' && k !== 'name' && k !== 'id') {
          keysSet.add(k);
        }
      });
    }
  }

  const linesToRender = Array.from(keysSet).map((key, idx) => ({
    key,
    color: CROP_COLORS[idx % CROP_COLORS.length],
  }));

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
            tickFormatter={(val) => `₹${val >= 1000 ? `${Number((val / 1000).toFixed(1))}k` : val}`}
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
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
