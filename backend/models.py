"""
Pydantic models for API request/response schemas.
"""

from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class DeviceBase(BaseModel):
    """Base device model."""
    ip: str
    mac: Optional[str] = "Unknown"
    vendor: Optional[str] = "Unknown"
    custom_name: Optional[str] = ""
    device_type: Optional[str] = "Unknown"
    role: Optional[str] = "Unknown"
    risk_level: Optional[str] = "Review"
    os_name: Optional[str] = "Unknown"
    open_ports: Optional[str] = ""


class Device(DeviceBase):
    """Full device model with timestamps."""
    first_seen: Optional[str] = None
    last_seen: Optional[str] = None
    status: Optional[str] = "online"
    notes: Optional[str] = ""

    class Config:
        from_attributes = True


class DeviceUpdate(BaseModel):
    """Model for updating device notes."""
    notes: str


class DeviceNameUpdate(BaseModel):
    """Model for updating device name."""
    name: str


class Alert(BaseModel):
    """Alert model."""
    id: int
    alert_type: str
    device_ip: Optional[str] = None
    message: str
    severity: str = "info"
    timestamp: str
    acknowledged: int = 0

    class Config:
        from_attributes = True


class Summary(BaseModel):
    """Dashboard summary statistics."""
    total_devices: int
    online_devices: int
    offline_devices: int
    cctv_count: int
    unknown_devices: int
    routers: int
    endpoints: int
    pending_alerts: int


class ChartDataPoint(BaseModel):
    """Generic chart data point."""
    name: str
    value: int


class TimeSeriesPoint(BaseModel):
    """Time series data point."""
    timestamp: str
    online_count: int
    total_count: int


class DailyCount(BaseModel):
    """Daily count for bar charts."""
    date: str
    count: int


class ScanRequest(BaseModel):
    """Request to trigger a network scan."""
    subnet: str = "192.168.1.0/24"
