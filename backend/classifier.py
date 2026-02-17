"""
Device classification engine.
Classifies devices based on vendor information and assigns risk levels.
"""

from typing import Dict, Any, Tuple


def classify_device(vendor: str) -> Tuple[str, str, str, str]:
    """
    Classify a device based on its vendor string.
    
    Returns:
        Tuple of (device_type, role, risk_level, os_name)
    """
    vendor_lower = vendor.lower() if vendor else ""
    
    # CCTV devices
    if "aditya" in vendor_lower or "hikvision" in vendor_lower or "dahua" in vendor_lower:
        return ("CCTV", "Security Camera", "Medium", "Embedded Linux")
    
    # Router/Network devices
    if any(x in vendor_lower for x in ["nokia", "cisco", "netgear", "tp-link", "tplink", "d-link", "dlink", "huawei", "mikrotik", "ubiquiti"]):
        return ("Router", "Network Infrastructure", "Critical", "RouterOS/Firmware")
    
    # Apple devices
    if "apple" in vendor_lower:
        return ("Endpoint", "Workstation/Mobile", "Low", "iOS/macOS")
        
    # Windows/Microsoft
    if "microsoft" in vendor_lower:
        return ("Endpoint", "Workstation", "Low", "Windows")
    
    # Linux/Raspberry Pi
    if "raspberry" in vendor_lower or "ubuntu" in vendor_lower or "linux" in vendor_lower:
        return ("IoT", "Server/IoT", "Low", "Linux")
    
    # Endpoints - Other PC manufacturers
    if any(x in vendor_lower for x in ["intel", "dell", "hp", "hewlett", "lenovo", "asus", "acer", "msi"]):
        return ("Endpoint", "Workstation", "Low", "Windows/Linux")
    
    # Mobile devices
    if any(x in vendor_lower for x in ["xiaomi", "realme", "oppo", "vivo", "oneplus", "motorola", "google", "samsung"]):
        # Samsung can be TV too, but usually mobile on office wifi
        return ("Mobile", "Mobile Device", "Low", "Android")
    
    # Printers
    if any(x in vendor_lower for x in ["canon", "epson", "brother", "xerox", "ricoh"]):
        return ("Printer", "Office Equipment", "Low", "Printer FW")
    
    # IoT devices
    if any(x in vendor_lower for x in ["espressif", "tuya", "shenzhen", "amazon", "alexa"]):
        return ("IoT", "Smart Device", "Medium", "IoT Firmware")
    
    # Unknown
    return ("Unknown", "Unknown", "Review", "Unknown")


def classify_and_enrich(device: Dict[str, Any]) -> Dict[str, Any]:
    """
    Classify a device and enrich it with type, role, risk information, and inferred OS.
    
    Args:
        device: Device dictionary with 'ip', 'vendor' keys
        
    Returns:
        Enriched device dictionary
    """
    vendor = device.get("vendor", "Unknown")
    
    # Only overwrite device_type/os if not already set (e.g. by Nmap OS detection)
    inferred_type, role, risk_level, inferred_os = classify_device(vendor)
    
    if "device_type" not in device or device["device_type"] == "Unknown":
        device["device_type"] = inferred_type
        
    if "os_name" not in device or device["os_name"] == "Unknown":
        device["os_name"] = inferred_os
        
    device["role"] = role
    device["risk_level"] = risk_level
    
    return device


def get_risk_explanation(risk_level: str, device_type: str) -> str:
    """
    Get a human-readable explanation for the risk level.
    
    Args:
        risk_level: The risk level (Critical, Medium, Low, Review)
        device_type: The type of device
        
    Returns:
        Explanation string
    """
    explanations = {
        "Critical": f"This {device_type} is classified as Critical because network infrastructure devices "
                   "are essential for network operations and could be targets for attacks.",
        "Medium": f"This {device_type} has Medium risk. These devices may have known vulnerabilities "
                 "and should be monitored regularly.",
        "Low": f"This {device_type} is a standard endpoint with Low risk. Regular security policies apply.",
        "Review": f"This device's vendor is unknown and requires manual review to assess its purpose "
                 "and security implications."
    }
    
    return explanations.get(risk_level, "Risk assessment pending.")
