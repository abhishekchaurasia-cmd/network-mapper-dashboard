"""
Database module for SQLite connection and schema management.
Handles device and alert tables for network monitoring.
"""

import sqlite3
import os
from datetime import datetime
from typing import Optional, List, Dict, Any
from contextlib import contextmanager

DATABASE_PATH = os.path.join(os.path.dirname(__file__), "network_monitor.db")


def get_connection() -> sqlite3.Connection:
    """Create and return a database connection with row factory."""
    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    return conn


@contextmanager
def get_db():
    """Context manager for database connections."""
    conn = get_connection()
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_database():
    """Initialize database tables if they don't exist."""
    with get_db() as conn:
        cursor = conn.cursor()
        
        # Devices table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS devices (
                ip TEXT PRIMARY KEY,
                mac TEXT,
                vendor TEXT,
                custom_name TEXT DEFAULT '',
                device_type TEXT DEFAULT 'Unknown',
                role TEXT DEFAULT 'Unknown',
                risk_level TEXT DEFAULT 'Review',
                os_name TEXT DEFAULT 'Unknown',
                first_seen TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                last_seen TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                status TEXT DEFAULT 'online',
                notes TEXT DEFAULT '',
                open_ports TEXT DEFAULT ''
            )
        """)
        
        # Migrations
        try:
            cursor.execute("ALTER TABLE devices ADD COLUMN custom_name TEXT DEFAULT ''")
        except sqlite3.OperationalError:
            pass
            
        try:
            cursor.execute("ALTER TABLE devices ADD COLUMN open_ports TEXT DEFAULT ''")
        except sqlite3.OperationalError:
            pass
            
        # Alerts table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS alerts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                alert_type TEXT NOT NULL,
                device_ip TEXT,
                message TEXT NOT NULL,
                severity TEXT DEFAULT 'info',
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                acknowledged INTEGER DEFAULT 0
            )
        """)
        
        # Scan history table for charts
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS scan_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                online_count INTEGER DEFAULT 0,
                total_count INTEGER DEFAULT 0
            )
        """)
        
        conn.commit()


# Device Operations

def get_all_devices() -> List[Dict[str, Any]]:
    """Get all devices from the database."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM devices ORDER BY last_seen DESC")
        rows = cursor.fetchall()
        return [dict(row) for row in rows]


def get_online_devices() -> List[Dict[str, Any]]:
    """Get all online devices."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM devices WHERE status = 'online' ORDER BY last_seen DESC")
        rows = cursor.fetchall()
        return [dict(row) for row in rows]


def get_device_by_ip(ip: str) -> Optional[Dict[str, Any]]:
    """Get a specific device by IP address."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM devices WHERE ip = ?", (ip,))
        row = cursor.fetchone()
        return dict(row) if row else None


def upsert_device(device: Dict[str, Any]) -> bool:
    """Insert or update a device. Returns True if new device."""
    existing = get_device_by_ip(device['ip'])
    
    with get_db() as conn:
        cursor = conn.cursor()
        
        if existing:
            # Update existing device
            cursor.execute("""
                UPDATE devices 
                SET mac = ?, vendor = ?, device_type = ?, role = ?, 
                    risk_level = ?, os_name = ?, last_seen = ?, status = 'online'
                WHERE ip = ?
            """, (
                device.get('mac', existing['mac']),
                device.get('vendor', existing['vendor']),
                device.get('device_type', existing['device_type']),
                device.get('role', existing['role']),
                device.get('risk_level', existing['risk_level']),
                device.get('os_name', existing.get('os_name', 'Unknown')),
                datetime.now().isoformat(),
                device['ip']
            ))
            return False
        else:
            # Insert new device
            cursor.execute("""
                INSERT INTO devices (ip, mac, vendor, device_type, role, risk_level, os_name, first_seen, last_seen, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'online')
            """, (
                device['ip'],
                device.get('mac', 'Unknown'),
                device.get('vendor', 'Unknown'),
                device.get('device_type', 'Unknown'),
                device.get('role', 'Unknown'),
                device.get('risk_level', 'Review'),
                device.get('os_name', 'Unknown'),
                datetime.now().isoformat(),
                datetime.now().isoformat()
            ))
            return True


def mark_device_offline(ip: str):
    """Mark a device as offline."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("UPDATE devices SET status = 'offline' WHERE ip = ?", (ip,))


def update_device_notes(ip: str, notes: str):
    """Update notes for a device."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("UPDATE devices SET notes = ? WHERE ip = ?", (notes, ip))


def update_device_name(ip: str, name: str):
    """Update custom name for a device."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("UPDATE devices SET custom_name = ? WHERE ip = ?", (name, ip))


def update_device_ports(ip: str, ports: str):
    """Update open ports for a device."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("UPDATE devices SET open_ports = ? WHERE ip = ?", (ports, ip))


# Alert Operations

def create_alert(alert_type: str, device_ip: str, message: str, severity: str = 'info'):
    """Create a new alert."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO alerts (alert_type, device_ip, message, severity, timestamp)
            VALUES (?, ?, ?, ?, ?)
        """, (alert_type, device_ip, message, severity, datetime.now().isoformat()))


def get_alerts(limit: int = 50) -> List[Dict[str, Any]]:
    """Get recent alerts."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT * FROM alerts 
            ORDER BY timestamp DESC 
            LIMIT ?
        """, (limit,))
        rows = cursor.fetchall()
        return [dict(row) for row in rows]


def acknowledge_alert(alert_id: int):
    """Mark an alert as acknowledged."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("UPDATE alerts SET acknowledged = 1 WHERE id = ?", (alert_id,))


# Summary Operations

def get_summary() -> Dict[str, Any]:
    """Get dashboard summary statistics."""
    with get_db() as conn:
        cursor = conn.cursor()
        
        # Total devices
        cursor.execute("SELECT COUNT(*) as count FROM devices")
        total = cursor.fetchone()['count']
        
        # Online devices
        cursor.execute("SELECT COUNT(*) as count FROM devices WHERE status = 'online'")
        online = cursor.fetchone()['count']
        
        # Offline devices
        cursor.execute("SELECT COUNT(*) as count FROM devices WHERE status = 'offline'")
        offline = cursor.fetchone()['count']
        
        # CCTV count
        cursor.execute("SELECT COUNT(*) as count FROM devices WHERE device_type = 'CCTV'")
        cctv = cursor.fetchone()['count']
        
        # Unknown devices
        cursor.execute("SELECT COUNT(*) as count FROM devices WHERE device_type = 'Unknown'")
        unknown = cursor.fetchone()['count']
        
        # Routers
        cursor.execute("SELECT COUNT(*) as count FROM devices WHERE device_type = 'Router'")
        routers = cursor.fetchone()['count']
        
        # Endpoints
        cursor.execute("SELECT COUNT(*) as count FROM devices WHERE device_type = 'Endpoint'")
        endpoints = cursor.fetchone()['count']
        
        # Unacknowledged alerts
        cursor.execute("SELECT COUNT(*) as count FROM alerts WHERE acknowledged = 0")
        pending_alerts = cursor.fetchone()['count']
        
        return {
            "total_devices": total,
            "online_devices": online,
            "offline_devices": offline,
            "cctv_count": cctv,
            "unknown_devices": unknown,
            "routers": routers,
            "endpoints": endpoints,
            "pending_alerts": pending_alerts
        }


def get_device_type_distribution() -> List[Dict[str, Any]]:
    """Get device count by type for pie chart."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT device_type as name, COUNT(*) as value 
            FROM devices 
            GROUP BY device_type
        """)
        return [dict(row) for row in cursor.fetchall()]


# Scan History Operations

def record_scan_stats(online_count: int, total_count: int):
    """Record scan statistics for historical charts."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO scan_history (timestamp, online_count, total_count)
            VALUES (?, ?, ?)
        """, (datetime.now().isoformat(), online_count, total_count))


def get_online_history(hours: int = 24) -> List[Dict[str, Any]]:
    """Get online device count history for line chart."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT timestamp, online_count, total_count
            FROM scan_history
            WHERE timestamp >= datetime('now', ? || ' hours')
            ORDER BY timestamp ASC
        """, (f"-{hours}",))
        return [dict(row) for row in cursor.fetchall()]


def get_new_devices_per_day(days: int = 7) -> List[Dict[str, Any]]:
    """Get count of new devices per day for bar chart."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT DATE(first_seen) as date, COUNT(*) as count
            FROM devices
            WHERE first_seen >= datetime('now', ? || ' days')
            GROUP BY DATE(first_seen)
            ORDER BY date ASC
        """, (f"-{days}",))
        return [dict(row) for row in cursor.fetchall()]


# Initialize database on module load
init_database()
