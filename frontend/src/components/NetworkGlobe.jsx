/**
 * NetworkGlobe Component - Light theme 3D rotating globe
 */

import { useEffect, useRef, useState } from 'react';
import Globe from 'react-globe.gl';

export default function NetworkGlobe({ deviceCount = 0, size = 300 }) {
    const globeRef = useRef();
    const [points, setPoints] = useState([]);
    const [arcs, setArcs] = useState([]);

    // Generate random network activity points
    useEffect(() => {
        const generatePoints = () => {
            const pts = [];
            // Add some major network hubs
            const hubs = [
                { lat: 28.6139, lng: 77.2090, city: 'Delhi' },
                { lat: 19.0760, lng: 72.8777, city: 'Mumbai' },
                { lat: 40.7128, lng: -74.0060, city: 'New York' },
                { lat: 51.5074, lng: -0.1278, city: 'London' },
                { lat: 35.6762, lng: 139.6503, city: 'Tokyo' },
                { lat: 1.3521, lng: 103.8198, city: 'Singapore' },
                { lat: -33.8688, lng: 151.2093, city: 'Sydney' },
                { lat: 37.7749, lng: -122.4194, city: 'San Francisco' },
            ];

            hubs.forEach(hub => {
                pts.push({
                    lat: hub.lat,
                    lng: hub.lng,
                    size: 0.5 + Math.random() * 0.3,
                    color: '#06B6D4',
                });
            });

            // Add random activity points based on device count
            for (let i = 0; i < Math.min(deviceCount, 15); i++) {
                pts.push({
                    lat: (Math.random() - 0.5) * 120,
                    lng: (Math.random() - 0.5) * 360,
                    size: 0.3 + Math.random() * 0.2,
                    color: Math.random() > 0.7 ? '#EC4899' : '#10B981',
                });
            }

            return pts;
        };

        const generateArcs = () => {
            const arcData = [];
            for (let i = 0; i < 6; i++) {
                arcData.push({
                    startLat: 28.6139 + (Math.random() - 0.5) * 20,
                    startLng: 77.2090 + (Math.random() - 0.5) * 20,
                    endLat: (Math.random() - 0.5) * 100,
                    endLng: (Math.random() - 0.5) * 360,
                    color: ['#06B6D4', '#10B981', '#3B82F6'][Math.floor(Math.random() * 3)],
                });
            }
            return arcData;
        };

        setPoints(generatePoints());
        setArcs(generateArcs());
    }, [deviceCount]);

    // Auto-rotate the globe
    useEffect(() => {
        if (globeRef.current) {
            const controls = globeRef.current.controls();
            controls.autoRotate = true;
            controls.autoRotateSpeed = 0.8;
            controls.enableZoom = false;

            // Set initial view towards India
            globeRef.current.pointOfView({ lat: 20, lng: 78, altitude: 2.2 }, 1000);
        }
    }, []);

    return (
        <div className="relative flex items-center justify-center">
            <Globe
                ref={globeRef}
                width={size}
                height={size}
                backgroundColor="rgba(0,0,0,0)"
                globeImageUrl="//unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
                bumpImageUrl="//unpkg.com/three-globe/example/img/earth-topology.png"
                atmosphereColor="#60A5FA"
                atmosphereAltitude={0.2}
                pointsData={points}
                pointLat="lat"
                pointLng="lng"
                pointColor="color"
                pointRadius="size"
                pointAltitude={0.02}
                arcsData={arcs}
                arcColor="color"
                arcDashLength={0.5}
                arcDashGap={0.2}
                arcDashAnimateTime={1200}
                arcStroke={0.6}
            />
        </div>
    );
}
