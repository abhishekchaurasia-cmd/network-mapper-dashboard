/**
 * API client for Network Monitor backend
 */

const API_BASE = import.meta.env.VITE_API_URL || '/api';

/**
 * Fetch wrapper with error handling
 */
async function fetchAPI(endpoint, options = {}) {
    try {
        const response = await fetch(`${API_BASE}${endpoint}`, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers,
            },
            ...options,
        });

        if (!response.ok) {
            throw new Error(`API Error: ${response.status} ${response.statusText}`);
        }

        return await response.json();
    } catch (error) {
        console.error(`API call failed: ${endpoint}`, error);
        throw error;
    }
}

// Device APIs
export const getDevices = () => fetchAPI('/devices');
export const getOnlineDevices = () => fetchAPI('/devices/online');
export const getDevice = (ip) => fetchAPI(`/devices/${ip}`);
export const updateDeviceNotes = (ip, notes) =>
    fetchAPI(`/devices/${ip}/notes`, {
        method: 'PATCH',
        body: JSON.stringify({ notes }),
    });

// Alert APIs
export const getAlerts = (limit = 50) => fetchAPI(`/alerts?limit=${limit}`);
export const acknowledgeAlert = (alertId) =>
    fetchAPI(`/alerts/${alertId}/acknowledge`, { method: 'POST' });

// Summary API
export const getSummary = () => fetchAPI('/summary');

// Chart APIs
export const getDeviceTypesChart = () => fetchAPI('/charts/device-types');
export const getOnlineHistoryChart = (hours = 24) => fetchAPI(`/charts/online-history?hours=${hours}`);
export const getNewDevicesChart = (days = 7) => fetchAPI(`/charts/new-devices?days=${days}`);

// Scan APIs - Multiple scan types
export const triggerScan = (subnet = '192.168.1.0/24') =>
    fetchAPI('/scan', {
        method: 'POST',
        body: JSON.stringify({ subnet }),
    });

export const triggerQuickScan = (subnet = '192.168.1.0/24') =>
    fetchAPI('/scan/quick', {
        method: 'POST',
        body: JSON.stringify({ subnet }),
    });

export const triggerFullScan = (subnet = '192.168.1.0/24') =>
    fetchAPI('/scan/full', {
        method: 'POST',
        body: JSON.stringify({ subnet }),
    });

export const getScanStatus = () => fetchAPI('/scan/status');

// Health API
export const getHealth = () => fetchAPI('/health');

export const updateDeviceName = (ip, name) =>
    fetchAPI(`/devices/${ip}/name`, {
        method: 'PATCH',
        body: JSON.stringify({ name }),
    });

export const scanDevicePorts = (ip) =>
    fetchAPI(`/devices/${ip}/scan-ports`, {
        method: 'POST',
    });

export const getExportUrl = () => '/api/export';
