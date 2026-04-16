import apiClient from './apiClient';

export interface NavigationRoute {
    coordinates: [number, number][]; // Array of [lng, lat]
    distance: number; // in meters
    duration: number; // in seconds
    instructions: NavigationStep[];
}

export interface NavigationStep {
    distance: number;
    duration: number;
    instruction: string;
    type: number;
    name?: string;
}

export interface DirectionsResult {
    success: boolean;
    route?: NavigationRoute;
    error?: string;
}

class NavigationService {
    /**
     * Get directions between two points (OpenRouteService via CivicPulse API).
     */
    async getDirections(
        start: { lat: number; lng: number },
        end: { lat: number; lng: number },
        profile: 'driving-car' | 'foot-walking' | 'cycling-regular' = 'driving-car'
    ): Promise<DirectionsResult> {
        try {
            console.log('🧭 Getting directions from backend proxy...');

            const response = await apiClient.get('/navigation/directions', {
                params: {
                    startLat: start.lat,
                    startLng: start.lng,
                    endLat: end.lat,
                    endLng: end.lng,
                    profile,
                },
                timeout: 30000,
            });

            const data = response.data;

            if (!data?.success) {
                throw new Error(data?.message || 'Directions request failed');
            }

            if (!data.features || data.features.length === 0) {
                throw new Error('No route found');
            }

            const feature = data.features[0];
            const segment = feature.properties.segments[0];

            const route: NavigationRoute = {
                coordinates: feature.geometry.coordinates,
                distance: segment.distance,
                duration: segment.duration,
                instructions: segment.steps.map((step: any) => ({
                    distance: step.distance,
                    duration: step.duration,
                    instruction: step.instruction,
                    type: step.type,
                    name: step.name,
                })),
            };

            console.log('✅ Route found:', {
                distance: `${(route.distance / 1000).toFixed(1)} km`,
                duration: `${Math.round(route.duration / 60)} min`,
                steps: route.instructions.length,
            });

            return {
                success: true,
                route,
            };
        } catch (error: any) {
            console.error('Navigation error:', error);
            const msg =
                error.response?.data?.message ||
                error.message ||
                'Failed to get directions';
            return {
                success: false,
                error: msg,
            };
        }
    }

    formatDistance(meters: number): string {
        if (meters < 1000) {
            return `${Math.round(meters)} m`;
        }
        return `${(meters / 1000).toFixed(1)} km`;
    }

    formatDuration(seconds: number): string {
        const minutes = Math.round(seconds / 60);
        if (minutes < 60) {
            return `${minutes} min`;
        }
        const hours = Math.floor(minutes / 60);
        const remainingMinutes = minutes % 60;
        return `${hours}h ${remainingMinutes}m`;
    }

    calculateDistance(
        point1: { lat: number; lng: number },
        point2: { lat: number; lng: number }
    ): number {
        const R = 6371e3;
        const φ1 = (point1.lat * Math.PI) / 180;
        const φ2 = (point2.lat * Math.PI) / 180;
        const Δφ = ((point2.lat - point1.lat) * Math.PI) / 180;
        const Δλ = ((point2.lng - point1.lng) * Math.PI) / 180;

        const a =
            Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return R * c;
    }
}

export default new NavigationService();
