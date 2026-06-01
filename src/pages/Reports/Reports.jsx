import { useState, useEffect } from 'react';
import { 
  DollarSign, 
  ArrowUpRight, 
  ArrowDownRight,
  Activity,
  Home,
  User,
  Tag
} from 'lucide-react';
import { ReportService } from '../../Services/api';

function Reports({ triggerNotification }) {
  const [activeSubTab, setActiveSubTab] = useState('annual');
  const [loading, setLoading]           = useState(true);
  const [selectedYear, setSelectedYear]   = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [annualData, setAnnualData]       = useState(null);
  const [monthlyData, setMonthlyData]     = useState(null);

  useEffect(() => {
    if (activeSubTab === 'annual') fetchAnnualSummary();
    else fetchMonthlyDetail();
  }, [activeSubTab, selectedYear, selectedMonth]);

  const fetchAnnualSummary = async () => {
    try {
      setLoading(true);
      const data = await ReportService.getSummary(selectedYear);
      setAnnualData(data);
    } catch {
      triggerNotification('Failed to load annual summary report', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchMonthlyDetail = async () => {
    try {
      setLoading(true);
      const data = await ReportService.getMonthlyDetail(selectedYear, selectedMonth);
      setMonthlyData(data);
    } catch {
      triggerNotification('Failed to load monthly detailed report', 'error');
    } finally {
      setLoading(false);
    }
  };

  const formatRupiah = (val) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(val ?? 0);

  const getMonthName   = (m) => ['January','February','March','April','May','June','July','August','September','October','November','December'][m - 1];
  const getMonthAbbrev = (m) => ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m - 1];

  /* ─────────────────────────────────────────────
   * BUG FIX: Annual totals
   * API returns data per-month; sum all months.
   * Guard against missing / null values.
   * ───────────────────────────────────────────── */
  const calculateAnnualTotals = () => {
    const rows = annualData?.data;
    if (!Array.isArray(rows) || rows.length === 0) return { income: 0, expense: 0, balance: 0 };

    const totals = rows.reduce(
      (acc, curr) => {
        acc.income  += Number(curr.income)  || 0;
        acc.expense += Number(curr.expense) || 0;
        return acc;
      },
      { income: 0, expense: 0 }
    );
    totals.balance = totals.income - totals.expense;
    return totals;
  };

  const annualTotals = calculateAnnualTotals();

  /* ─────────────────────────────────────────────
   * BUG FIX: Chart — ensure exactly 12 data points
   * monthStep uses (n-1) intervals for n points.
   * ───────────────────────────────────────────── */
  const renderAnnualChart = () => {
    const raw = annualData?.data;
    if (!Array.isArray(raw) || raw.length === 0) return null;

    // Normalise: fill missing months with 0
    const dataPoints = Array.from({ length: 12 }, (_, i) => {
      const found = raw.find(d => d.month === i + 1);
      return found
        ? { month: i + 1, income: Number(found.income) || 0, expense: Number(found.expense) || 0 }
        : { month: i + 1, income: 0, expense: 0 };
    });

    const width     = 800;
    const height    = 280;
    const padLeft   = 70;
    const padRight  = 20;
    const padTop    = 20;
    const padBottom = 40;
    const chartW    = width  - padLeft - padRight;
    const chartH    = height - padTop  - padBottom;
    const n         = dataPoints.length; // always 12

    const maxVal = Math.max(...dataPoints.map(d => Math.max(d.income, d.expense)), 1_000_000);
    const xOf    = (i) => padLeft + (i / (n - 1)) * chartW;
    const yOf    = (v) => padTop  + chartH - (v / maxVal) * chartH;

    const incomePoints  = dataPoints.map((d, i) => `${xOf(i)},${yOf(d.income)}`).join(' ');
    const expensePoints = dataPoints.map((d, i) => `${xOf(i)},${yOf(d.expense)}`).join(' ');

    const gridRatios = [0, 0.25, 0.5, 0.75, 1];

    return (
      <div className="w-full" style={{ height: '280px' }}>
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
          {/* Grid + Y-axis labels */}
          {gridRatios.map((ratio, i) => {
            const y = yOf(maxVal * ratio);
            return (
              <g key={i}>
                <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="#e2e8f0" strokeWidth="1" />
                <text x={padLeft - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#94a3b8">
                  {new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 }).format(maxVal * ratio)}
                </text>
              </g>
            );
          })}

          {/* Lines */}
          <polyline points={incomePoints}  fill="none" stroke="#4f46e5" strokeWidth="2.5" strokeLinejoin="round" />
          <polyline points={expensePoints} fill="none" stroke="#f43f5e" strokeWidth="2.5" strokeLinejoin="round" />

          {/* Dots + X-axis labels */}
          {dataPoints.map((d, i) => {
            const x  = xOf(i);
            const iy = yOf(d.income);
            const ey = yOf(d.expense);
            return (
              <g key={i}>
                <circle cx={x} cy={iy} r="4" fill="white" stroke="#4f46e5" strokeWidth="2.5" />
                <circle cx={x} cy={ey} r="4" fill="white" stroke="#f43f5e" strokeWidth="2.5" />
                <text x={x} y={height - padBottom + 18} textAnchor="middle" fontSize="10" fill="#94a3b8">
                  {getMonthAbbrev(d.month)}
                </text>
              </g>
            );
          })}

          {/* X-axis baseline */}
          <line x1={padLeft} y1={padTop + chartH} x2={width - padRight} y2={padTop + chartH} stroke="#e2e8f0" strokeWidth="1.5" />
        </svg>
      </div>
    );
  };

  const balance       = monthlyData?.balance       || 0;
  const annualBalance = annualTotals.balance;

  /* ── StatCard component ── */
  const StatCard = ({ color, icon: Icon, label, value }) => (
    <div className={`bg-white border border-slate-200/60 rounded-2xl p-4 sm:p-5 flex items-center gap-4 shadow-sm border-l-4 ${color}`}>
      <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shrink-0 ${
        color.includes('indigo') ? 'bg-indigo-50 text-indigo-600' :
        color.includes('rose')   ? 'bg-rose-50 text-rose-600'     :
        color.includes('emerald')? 'bg-emerald-50 text-emerald-600': 'bg-rose-50 text-rose-600'
      }`}>
        <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
      </div>
      <div className="min-w-0">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">{label}</span>
        <span className={`text-base sm:text-xl font-extrabold block mt-0.5 truncate ${
          color.includes('indigo') ? 'text-indigo-700' :
          color.includes('rose')   ? 'text-rose-600'    :
          color.includes('emerald')? 'text-emerald-700' : 'text-rose-700'
        }`}>
          {value}
        </span>
      </div>
    </div>
  );

  return (
    <div className="space-y-5 sm:space-y-6">

      {/* Sub-tabs */}
      <div className="flex gap-1 bg-slate-100 rounded-2xl p-1.5 w-fit">
        {[
          { key: 'annual',  label: 'Annual Summary' },
          { key: 'monthly', label: 'Monthly Detailed' },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setActiveSubTab(key)}
            className={`px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-all ${
              activeSubTab === key
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Period selectors */}
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex gap-2 sm:gap-3 flex-wrap">
          <select
            className="bg-white border border-slate-200 rounded-xl py-2 px-3 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all cursor-pointer"
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
          >
            {[-2, -1, 0, 1, 2].map(offset => {
              const yr = new Date().getFullYear() + offset;
              return <option key={yr} value={yr}>{yr} Fiscal</option>;
            })}
          </select>
          {activeSubTab === 'monthly' && (
            <select
              className="bg-white border border-slate-200 rounded-xl py-2 px-3 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all cursor-pointer"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={i + 1}>{getMonthName(i + 1)}</option>
              ))}
            </select>
          )}
        </div>
        <div className="text-xs font-semibold text-slate-400">
          Viewing:{' '}
          <span className="text-indigo-600">
            {activeSubTab === 'annual'
              ? `Annual Summary ${selectedYear}`
              : `${getMonthName(selectedMonth)} ${selectedYear}`}
          </span>
        </div>
      </div>

      {/* ── Loading ── */}
      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[300px] text-slate-400">
          <Activity className="w-12 h-12 text-indigo-600 animate-pulse mb-3" />
          <h3 className="text-slate-800 font-bold text-lg">Compiling Report...</h3>
          <p className="text-sm mt-1">Cross-referencing payment and expenditure logs.</p>
        </div>

      ) : activeSubTab === 'annual' ? (
        /* ══════════════ ANNUAL SUMMARY ══════════════ */
        <div className="space-y-5 sm:space-y-6">

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
            <StatCard color="border-l-indigo-500" icon={ArrowUpRight}  label="Annual Income"      value={formatRupiah(annualTotals.income)} />
            <StatCard color="border-l-rose-500"   icon={ArrowDownRight} label="Annual Expenses"    value={formatRupiah(annualTotals.expense)} />
            <StatCard
              color={`border-l-${annualBalance >= 0 ? 'emerald' : 'rose'}-500`}
              icon={DollarSign}
              label="Annual Net Balance"
              value={formatRupiah(annualBalance)}
            />
          </div>

          {/* Chart */}
          <div className="bg-white border border-slate-200/60 rounded-2xl p-4 sm:p-6 shadow-sm overflow-hidden">
            <h3 className="text-sm sm:text-md font-bold text-slate-800 mb-4">
              Fiscal Revenue Flow Trends ({selectedYear})
            </h3>
            <div className="overflow-x-auto">
              {renderAnnualChart()}
            </div>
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

          {/* Monthly ledger table */}
          <div className="bg-white border border-slate-200/60 rounded-2xl overflow-hidden shadow-sm">
            <div className="p-4 sm:p-5 border-b border-slate-100">
              <h3 className="text-sm sm:text-md font-bold text-slate-800">Monthly Ledger Summary</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm min-w-[540px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    <th className="p-3 sm:p-4">Month</th>
                    <th className="p-3 sm:p-4">Income</th>
                    <th className="p-3 sm:p-4">Expense</th>
                    <th className="p-3 sm:p-4">Net Balance</th>
                    <th className="p-3 sm:p-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {Array.from({ length: 12 }, (_, i) => {
                    const m    = i + 1;
                    const row  = annualData?.data?.find(d => d.month === m);
                    const inc  = Number(row?.income)  || 0;
                    const exp  = Number(row?.expense) || 0;
                    const bal  = inc - exp;
                    return (
                      <tr key={m} className="hover:bg-slate-50/50">
                        <td className="p-3 sm:p-4 font-semibold text-slate-800">{getMonthName(m)}</td>
                        <td className="p-3 sm:p-4 font-bold text-indigo-700">{formatRupiah(inc)}</td>
                        <td className="p-3 sm:p-4 font-bold text-rose-600">{formatRupiah(exp)}</td>
                        <td className={`p-3 sm:p-4 font-bold ${bal >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {formatRupiah(bal)}
                        </td>
                        <td className="p-3 sm:p-4">
                          <span className={`inline-block text-[11px] font-bold px-2.5 py-1 rounded-lg ${
                            bal >= 0
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                              : 'bg-rose-50 text-rose-700 border border-rose-100'
                          }`}>
                            {bal >= 0 ? 'Surplus' : 'Deficit'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {/* Totals footer */}
                  <tr className="bg-slate-50 border-t-2 border-slate-200 font-extrabold">
                    <td className="p-3 sm:p-4 text-slate-800">TOTAL FISCAL YEAR</td>
                    <td className="p-3 sm:p-4 text-indigo-700">{formatRupiah(annualTotals.income)}</td>
                    <td className="p-3 sm:p-4 text-rose-600">{formatRupiah(annualTotals.expense)}</td>
                    <td className={`p-3 sm:p-4 ${annualBalance >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {formatRupiah(annualBalance)}
                    </td>
                    <td className="p-3 sm:p-4">
                      <span className={`inline-block text-[11px] font-bold px-2.5 py-1 rounded-lg ${
                        annualBalance >= 0
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                          : 'bg-rose-50 text-rose-700 border border-rose-100'
                      }`}>
                        {annualBalance >= 0 ? 'Year-End Surplus' : 'Year-End Deficit'}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

      ) : (
        /* ══════════════ MONTHLY DETAILED ══════════════ */
        <div className="space-y-5 sm:space-y-6">

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
            <StatCard color="border-l-indigo-500" icon={ArrowUpRight}  label="Monthly Income"   value={formatRupiah(monthlyData?.total_income)} />
            <StatCard color="border-l-rose-500"   icon={ArrowDownRight} label="Monthly Expenses" value={formatRupiah(monthlyData?.total_expense)} />
            <StatCard
              color={`border-l-${balance >= 0 ? 'emerald' : 'rose'}-500`}
              icon={DollarSign}
              label="Net Balance"
              value={formatRupiah(balance)}
            />
          </div>

          {/* Two-column ledgers */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 sm:gap-6">

            {/* Fee Collection Ledger */}
            <div className="bg-white border border-slate-200/60 rounded-2xl overflow-hidden shadow-sm">
              <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100">
                <h3 className="text-sm sm:text-md font-bold text-slate-800">Fee Collection Ledger</h3>
                <span className="text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-100 px-2.5 py-1 rounded-lg">
                  {monthlyData?.payments?.length || 0} Transactions
                </span>
              </div>
              <div className="overflow-auto max-h-96">
                <table className="w-full border-collapse text-left text-sm min-w-[360px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-400 uppercase tracking-wider sticky top-0">
                      <th className="p-3">House</th>
                      <th className="p-3">Resident</th>
                      <th className="p-3">Fee Type</th>
                      <th className="p-3">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {monthlyData?.payments?.length > 0 ? (
                      monthlyData.payments.map((pay, i) => (
                        <tr key={i} className="hover:bg-slate-50/50">
                          <td className="p-3 font-bold text-slate-800">
                            <span className="flex items-center gap-1.5">
                              <Home className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              {pay.rumah?.house_number}
                            </span>
                          </td>
                          <td className="p-3 text-xs text-slate-600">
                            <span className="flex items-center gap-1.5">
                              <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              {pay.penghuni?.full_name}
                            </span>
                          </td>
                          <td className="p-3 text-xs text-slate-600">{pay.jenisIuran?.name || 'Iuran'}</td>
                          <td className="p-3 font-bold text-indigo-700">{formatRupiah(pay.amount)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="4" className="p-8 text-center text-slate-400 font-medium text-sm">
                          No collections for this month.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Expenditure Ledger */}
            <div className="bg-white border border-slate-200/60 rounded-2xl overflow-hidden shadow-sm">
              <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100">
                <h3 className="text-sm sm:text-md font-bold text-slate-800">Expenditure Ledger</h3>
                <span className="text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-100 px-2.5 py-1 rounded-lg">
                  {monthlyData?.expenses?.length || 0} Payouts
                </span>
              </div>
              <div className="overflow-auto max-h-96">
                <table className="w-full border-collapse text-left text-sm min-w-[300px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-400 uppercase tracking-wider sticky top-0">
                      <th className="p-3">Description</th>
                      <th className="p-3">Date</th>
                      <th className="p-3">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {monthlyData?.expenses?.length > 0 ? (
                      monthlyData.expenses.map((exp, i) => (
                        <tr key={i} className="hover:bg-slate-50/50">
                          <td className="p-3 font-semibold text-slate-800">
                            <span className="flex items-center gap-1.5">
                              <Tag className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              {exp.description}
                            </span>
                          </td>
                          <td className="p-3 text-xs text-slate-500 whitespace-nowrap">{exp.expense_date}</td>
                          <td className="p-3 font-bold text-rose-600">{formatRupiah(exp.amount)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="3" className="p-8 text-center text-slate-400 font-medium text-sm">
                          No expenditures for this month.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Reports;
