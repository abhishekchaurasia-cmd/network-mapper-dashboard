"""
Office Network Management Dashboard - FastAPI Backend
With WebSocket real-time updates and enhanced monitoring.
"""

from fastapi import FastAPI, HTTPException, BackgroundTasks, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Optional, Dict, Set
from datetime import datetime
import asyncio
import json

from models import Device, Alert, Summary, DeviceUpdate, ScanRequest, DeviceNameUpdate
from database import (
    get_all_devices, get_online_devices, get_device_by_ip,
    upsert_device, mark_device_offline, update_device_notes,
    update_device_name, update_device_ports,
    get_alerts, create_alert, acknowledge_alert,
    get_summary, get_device_type_distribution,
    get_online_history, get_new_devices_per_day, record_scan_stats
)
from scanner import (
    run_nmap_arp_scan, run_multi_scan, parse_nmap_xml,
    cleanup_old_scans, get_local_subnet, run_comprehensive_scan,
    run_port_scan, run_speed_test
)
from classifier import classify_and_enrich, get_risk_explanation


# Initialize FastAPI app
app = FastAPI(
    title="Network Monitor API",
    description="Office LAN Network Monitoring Dashboard API - Real-time WebSocket Support",
    version="3.0.0"
)

# CORS middleware for frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global flags and state
scan_in_progress = False
scan_progress = 0
scan_type = "normal"
last_scan_time = None
auto_scan_enabled = True
auto_scan_task = None

# WebSocket connection manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        print(f"WebSocket connected. Total: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        print(f"WebSocket disconnected. Total: {len(self.active_connections)}")

    async def broadcast(self, message: dict):
        """Send message to all connected clients."""
        disconnected = []
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                disconnected.append(connection)
        
        # Clean up disconnected
        for conn in disconnected:
            self.disconnect(conn)

manager = ConnectionManager()

# Configuration
AUTO_SCAN_INTERVAL = 300  # 5 minutes (in seconds)


# ============================================================
# WebSocket Endpoint
# ============================================================

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """WebSocket endpoint for real-time updates."""
    await manager.connect(websocket)
    
    # Send initial state
    try:
        await websocket.send_json({
            "type": "connection",
            "data": {
                "status": "connected",
                "scan_in_progress": scan_in_progress,
                "scan_progress": scan_progress,
                "last_scan_time": last_scan_time.isoformat() if last_scan_time else None,
                "auto_scan_enabled": auto_scan_enabled
            }
        })
        
        # Keep connection alive
        while True:
            try:
                data = await asyncio.wait_for(websocket.receive_text(), timeout=30)
                # Handle ping
                if data == "ping":
                    await websocket.send_json({"type": "pong"})
            except asyncio.TimeoutError:
                # Send heartbeat
                await websocket.send_json({"type": "heartbeat", "timestamp": datetime.now().isoformat()})
                
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        print(f"WebSocket error: {e}")
        manager.disconnect(websocket)


async def broadcast_event(event_type: str, data: dict):
    """Broadcast an event to all connected WebSocket clients."""
    await manager.broadcast({
        "type": event_type,
        "data": data,
        "timestamp": datetime.now().isoformat()
    })


# ============================================================
# Startup Events
# ============================================================

@app.on_event("startup")
async def startup_event():
    """On startup: Run an initial scan and start auto-scan scheduler."""
    global last_scan_time
    
    print("=" * 50)
    print("Network Monitor v3.0 Starting...")
    print("WebSocket real-time updates: Enabled")
    print(f"Auto-scan interval: {AUTO_SCAN_INTERVAL} seconds")
    print("=" * 50)
    
    # Run initial scan in background
    asyncio.create_task(run_initial_scan())
    
    # Start the auto-scan scheduler
    asyncio.create_task(auto_scan_scheduler())


async def auto_scan_scheduler():
    """Periodically run network scans."""
    global scan_in_progress, auto_scan_enabled
    
    # Wait for initial scan to complete
    await asyncio.sleep(60)
    
    while True:
        try:
            if auto_scan_enabled and not scan_in_progress:
                print(f"\n[Auto-Scan] Starting periodic scan at {datetime.now().strftime('%H:%M:%S')}")
                await perform_scan_async(get_local_subnet(), "normal")
            
            await asyncio.sleep(AUTO_SCAN_INTERVAL)
            
        except Exception as e:
            print(f"[Auto-Scan] Error: {e}")
            await asyncio.sleep(60)


async def run_initial_scan():
    """Run initial network discovery scan."""
    try:
        subnet = get_local_subnet()
        print(f"Detected subnet: {subnet}")
        await perform_scan_async(subnet, "normal")
        print("Initial scan complete!")
        
    except Exception as e:
        print(f"Initial scan error: {e}")


async def perform_scan_async(subnet: str, scan_mode: str = "normal"):
    """Async scan with progress updates and WebSocket broadcasts."""
    global scan_in_progress, scan_progress, scan_type, last_scan_time
    
    if scan_in_progress:
        return {"error": "Scan already in progress"}
    
    scan_in_progress = True
    scan_progress = 0
    scan_type = scan_mode
    
    # Broadcast scan started
    await broadcast_event("scan_started", {
        "type": scan_mode,
        "subnet": subnet
    })
    
    try:
        # Progress: 10%
        scan_progress = 10
        await broadcast_event("scan_progress", {"progress": 10, "stage": "Initializing..."})
        
        # Run scan based on type
        if scan_mode == "quick":
            # Quick ARP scan
            scan_progress = 30
            await broadcast_event("scan_progress", {"progress": 30, "stage": "ARP scanning..."})
            
            devices = await asyncio.get_event_loop().run_in_executor(
                None, lambda: quick_scan_sync(subnet)
            )
        elif scan_mode == "full":
            # Comprehensive scan
            scan_progress = 20
            await broadcast_event("scan_progress", {"progress": 20, "stage": "Comprehensive scan..."})
            
            devices = await asyncio.get_event_loop().run_in_executor(
                None, lambda: full_scan_sync(subnet)
            )
        else:
            # Normal multi-method scan
            scan_progress = 25
            await broadcast_event("scan_progress", {"progress": 25, "stage": "Multi-method scanning..."})
            
            devices = await asyncio.get_event_loop().run_in_executor(
                None, lambda: normal_scan_sync(subnet)
            )
        
        # Progress: 70%
        scan_progress = 70
        await broadcast_event("scan_progress", {"progress": 70, "stage": "Processing devices..."})
        
        # Process devices
        new_devices = []
        offline_devices = []
        current_online = {d["ip"] for d in get_online_devices()}
        scanned_ips = set()
        
        for device in devices:
            scanned_ips.add(device["ip"])
            
            # Check MAC change
            existing = get_device_by_ip(device["ip"])
            if existing and existing.get("mac", "Unknown") != "Unknown" and device.get("mac", "Unknown") != "Unknown":
                if existing["mac"] != device["mac"]:
                    alert_data = {
                        "type": "mac_change",
                        "ip": device["ip"],
                        "old_mac": existing["mac"],
                        "new_mac": device["mac"]
                    }
                    create_alert(
                        alert_type="mac_change",
                        device_ip=device["ip"],
                        message=f"⚠️ MAC changed: {existing['mac']} → {device['mac']}",
                        severity="warning"
                    )
                    await broadcast_event("alert", alert_data)
            
            # Classify and save
            enriched = classify_and_enrich(device)
            is_new = upsert_device(enriched)
            
            if is_new:
                new_devices.append(enriched)
                risk = enriched.get("risk_level", "Review")
                severity = "warning" if risk in ["Review", "Critical"] else "info"
                create_alert(
                    alert_type="new_device",
                    device_ip=device["ip"],
                    message=f"New device: {device['ip']} ({device.get('vendor', 'Unknown')}) - {enriched.get('device_type', 'Unknown')}",
                    severity=severity
                )
                await broadcast_event("new_device", {
                    "ip": enriched["ip"],
                    "type": enriched.get("device_type", "Unknown"),
                    "vendor": enriched.get("vendor", "Unknown")
                })
        
        # Mark offline devices
        for ip in current_online - scanned_ips:
            mark_device_offline(ip)
            offline_devices.append(ip)
            create_alert(
                alert_type="device_offline",
                device_ip=ip,
                message=f"Device offline: {ip}",
                severity="info"
            )
            await broadcast_event("device_offline", {"ip": ip})
        
        # Progress: 90%
        scan_progress = 90
        await broadcast_event("scan_progress", {"progress": 90, "stage": "Finalizing..."})
        
        # Record stats
        summary = get_summary()
        record_scan_stats(summary["online_devices"], summary["total_devices"])
        cleanup_old_scans()
        
        # Complete
        scan_progress = 100
        last_scan_time = datetime.now()
        
        await broadcast_event("scan_complete", {
            "devices_found": len(devices),
            "new_devices": len(new_devices),
            "offline_devices": len(offline_devices),
            "last_scan_time": last_scan_time.isoformat()
        })
        
        return {
            "status": "completed",
            "devices_found": len(devices),
            "new_devices": len(new_devices)
        }
        
    except Exception as e:
        print(f"Scan error: {e}")
        await broadcast_event("scan_error", {"error": str(e)})
        return {"error": str(e)}
        
    finally:
        scan_in_progress = False
        scan_progress = 0


def quick_scan_sync(subnet: str) -> List[dict]:
    """Quick ARP-only scan."""
    output_file = run_nmap_arp_scan(subnet)
    if output_file:
        return parse_nmap_xml(output_file)
    return []


def normal_scan_sync(subnet: str) -> List[dict]:
    """Normal multi-method scan."""
    return run_multi_scan(subnet)


def full_scan_sync(subnet: str) -> List[dict]:
    """Full comprehensive scan."""
    output_file = run_comprehensive_scan(subnet)
    if output_file:
        return parse_nmap_xml(output_file)
    return []


# ============================================================
# Scan Status API
# ============================================================

@app.get("/scan/status")
async def get_scan_status():
    """Get current scan status with progress."""
    return {
        "in_progress": scan_in_progress,
        "progress": scan_progress,
        "scan_type": scan_type,
        "last_scan_time": last_scan_time.isoformat() if last_scan_time else None,
        "auto_scan_enabled": auto_scan_enabled
    }


@app.post("/scan/auto")
async def toggle_auto_scan(enabled: bool = True):
    """Toggle auto-scan on/off."""
    global auto_scan_enabled
    auto_scan_enabled = enabled
    await broadcast_event("auto_scan_toggled", {"enabled": enabled})
    return {"auto_scan_enabled": auto_scan_enabled}


# ============================================================
# Scan Endpoints
# ============================================================

@app.post("/scan")
async def trigger_scan(request: ScanRequest = None, background_tasks: BackgroundTasks = None):
    """Trigger a normal network scan."""
    global scan_in_progress
    
    if scan_in_progress:
        raise HTTPException(status_code=409, detail="Scan already in progress")
    
    subnet = request.subnet if request else get_local_subnet()
    asyncio.create_task(perform_scan_async(subnet, "normal"))
    
    return {"status": "started", "type": "normal", "subnet": subnet}


@app.post("/scan/quick")
async def trigger_quick_scan(request: ScanRequest = None):
    """Trigger a quick ARP-only scan."""
    global scan_in_progress
    
    if scan_in_progress:
        raise HTTPException(status_code=409, detail="Scan already in progress")
    
    subnet = request.subnet if request else get_local_subnet()
    asyncio.create_task(perform_scan_async(subnet, "quick"))
    
    return {"status": "started", "type": "quick", "subnet": subnet}


@app.post("/scan/full")
async def trigger_full_scan(request: ScanRequest = None):
    """Trigger a comprehensive scan with all methods."""
    global scan_in_progress
    
    if scan_in_progress:
        raise HTTPException(status_code=409, detail="Scan already in progress")
    
    subnet = request.subnet if request else get_local_subnet()
    asyncio.create_task(perform_scan_async(subnet, "full"))
    
    return {"status": "started", "type": "full", "subnet": subnet}


# ============================================================
# Device Endpoints
# ============================================================

@app.get("/devices")
async def list_devices():
    """Get all devices."""
    return get_all_devices()


@app.get("/devices/online")
async def list_online_devices():
    """Get online devices only."""
    return get_online_devices()


@app.get("/devices/{ip}")
async def get_device(ip: str):
    """Get device by IP."""
    device = get_device_by_ip(ip)
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    return device


@app.patch("/devices/{ip}/notes")
async def update_notes(ip: str, update: DeviceUpdate):
    """Update device notes."""
    device = get_device_by_ip(ip)
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    
    update_device_notes(ip, update.notes)
    await broadcast_event("device_updated", {"ip": ip, "field": "notes"})
    return {"status": "updated"}


# ============================================================
# Alert Endpoints
# ============================================================

@app.get("/alerts")
async def list_alerts(limit: int = 50):
    """Get recent alerts."""
    return get_alerts(limit)


@app.post("/alerts/{alert_id}/acknowledge")
async def ack_alert(alert_id: int):
    """Acknowledge an alert."""
    acknowledge_alert(alert_id)
    await broadcast_event("alert_acknowledged", {"id": alert_id})
    return {"status": "acknowledged"}


# ============================================================
# Summary & Charts
# ============================================================

@app.get("/summary")
async def get_network_summary():
    """Get network summary with last scan time."""
    summary = get_summary()
    summary["last_scan_time"] = last_scan_time.isoformat() if last_scan_time else None
    summary["scan_in_progress"] = scan_in_progress
    summary["auto_scan_enabled"] = auto_scan_enabled
    return summary


@app.get("/charts/device-types")
async def chart_device_types():
    """Get device type distribution for pie chart."""
    return get_device_type_distribution()


@app.get("/charts/online-history")
async def chart_online_history(hours: int = 24):
    """Get online device count history."""
    return get_online_history(hours)


@app.get("/charts/new-devices")
async def chart_new_devices(days: int = 7):
    """Get new devices per day for bar chart."""
    return get_new_devices_per_day(days)


# ============================================================
# Advanced Features
# ============================================================

@app.get("/speedtest")
async def get_speedtest():
    """Run internet speed test."""
    return await asyncio.get_event_loop().run_in_executor(None, run_speed_test)


@app.post("/devices/{ip}/scan-ports")
async def scan_device_ports(ip: str):
    """Scan ports for a specific device."""
    ports = await asyncio.get_event_loop().run_in_executor(None, lambda: run_port_scan(ip))
    update_device_ports(ip, ports)
    await broadcast_event("device_updated", {"ip": ip, "field": "ports", "value": ports})
    return {"ip": ip, "open_ports": ports}


@app.patch("/devices/{ip}/name")
async def update_name(ip: str, update: DeviceNameUpdate):
    """Update custom name for a device."""
    update_device_name(ip, update.name)
    await broadcast_event("device_updated", {"ip": ip, "field": "name", "value": update.name})
    return {"status": "updated"}


@app.get("/export")
async def export_data():
    """Export all devices as JSON."""
    devices = get_all_devices()
    return {"timestamp": datetime.now().isoformat(), "devices": devices}


# ============================================================
# Health Check
# ============================================================

@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "version": "3.0.0",
        "websocket": True,
        "scan_in_progress": scan_in_progress,
        "auto_scan_enabled": auto_scan_enabled,
        "connected_clients": len(manager.active_connections)
    }
