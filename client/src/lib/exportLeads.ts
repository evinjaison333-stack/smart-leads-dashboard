import api from '../api/axiosInstance';

export const handleExport = async (currentFilters: Record<string, string | undefined>) => {
  try {
    const response = await api.get('/leads/export/csv', {
      responseType: 'blob',
      params: currentFilters,
    });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `leads-${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Export failed', error);
  }
};
