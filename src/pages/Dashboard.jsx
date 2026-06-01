import { useState, useEffect } from 'react';
import {
  Home,
  Users,
  DollarSign,
  TrendingUp,
  PlusCircle,
  FileText,
  Activity,
  ArrowRight,
  TrendingDown,
} from 'lucide-react';
import { HouseService, ResidentService, ReportService } from '../Services/api';

function Dashboard({ setActiveTab, triggerNotification }) {
  const [stats, setStats] = useState({
    totalHouses: 0,
    occupiedHouses: 0,
    totalResidents: 0,
    totalBalance: 0,
    currentMonthIncome: 0,
    currentMonthExpense: 0,
  });

  const [annualReport, setAnnualReport] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentYear] = useState(new Date().getFullYear());

  useEffect(() => {
    async function fetchDashboardData() {
      try {
        setLoading(true);
        const [houses, residents, summary] = await Promise.all([
          HouseService.getAll(),
          ResidentService.getAll(),
          ReportService.getSummary(currentYear)
        ]);

        const totalHouses = houses.length;
        const occupiedHouses = houses.filter(h => h.status === 'dihuni').length;
        const totalResidents = residents.length;

        const reportData = summary.data || [];
        setAnnualReport(reportData);

        const currentMonthIndex = new Date().getMonth() + 1;
        const currentMonthData = reportData.find(d => d.month === currentMonthIndex) || { income: 0, expense: 0 };
        const totalBalance = reportData.reduce((acc, curr) => acc + (curr.income - curr.expense), 0);

        setStats({
          totalHouses,
          occupiedHouses,
          totalResidents,
          totalBalance,
          currentMonthIncome: currentMonthData.income,
          currentMonthExpense: currentMonthData.expense
        });
      } catch (error) {
        console.error("Dashboard load error:", error);
        triggerNotification("Failed to fetch dashboard statistics", "error");
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
  }, [currentYear]);

  const formatRupiah = (val) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(val);
  };

  const getMonthName = (m) => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[m - 1];
  };

  const renderChart = () => {
    if (annualReport.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-12 text-slate-400">
          <DollarSign className="w-12 h-12 text-slate-300 stroke-1 mb-2" />
          <p className="text-sm font-medium">No financial data available for {currentYear}</p>
        </div>
      );
    }

    const width = 800;
    const height = 240;
    const padding = 45;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;

    const maxVal = Math.max(
      ...annualReport.map(d => Math.max(d.income, d.expense)),
      1000000
    );

    const barWidth = (chartWidth / 12) * 0.55;
    const monthStep = chartWidth / 12;

    return (
      <div className="relative w-full h-64 mt-4">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
          {/* Y Axis Grid Lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
            const y = padding + chartHeight * (1 - ratio);
            const labelValue = Math.round(maxVal * ratio);
            return (
              <g key={i}>
                <line
                  x1={padding}
                  y1={y}
                  x2={width - padding}
                  y2={y}
                  className="chart-grid-line"
                />
                <text
                  x={padding - 12}
                  y={y + 4}
                  textAnchor="end"
                  className="chart-axis-text"
                >
                  {formatRupiah(labelValue).replace(/Rp\s?/, '')}
                </text>
              </g>
            );
          })}

          {/* Render Bars for each month */}
          {annualReport.map((data, index) => {
            const x = padding + index * monthStep + (monthStep - barWidth * 2) / 2;
            const incomeHeight = (data.income / maxVal) * chartHeight;
            const expenseHeight = (data.expense / maxVal) * chartHeight;

            const incomeY = padding + chartHeight - incomeHeight;
            const expenseY = padding + chartHeight - expenseHeight;

            return (
              <g key={index}>
                {/* Income Bar (Indigo) */}
                <rect
                  x={x}
                  y={incomeY}
                  width={barWidth}
                  height={incomeHeight}
                  rx="3"
                  className="chart-bar fill-indigo-600 hover:fill-indigo-700"
                />

                {/* Expense Bar (Rose) */}
                <rect
                  x={x + barWidth + 3}
                  y={expenseY}
                  width={barWidth}
                  height={expenseHeight}
                  rx="3"
                  className="chart-bar fill-rose-500 hover:fill-rose-600"
                />

                {/* X Axis Month Label */}
                <text
                  x={padding + index * monthStep + monthStep / 2}
                  y={height - padding + 22}
                  textAnchor="middle"
                  className="chart-axis-text"
                >
                  {getMonthName(data.month)}
                </text>
              </g>
            );
          })}

          {/* Baseline */}
          <line
            x1={padding}
            y1={height - padding}
            x2={width - padding}
            y2={height - padding}
            className="stroke-slate-200 stroke-2"
          />
        </svg>
      </div>
    );
  };

  const occupancyRate = stats.totalHouses > 0
    ? Math.round((stats.occupiedHouses / stats.totalHouses) * 100)
    : 0;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-400">
        <Activity className="w-12 h-12 text-indigo-600 animate-pulse mb-3" />
        <h3 className="text-slate-800 font-bold text-lg">Loading Dashboard...</h3>
        <p className="text-sm mt-1">Fetching community financial records & metrics.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome banner */}
      <div className="bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-900 rounded-3xl p-6 md:p-8 text-white shadow-xl shadow-indigo-950/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <h2 className="text-xl md:text-2xl font-extrabold tracking-tight">
            RT Management Dashboard
          </h2>
          <p className="text-slate-300 text-sm max-w-xl leading-relaxed">
            Welcome back! Easily audit monthly fee collections, record expenditures, keep track of home census lists, and extract financial reports.
          </p>
        </div>
        <div className="shrink-0 bg-white/10 backdrop-blur-md rounded-xl py-2 px-4 border border-white/10 text-sm font-semibold tracking-wider self-start md:self-auto">
          FISCAL YEAR: {currentYear}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200/50 rounded-2xl p-5 flex items-center gap-4 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <DollarSign className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Total Balance</span>
            <span className="text-lg md:text-xl font-extrabold text-slate-800 truncate block mt-0.5">{formatRupiah(stats.totalBalance)}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200/50 rounded-2xl p-5 flex items-center gap-4 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Income (Month)</span>
            <span className="text-lg md:text-xl font-extrabold text-slate-800 truncate block mt-0.5">{formatRupiah(stats.currentMonthIncome)}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200/50 rounded-2xl p-5 flex items-center gap-4 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
          <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <TrendingDown className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Expense (Month)</span>
            <span className="text-lg md:text-xl font-extrabold text-slate-800 truncate block mt-0.5">{formatRupiah(stats.currentMonthExpense)}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200/50 rounded-2xl p-5 flex items-center gap-4 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Home className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Occupancy Rate</span>
            <span className="text-lg md:text-xl font-extrabold text-slate-800 block mt-0.5">{occupancyRate}%</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200/50 rounded-2xl p-5 flex items-center gap-4 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
          <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Residents</span>
            <span className="text-lg md:text-xl font-extrabold text-slate-800 block mt-0.5">{stats.totalResidents}</span>
          </div>
        </div>
      </div>

      {/* Main Grid split */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Chart Card */}
        <div className="xl:col-span-2 bg-white border border-slate-200/60 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-md font-bold text-slate-800">
              Financial Flows Trend ({currentYear})
            </h3>
            <button
              className="text-xs font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100/70 py-1.5 px-3 rounded-lg transition-colors cursor-pointer"
              onClick={() => setActiveTab('reports')}
            >
              View Report Ledger
            </button>
          </div>
          {renderChart()}
          <div className="flex gap-6 justify-center mt-5 text-xs text-slate-500 font-semibold">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-indigo-600"></span>
              <span>Income (Pemasukan)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-rose-500"></span>
              <span>Expense (Pengeluaran)</span>
            </div>
          </div>
        </div>

        {/* Quick Actions Card */}
        <div className="bg-white border border-slate-200/60 rounded-2xl p-6 shadow-sm flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <h3 className="text-md font-bold text-slate-800">Quick Actions</h3>
            <div className="flex flex-col gap-2.5">
              {[
                { label: 'Register Resident', tab: 'residents', icon: PlusCircle },
                { label: 'Add New House', tab: 'houses', icon: Home },
                { label: 'Collect Payment', tab: 'payments', icon: DollarSign },
                { label: 'Log Expense Outflow', tab: 'expenses', icon: FileText }
              ].map((act, index) => {
                const Icon = act.icon;
                return (
                  <button
                    key={index}
                    onClick={() => setActiveTab(act.tab)}
                    className="w-full flex items-center justify-between p-3.5 bg-slate-50 hover:bg-indigo-50 border border-slate-100 rounded-xl text-left text-sm font-semibold text-slate-700 hover:text-indigo-700 transition-all duration-200 cursor-pointer"
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4 text-slate-400 shrink-0" />
                      {act.label}
                    </span>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 text-xs text-slate-500 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-400">Neighborhood Occupancy:</span>
              <span className="font-bold text-slate-700">{stats.occupiedHouses} / {stats.totalHouses} Houses</span>
            </div>
            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded-full transition-all duration-500"
                style={{ width: `${occupancyRate}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
