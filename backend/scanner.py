"""
Enhanced Network Scanner Module
Multiple scan techniques for reliable device discovery.
"""

import xml.etree.ElementTree as ET
import subprocess
import os
import socket
import struct
import json
from datetime import datetime
from typing import List, Dict, Any, Optional
from concurrent.futures import ThreadPoolExecutor, as_completed

# Directory for scan output files
SCAN_OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "scan_output")
os.makedirs(SCAN_OUTPUT_DIR, exist_ok=True)


def get_local_subnet() -> str:
    """Auto-detect the local network subnet."""
    try:
        # Get local IP by connecting to external address (doesn't actually connect)
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        local_ip = s.getsockname()[0]
        s.close()
        
        # Assume /24 subnet
        parts = local_ip.split('.')
        subnet = f"{parts[0]}.{parts[1]}.{parts[2]}.0/24"
        return subnet
    except Exception as e:
        print(f"Could not detect subnet: {e}")
        return "192.168.1.0/24"


def run_nmap_arp_scan(subnet: str) -> Optional[str]:
    """
    Run Nmap ARP ping scan (fastest, most reliable on local network).
    """
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    output_file = os.path.join(SCAN_OUTPUT_DIR, f"arp_scan_{timestamp}.xml")
    
    cmd = [
        "nmap",
        "-sn",           # No port scan
        "-PR",           # ARP ping only
        "--min-rate=100",  # Faster scan
        "-T4",           # Aggressive timing
        subnet,
        "-oX", output_file
    ]
    
    try:
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            timeout=180
        )
        
        if result.returncode == 0 and os.path.exists(output_file):
            return output_file
        else:
            print(f"ARP scan failed: {result.stderr}")
            return None
            
    except subprocess.TimeoutExpired:
        print("ARP scan timed out")
        return None
    except FileNotFoundError:
        print("Nmap not found")
        return None
    except Exception as e:
        print(f"ARP scan error: {e}")
        return None


def run_nmap_icmp_scan(subnet: str) -> Optional[str]:
    """
    Run Nmap ICMP ping scan as fallback.
    """
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    output_file = os.path.join(SCAN_OUTPUT_DIR, f"icmp_scan_{timestamp}.xml")
    
    cmd = [
        "nmap",
        "-sn",           # No port scan
        "-PE",           # ICMP echo ping
        "-PP",           # ICMP timestamp ping
        "-PM",           # ICMP netmask ping
        "--min-rate=50",
        "-T4",
        subnet,
        "-oX", output_file
    ]
    
    try:
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            timeout=180
        )
        
        if result.returncode == 0 and os.path.exists(output_file):
            return output_file
        return None
            
    except Exception as e:
        print(f"ICMP scan error: {e}")
        return None


def run_nmap_tcp_scan(subnet: str) -> Optional[str]:
    """
    Run Nmap TCP SYN ping on common ports for stubborn hosts.
    """
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    output_file = os.path.join(SCAN_OUTPUT_DIR, f"tcp_scan_{timestamp}.xml")
    
    cmd = [
        "nmap",
        "-sn",           # No port scan
        "-PS22,80,443,8080",  # TCP SYN ping on common ports
        "--min-rate=50",
        "-T4",
        subnet,
        "-oX", output_file
    ]
    
    try:
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            timeout=180
        )
        
        if result.returncode == 0 and os.path.exists(output_file):
            return output_file
        return None
            
    except Exception as e:
        print(f"TCP ping scan error: {e}")
        return None


def run_comprehensive_scan(subnet: str) -> Optional[str]:
    """
    Run comprehensive scan with all ping methods combined.
    This is the most reliable but slower.
    """
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    output_file = os.path.join(SCAN_OUTPUT_DIR, f"full_scan_{timestamp}.xml")
    
    cmd = [
        "nmap",
        "-sn",           # No port scan
        "-PR",           # ARP ping
        "-PE",           # ICMP echo
        "-PP",           # ICMP timestamp
        "-PS22,80,443",  # TCP SYN
        "-PA80,443",     # TCP ACK
        "-PU53",         # UDP ping
        "--min-rate=30",
        "-T4",
        subnet,
        "-oX", output_file
    ]
    
    try:
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            timeout=300  # 5 minutes for comprehensive scan
        )
        
        if result.returncode == 0 and os.path.exists(output_file):
            return output_file
        return None
            
    except Exception as e:
        print(f"Comprehensive scan error: {e}")
        return None


def run_multi_scan(subnet: str) -> List[Dict[str, Any]]:
    """
    Run multiple scan types and merge results for maximum reliability.
    """
    all_devices = {}
    
    # Run ARP scan first (fastest and most reliable on LAN)
    print(f"[1/3] Running ARP scan on {subnet}...")
    arp_file = run_nmap_arp_scan(subnet)
    if arp_file:
        devices = parse_nmap_xml(arp_file)
        for d in devices:
            all_devices[d["ip"]] = d
        print(f"  Found {len(devices)} devices via ARP")
    
    # Run ICMP scan for any missed devices
    print(f"[2/3] Running ICMP scan on {subnet}...")
    icmp_file = run_nmap_icmp_scan(subnet)
    if icmp_file:
        devices = parse_nmap_xml(icmp_file)
        new_count = 0
        for d in devices:
            if d["ip"] not in all_devices:
                all_devices[d["ip"]] = d
                new_count += 1
            elif d.get("mac") != "Unknown" and all_devices[d["ip"]].get("mac") == "Unknown":
                all_devices[d["ip"]] = d
        print(f"  Found {new_count} additional devices via ICMP")
    
    # Run TCP ping for stubborn devices
    print(f"[3/3] Running TCP ping scan on {subnet}...")
    tcp_file = run_nmap_tcp_scan(subnet)
    if tcp_file:
        devices = parse_nmap_xml(tcp_file)
        new_count = 0
        for d in devices:
            if d["ip"] not in all_devices:
                all_devices[d["ip"]] = d
                new_count += 1
        print(f"  Found {new_count} additional devices via TCP ping")
    
    print(f"Total unique devices found: {len(all_devices)}")
    return list(all_devices.values())


def parse_nmap_xml(xml_path: str) -> List[Dict[str, Any]]:
    """
    Parse Nmap XML output file and extract device information.
    """
    devices = []
    
    try:
        tree = ET.parse(xml_path)
        root = tree.getroot()
        
        scan_time = root.get("startstr", datetime.now().isoformat())
        
        for host in root.findall(".//host"):
            status = host.find("status")
            if status is None or status.get("state") != "up":
                continue
            
            device = {
                "scan_time": scan_time,
                "status": "online"
            }
            
            for addr in host.findall("address"):
                addr_type = addr.get("addrtype")
                if addr_type == "ipv4":
                    device["ip"] = addr.get("addr")
                elif addr_type == "mac":
                    device["mac"] = addr.get("addr")
                    device["vendor"] = addr.get("vendor", "Unknown")
            
            # Get hostname if available
            hostnames = host.find("hostnames")
            if hostnames is not None:
                hostname = hostnames.find("hostname")
                if hostname is not None:
                    device["hostname"] = hostname.get("name")
            
            if "ip" in device:
                device.setdefault("mac", "Unknown")
                device.setdefault("vendor", "Unknown")
                devices.append(device)
                
    except ET.ParseError as e:
        print(f"XML parsing error: {e}")
    except Exception as e:
        print(f"Error parsing Nmap output: {e}")
    
    return devices


def ping_host(ip: str, timeout: float = 1.0) -> bool:
    """
    Simple ping check for a single host.
    """
    try:
        # Windows uses -n, Linux/Mac uses -c
        param = '-n' if os.name == 'nt' else '-c'
        timeout_param = '-w' if os.name == 'nt' else '-W'
        timeout_val = str(int(timeout * 1000)) if os.name == 'nt' else str(int(timeout))
        
        result = subprocess.run(
            ['ping', param, '1', timeout_param, timeout_val, ip],
            capture_output=True,
            timeout=timeout + 2
        )
        return result.returncode == 0
    except Exception:
        return False


def quick_ping_sweep(subnet: str) -> List[str]:
    """
    Quick parallel ping sweep using native ping command.
    Returns list of responding IP addresses.
    """
    # Parse subnet to get IP range
    base_ip = subnet.replace("/24", "").rsplit(".", 1)[0]
    ips = [f"{base_ip}.{i}" for i in range(1, 255)]
    
    responding = []
    
    with ThreadPoolExecutor(max_workers=50) as executor:
        future_to_ip = {executor.submit(ping_host, ip): ip for ip in ips}
        
        for future in as_completed(future_to_ip):
            ip = future_to_ip[future]
            try:
                if future.result():
                    responding.append(ip)
            except Exception:
                pass
    
    return responding


def cleanup_old_scans(max_files: int = 50):
    """
    Remove old scan files to prevent disk space issues.
    """
    try:
        files = sorted(
            [os.path.join(SCAN_OUTPUT_DIR, f) for f in os.listdir(SCAN_OUTPUT_DIR) if f.endswith('.xml')],
            key=os.path.getmtime
        )
        
        while len(files) > max_files:
            os.remove(files.pop(0))
            
    except Exception as e:
        print(f"Cleanup error: {e}")

def run_port_scan(ip: str) -> str:
    """
    Run a fast port scan on a specific IP using Nmap.
    Returns comma-separated list of open ports/services.
    """
    try:
        cmd = ["nmap", "-F", "-T4", ip, "-oX", "-"]
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
        
        if result.returncode != 0:
            return "Scan failed"
            
        root = ET.fromstring(result.stdout)
        ports = []
        
        for port in root.findall(".//port"):
            portid = port.get("portid")
            state = port.find("state").get("state")
            service = port.find("service")
            service_name = service.get("name") if service is not None else "unknown"
            
            if state == "open":
                ports.append(f"{portid} ({service_name})")
                
        return ", ".join(ports) if ports else "No open ports found"
        
    except Exception as e:
        print(f"Port scan error: {e}")
        return "Error scanning ports"


def run_speed_test() -> Dict[str, Any]:
    """
    Run internet speed test using speedtest-cli.
    """
    try:
        # Use --secure to avoid SSL issues sometimes
        cmd = ["speedtest-cli", "--json", "--secure"]
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
        
        if result.returncode != 0:
            print(f"Speedtest failed: {result.stderr}")
            return {"error": "Speedtest failed"}
            
        data = json.loads(result.stdout)
        return {
            "download": round(data["download"] / 1_000_000, 1), # Mbps
            "upload": round(data["upload"] / 1_000_000, 1),     # Mbps
            "ping": round(data["ping"], 1),                     # ms
            "isp": data["client"]["isp"],
            "server": f"{data['server']['name']}, {data['server']['country']}"
        }
        
    except Exception as e:
        print(f"Speedtest error: {e}")
        return {"error": str(e)}
