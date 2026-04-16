import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    StyleSheet,
    Text,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    Alert,
    Dimensions,
} from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_DEFAULT } from 'react-native-maps';
import Geolocation from '@react-native-community/geolocation';
import navigationService, {
    NavigationRoute,
} from '../services/navigationService';
import mapService, { Report } from '../services/mapService';

const { width, height } = Dimensions.get('window');

interface NavigationScreenProps {
    route: {
        params: {
            report: Report;
            userLocation: { lat: number; lng: number };
        };
    };
    navigation: any;
}

const NavigationScreen: React.FC<NavigationScreenProps> = ({
    route,
    navigation,
}) => {
    const { report, userLocation: initialLocation } = route.params;
    const mapRef = useRef<MapView>(null);

    const [navigationRoute, setNavigationRoute] =
        useState<NavigationRoute | null>(null);
    const [loading, setLoading] = useState(true);
    const [userLocation, setUserLocation] = useState(initialLocation);
    const [navigationStarted, setNavigationStarted] = useState(false);

    const destination = {
        lat: report.location.coordinates.coordinates[1],
        lng: report.location.coordinates.coordinates[0],
    };

    useEffect(() => {
        loadRoute();
    }, []);

    useEffect(() => {
        // Track user location during navigation
        if (navigationStarted) {
            const watchId = Geolocation.watchPosition(
                (position) => {
                    const newLocation = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                    };
                    setUserLocation(newLocation);

                    // Check proximity to destination (within 50 meters)
                    const distance = navigationService.calculateDistance(
                        newLocation,
                        destination
                    );

                    if (distance < 50) {
                        Alert.alert(
                            '🎯 Arriving Soon',
                            'You are approaching your destination!'
                        );
                    }
                },
                (error) => console.error('Location tracking error:', error),
                {
                    enableHighAccuracy: true,
                    distanceFilter: 10,
                    interval: 5000,
                }
            );

            return () => Geolocation.clearWatch(watchId);
        }
    }, [navigationStarted]);

    const loadRoute = async () => {
        try {
            console.log('🗺️ Loading navigation route...');

            const result = await navigationService.getDirections(
                userLocation,
                destination,
                'driving-car' // Can change to 'foot-walking' or 'cycling-regular'
            );

            if (result.success && result.route) {
                setNavigationRoute(result.route);

                // Fit map to show entire route
                if (mapRef.current) {
                    const coordinates = result.route.coordinates.map((coord) => ({
                        latitude: coord[1],
                        longitude: coord[0],
                    }));

                    mapRef.current.fitToCoordinates(coordinates, {
                        edgePadding: { top: 100, right: 50, bottom: 300, left: 50 },
                        animated: true,
                    });
                }
            } else {
                Alert.alert('Route Error', result.error || 'Failed to load route');
            }
        } catch (error: any) {
            console.error('Load route error:', error);
            Alert.alert('Error', 'Failed to load navigation route');
        } finally {
            setLoading(false);
        }
    };

    const handleStartNavigation = () => {
        setNavigationStarted(true);
        Alert.alert(
            'Navigation Started',
            'Follow the directions below. Your location will be tracked.'
        );
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#2563EB" />
                <Text style={styles.loadingText}>Loading route...</Text>
            </View>
        );
    }

    if (!navigationRoute) {
        return (
            <View style={styles.errorContainer}>
                <Text style={styles.errorText}>❌ Unable to load route</Text>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                >
                    <Text style={styles.backButtonText}>Go Back</Text>
                </TouchableOpacity>
            </View>
        );
    }

    // Convert route coordinates for Polyline
    const routeCoordinates = navigationRoute.coordinates.map((coord) => ({
        latitude: coord[1],
        longitude: coord[0],
    }));

    return (
        <View style={styles.container}>
            {/* Map with Route */}
            <MapView
                ref={mapRef}
                provider={PROVIDER_DEFAULT}
                style={styles.map}
                followsUserLocation={navigationStarted}
                showsCompass={true}
            >
                {/* Route Polyline */}
                <Polyline
                    coordinates={routeCoordinates}
                    strokeColor="#2563EB"
                    strokeWidth={4}
                />

                {/* Custom Animated User Marker (Like Google Maps / Domino's) */}
                {userLocation && (
                    <Marker
                        coordinate={{
                            latitude: userLocation.lat,
                            longitude: userLocation.lng,
                        }}
                        anchor={{ x: 0.5, y: 0.5 }}
                        flat={true}
                    >
                        <View style={styles.userMarker}>
                            <View style={styles.userMarkerInner}>
                                <Text style={styles.userMarkerIcon}>🚶</Text>
                            </View>
                            {/* Pulse Ring */}
                            <View style={styles.userMarkerPulse} />
                        </View>
                    </Marker>
                )}

                {/* Destination Marker */}
                <Marker
                    coordinate={{
                        latitude: destination.lat,
                        longitude: destination.lng,
                    }}
                    pinColor={mapService.getMarkerColor(report.severity)}
                    title={report.title}
                    description="Destination"
                />
            </MapView>

            {/* Navigation Info Card */}
            <View style={styles.infoCard}>
                <View style={styles.routeInfo}>
                    <View style={styles.infoItem}>
                        <Text style={styles.infoValue}>
                            {navigationService.formatDistance(navigationRoute.distance)}
                        </Text>
                        <Text style={styles.infoLabel}>Distance</Text>
                    </View>

                    <View style={styles.divider} />

                    <View style={styles.infoItem}>
                        <Text style={styles.infoValue}>
                            {navigationService.formatDuration(navigationRoute.duration)}
                        </Text>
                        <Text style={styles.infoLabel}>Duration</Text>
                    </View>
                </View>

                {/* Destination Info */}
                <View style={styles.destinationInfo}>
                    <Text style={styles.destinationTitle}>{report.title}</Text>
                    <Text style={styles.destinationAddress}>
                        📍 {report.location.address}
                    </Text>
                </View>

                {/* Start Navigation Button */}
                {!navigationStarted && (
                    <TouchableOpacity
                        style={styles.startButton}
                        onPress={handleStartNavigation}
                    >
                        <Text style={styles.startButtonText}>▶ Start Navigation</Text>
                    </TouchableOpacity>
                )}

                {navigationStarted && (
                    <View style={styles.navigationActive}>
                        <Text style={styles.navigationActiveText}>
                            🧭 Navigation Active
                        </Text>
                    </View>
                )}
            </View>

            {/* Turn-by-Turn Instructions */}
            <View style={styles.instructionsCard}>
                <Text style={styles.instructionsTitle}>
                    Directions ({navigationRoute.instructions.length} steps)
                </Text>

                <ScrollView style={styles.instructionsList}>
                    {navigationRoute.instructions.map((step, index) => (
                        <View key={index} style={styles.instructionItem}>
                            <View style={styles.stepNumber}>
                                <Text style={styles.stepNumberText}>{index + 1}</Text>
                            </View>

                            <View style={styles.instructionContent}>
                                <Text style={styles.instructionText}>{step.instruction}</Text>
                                <Text style={styles.instructionDistance}>
                                    {navigationService.formatDistance(step.distance)}
                                </Text>
                            </View>
                        </View>
                    ))}

                    {/* Final Step */}
                    <View style={styles.finalStep}>
                        <Text style={styles.finalStepText}>🎯 Arrive at destination</Text>
                    </View>
                </ScrollView>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F3F4F6',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#F3F4F6',
    },
    loadingText: {
        marginTop: 12,
        fontSize: 16,
        color: '#6B7280',
    },
    errorContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#F3F4F6',
        padding: 20,
    },
    errorText: {
        fontSize: 18,
        color: '#DC2626',
        marginBottom: 20,
    },
    backButton: {
        backgroundColor: '#2563EB',
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 8,
    },
    backButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
    map: {
        width: width,
        height: height * 0.4,
    },
    infoCard: {
        backgroundColor: 'white',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
    },
    routeInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-around',
        marginBottom: 16,
    },
    infoItem: {
        alignItems: 'center',
    },
    infoValue: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#2563EB',
    },
    infoLabel: {
        fontSize: 12,
        color: '#6B7280',
        marginTop: 4,
    },
    divider: {
        width: 1,
        height: 40,
        backgroundColor: '#E5E7EB',
    },
    destinationInfo: {
        marginBottom: 16,
    },
    destinationTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1F2937',
        marginBottom: 4,
    },
    destinationAddress: {
        fontSize: 14,
        color: '#6B7280',
    },
    startButton: {
        backgroundColor: '#2563EB',
        paddingVertical: 14,
        borderRadius: 8,
        alignItems: 'center',
    },
    startButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
    navigationActive: {
        backgroundColor: '#10B981',
        paddingVertical: 12,
        borderRadius: 8,
        alignItems: 'center',
    },
    navigationActiveText: {
        color: 'white',
        fontSize: 15,
        fontWeight: 'bold',
    },
    instructionsCard: {
        flex: 1,
        backgroundColor: 'white',
        padding: 16,
    },
    instructionsTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1F2937',
        marginBottom: 12,
    },
    instructionsList: {
        flex: 1,
    },
    instructionItem: {
        flexDirection: 'row',
        marginBottom: 16,
        alignItems: 'flex-start',
    },
    stepNumber: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: '#2563EB',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    stepNumberText: {
        color: 'white',
        fontSize: 14,
        fontWeight: 'bold',
    },
    instructionContent: {
        flex: 1,
    },
    instructionText: {
        fontSize: 15,
        color: '#1F2937',
        marginBottom: 2,
    },
    instructionDistance: {
        fontSize: 13,
        color: '#6B7280',
    },
    finalStep: {
        backgroundColor: '#F3F4F6',
        padding: 16,
        borderRadius: 8,
        alignItems: 'center',
        marginTop: 8,
    },
    finalStepText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#10B981',
    },
    // Animated User Marker Styles (Like Google Maps / Domino's Tracker)
    userMarker: {
        width: 60,
        height: 60,
        justifyContent: 'center',
        alignItems: 'center',
    },
    userMarkerInner: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#2563EB',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.4,
        shadowRadius: 5,
        elevation: 10,
        borderWidth: 3,
        borderColor: '#FFFFFF',
    },
    userMarkerIcon: {
        fontSize: 28,
    },
    userMarkerPulse: {
        position: 'absolute',
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: '#2563EB',
        opacity: 0.2,
    },
});

export default NavigationScreen;
