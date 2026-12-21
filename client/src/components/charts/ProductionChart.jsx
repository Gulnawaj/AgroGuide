import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from 'recharts';

const GREEN_SHADES = [
  '#15803d', // green-700
  '#16a34a', // green-600
  '#22c55e', // green-500
  '#4ade80', // green-400
  '#86efac', // green-300
  '#14532d', // green-900
];

const DEFAULT_PRODUCTION = [
  { crop: 'Wheat', production: 1420 },
  { crop: 'Rice', production: 1650 },
  { crop: 'Cotton', production: 920 },
  { crop: 'Sugarcane', production: 2200 },
  { crop: 'Mustard', production: 680 },
];

function formatYAxisTick(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return val;
  if (num >= 1_000_000) {
    return `${Number((num / 1_000_000).toFixed(1))}M`;
  }
  if (num >= 1_000) {
    return `${Number((num / 1_000).toFixed(1))}k`;
  }
  return num;
}

export default function ProductionChart({ data }) {
  if (Array.isArray(data) && data.length === 0) {
    return (
      <div className="w-full h-72 flex items-center justify-center bg-gray-50 rounded-xl border border-dashed border-gray-200 text-xs text-gray-500">
        No crop production data recorded for this state.
      </div>
    );
  }

  let chartData = DEFAULT_PRODUCTION;

  if (Array.isArray(data) && data.length > 0) {
    chartData = data.map((item) => ({
      crop: item.crop || item.name || item.commodity || 'Crop',
      production: Number(item.production ?? item.value ?? item.yield ?? 0),
    }));
  }

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 rounded-lg shadow-md border border-gray-100 text-xs">
          <p className="font-semibold text-gray-800">{label}</p>
          <p className="text-gray-600 mt-1">
            Production:{' '}
            <span className="font-bold text-green-700">
              {Number(payload[0].value).toLocaleString('en-IN')}
            </span>{' '}
            Tonnes
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{ top: 20, right: 20, left: 5, bottom: 25 }}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
          <XAxis
            dataKey="crop"
            tick={{ fontSize: 11, fill: '#4b5563' }}
            interval={0}
            angle={-15}
            textAnchor="end"
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#4b5563' }}
            tickFormatter={formatYAxisTick}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            verticalAlign="top"
            height={36}
            formatter={() => (
              <span className="text-xs font-medium text-gray-700">
                Annual Production (Tonnes)
              </span>
            )}
          />
          <Bar
            dataKey="production"
            name="Crop Production"
            fill="#16a34a"
            radius={[6, 6, 0, 0]}
          >
            {chartData.map((_, index) => (
              <Cell
                key={`bar-cell-${index}`}
                fill={GREEN_SHADES[index % GREEN_SHADES.length]}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
