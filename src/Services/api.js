import axios from 'axios';

const api = axios.create({
    baseURL: 'http://localhost:8000/api',
    headers: {
        'Content-Type': 'application/json',
    }
});

// Helper for resolving image URLs
export const getKtpPhotoUrl = (photoPath) => {
    if (!photoPath) return null;
    // The photoPath is stored like 'ktp_photos/abc123.jpg'
    // Laravel storage link is typically available at http://localhost:8000/storage/ktp_photos/abc123.jpg
    return `http://localhost:8000/storage/${photoPath}`;
};

export const HouseService = {
    getAll: () => api.get('/houses').then(res => res.data),
    get: (id) => api.get(`/houses/${id}`).then(res => res.data),
    create: (data) => api.post('/houses', data).then(res => res.data),
    update: (id, data) => api.put(`/houses/${id}`, data).then(res => res.data),
    delete: (id) => api.delete(`/houses/${id}`).then(res => res.data),
    assignResident: (id, data) => api.post(`/houses/${id}/assign-resident`, data).then(res => res.data),
    unassignResident: (id) => api.post(`/houses/${id}/unassign-resident`).then(res => res.data)
};

export const ResidentService = {
    getAll: () => api.get('/residents').then(res => res.data),
    get: (id) => api.get(`/residents/${id}`).then(res => res.data),
    create: (formData) => api.post('/residents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }).then(res => res.data),
    update: (id, formData) => {
        // Since HTML forms and Laravel can have issues with PUT/PATCH and multipart/form-data,
        // we can use POST with a _method spoofing header/parameter if needed,
        // or just let Axios send it as PUT. Laravel's standard is POST with _method=PUT.
        // Let's support both: if formData is a FormData instance, we append _method=PUT and POST.
        if (formData instanceof FormData) {
            formData.append('_method', 'PUT');
            return api.post(`/residents/${id}`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            }).then(res => res.data);
        }
        return api.put(`/residents/${id}`, formData).then(res => res.data);
    },
    delete: (id) => api.delete(`/residents/${id}`).then(res => res.data)
};

export const PaymentService = {
    getAll: (params) => api.get('/payments', { params }).then(res => res.data),
    get: (id) => api.get(`/payments/${id}`).then(res => res.data),
    create: (data) => api.post('/payments', data).then(res => res.data),
    update: (id, data) => api.put(`/payments/${id}`, data).then(res => res.data),
    delete: (id) => api.delete(`/payments/${id}`).then(res => res.data)
};

export const ExpenseService = {
    getAll: (params) => api.get('/expenses', { params }).then(res => res.data),
    get: (id) => api.get(`/expenses/${id}`).then(res => res.data),
    create: (data) => api.post('/expenses', data).then(res => res.data),
    update: (id, data) => api.put(`/expenses/${id}`, data).then(res => res.data),
    delete: (id) => api.delete(`/expenses/${id}`).then(res => res.data)
};

export const ReportService = {
    getSummary: (year) => api.get('/reports/summary', { params: { year } }).then(res => res.data),
    getMonthlyDetail: (year, month) => api.get(`/reports/monthly/${year}/${month}`).then(res => res.data)
};

export default api;