import { useMemo } from 'react';
import { ExpenseItem, FamilyMember, MEMBER_COLORS } from '@/types';
import dynamic from 'next/dynamic';
import clsx from 'clsx';
import AnimatedNumber from '@/components/ui/AnimatedNumber';
import FadeSwap from '@/components/ui/FadeSwap';
import MobileFold from '@/components/ui/MobileFold';
import type { PieDatum, TrendDatum } from './ExpenseCharts';

// 圖表套件比帳本頁其他程式碼加起來還大，改成內容顯示後才載入；卡片高度固定，補上時版面不會跳動
const ChartUnavailable = () => (
  <div className="absolute inset-0 flex items-center justify-center text-[#3d3a36] text-sm">
    圖表載入失敗，請重新整理頁面
  </div>
);
const ExpensePieChart = dynamic<{ data: PieDatum[] }>(
  // 離線時載不到只影響圖表，不能讓整個帳本頁跟著壞掉
  () => import('./ExpenseCharts').then(charts => charts.ExpensePieChart, () => ChartUnavailable),
  { ssr: false },
);
const ExpenseTrendChart = dynamic<{ data: TrendDatum[] }>(
  () => import('./ExpenseCharts').then(charts => charts.ExpenseTrendChart, () => ChartUnavailable),
  { ssr: false },
);

const formatMoney = (value: number) => `$${Math.round(value).toLocaleString()}`;

interface ExpenseSummaryProps {
  expenses: ExpenseItem[];
  selectedMember: FamilyMember | '全體';
}

export default function ExpenseSummary({ expenses, selectedMember }: ExpenseSummaryProps) {
  // 1. 計算總覽數字
  const { totalIncome, totalExpense, balance } = useMemo(() => {
    let income = 0;
    let expense = 0;
    expenses.forEach(item => {
      if (item.type === 'income') income += item.amount;
      else expense += item.amount;
    });
    return {
      totalIncome: income,
      totalExpense: expense,
      balance: income - expense
    };
  }, [expenses]);

  // 2. 圓餅圖資料
  const pieData = useMemo(() => {
    const expenseOnly = expenses.filter(e => e.type === 'expense');
    
    if (selectedMember === '全體') {
      // 全體視角：看「誰花最多」
      const memberMap: Record<string, number> = {};
      expenseOnly.forEach(e => {
        memberMap[e.member] = (memberMap[e.member] || 0) + e.amount;
      });
      return Object.entries(memberMap)
        .map(([name, value]) => ({ name, value, color: MEMBER_COLORS[name as FamilyMember] }))
        .sort((a, b) => b.value - a.value);
    } else {
      // 個人視角：看「花在哪裡」
      const catMap: Record<string, number> = {};
      expenseOnly.forEach(e => {
        catMap[e.category] = (catMap[e.category] || 0) + e.amount;
      });
      // 給分類隨機產生一些好看的顏色
      const COLORS = ['#b87e6b', '#5f7186', '#c9a15b', '#6f9a8f', '#9a859b', '#8a9276', '#c98a8a', '#8aa3c0', '#b49a70', '#7aa9a1'];
      return Object.entries(catMap)
        .map(([name, value], index) => ({ name, value, color: COLORS[index % COLORS.length] }))
        .sort((a, b) => b.value - a.value);
    }
  }, [expenses, selectedMember]);

  // 3. 折線圖資料（每日收支趨勢）
  const lineData = useMemo(() => {
    const dateMap: Record<string, { date: string, income: number, expense: number }> = {};
    
    // 先找出範圍內的所有日期並排序
    const dates = Array.from(new Set(expenses.map(e => e.date))).sort();
    
    dates.forEach(d => {
      dateMap[d] = { date: d.substring(5), income: 0, expense: 0 }; // 顯示 MM-DD
    });

    expenses.forEach(e => {
      if (e.type === 'income') {
        dateMap[e.date].income += e.amount;
      } else {
        dateMap[e.date].expense += e.amount;
      }
    });

    return Object.values(dateMap);
  }, [expenses]);

  return (
    <div className="space-y-3 mb-5 md:space-y-6 md:mb-8">
      {/* 數字卡片：手機以結餘為主角獨佔一行，收入與支出並排在下方 */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="glass-card p-3 sm:p-6 flex flex-col justify-center items-center text-center">
          <span className="text-xs sm:text-sm text-[#3d3a36] mb-1">總收入</span>
          <AnimatedNumber value={totalIncome} format={formatMoney} className="text-lg sm:text-2xl font-bold text-[#5f7186] break-all tabular-nums" />
        </div>
        <div className="glass-card p-3 sm:p-6 flex flex-col justify-center items-center text-center">
          <span className="text-xs sm:text-sm text-[#3d3a36] mb-1">總支出</span>
          <AnimatedNumber value={totalExpense} format={formatMoney} className="text-lg sm:text-2xl font-bold text-[#b87e6b] break-all tabular-nums" />
        </div>
        <div className="glass-card order-first col-span-2 p-4 sm:order-none sm:col-span-1 sm:p-6 flex flex-col justify-center items-center text-center">
          <span className="text-xs sm:text-sm text-[#3d3a36] mb-1">結餘</span>
          {/* 正負翻轉時顏色漸變，與數字補間同步，避免數字還在跑、顏色已先跳過去 */}
          <AnimatedNumber
            value={balance}
            format={formatMoney}
            className={clsx(
              'text-3xl sm:text-2xl font-bold break-all tabular-nums transition-colors duration-slow ease-out-expo',
              balance >= 0 ? 'text-[#5f7186]' : 'text-[#b87e6b]',
            )}
          />
        </div>
      </div>

      {/* 圖表區 */}
      <MobileFold label="統計圖表">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
        {/* 圓餅圖 */}
        <div className="glass-card p-4 flex flex-col md:h-[300px]">
          <h3 className="text-sm font-bold text-[#3d3a36] mb-4">
            <FadeSwap as="span" swapKey={selectedMember === '全體' ? 'member' : 'category'}>
              {selectedMember === '全體' ? '各成員支出佔比' : '支出分類分佈'}
            </FadeSwap>
          </h3>
          <div className="relative h-44 md:h-auto md:flex-1">
            {pieData.length > 0 ? (
              <ExpensePieChart data={pieData} />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-[#3d3a36] text-sm">
                尚無支出紀錄
              </div>
            )}
          </div>
          {/* 手機沒有滑鼠可以停留查看，直接列出名稱與佔比 */}
          {pieData.length > 0 && (
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs md:hidden">
              {pieData.map(({ name, value, color }) => (
                <li key={name} className="flex items-center gap-2">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                  <span className="min-w-0 flex-1 truncate">{name}</span>
                  <span className="font-bold tabular-nums">{Math.round(value / totalExpense * 100)}%</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* 折線圖 */}
        <div className="glass-card p-4 h-[250px] md:h-[300px] flex flex-col">
          <h3 className="text-sm font-bold text-[#3d3a36] mb-4">每日收支趨勢</h3>
          <div className="flex-1 relative">
            {lineData.length > 0 ? (
              <ExpenseTrendChart data={lineData} />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-[#3d3a36] text-sm">
                尚無紀錄
              </div>
            )}
          </div>
        </div>
      </div>
      </MobileFold>
    </div>
  );
}
