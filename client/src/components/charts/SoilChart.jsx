import React from 'react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

const EARTH_COLORS = [
  '#8B4513', // SaddleBrown
  '#CD853F', // Peru
  '#D2691E', // Chocolate
  '#A0522D', // Sienna
  '#B8860B', // DarkGoldenrod
  '#664a35', // Deep Earth Brown
];

const DEFAULT_SOIL = [
  { name: 'Alluvial Soil', value: 42, description: 'High fertility; rich in potash, ideal for wheat and rice' },
  { name: 'Black Soil (Regur)', value: 28, description: 'Clayey and moisture-retentive; prime for cotton and pulses' },
  { name: 'Red & Yellow Soil', value: 18, description: 'Porous structure; well suited for groundnut and millets' },
  { name: 'Laterite Soil', value: 12, description: 'Rich in iron and aluminum; supports plantation crops' },
];

export default function SoilChart({ data }) {
  if (Array.isArray(data) && data.length === 0) {
    return (
      <div className="w-full h-72 flex items-center justify-center bg-gray-50 rounded-xl border border-dashed border-gray-200 text-xs text-gray-500">
        No soil composition data recorded for this state.
      </div>
    );
  }

  let chartData = DEFAULT_SOIL;

  if (Array.isArray(data) && data.length > 0) {
    chartData = data.map((item, idx) => ({
      name: item.soil || item.name || item.type || item.soilType || `Soil ${idx + 1}`,
      value: Number(item.value ?? item.percentage ?? item.share ?? 1),
      description: item.description || '',
      color: EARTH_COLORS[idx % EARTH_COLORS.length],
    }));
  } else {
    chartData = DEFAULT_SOIL.map((item, idx) => ({
      ...item,
      color: EARTH_COLORS[idx % EARTH_COLORS.length],
    }));
  }

  const totalValue = chartData.reduce((sum, item) => sum + (item.value || 0), 0) || 1;

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const item = payload[0].payload;
      const pct = Math.round((item.value / totalValue) * 100);
      return (
        <div className="bg-white p-3 rounded-lg shadow-md border border-gray-100 max-w-xs text-xs">
          <p className="font-bold text-gray-800">{item.name}</p>
          <p className="text-gray-700 mt-0.5">
            Share: <span className="font-bold text-amber-800">{pct}%</span>
          </p>
          {item.description && (
            <p className="text-gray-500 mt-1 italic border-t border-gray-100 pt-1">
              {item.description}
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full space-y-3">
      <div className="w-full h-64">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="45%"
              innerRadius={52}
              outerRadius={82}
              paddingAngle={3}
            >
              {chartData.map((entry, index) => (
                <Cell
                  key={`soil-cell-${index}`}
                  fill={entry.color || EARTH_COLORS[index % EARTH_COLORS.length]}
                  stroke="#ffffff"
                  strokeWidth={2}
                />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend
              verticalAlign="bottom"
              height={36}
              iconType="circle"
              formatter={(value) => (
                <span className="text-xs font-medium text-gray-700">{value}</span>
              )}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Soil descriptions below the chart */}
      {chartData.some((item) => item.description) && (
        <div className="border-t border-gray-100 pt-3 space-y-1.5">
          {chartData.map((item, idx) => (
            <div key={idx} className="flex items-start space-x-2 text-xs text-gray-600">
              <span
                className="w-2.5 h-2.5 rounded-full flex-shrink-0 mt-1"
                style={{ backgroundColor: item.color || EARTH_COLORS[idx % EARTH_COLORS.length] }}
              />
              <div>
                <span className="font-semibold text-gray-800">{item.name}:</span>{' '}
                <span>{item.description || 'Regional agricultural soil profile.'}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
