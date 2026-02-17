/**
 * WebSocket hook for real-time updates
 */

import { useState, useEffect, useRef, useCallback } from 'react';

const WS_URL = `ws://${window.location.hostname}:8000/ws`;

export function useWebSocket() {
    const [isConnected, setIsConnected] = useState(false);
    const [lastMessage, setLastMessage] = useState(null);
    const [scanProgress, setScanProgress] = useState(0);
    const [scanStage, setScanStage] = useState('');
    const [isScanning, setIsScanning] = useState(false);
    const [lastScanTime, setLastScanTime] = useState(null);
    const [autoScanEnabled, setAutoScanEnabled] = useState(true);
    const [events, setEvents] = useState([]);

    const ws = useRef(null);
    const reconnectTimeout = useRef(null);
    const pingInterval = useRef(null);

    const connect = useCallback(() => {
        try {
            ws.current = new WebSocket(WS_URL);

            ws.current.onopen = () => {
                console.log('WebSocket connected');
                setIsConnected(true);

                // Start ping interval
                pingInterval.current = setInterval(() => {
                    if (ws.current?.readyState === WebSocket.OPEN) {
                        ws.current.send('ping');
                    }
                }, 25000);
            };

            ws.current.onmessage = (event) => {
                try {
                    const message = JSON.parse(event.data);
                    setLastMessage(message);

                    // Handle different message types
                    switch (message.type) {
                        case 'connection':
                            setIsScanning(message.data.scan_in_progress);
                            setScanProgress(message.data.scan_progress || 0);
                            setAutoScanEnabled(message.data.auto_scan_enabled);
                            if (message.data.last_scan_time) {
                                setLastScanTime(new Date(message.data.last_scan_time));
                            }
                            break;

                        case 'scan_started':
                            setIsScanning(true);
                            setScanProgress(0);
                            setScanStage('Starting...');
                            addEvent('scan', `${message.data.type} scan started`);
                            break;

                        case 'scan_progress':
                            setScanProgress(message.data.progress);
                            setScanStage(message.data.stage);
                            break;

                        case 'scan_complete':
                            setIsScanning(false);
                            setScanProgress(100);
                            setScanStage('Complete');
                            if (message.data.last_scan_time) {
                                setLastScanTime(new Date(message.data.last_scan_time));
                            }
                            addEvent('success', `Scan complete: ${message.data.devices_found} devices found`);
                            setTimeout(() => setScanProgress(0), 2000);
                            break;

                        case 'scan_error':
                            setIsScanning(false);
                            setScanProgress(0);
                            addEvent('error', `Scan failed: ${message.data.error}`);
                            break;

                        case 'new_device':
                            addEvent('new', `New device: ${message.data.ip} (${message.data.type})`);
                            break;

                        case 'device_offline':
                            addEvent('offline', `Device offline: ${message.data.ip}`);
                            break;

                        case 'alert':
                            addEvent('warning', `Alert: ${message.data.type} - ${message.data.ip}`);
                            break;

                        case 'auto_scan_toggled':
                            setAutoScanEnabled(message.data.enabled);
                            addEvent('info', `Auto-scan ${message.data.enabled ? 'enabled' : 'disabled'}`);
                            break;

                        case 'heartbeat':
                        case 'pong':
                            // Ignore heartbeat/pong
                            break;

                        default:
                            console.log('Unknown message type:', message.type);
                    }
                } catch (e) {
                    console.error('Failed to parse WebSocket message:', e);
                }
            };

            ws.current.onclose = () => {
                console.log('WebSocket disconnected');
                setIsConnected(false);
                clearInterval(pingInterval.current);

                // Reconnect after 3 seconds
                reconnectTimeout.current = setTimeout(() => {
                    console.log('Attempting to reconnect...');
                    connect();
                }, 3000);
            };

            ws.current.onerror = (error) => {
                console.error('WebSocket error:', error);
            };
        } catch (e) {
            console.error('Failed to connect WebSocket:', e);
        }
    }, []);

    const addEvent = (type, message) => {
        const event = {
            id: Date.now(),
            type,
            message,
            timestamp: new Date()
        };
        setEvents(prev => [event, ...prev].slice(0, 50)); // Keep last 50 events
    };

    useEffect(() => {
        connect();

        return () => {
            clearTimeout(reconnectTimeout.current);
            clearInterval(pingInterval.current);
            if (ws.current) {
                ws.current.close();
            }
        };
    }, [connect]);

    return {
        isConnected,
        isScanning,
        scanProgress,
        scanStage,
        lastScanTime,
        autoScanEnabled,
        events,
        lastMessage
    };
}
