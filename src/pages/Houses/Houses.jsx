import { useState, useEffect } from 'react';
import { 
  Home, 
  Plus, 
  Search, 
  Trash2, 
  Edit, 
  UserCheck, 
  UserMinus, 
  Eye, 
  MapPin, 
  Calendar,
  X,
  Activity
} from 'lucide-react';
import { HouseService, ResidentService } from '../../Services/api';

function Houses({ triggerNotification }) {
  const [houses, setHouses] = useState([]);
  const [residents, setResidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);

  // Active items state
  const [selectedHouse, setSelectedHouse] = useState(null);
  const [houseDetails, setHouseDetails] = useState(null);
  
  // Forms state
  const [formData, setFormData] = useState({
    house_number: '',
    address: '',
    status: 'tidak_dihuni'
  });
  const [assignData, setAssignData] = useState({
    penghuni_id: '',
    start_date: new Date().toISOString().split('T')[0]
  });

  const [detailTab, setDetailTab] = useState('residents');

  useEffect(() => {
    fetchHouses();
    fetchResidents();
  }, []);

  const fetchHouses = async () => {
    try {
      setLoading(true);
      const data = await HouseService.getAll();
      setHouses(data);
    } catch (error) {
      triggerNotification('Failed to fetch houses data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchResidents = async () => {
    try {
      const data = await ResidentService.getAll();
      setResidents(data);
    } catch (error) {
      console.error('Failed to fetch residents', error);
    }
  };

  const handleCreateOpen = () => {
    setSelectedHouse(null);
    setFormData({
      house_number: '',
      address: '',
      status: 'tidak_dihuni'
    });
    setIsFormModalOpen(true);
  };

  const handleEditOpen = (house) => {
    setSelectedHouse(house);
    setFormData({
      house_number: house.house_number,
      address: house.address || '',
      status: house.status
    });
    setIsFormModalOpen(true);
  };

  const handleSaveHouse = async (e) => {
    e.preventDefault();
    if (!formData.house_number.trim()) {
      triggerNotification('House number is required', 'error');
      return;
    }
    
    try {
      if (selectedHouse) {
        await HouseService.update(selectedHouse.id, formData);
        triggerNotification('House updated successfully', 'success');
      } else {
        await HouseService.create(formData);
        triggerNotification('House created successfully', 'success');
      }
      setIsFormModalOpen(false);
      fetchHouses();
    } catch (error) {
      const errorMsg = error.response?.data?.errors?.house_number?.[0] || 'Validation error saving house details';
      triggerNotification(errorMsg, 'error');
    }
  };

  const handleDetailOpen = async (house) => {
    setSelectedHouse(house);
    setDetailTab('residents');
    try {
      const detailed = await HouseService.get(house.id);
      setHouseDetails(detailed);
      setIsDetailModalOpen(true);
    } catch (error) {
      triggerNotification('Failed to fetch house detailed history', 'error');
    }
  };

  const handleAssignOpen = (house) => {
    setSelectedHouse(house);
    setAssignData({
      penghuni_id: '',
      start_date: new Date().toISOString().split('T')[0]
    });
    setIsAssignModalOpen(true);
  };

  const handleSaveAssign = async (e) => {
    e.preventDefault();
    if (!assignData.penghuni_id) {
      triggerNotification('Please select a resident', 'error');
      return;
    }
    try {
      await HouseService.assignResident(selectedHouse.id, assignData);
      triggerNotification('Resident assigned to house successfully', 'success');
      setIsAssignModalOpen(false);
      fetchHouses();
    } catch (error) {
      triggerNotification('Failed to assign resident to house', 'error');
    }
  };

  const handleUnassign = async (house) => {
    if (!window.confirm(`Are you sure you want to unassign the resident from House ${house.house_number}?`)) {
      return;
    }
    try {
      await HouseService.unassignResident(house.id);
      triggerNotification('Resident unassigned successfully', 'success');
      fetchHouses();
    } catch (error) {
      triggerNotification('Failed to unassign resident', 'error');
    }
  };

  const handleDeleteHouse = async (house) => {
    if (!window.confirm(`Are you sure you want to delete House ${house.house_number}? This action cannot be undone.`)) {
      return;
    }
    try {
      await HouseService.delete(house.id);
      triggerNotification('House deleted successfully', 'success');
      fetchHouses();
    } catch (error) {
      triggerNotification('Failed to delete house', 'error');
    }
  };

  const filteredHouses = houses.filter(house => {
    const matchesSearch = 
      house.house_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (house.address && house.address.toLowerCase().includes(searchQuery.toLowerCase()));
      
    const matchesStatus = 
      statusFilter === 'all' || 
      house.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const getActiveResidentName = (house) => {
    const active = house.residents?.find(r => r.pivot?.is_active);
    return active ? active.full_name : null;
  };

  const formatRupiah = (val) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(val);
  };

  return (
    <div className="space-y-6">
      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center">
        <div className="flex flex-col sm:flex-row gap-3 flex-1 max-w-xl">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none" />
            <input 
              type="text" 
              className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 pl-10 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all" 
              placeholder="Search by house number or address..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <select 
            className="bg-white border border-slate-200 rounded-xl py-2 px-3.5 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all cursor-pointer"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="dihuni">Occupied</option>
            <option value="tidak_dihuni">Vacant</option>
          </select>
        </div>
        
        <button 
          className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm py-2 px-4 rounded-xl shadow-sm shadow-indigo-600/10 cursor-pointer transition-all"
          onClick={handleCreateOpen}
        >
          <Plus className="w-4 h-4" /> Add House
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[300px] text-slate-400">
          <Activity className="w-12 h-12 text-indigo-600 animate-pulse mb-3" />
          <h3 className="text-slate-800 font-bold text-lg">Loading houses...</h3>
          <p className="text-sm mt-1">Please wait while we query neighborhood records.</p>
        </div>
      ) : filteredHouses.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-400 max-w-md mx-auto">
          <Home className="w-12 h-12 text-slate-300 stroke-1 mx-auto mb-3" />
          <h3 className="text-slate-800 font-bold text-lg mb-1">No Houses Found</h3>
          <p className="text-sm">Try modifying your search or add a new house to the directory.</p>
        </div>
      ) : (
        /* Houses Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredHouses.map(house => {
            const activeResident = getActiveResidentName(house);
            return (
              <div key={house.id} className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xl font-extrabold text-slate-800 tracking-tight">{house.house_number}</span>
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                      house.status === 'dihuni' 
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                        : 'bg-rose-50 text-rose-700 border border-rose-100'
                    }`}>
                      {house.status === 'dihuni' ? 'Occupied' : 'Vacant'}
                    </span>
                  </div>
                  <div className="space-y-4">
                    <p className="text-xs text-slate-500 flex items-start gap-1.5 leading-relaxed min-h-[32px]">
                      <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      {house.address || 'No address provided'}
                    </p>
                    
                    {house.status === 'dihuni' && activeResident ? (
                      <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 text-sm">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Current Resident</span>
                        <span className="font-bold text-slate-700 block mt-0.5 truncate">{activeResident}</span>
                      </div>
                    ) : (
                      <div className="bg-slate-50/50 rounded-xl p-3 border border-dashed border-slate-200 text-sm text-center text-slate-400 font-medium">
                        Unoccupied (Tidak dihuni)
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2.5">
                  {/* Occupant trigger button */}
                  {house.status === 'dihuni' ? (
                    <button 
                      className="w-full flex items-center justify-center gap-2 bg-rose-50 hover:bg-rose-100/70 border border-rose-100 rounded-xl py-2 px-3 text-xs font-bold text-rose-700 cursor-pointer transition-colors"
                      onClick={() => handleUnassign(house)}
                    >
                      <UserMinus className="w-3.5 h-3.5" /> Unassign Resident
                    </button>
                  ) : (
                    <button 
                      className="w-full flex items-center justify-center gap-2 bg-indigo-50 hover:bg-indigo-100/80 border border-indigo-100/80 rounded-xl py-2 px-3 text-xs font-bold text-indigo-700 cursor-pointer transition-colors"
                      onClick={() => handleAssignOpen(house)}
                    >
                      <UserCheck className="w-3.5 h-3.5" /> Assign Resident
                    </button>
                  )}
                  
                  {/* Footer actions */}
                  <div className="flex items-center justify-end gap-1 border-t border-slate-100 pt-3">
                    <button 
                      className="p-2 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer" 
                      onClick={() => handleDetailOpen(house)} 
                      title="View Details & History"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button 
                      className="p-2 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer" 
                      onClick={() => handleEditOpen(house)} 
                      title="Edit House Details"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button 
                      className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 hover:text-rose-900 transition-colors cursor-pointer" 
                      onClick={() => handleDeleteHouse(house)} 
                      title="Delete House"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL 1: CREATE / EDIT HOUSE */}
      {isFormModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-slide-up flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-md font-bold text-slate-800">
                {selectedHouse ? `Edit House ${formData.house_number}` : 'Add New House'}
              </h2>
              <button className="text-slate-400 hover:text-slate-600 cursor-pointer" onClick={() => setIsFormModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveHouse}>
              <div className="p-5 space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">House Number</label>
                  <input 
                    type="text" 
                    className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all" 
                    placeholder="e.g. A-01" 
                    value={formData.house_number}
                    onChange={(e) => setFormData({ ...formData, house_number: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Address</label>
                  <textarea 
                    className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all" 
                    rows="3" 
                    placeholder="e.g. Jln. Example Street No. 1" 
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Status</label>
                  <select 
                    className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all cursor-pointer"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  >
                    <option value="tidak_dihuni">Vacant (Tidak Dihuni)</option>
                    <option value="dihuni">Occupied (Dihuni)</option>
                  </select>
                </div>
              </div>
              <div className="flex items-center justify-end gap-3 p-4 border-t border-slate-100 bg-slate-50">
                <button type="button" className="btn bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 py-2 px-4 rounded-xl cursor-pointer font-semibold text-sm transition-all" onClick={() => setIsFormModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn bg-indigo-600 hover:bg-indigo-700 text-white py-2 px-4 rounded-xl cursor-pointer font-semibold text-sm transition-all">Save House</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ASSIGN RESIDENT */}
      {isAssignModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-slide-up flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-md font-bold text-slate-800">Assign Resident to {selectedHouse?.house_number}</h2>
              <button className="text-slate-400 hover:text-slate-600 cursor-pointer" onClick={() => setIsAssignModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveAssign}>
              <div className="p-5 space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Choose Resident</label>
                  <select 
                    className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all cursor-pointer"
                    value={assignData.penghuni_id}
                    onChange={(e) => setAssignData({ ...assignData, penghuni_id: e.target.value })}
                    required
                  >
                    <option value="">-- Choose Resident --</option>
                    {residents.map(res => (
                      <option key={res.id} value={res.id}>
                        {res.full_name} ({res.status})
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Move-In Date</label>
                  <input 
                    type="date" 
                    className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all"
                    value={assignData.start_date}
                    onChange={(e) => setAssignData({ ...assignData, start_date: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-3 p-4 border-t border-slate-100 bg-slate-50">
                <button type="button" className="btn bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 py-2 px-4 rounded-xl cursor-pointer font-semibold text-sm transition-all" onClick={() => setIsAssignModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn bg-indigo-600 hover:bg-indigo-700 text-white py-2 px-4 rounded-xl cursor-pointer font-semibold text-sm transition-all">Assign Resident</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: HOUSE DETAILS & HISTORICAL LOGS */}
      {isDetailModalOpen && houseDetails && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden animate-slide-up flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-md font-bold text-slate-800">House {houseDetails.house_number} Details</h2>
              <button className="text-slate-400 hover:text-slate-600 cursor-pointer" onClick={() => setIsDetailModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              {/* Info panel grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 bg-slate-50 border border-slate-100 rounded-2xl p-4">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">House Number</span>
                  <span className="text-sm font-extrabold text-slate-700 mt-0.5">{houseDetails.house_number}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Current Status</span>
                  <span className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-lg mt-0.5 ${
                    houseDetails.status === 'dihuni' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                  }`}>
                    {houseDetails.status === 'dihuni' ? 'Occupied' : 'Vacant'}
                  </span>
                </div>
                <div className="sm:col-span-3">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Address</span>
                  <span className="text-sm font-bold text-slate-700 mt-0.5">{houseDetails.address || '-'}</span>
                </div>
              </div>

              {/* Tabs */}
              <div>
                <div className="flex gap-4 border-b border-slate-200 mb-4">
                  <span 
                    className={`pb-2 text-sm font-bold cursor-pointer border-b-2 transition-colors ${
                      detailTab === 'residents' 
                        ? 'border-indigo-600 text-indigo-600' 
                        : 'border-transparent text-slate-400 hover:text-slate-600'
                    }`}
                    onClick={() => setDetailTab('residents')}
                  >
                    Occupant History ({houseDetails.residents?.length || 0})
                  </span>
                  <span 
                    className={`pb-2 text-sm font-bold cursor-pointer border-b-2 transition-colors ${
                      detailTab === 'payments' 
                        ? 'border-indigo-600 text-indigo-600' 
                        : 'border-transparent text-slate-400 hover:text-slate-600'
                    }`}
                    onClick={() => setDetailTab('payments')}
                  >
                    Payment History ({houseDetails.payments?.length || 0})
                  </span>
                </div>

                {/* Tab content */}
                {detailTab === 'residents' ? (
                  <div className="border border-slate-200/60 rounded-xl overflow-hidden">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                          <th className="p-3">Resident Name</th>
                          <th className="p-3">Move-in Date</th>
                          <th className="p-3">Move-out Date</th>
                          <th className="p-3">Occupancy Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-600">
                        {houseDetails.residents && houseDetails.residents.length > 0 ? (
                          houseDetails.residents.map((res, i) => (
                            <tr key={i} className="hover:bg-slate-50/50">
                              <td className="p-3 font-semibold text-slate-800">{res.full_name}</td>
                              <td className="p-3">
                                <span className="flex items-center gap-1.5">
                                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                  {res.pivot?.start_date}
                                </span>
                              </td>
                              <td className="p-3">
                                {res.pivot?.end_date ? (
                                  <span className="flex items-center gap-1.5">
                                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                    {res.pivot?.end_date}
                                  </span>
                                ) : '-'}
                              </td>
                              <td className="p-3">
                                <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-lg ${
                                  res.pivot?.is_active 
                                    ? 'bg-emerald-50 text-emerald-700' 
                                    : 'bg-slate-100 text-slate-500'
                                }`}>
                                  {res.pivot?.is_active ? 'Active' : 'Historical'}
                                </span>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan="4" className="p-8 text-center text-slate-400 font-medium">
                              No occupant history logged.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="border border-slate-200/60 rounded-xl overflow-hidden">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                          <th className="p-3">Period</th>
                          <th className="p-3">Fee Type</th>
                          <th className="p-3">Amount</th>
                          <th className="p-3">Paid Date</th>
                          <th className="p-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-600">
                        {houseDetails.payments && houseDetails.payments.length > 0 ? (
                          houseDetails.payments.map((pay, i) => (
                            <tr key={i} className="hover:bg-slate-50/50">
                              <td className="p-3 font-semibold text-slate-800">{pay.month}/{pay.year}</td>
                              <td className="p-3 text-xs">{pay.feeType?.name || pay.jenisIuran?.name || 'Iuran'}</td>
                              <td className="p-3 font-bold text-slate-700">{formatRupiah(pay.amount)}</td>
                              <td className="p-3">{pay.paid_at || '-'}</td>
                              <td className="p-3">
                                <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-lg ${
                                  pay.status === 'lunas' 
                                    ? 'bg-emerald-50 text-emerald-700' 
                                    : 'bg-rose-50 text-rose-700'
                                }`}>
                                  {pay.status === 'lunas' ? 'Paid' : 'Unpaid'}
                                </span>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan="5" className="p-8 text-center text-slate-400 font-medium">
                              No payments logged for this house.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex items-center justify-end p-4 border-t border-slate-100 bg-slate-50">
              <button 
                className="btn bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 py-2 px-4 rounded-xl cursor-pointer font-semibold text-sm transition-colors" 
                onClick={() => setIsDetailModalOpen(false)}
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Houses;
