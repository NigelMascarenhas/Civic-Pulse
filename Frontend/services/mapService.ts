import apiClient from './apiClient';

export interface Report {
    _id: string;
    title: string;
    description: string;
    imageUrl: string;
    location: {
        address: string;
        coordinates: {
            type: string;
            coordinates: [number, number]; // [lng, lat]
        };
    };
    severity: 'Low' | 'Medium' | 'High' | 'Critical';
    status: string;
    category: string;
    reportedBy: any;
    upvotes: any[];
    createdAt: string;
}

export interface MapBounds {
    southwest: { lat: number; lng: number };
    northeast: { lat: number; lng: number };
}

class MapService {
    /**
     * Get reports near a location
     * 
     * @param lat - Latitude
     * @param lng - Longitude
     * @param radius - Radius in meters (default: 5000m = 5km)
     */
    async getNearbyReports(
        lat: number,
        lng: number,
        radius: number = 5000
    ): Promise<Report[]> {
        try {
            const response = await apiClient.get(
                `/reports/nearby?lat=${lat}&lng=${lng}&radius=${radius}`
            );

            return response.data.reports || [];
        } catch (error: any) {
            console.error('Get nearby reports error:', error);
            return [];
        }
    }

    /**
     * Get reports within map bounds (visible area)
     * 
     * @param bounds - Map boundary coordinates
     */
    async getReportsInBounds(bounds: MapBounds): Promise<Report[]> {
        try {
            const { southwest, northeast } = bounds;

            const response = await apiClient.get(
                `/reports/in-bounds?` +
                `swLat=${southwest.lat}&swLng=${southwest.lng}&` +
                `neLat=${northeast.lat}&neLng=${northeast.lng}`
            );

            return response.data.reports || [];
        } catch (error: any) {
            console.error('Get reports in bounds error:', error);
            return [];
        }
    }

    /**
     * Get marker color based on severity
     */
    getMarkerColor(severity: string): string {
        switch (severity) {
            case 'Critical':
                return '#DC2626'; // Red
            case 'High':
                return '#EA580C'; // Orange
            case 'Medium':
                return '#EAB308'; // Yellow
            case 'Low':
                return '#16A34A'; // Green
            default:
                return '#6B7280'; // Gray
        }
    }

    /**
     * Get marker emoji based on category
     */
    getMarkerIcon(category: string): string {
        const icons: { [key: string]: string } = {
            Infrastructure: '🏗️',
            Streetlight: '💡',
            Garbage: '🗑️',
            Drainage: '💧',
            Electricity: '⚡',
            Water: '💦',
            Parks: '🌳',
            Trees: '🌲',
            Buildings: '🏢',
            Traffic: '🚦',
        };

        return icons[category] || '📍';
    }

    /**
     * Calculate distance between two coordinates (Haversine formula)
     */
    calculateDistance(
        point1: { lat: number; lng: number },
        point2: { lat: number; lng: number }
    ): number {
        const R = 6371e3; // Earth's radius in meters
        const φ1 = (point1.lat * Math.PI) / 180;
        const φ2 = (point2.lat * Math.PI) / 180;
        const Δφ = ((point2.lat - point1.lat) * Math.PI) / 180;
        const Δλ = ((point2.lng - point1.lng) * Math.PI) / 180;

        const a =
            Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return R * c; // Distance in meters
    }

    /**
     * Format distance for display
     */
    formatDistance(meters: number): string {
        if (meters < 1000) {
            return `${Math.round(meters)} m`;
        }
        return `${(meters / 1000).toFixed(1)} km`;
    }

    /**
     * Convert GeoJSON coordinates to map coordinates
     */
    geoJSONToCoords(coordinates: [number, number]): {
        latitude: number;
        longitude: number;
    } {
        return {
            longitude: coordinates[0],
            latitude: coordinates[1],
        };
    }

    /**
     * Get clustering configuration
     */
    getClusterConfig() {
        return {
            radius: 60, // Cluster radius in pixels
            maxZoom: 15, // Max zoom level to cluster markers
            minZoom: 0,
            extent: 512,
            nodeSize: 64,
        };
    }
}

export default new MapService();
