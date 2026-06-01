import { useState, useEffect } from 'react';
import { 
  FileText, 
  Plus, 
  Search, 
  Trash2, 
  Edit, 
  Calendar, 
  TrendingDown, 
  RefreshCw,
  X,
  Activity
} from 'lucide-react';
import { ExpenseService } from '../../Services/api';

function Expenses({ triggerNotification }) {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [searchQuery, setSearchQuery] = useState('');

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState(null);

  const [formData, setFormData] = useState({
    description: '',
    amount: '',
    expense_date: new Date().toISOString().split('T')[0],
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    is_recurring: false
  });

  useEffect(() => {
    fetchExpenses();
  }, [selectedMonth, selectedYear]);

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      const params = {};
      if (selectedMonth !== 'all') params.month = selectedMonth;
      if (selectedYear !== 'all') params.year = selectedYear;
      const data = await ExpenseService.getAll(params);
      setExpenses(data);
    } catch (error) {
      triggerNotification('Failed to fetch expenses list', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDateChange = (dateVal) => {
    if (!dateVal) return;
    const dateObj = new Date(dateVal);
    setFormData(prev => ({
      ...prev,
      expense_date: dateVal,
      month: dateObj.getMonth() + 1,
      year: dateObj.getFullYear()
    }));
  };

  const handleOpenCreate = () => {
    setSelectedExpense(null);
    setFormData({
      description: '',
      amount: '',
      expense_date: new Date().toISOString().split('T')[0],
      month: new Date().getMonth() + 1,
      year: new Date().getFullYear(),
      is_recurring: false
    });
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (exp) => {
    setSelectedExpense(exp);
    setFormData({
      description: exp.description,
      amount: exp.amount,
      expense_date: exp.expense_date,
      month: exp.month,
      year: exp.year,
      is_recurring: exp.is_recurring === 1 || exp.is_recurring === true
    });
    setIsFormModalOpen(true);
  };

  const handleSaveExpense = async (e) => {
    e.preventDefault();
    if (!formData.description.trim()) { triggerNotification('Description is required', 'error'); return; }
    if (!formData.amount || parseInt(formData.amount) <= 0) { triggerNotification('Please enter a valid amount', 'error'); return; }

    try {
      const payload = {
        ...formData,
        amount: parseInt(formData.amount),
        is_recurring: formData.is_recurring ? 1 : 0
      };
      if (selectedExpense) {
        await ExpenseService.update(selectedExpense.id, payload);
        triggerNotification('Expense details updated successfully', 'success');
      } else {
        await ExpenseService.create(payload);
        triggerNotification('New expense logged successfully', 'success');
      }
      setIsFormModalOpen(false);
      fetchExpenses();
    } catch (error) {
      triggerNotification('Failed to save expense details', 'error');
    }
  };

  const handleDeleteExpense = async (expId) => {
    if (!window.confirm('Are you sure you want to delete this expense record?')) return;
    try {
      await ExpenseService.delete(expId);
      triggerNotification('Expense record deleted successfully', 'success');
      fetchExpenses();
    } catch (error) {
      triggerNotification('Failed to delete expense record', 'error');
    }
  };

  const filteredExpenses = expenses.filter(exp =>
    exp.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalExpenseAmount = filteredExpenses.reduce((sum, curr) => sum + curr.amount, 0);

  const formatRupiah = (val) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(val);
  const getMonthName = (m) => ['January','February','March','April','May','June','July','August','September','October','November','December'][m-1];

  return (
    <div className="space-y-6">
      {/* Summary stat card */}
      <div className="bg-white border border-slate-200/60 rounded-2xl p-5 flex items-center gap-4 shadow-sm border-l-4 border-l-rose-500">
        <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
          <TrendingDown className="w-6 h-6" />
        </div>
        <div>
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
            Total Expenditure {selectedMonth !== 'all' ? `(${getMonthName(selectedMonth)})` : '(All Months)'}
          </span>
          <span className="text-2xl font-extrabold text-rose-600 block mt-0.5">{formatRupiah(totalExpenseAmount)}</span>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center">
        <div className="flex flex-wrap gap-3 items-center flex-1">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none" />
            <input 
              type="text"
              className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 pl-10 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all"
              placeholder="Search expenses by keyword..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <select 
            className="bg-white border border-slate-200 rounded-xl py-2 px-3.5 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all cursor-pointer"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value === 'all' ? 'all' : parseInt(e.target.value))}
          >
            <option value="all">All Months</option>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i+1} value={i+1}>{getMonthName(i+1)}</option>
            ))}
          </select>
          <select 
            className="bg-white border border-slate-200 rounded-xl py-2 px-3.5 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all cursor-pointer"
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value === 'all' ? 'all' : parseInt(e.target.value))}
          >
            <option value="all">All Years</option>
            {[-2,-1,0,1,2].map(offset => {
              const yr = new Date().getFullYear() + offset;
              return <option key={yr} value={yr}>{yr}</option>;
            })}
          </select>
        </div>
        <button 
          className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm py-2 px-4 rounded-xl shadow-sm shadow-indigo-600/10 cursor-pointer transition-all shrink-0"
          onClick={handleOpenCreate}
        >
          <Plus className="w-4 h-4" /> Add Expense
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[300px] text-slate-400">
          <Activity className="w-12 h-12 text-indigo-600 animate-pulse mb-3" />
          <h3 className="text-slate-800 font-bold text-lg">Loading expenses...</h3>
          <p className="text-sm mt-1">Querying community outgoing transaction logs.</p>
        </div>
      ) : filteredExpenses.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center max-w-md mx-auto">
          <FileText className="w-12 h-12 text-slate-300 stroke-1 mx-auto mb-3" />
          <h3 className="text-slate-800 font-bold text-lg mb-1">No Expense Records</h3>
          <p className="text-sm text-slate-400">No expense payouts found for the selected criteria.</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200/60 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  <th className="p-4">Description</th>
                  <th className="p-4">Expense Date</th>
                  <th className="p-4">Allocation Period</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Frequency</th>
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredExpenses.map(exp => (
                  <tr key={exp.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 font-semibold text-slate-800">{exp.description}</td>
                    <td className="p-4">
                      <span className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {exp.expense_date}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className="inline-block bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-semibold px-2.5 py-0.5 rounded-lg">
                        {getMonthName(exp.month)} {exp.year}
                      </span>
                    </td>
                    <td className="p-4 font-bold text-rose-600">{formatRupiah(exp.amount)}</td>
                    <td className="p-4">
                      {exp.is_recurring ? (
                        <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-100 text-[11px] font-bold px-2 py-0.5 rounded-lg">
                          <RefreshCw className="w-3 h-3" /> Recurring
                        </span>
                      ) : (
                        <span className="inline-block bg-emerald-50 text-emerald-700 border border-emerald-100 text-[11px] font-bold px-2 py-0.5 rounded-lg">
                          One-Time
                        </span>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-1.5">
                        <button 
                          className="flex items-center gap-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 py-1.5 px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                          onClick={() => handleOpenEdit(exp)}
                        >
                          <Edit className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button 
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 cursor-pointer transition-colors"
                          onClick={() => handleDeleteExpense(exp.id)}
                          title="Delete Expense"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT EXPENSE */}
      {isFormModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-slide-up flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-md font-bold text-slate-800">
                {selectedExpense ? 'Edit Expense Record' : 'Record New Expense'}
              </h2>
              <button className="text-slate-400 hover:text-slate-600 cursor-pointer" onClick={() => setIsFormModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleSaveExpense} className="overflow-y-auto flex-1 flex flex-col">
              <div className="p-5 space-y-4">
                {/* Description */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Description (Keterangan)</label>
                  <textarea 
                    className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all"
                    rows="3"
                    placeholder="e.g. Perbaikan lampu jalan, Sewa tenda rapat, dll."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    required
                  />
                </div>

                {/* Amount */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Amount (Biaya)</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 font-bold text-sm pointer-events-none">Rp</span>
                    <input 
                      type="number"
                      className="w-full bg-white border border-slate-200 rounded-xl p-3 pl-10 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all"
                      placeholder="e.g. 500000"
                      value={formData.amount}
                      onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                      required
                    />
                  </div>
                </div>

                {/* Date */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Expense Date (Tanggal Transaksi)</label>
                  <input 
                    type="date"
                    className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all"
                    value={formData.expense_date}
                    onChange={(e) => handleDateChange(e.target.value)}
                    required
                  />
                </div>

                {/* Month / Year allocation */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Billing Month</label>
                    <select 
                      className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all cursor-pointer"
                      value={formData.month}
                      onChange={(e) => setFormData({ ...formData, month: parseInt(e.target.value) })}
                      required
                    >
                      {Array.from({ length: 12 }, (_, i) => (
                        <option key={i+1} value={i+1}>{getMonthName(i+1)}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Billing Year</label>
                    <input 
                      type="number"
                      className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all"
                      value={formData.year}
                      onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
                      required
                    />
                  </div>
                </div>

                {/* Recurring toggle */}
                <div className="pt-1">
                  <label className="flex items-center gap-2.5 cursor-pointer text-sm font-semibold text-slate-700">
                    <input 
                      type="checkbox"
                      className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                      checked={formData.is_recurring}
                      onChange={(e) => setFormData({ ...formData, is_recurring: e.target.checked })}
                    />
                    Recurring expense (Pengeluaran Rutin Bulanan)
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 p-4 border-t border-slate-100 bg-slate-50 mt-auto">
                <button type="button" className="bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 py-2 px-4 rounded-xl cursor-pointer font-semibold text-sm transition-all" onClick={() => setIsFormModalOpen(false)}>Cancel</button>
                <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white py-2 px-4 rounded-xl cursor-pointer font-semibold text-sm transition-all">Log Expense</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Expenses;
