/**
 * Custom hook for fetching and managing device data
 */

import { useState, useEffect, useCallback } from 'react';
import { getDevices, getSummary, getAlerts, getDeviceTypesChart, getOnlineHistoryChart, getNewDevicesChart, acknowledgeAlert } from '../api/api';

export function useDevices() {
    const [devices, setDevices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchDevices = useCallback(async () => {
        try {
            const data = await getDevices();
            setDevices(data);
            setError(null);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDevices();
        const interval = setInterval(fetchDevices, 30000); // Refresh every 30 seconds
        return () => clearInterval(interval);
    }, [fetchDevices]);

    return { devices, loading, error, refetch: fetchDevices };
}

export function useSummary() {
    const [summary, setSummary] = useState({
        total_devices: 0,
        online_devices: 0,
        offline_devices: 0,
        cctv_count: 0,
        unknown_devices: 0,
        routers: 0,
        endpoints: 0,
        pending_alerts: 0,
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchSummary = useCallback(async () => {
        try {
            const data = await getSummary();
            setSummary(data);
            setError(null);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchSummary();
        const interval = setInterval(fetchSummary, 30000);
        return () => clearInterval(interval);
    }, [fetchSummary]);

    return { summary, loading, error, refetch: fetchSummary };
}

export function useAlerts() {
    const [alerts, setAlerts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchAlerts = useCallback(async () => {
        try {
            const data = await getAlerts();
            setAlerts(data);
            setError(null);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    const handleAcknowledge = useCallback(async (alertId) => {
        try {
            await acknowledgeAlert(alertId);
            setAlerts(prev => prev.map(a =>
                a.id === alertId ? { ...a, acknowledged: 1 } : a
            ));
        } catch (err) {
            console.error('Failed to acknowledge alert:', err);
        }
    }, []);

    useEffect(() => {
        fetchAlerts();
        const interval = setInterval(fetchAlerts, 30000);
        return () => clearInterval(interval);
    }, [fetchAlerts]);

    return { alerts, loading, error, refetch: fetchAlerts, acknowledge: handleAcknowledge };
}

export function useChartData() {
    const [deviceTypes, setDeviceTypes] = useState([]);
    const [onlineHistory, setOnlineHistory] = useState([]);
    const [newDevices, setNewDevices] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchChartData() {
            try {
                const [typesRes, historyRes, newRes] = await Promise.all([
                    getDeviceTypesChart(),
                    getOnlineHistoryChart(),
                    getNewDevicesChart(),
                ]);

                // API returns arrays directly, or might have .data property
                setDeviceTypes(Array.isArray(typesRes) ? typesRes : (typesRes.data || []));
                setOnlineHistory(Array.isArray(historyRes) ? historyRes : (historyRes.data || []));
                setNewDevices(Array.isArray(newRes) ? newRes : (newRes.data || []));
            } catch (err) {
                console.error('Failed to fetch chart data:', err);
            } finally {
                setLoading(false);
            }
        }

        fetchChartData();
        const interval = setInterval(fetchChartData, 60000); // Refresh every minute
        return () => clearInterval(interval);
    }, []);

    return { deviceTypes, onlineHistory, newDevices, loading };
}
