import React from 'react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

const COLORS = ['#16a34a', '#b45309'];

export default function FertilityChart({ data }) {
  // Normalize incoming data format
  let chartData = [];

  if (Array.isArray(data) && data.length > 0) {
    chartData = data.map((item) => ({
      name: item.name || item.label || 'Land',
      value: Number(item.value ?? item.percentage ?? item.area ?? 0),
    }));
  } else if (data && typeof data === 'object') {
    const fertile = Number(data.fertile ?? data.fertileLand ?? data.fertile_land ?? 68);
    const nonFertile = Number(data.nonFertile ?? data.unfertileLand ?? data.non_fertile_land ?? 32);
    chartData = [
      { name: 'Fertile Land', value: fertile },
      { name: 'Non-Fertile Land', value: nonFertile },
    ];
  } else {
    chartData = [
      { name: 'Fertile Land', value: 68 },
      { name: 'Non-Fertile Land', value: 32 },
    ];
  }

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const item = payload[0];
      return (
        <div className="bg-white p-3 rounded-lg shadow-md border border-gray-100 text-xs">
          <p className="font-semibold text-gray-800">{item.name}</p>
          <p className="text-gray-600 mt-0.5">
            Area / Share:{' '}
            <span className="font-bold text-green-700">{item.value}%</span>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="45%"
            labelLine={false}
            outerRadius={80}
            dataKey="value"
            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
          >
            {chartData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={COLORS[index % COLORS.length]}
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
  );
}
