import { useState, useEffect } from 'react';
import {
  DollarSign,
  Plus,
  Search,
  Trash2,
  Check,
  X,
  Calendar,
  Home,
  User,
  Info,
  Activity,
  AlertCircle,
  ChevronDown
} from 'lucide-react';
import { PaymentService, HouseService, ResidentService } from '../../Services/api';

function Payments({ triggerNotification }) {
  const [payments, setPayments] = useState([]);
  const [houses, setHouses] = useState([]);
  const [residents, setResidents] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [statusFilter, setStatusFilter] = useState('all');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    rumah_id: '',
    penghuni_id: '',
    jenis_iuran_id: '1',
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    status: 'belum',
    paid_at: '',
    pay_annual: false
  });

  // Pre-defined fee types (must match backend data)
  const feeTypes = [
    { id: '1', name: 'Kebersihan (Cleaning)', defaultAmount: 15000, allowAnnual: true },
    { id: '2', name: 'Keamanan (Security)', defaultAmount: 100000, allowAnnual: false },
    { id: '3', name: 'Maintenance fees', defaultAmount: 100000, allowAnnual: false }
  ];

  useEffect(() => {
    fetchPayments();
    fetchInitialData();
  }, [selectedMonth, selectedYear]);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const params = {};
      if (selectedMonth !== 'all') params.month = selectedMonth;
      if (selectedYear !== 'all') params.year = selectedYear;
      const data = await PaymentService.getAll(params);
      setPayments(data);
    } catch (error) {
      triggerNotification('Failed to fetch payments data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchInitialData = async () => {
    try {
      const [hData, rData] = await Promise.all([
        HouseService.getAll(),
        ResidentService.getAll()
      ]);
      setHouses(hData);
      setResidents(rData);
    } catch (error) {
      console.error('Failed to load form data', error);
    }
  };

  const handleHouseChange = (houseId) => {
    const selectedHouseObj = houses.find(h => h.id === parseInt(houseId));
    let occupantId = '';
    if (selectedHouseObj?.residents) {
      const activeOccupant = selectedHouseObj.residents.find(r => r.pivot?.is_active);
      if (activeOccupant) occupantId = activeOccupant.id;
    }
    setFormData(prev => ({ ...prev, rumah_id: houseId, penghuni_id: occupantId }));
  };

  const handleOpenAddModal = () => {
    setFormData({
      rumah_id: '',
      penghuni_id: '',
      jenis_iuran_id: '1',
      month: new Date().getMonth() + 1,
      year: new Date().getFullYear(),
      status: 'belum',
      paid_at: '',
      pay_annual: false
    });
    setIsAddModalOpen(true);
  };

  const handleCreatePayment = async (e) => {
    e.preventDefault();
    if (!formData.rumah_id) { triggerNotification('Please select a house', 'error'); return; }
    if (!formData.penghuni_id) { triggerNotification('Please select a resident', 'error'); return; }

    const submissionData = { ...formData };
    if (submissionData.status === 'lunas' && !submissionData.paid_at) {
      submissionData.paid_at = new Date().toISOString().split('T')[0];
    }

    try {
      await PaymentService.create(submissionData);
      triggerNotification(
        formData.pay_annual && formData.jenis_iuran_id === '1'
          ? 'Annual cleaning fee (12 months) generated successfully'
          : 'Payment record created successfully',
        'success'
      );
      setIsAddModalOpen(false);
      fetchPayments();
    } catch (error) {
      triggerNotification(error.response?.data?.message || 'Failed to create payment record', 'error');
    }
  };

  const handleToggleStatus = async (payment) => {
    const isLunas = payment.status === 'lunas';
    const newStatus = isLunas ? 'belum' : 'lunas';
    const paidAt = isLunas ? null : new Date().toISOString().split('T')[0];
    try {
      await PaymentService.update(payment.id, { status: newStatus, paid_at: paidAt });
      triggerNotification(`Payment marked as ${newStatus === 'lunas' ? 'PAID' : 'UNPAID'}`, 'success');
      fetchPayments();
    } catch (error) {
      triggerNotification('Failed to toggle payment status', 'error');
    }
  };

  const handleDeletePayment = async (paymentId) => {
    if (!window.confirm('Are you sure you want to delete this payment record?')) return;
    try {
      await PaymentService.delete(paymentId);
      triggerNotification('Payment record deleted successfully', 'success');
      fetchPayments();
    } catch (error) {
      triggerNotification('Failed to delete payment record', 'error');
    }
  };

  const filteredPayments = payments.filter(pay => {
    if (statusFilter === 'all') return true;
    return pay.status === statusFilter;
  });

  const paidCount = payments.filter(p => p.status === 'lunas').length;
  const unpaidCount = payments.filter(p => p.status === 'belum').length;

  const formatRupiah = (val) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(val);
  const getMonthName = (m) => ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1];

  return (
    <div className="space-y-6">
      {/* Control Bar */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
        <div className="flex flex-wrap gap-3 items-center flex-1">
          {/* Month Selector */}
          <select
            className="bg-white border border-slate-200 rounded-xl py-2 px-3.5 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all cursor-pointer"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value === 'all' ? 'all' : parseInt(e.target.value))}
          >
            <option value="all">All Months</option>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>{getMonthName(i + 1)}</option>
            ))}
          </select>

          {/* Year Selector */}
          <select
            className="bg-white border border-slate-200 rounded-xl py-2 px-3.5 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all cursor-pointer"
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value === 'all' ? 'all' : parseInt(e.target.value))}
          >
            <option value="all">All Years</option>
            {[-2, -1, 0, 1, 2].map(offset => {
              const yr = new Date().getFullYear() + offset;
              return <option key={yr} value={yr}>{yr}</option>;
            })}
          </select>

          {/* Status Filter Pills */}
          <div className="flex gap-1.5 bg-slate-100 rounded-xl p-1">
            {[
              { key: 'all', label: `All (${payments.length})` },
              { key: 'lunas', label: `Paid (${paidCount})` },
              { key: 'belum', label: `Unpaid (${unpaidCount})` },
            ].map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setStatusFilter(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${statusFilter === key
                  ? 'bg-white text-slate-800 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
                  }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <button
          className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm py-2 px-4 rounded-xl shadow-sm shadow-indigo-600/10 cursor-pointer transition-all shrink-0"
          onClick={handleOpenAddModal}
        >
          <Plus className="w-4 h-4" /> Collect Payment
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[300px] text-slate-400">
          <Activity className="w-12 h-12 text-indigo-600 animate-pulse mb-3" />
          <h3 className="text-slate-800 font-bold text-lg">Loading payments...</h3>
          <p className="text-sm mt-1">Querying billing and fee collection records.</p>
        </div>
      ) : filteredPayments.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center max-w-md mx-auto">
          <DollarSign className="w-12 h-12 text-slate-300 stroke-1 mx-auto mb-3" />
          <h3 className="text-slate-800 font-bold text-lg mb-1">No Payments Logged</h3>
          <p className="text-sm text-slate-400">No billing records found for the selected filter period.</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200/60 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  <th className="p-4">House</th>
                  <th className="p-4">Resident</th>
                  <th className="p-4">Fee Type</th>
                  <th className="p-4">Billing Period</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Paid Date</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-600">
                {filteredPayments.map(pay => {
                  const houseNum = pay.rumah?.house_number || 'N/A';
                  const residentName = pay.penghuni?.full_name || pay.resident?.full_name || 'Unknown';
                  const feeName = pay.jenisIuran?.name || pay.jenis_iuran?.name || pay.feeType?.name || 'Fee';
                  return (
                    <tr key={pay.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-4">
                        <span className="flex items-center gap-1.5 font-bold text-slate-800">
                          <Home className="w-3.5 h-3.5 text-slate-400" />
                          {houseNum}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className="flex items-center gap-1.5 text-slate-600">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          {residentName}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className="inline-block bg-sky-50 text-sky-700 border border-sky-100 text-[11px] font-semibold px-2 py-0.5 rounded-lg">
                          {feeName}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className="flex items-center gap-1.5 text-xs font-medium">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {getMonthName(pay.month)} {pay.year}
                        </span>
                      </td>
                      <td className="p-4 font-bold text-slate-800">{formatRupiah(pay.amount)}</td>
                      <td className="p-4 text-xs text-slate-500">{pay.paid_at || '—'}</td>
                      <td className="p-4">
                        <span className={`inline-block text-[11px] font-bold px-2.5 py-1 rounded-lg ${pay.status === 'lunas'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                          : 'bg-rose-50 text-rose-700 border border-rose-100'
                          }`}>
                          {pay.status === 'lunas' ? 'Paid (Lunas)' : 'Unpaid (Belum)'}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            className={`flex items-center gap-1 py-1.5 px-3 rounded-lg text-xs font-bold cursor-pointer transition-all ${pay.status === 'lunas'
                              ? 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                              : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              }`}
                            onClick={() => handleToggleStatus(pay)}
                            style={{ minWidth: '90px' }}
                          >
                            {pay.status === 'lunas'
                              ? <><X className="w-3 h-3" /> Unmark</>
                              : <><Check className="w-3 h-3" /> Mark Paid</>
                            }
                          </button>
                          <button
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 cursor-pointer transition-colors"
                            onClick={() => handleDeletePayment(pay.id)}
                            title="Delete Record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: RECORD PAYMENT */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-slide-up flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-md font-bold text-slate-800">Record New Payment</h2>
              <button className="text-slate-400 hover:text-slate-600 cursor-pointer" onClick={() => setIsAddModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePayment} className="overflow-y-auto flex-1 flex flex-col">
              <div className="p-5 space-y-4">
                {/* House */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">House (Rumah)</label>
                  <select
                    className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all cursor-pointer"
                    value={formData.rumah_id}
                    onChange={(e) => handleHouseChange(e.target.value)}
                    required
                  >
                    <option value="">— Select a House —</option>
                    {houses.map(h => (
                      <option key={h.id} value={h.id}>
                        House {h.house_number} ({h.status === 'dihuni' ? 'Occupied' : 'Vacant'})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Resident */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Resident (Penghuni)</label>
                  <select
                    className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all cursor-pointer"
                    value={formData.penghuni_id}
                    onChange={(e) => setFormData({ ...formData, penghuni_id: e.target.value })}
                    required
                  >
                    <option value="">— Select a Resident —</option>
                    {residents.map(r => (
                      <option key={r.id} value={r.id}>{r.full_name}</option>
                    ))}
                  </select>
                  <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-1">
                    <Info className="w-3 h-3" />
                    Choosing a house auto-selects its active resident.
                  </p>
                </div>

                {/* Fee Type */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Fee Type (Jenis Iuran)</label>
                  <select
                    className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all cursor-pointer"
                    value={formData.jenis_iuran_id}
                    onChange={(e) => setFormData({ ...formData, jenis_iuran_id: e.target.value, pay_annual: false })}
                    required
                  >
                    {feeTypes.map(f => (
                      <option key={f.id} value={f.id}>{f.name} - {formatRupiah(f.defaultAmount)}</option>
                    ))}
                  </select>
                </div>

                {/* Month / Year */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Month</label>
                    <select
                      className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all cursor-pointer"
                      value={formData.month}
                      onChange={(e) => setFormData({ ...formData, month: parseInt(e.target.value) })}
                      disabled={formData.pay_annual}
                      required
                    >
                      {Array.from({ length: 12 }, (_, i) => (
                        <option key={i + 1} value={i + 1}>{getMonthName(i + 1)}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Year</label>
                    <input
                      type="number"
                      className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all"
                      value={formData.year}
                      onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
                      required
                    />
                  </div>
                </div>

                {/* Annual toggle (only for Kebersihan) */}
                {formData.jenis_iuran_id === '1' && (
                  <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 space-y-1">
                    <label className="flex items-center gap-2.5 cursor-pointer text-sm font-semibold text-indigo-800">
                      <input
                        type="checkbox"
                        className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                        checked={formData.pay_annual}
                        onChange={(e) => setFormData({ ...formData, pay_annual: e.target.checked })}
                      />
                      Pay Annually (Kebersihan Only)
                    </label>
                    <p className="text-[11px] text-indigo-600/80 ml-6 flex items-start gap-1.5">
                      <AlertCircle className="w-3 h-3 shrink-0 mt-0.5" />
                      Creates 12 payment entries for all months of the selected year.
                    </p>
                  </div>
                )}

                {/* Status */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Payment Status</label>
                    <select
                      className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all cursor-pointer"
                      value={formData.status}
                      onChange={(e) => setFormData({
                        ...formData,
                        status: e.target.value,
                        paid_at: e.target.value === 'lunas' ? new Date().toISOString().split('T')[0] : ''
                      })}
                    >
                      <option value="belum">Unpaid (Belum)</option>
                      <option value="lunas">Paid (Lunas)</option>
                    </select>
                  </div>
                  {formData.status === 'lunas' && (
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Payment Date</label>
                      <input
                        type="date"
                        className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all"
                        value={formData.paid_at}
                        onChange={(e) => setFormData({ ...formData, paid_at: e.target.value })}
                        required
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 p-4 border-t border-slate-100 bg-slate-50 mt-auto">
                <button type="button" className="bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 py-2 px-4 rounded-xl cursor-pointer font-semibold text-sm transition-all" onClick={() => setIsAddModalOpen(false)}>Cancel</button>
                <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white py-2 px-4 rounded-xl cursor-pointer font-semibold text-sm transition-all">Log Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Payments;
