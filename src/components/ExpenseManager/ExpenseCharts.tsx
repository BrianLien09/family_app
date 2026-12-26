'use client';

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, LineChart, Line, XAxis, YAxis } from 'recharts';
import { DURATION } from '@/lib/motion';

// recharts 預設動畫約 1.5 秒，比全站節奏慢很多；對齊 DURATION.slow，切月份時數字與圖表同步落定
const CHART_ANIMATION_MS = DURATION.slow * 1000;

export interface PieDatum {
  name: string;
  value: number;
  color: string;
}

export interface TrendDatum {
  date: string;
  income: number;
  expense: number;
}

// 座標軸只有約 40px 寬，五位數以上改用「萬」，數字才不會被切掉
function formatAxis(value: number) {
  return value >= 10000 ? `${Number((value / 10000).toFixed(1))}萬` : `$${value}`;
}

// 由 ExpenseSummary 動態載入，別在其他地方直接 import，否則 recharts 會回到初始載入
export function ExpensePieChart({ data }: { data: PieDatum[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={80}
          paddingAngle={5}
          dataKey="value"
          animationDuration={CHART_ANIMATION_MS}
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip 
          formatter={(value: number | string | readonly (number | string)[] | undefined) => `$${Number(value).toLocaleString()}`}
          contentStyle={{ backgroundColor: '#ffffff', border: '2px dashed #b87e6b', borderRadius: '12px', boxShadow: '0 8px 24px rgba(61, 58, 54, 0.12)' }}
          itemStyle={{ color: '#3d3a36', fontWeight: 'bold' }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function ExpenseTrendChart({ data }: { data: TrendDatum[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
        <XAxis dataKey="date" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
        <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} tickFormatter={formatAxis} />
        <Tooltip 
          contentStyle={{ backgroundColor: '#ffffff', border: '2px dashed #b87e6b', borderRadius: '12px', boxShadow: '0 8px 24px rgba(61, 58, 54, 0.12)' }}
          labelStyle={{ color: '#3d3a36', fontWeight: 'bold', marginBottom: '4px' }}
          itemStyle={{ color: '#3d3a36' }}
        />
        <Line type="monotone" dataKey="expense" name="支出" stroke="#b87e6b" strokeWidth={2} dot={{ r: 3, fill: '#b87e6b' }} animationDuration={CHART_ANIMATION_MS} />
        <Line type="monotone" dataKey="income" name="收入" stroke="#5f7186" strokeWidth={2} dot={{ r: 3, fill: '#5f7186' }} animationDuration={CHART_ANIMATION_MS} />
      </LineChart>
    </ResponsiveContainer>
  );
}
