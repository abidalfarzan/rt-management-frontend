import { useState, useEffect } from 'react';
import { 
  Users, 
  Plus, 
  Search, 
  Trash2, 
  Edit, 
  Eye, 
  Phone, 
  User, 
  FileText, 
  Home, 
  Heart,
  Calendar,
  X,
  Activity,
  Image as ImageIcon
} from 'lucide-react';
import { ResidentService, getKtpPhotoUrl } from '../../Services/api';

function Residents({ triggerNotification }) {
  const [residents, setResidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isKtpPreviewOpen, setIsKtpPreviewOpen] = useState(false);

  // Active items state
  const [selectedResident, setSelectedResident] = useState(null);
  const [residentDetails, setResidentDetails] = useState(null);
  const [previewKtpUrl, setPreviewKtpUrl] = useState('');

  // Form inputs state
  const [formData, setFormData] = useState({
    full_name: '',
    phone_number: '',
    status: 'tetap',
    is_married: false
  });
  const [ktpPhotoFile, setKtpPhotoFile] = useState(null);
  const [ktpPhotoPreview, setKtpPhotoPreview] = useState(null);

  const [detailTab, setDetailTab] = useState('houses');

  useEffect(() => {
    fetchResidents();
  }, []);

  const fetchResidents = async () => {
    try {
      setLoading(true);
      const data = await ResidentService.getAll();
      setResidents(data);
    } catch (error) {
      triggerNotification('Failed to fetch residents list', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOpen = () => {
    setSelectedResident(null);
    setFormData({
      full_name: '',
      phone_number: '',
      status: 'tetap',
      is_married: false
    });
    setKtpPhotoFile(null);
    setKtpPhotoPreview(null);
    setIsFormModalOpen(true);
  };

  const handleEditOpen = (res) => {
    setSelectedResident(res);
    setFormData({
      full_name: res.full_name,
      phone_number: res.phone_number,
      status: res.status,
      is_married: res.is_married === 1 || res.is_married === true
    });
    setKtpPhotoFile(null);
    setKtpPhotoPreview(res.ktp_photo ? getKtpPhotoUrl(res.ktp_photo) : null);
    setIsFormModalOpen(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2048 * 1024) {
        triggerNotification('File is too large (max 2MB)', 'error');
        return;
      }
      setKtpPhotoFile(file);
      setKtpPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleSaveResident = async (e) => {
    e.preventDefault();
    if (!formData.full_name.trim()) {
      triggerNotification('Resident name is required', 'error');
      return;
    }
    if (!formData.phone_number.trim()) {
      triggerNotification('Phone number is required', 'error');
      return;
    }
    if (!selectedResident && !ktpPhotoFile) {
      triggerNotification('KTP photo is required for new residents', 'error');
      return;
    }

    try {
      const data = new FormData();
      data.append('full_name', formData.full_name);
      data.append('phone_number', formData.phone_number);
      data.append('status', formData.status);
      data.append('is_married', formData.is_married ? '1' : '0');
      
      if (ktpPhotoFile) {
        data.append('ktp_photo', ktpPhotoFile);
      }

      if (selectedResident) {
        await ResidentService.update(selectedResident.id, data);
        triggerNotification('Resident details updated successfully', 'success');
      } else {
        await ResidentService.create(data);
        triggerNotification('New resident registered successfully', 'success');
      }
      
      setIsFormModalOpen(false);
      fetchResidents();
    } catch (error) {
      const errorMsg = error.response?.data?.message || 'Error saving resident records';
      triggerNotification(errorMsg, 'error');
    }
  };

  const handleDetailOpen = async (res) => {
    setSelectedResident(res);
    setDetailTab('houses');
    try {
      const detailed = await ResidentService.get(res.id);
      setResidentDetails(detailed);
      setIsDetailModalOpen(true);
    } catch (error) {
      triggerNotification('Failed to retrieve resident details', 'error');
    }
  };

  const handleDeleteResident = async (res) => {
    if (!window.confirm(`Are you sure you want to delete resident "${res.full_name}"?`)) {
      return;
    }
    try {
      await ResidentService.delete(res.id);
      triggerNotification('Resident records deleted successfully', 'success');
      fetchResidents();
    } catch (error) {
      triggerNotification('Failed to delete resident', 'error');
    }
  };

  const openKtpZoom = (photoPath) => {
    if (!photoPath) return;
    setPreviewKtpUrl(getKtpPhotoUrl(photoPath));
    setIsKtpPreviewOpen(true);
  };

  const filteredResidents = residents.filter(res => {
    const matchesSearch = res.full_name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          res.phone_number.includes(searchQuery);
    const matchesStatus = statusFilter === 'all' || res.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getInitials = (name) => {
    return name
      .split(' ')
      .slice(0, 2)
      .map(part => part[0])
      .join('')
      .toUpperCase();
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
      {/* Filters & Actions Bar */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center">
        <div className="flex flex-col sm:flex-row gap-3 flex-1 max-w-xl">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none" />
            <input 
              type="text" 
              className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 pl-10 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all" 
              placeholder="Search by name or phone..." 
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
            <option value="tetap">Permanent</option>
            <option value="kontrak">Contract</option>
          </select>
        </div>
        
        <button 
          className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm py-2 px-4 rounded-xl shadow-sm shadow-indigo-600/10 cursor-pointer transition-all"
          onClick={handleCreateOpen}
        >
          <Plus className="w-4 h-4" /> Register Resident
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[300px] text-slate-400">
          <Activity className="w-12 h-12 text-indigo-600 animate-pulse mb-3" />
          <h3 className="text-slate-800 font-bold text-lg">Loading residents...</h3>
          <p className="text-sm mt-1">Please wait while we query community registry data.</p>
        </div>
      ) : filteredResidents.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-400 max-w-md mx-auto">
          <Users className="w-12 h-12 text-slate-300 stroke-1 mx-auto mb-3" />
          <h3 className="text-slate-800 font-bold text-lg mb-1">No Residents Registered</h3>
          <p className="text-sm">Try modifying your search or register a new resident.</p>
        </div>
      ) : (
        /* Residents Table List */
        <div className="bg-white border border-slate-200/60 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  <th className="p-4">Resident Name</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Phone Number</th>
                  <th className="p-4">Marital Status</th>
                  <th className="p-4">Housing Info</th>
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-600">
                {filteredResidents.map(res => {
                  const activeHouse = res.houses?.find(h => h.pivot?.is_active);
                  return (
                    <tr key={res.id} className="hover:bg-slate-50/50">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          {res.ktp_photo ? (
                            <img 
                              src={getKtpPhotoUrl(res.ktp_photo)} 
                              alt={res.full_name} 
                              className="w-10 h-10 rounded-full object-cover border border-slate-200 shadow-sm cursor-zoom-in"
                              onClick={() => openKtpZoom(res.ktp_photo)}
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-xs select-none">
                              {getInitials(res.full_name)}
                            </div>
                          )}
                          <div>
                            <strong className="text-slate-800 text-sm font-semibold block leading-tight">{res.full_name}</strong>
                            <span className="text-[10px] text-slate-400 font-medium block mt-0.5">ID: #{res.id}</span>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-lg ${
                          res.status === 'tetap' 
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                            : 'bg-sky-50 text-sky-700 border border-sky-100'
                        }`}>
                          {res.status === 'tetap' ? 'Permanent' : 'Contract'}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className="flex items-center gap-1.5 text-xs font-medium">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          {res.phone_number}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className="flex items-center gap-1.5 text-xs font-medium">
                          <Heart className="w-3.5 h-3.5 text-slate-400" />
                          {res.is_married ? 'Married' : 'Single'}
                        </span>
                      </td>
                      <td className="p-4">
                        {activeHouse ? (
                          <span className="inline-block bg-amber-50 text-amber-700 border border-amber-100 text-[11px] font-bold px-2 py-0.5 rounded-lg">
                            House {activeHouse.house_number}
                          </span>
                        ) : (
                          <span className="inline-block bg-slate-100 text-slate-400 text-[11px] font-semibold px-2 py-0.5 rounded-lg">
                            Unassigned
                          </span>
                        )}
                      </td>
                      <td className="p-4">
                        <div className="flex justify-center gap-1.5">
                          <button 
                            className="flex items-center gap-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900 py-1.5 px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                            onClick={() => handleDetailOpen(res)}
                          >
                            <Eye className="w-3.5 h-3.5" /> Details
                          </button>
                          <button 
                            className="p-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer transition-colors" 
                            onClick={() => handleEditOpen(res)} 
                            title="Edit Resident"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button 
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 hover:text-rose-900 cursor-pointer transition-colors" 
                            onClick={() => handleDeleteResident(res)} 
                            title="Delete Resident"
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

      {/* MODAL 1: CREATE / EDIT RESIDENT */}
      {isFormModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-slide-up flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-md font-bold text-slate-800">
                {selectedResident ? `Edit Resident: ${formData.full_name}` : 'Register New Resident'}
              </h2>
              <button className="text-slate-400 hover:text-slate-600 cursor-pointer" onClick={() => setIsFormModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleSaveResident} className="flex-1 overflow-y-auto flex flex-col justify-between">
              <div className="p-5 space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Full Name</label>
                  <input 
                    type="text" 
                    className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all" 
                    placeholder="e.g. John Doe" 
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    required
                  />
                </div>
                
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Phone Number</label>
                  <input 
                    type="text" 
                    className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all" 
                    placeholder="e.g. 081234567890" 
                    value={formData.phone_number}
                    onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Status</label>
                    <select 
                      className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all cursor-pointer"
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    >
                      <option value="tetap">Permanent (Tetap)</option>
                      <option value="kontrak">Contract (Kontrak)</option>
                    </select>
                  </div>
                  
                  <div className="flex items-center mt-6">
                    <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
                      <input 
                        type="checkbox" 
                        className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer accent-indigo-600"
                        checked={formData.is_married}
                        onChange={(e) => setFormData({ ...formData, is_married: e.target.checked })}
                      />
                      <span>Married (Menikah)</span>
                    </label>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">KTP Photo Upload</label>
                  <div className="border-2 border-dashed border-slate-200 hover:border-indigo-600 rounded-2xl p-5 text-center cursor-pointer transition-colors relative">
                    <input 
                      type="file" 
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" 
                      accept="image/*"
                      onChange={handleFileChange}
                      required={!selectedResident}
                    />
                    <ImageIcon className="w-8 h-8 text-slate-300 stroke-1 mx-auto mb-2" />
                    <p className="text-xs text-slate-500 font-semibold">
                      Drag and drop image here or <strong>click to browse</strong>
                    </p>
                    <span className="text-[10px] text-slate-400 block mt-1">
                      Supports JPG, JPEG, PNG (max 2MB)
                    </span>
                  </div>

                  {ktpPhotoPreview && (
                    <div className="mt-4 flex justify-center bg-slate-50 border border-slate-100 rounded-xl p-2">
                      <img src={ktpPhotoPreview} alt="KTP preview" className="max-h-40 rounded-lg object-contain shadow-sm" />
                    </div>
                  )}
                </div>
              </div>
              
              <div className="flex items-center justify-end gap-3 p-4 border-t border-slate-100 bg-slate-50">
                <button type="button" className="btn bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 py-2 px-4 rounded-xl cursor-pointer font-semibold text-sm transition-all" onClick={() => setIsFormModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn bg-indigo-600 hover:bg-indigo-700 text-white py-2 px-4 rounded-xl cursor-pointer font-semibold text-sm transition-all">Save Resident</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: RESIDENT DETAIL VIEW */}
      {isDetailModalOpen && residentDetails && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden animate-slide-up flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-md font-bold text-slate-800">Resident Details: {residentDetails.full_name}</h2>
              <button className="text-slate-400 hover:text-slate-600 cursor-pointer" onClick={() => setIsDetailModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                {/* KTP column */}
                <div className="sm:col-span-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">KTP Photo</span>
                  {residentDetails.ktp_photo ? (
                    <img 
                      src={getKtpPhotoUrl(residentDetails.ktp_photo)} 
                      alt="KTP" 
                      className="w-full rounded-2xl border border-slate-200 shadow-sm cursor-zoom-in hover:brightness-95 transition-all"
                      onClick={() => openKtpZoom(residentDetails.ktp_photo)}
                    />
                  ) : (
                    <div className="w-full aspect-[3/2] bg-slate-50 border border-dashed border-slate-200 flex items-center justify-center rounded-2xl text-xs text-slate-400 font-semibold">
                      No Image Uploaded
                    </div>
                  )}
                </div>

                {/* Details column */}
                <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 border border-slate-100 rounded-2xl p-4">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Full Name</span>
                    <span className="text-sm font-extrabold text-slate-700 mt-0.5">{residentDetails.full_name}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Phone Number</span>
                    <span className="text-sm font-extrabold text-slate-700 mt-0.5">{residentDetails.phone_number}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Status</span>
                    <span className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-lg mt-0.5 ${
                      residentDetails.status === 'tetap' ? 'bg-emerald-50 text-emerald-700' : 'bg-sky-50 text-sky-700'
                    }`}>
                      {residentDetails.status === 'tetap' ? 'Permanent' : 'Contract'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Marital Status</span>
                    <span className="text-sm font-bold text-slate-700 mt-0.5">{residentDetails.is_married ? 'Married' : 'Single'}</span>
                  </div>
                </div>
              </div>

              {/* Tabs */}
              <div>
                <div className="flex gap-4 border-b border-slate-200 mb-4">
                  <span 
                    className={`pb-2 text-sm font-bold cursor-pointer border-b-2 transition-colors ${
                      detailTab === 'houses' 
                        ? 'border-indigo-600 text-indigo-600' 
                        : 'border-transparent text-slate-400 hover:text-slate-600'
                    }`}
                    onClick={() => setDetailTab('houses')}
                  >
                    Housing History ({residentDetails.houses?.length || 0})
                  </span>
                  <span 
                    className={`pb-2 text-sm font-bold cursor-pointer border-b-2 transition-colors ${
                      detailTab === 'payments' 
                        ? 'border-indigo-600 text-indigo-600' 
                        : 'border-transparent text-slate-400 hover:text-slate-600'
                    }`}
                    onClick={() => setDetailTab('payments')}
                  >
                    Payments Log ({residentDetails.payments?.length || 0})
                  </span>
                </div>

                {/* Tab content */}
                {detailTab === 'houses' ? (
                  <div className="border border-slate-200/60 rounded-xl overflow-hidden">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                          <th className="p-3">House Number</th>
                          <th className="p-3">Address</th>
                          <th className="p-3">Start Date</th>
                          <th className="p-3">End Date</th>
                          <th className="p-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-600">
                        {residentDetails.houses && residentDetails.houses.length > 0 ? (
                          residentDetails.houses.map((house, i) => (
                            <tr key={i} className="hover:bg-slate-50/50">
                              <td className="p-3 font-semibold text-slate-800">House {house.house_number}</td>
                              <td className="p-3 text-xs">{house.address || '-'}</td>
                              <td className="p-3 text-xs">
                                <span className="flex items-center gap-1.5">
                                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                  {house.pivot?.start_date}
                                </span>
                              </td>
                              <td className="p-3 text-xs">
                                {house.pivot?.end_date ? (
                                  <span className="flex items-center gap-1.5">
                                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                    {house.pivot?.end_date}
                                  </span>
                                ) : '-'}
                              </td>
                              <td className="p-3">
                                <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-lg ${
                                  house.pivot?.is_active 
                                    ? 'bg-emerald-50 text-emerald-700' 
                                    : 'bg-slate-100 text-slate-500'
                                }`}>
                                  {house.pivot?.is_active ? 'Active' : 'Historical'}
                                </span>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan="5" className="p-8 text-center text-slate-400 font-medium">
                              No housing history logs.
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
                        {residentDetails.payments && residentDetails.payments.length > 0 ? (
                          residentDetails.payments.map((pay, i) => (
                            <tr key={i} className="hover:bg-slate-50/50">
                              <td className="p-3 font-semibold text-slate-800">{pay.month}/{pay.year}</td>
                              <td className="p-3 text-xs">{pay.feeType?.name || 'Iuran'}</td>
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
                              No payment transaction logs.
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

      {/* OVERLAY: ZOOMED KTP VIEWER */}
      {isKtpPreviewOpen && (
        <div 
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
          onClick={() => setIsKtpPreviewOpen(false)}
        >
          <div className="relative max-w-2xl w-full flex flex-col gap-2" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-end">
              <button 
                className="p-2 rounded-full bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                onClick={() => setIsKtpPreviewOpen(false)}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img src={previewKtpUrl} alt="Zoomed KTP" className="w-full rounded-2xl shadow-2xl object-contain max-h-[80vh]" />
          </div>
        </div>
      )}
    </div>
  );
}

export default Residents;
