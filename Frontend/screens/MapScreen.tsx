import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    StyleSheet,
    Text,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    Dimensions,
} from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT, Region } from 'react-native-maps';
import Geolocation from '@react-native-community/geolocation';
import mapService, { Report } from '../services/mapService';
import navigationService from '../services/navigationService';
import { useTheme } from '../context/ThemeContext';
import { radii, shadow } from '../theme/designTokens';

const { width, height } = Dimensions.get('window');

interface MapScreenProps {
    navigation: any;
}

const MapScreen: React.FC<MapScreenProps> = ({ navigation }) => {
    const { colors } = useTheme();
    const mapRef = useRef<MapView>(null);
    const [reports, setReports] = useState<Report[]>([]);
    const [userLocation, setUserLocation] = useState<Region | null>(null);
    const [selectedReport, setSelectedReport] = useState<Report | null>(null);
    const [loading, setLoading] = useState(true);
    const [mapReady, setMapReady] = useState(false);

    // Get user location and load nearby reports
    useEffect(() => {
        getUserLocation();
    }, []);

    const getUserLocation = () => {
        Geolocation.getCurrentPosition(
            async (position) => {
                const region: Region = {
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                    latitudeDelta: 0.05, // Zoom level
                    longitudeDelta: 0.05,
                };

                setUserLocation(region);

                // Load reports near user location
                await loadNearbyReports(
                    position.coords.latitude,
                    position.coords.longitude
                );

                setLoading(false);
            },
            (error) => {
                console.error('Location error:', error);
                Alert.alert(
                    'Location Error',
                    'Unable to get your location. Please enable GPS.'
                );
                setLoading(false);
            },
            { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
        );
    };

    const loadNearbyReports = async (lat: number, lng: number) => {
        try {
            console.log('📍 Loading reports near location...');
            const nearbyReports = await mapService.getNearbyReports(lat, lng, 10000); // 10km radius
            setReports(nearbyReports);
            console.log(`✅ Loaded ${nearbyReports.length} reports`);
        } catch (error) {
            console.error('Load reports error:', error);
        }
    };

    const handleMarkerPress = (report: Report) => {
        setSelectedReport(report);

        // Animate map to marker
        if (mapRef.current) {
            mapRef.current.animateToRegion({
                latitude: report.location.coordinates.coordinates[1],
                longitude: report.location.coordinates.coordinates[0],
                latitudeDelta: 0.01,
                longitudeDelta: 0.01,
            });
        }
    };

    const handleNavigate = () => {
        if (!selectedReport || !userLocation) return;

        navigation.navigate('Navigation', {
            report: selectedReport,
            userLocation: {
                lat: userLocation.latitude,
                lng: userLocation.longitude,
            },
        });
    };

    const handleViewDetails = () => {
        if (!selectedReport) return;
        navigation.navigate('ReportDetails', { reportId: selectedReport._id });
    };

    if (loading) {
        return (
            <View
                style={[styles.loadingContainer, { backgroundColor: colors.background }]}
            >
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={[styles.loadingText, { color: colors.secondary }]}>
                    Loading map...
                </Text>
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            {/* Map View */}
            <MapView
                ref={mapRef}
                provider={PROVIDER_DEFAULT}
                style={styles.map}
                initialRegion={userLocation || undefined}
                showsUserLocation={true}
                showsMyLocationButton={true}
                showsCompass={true}
                onMapReady={() => setMapReady(true)}
            >
                {/* Report Markers */}
                {mapReady &&
                    reports.map((report) => {
                        const coords = mapService.geoJSONToCoords(
                            report.location.coordinates.coordinates
                        );

                        return (
                            <Marker
                                key={report._id}
                                coordinate={coords}
                                pinColor={mapService.getMarkerColor(report.severity)}
                                onPress={() => handleMarkerPress(report)}
                                title={report.title}
                                description={`${report.severity} - ${report.category}`}
                            />
                        );
                    })}
            </MapView>

            {/* Selected Report Card */}
            {selectedReport && (
                <View
                    style={[
                        styles.reportCard,
                        { backgroundColor: colors.card },
                        shadow.soft,
                    ]}
                >
                    <TouchableOpacity
                        style={styles.closeButton}
                        onPress={() => setSelectedReport(null)}
                    >
                        <Text style={styles.closeButtonText}>✕</Text>
                    </TouchableOpacity>

                    <View style={styles.reportHeader}>
                        <View
                            style={[
                                styles.severityBadge,
                                {
                                    backgroundColor: mapService.getMarkerColor(
                                        selectedReport.severity
                                    ),
                                },
                            ]}
                        >
                            <Text style={styles.severityText}>{selectedReport.severity}</Text>
                        </View>
                        <Text style={[styles.categoryText, { color: colors.secondary }]}>
                        {selectedReport.category}
                    </Text>
                    </View>

                    <Text style={[styles.reportTitle, { color: colors.text }]}>
                        {selectedReport.title}
                    </Text>
                    <Text
                        style={[styles.reportDescription, { color: colors.secondary }]}
                        numberOfLines={2}
                    >
                        {selectedReport.description}
                    </Text>

                    <Text style={[styles.locationText, { color: colors.secondary }]}>
                        📍 {selectedReport.location.address}
                    </Text>

                    {userLocation && (
                        <Text style={[styles.distanceText, { color: colors.primary }]}>
                            {mapService.formatDistance(
                                navigationService.calculateDistance(
                                    { lat: userLocation.latitude, lng: userLocation.longitude },
                                    {
                                        lat: selectedReport.location.coordinates.coordinates[1],
                                        lng: selectedReport.location.coordinates.coordinates[0],
                                    }
                                )
                            )}{' '}
                            away
                        </Text>
                    )}

                    <View style={styles.buttonRow}>
                        <TouchableOpacity
                            style={[
                                styles.detailsButton,
                                { backgroundColor: colors.inputBg },
                            ]}
                            onPress={handleViewDetails}
                        >
                            <Text style={[styles.detailsButtonText, { color: colors.text }]}>
                                View Details
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[
                                styles.navigateButton,
                                { backgroundColor: colors.primary },
                            ]}
                            onPress={handleNavigate}
                        >
                            <Text style={styles.navigateButtonText}>🧭 Navigate</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            )}

            {/* Report Count Badge */}
            <View
                style={[styles.countBadge, { backgroundColor: colors.card }, shadow.soft]}
            >
                <Text style={[styles.countText, { color: colors.text }]}>
                    {reports.length} reports
                </Text>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 12,
        fontSize: 16,
    },
    map: {
        width: width,
        height: height,
    },
    reportCard: {
        position: 'absolute',
        bottom: 20,
        left: 20,
        right: 20,
        borderRadius: radii.lg,
        padding: 16,
    },
    closeButton: {
        position: 'absolute',
        top: 12,
        right: 12,
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: '#F3F4F6',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
    },
    closeButtonText: {
        fontSize: 18,
        color: '#6B7280',
        fontWeight: 'bold',
    },
    reportHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    severityBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        marginRight: 8,
    },
    severityText: {
        color: 'white',
        fontSize: 12,
        fontWeight: 'bold',
    },
    categoryText: {
        fontSize: 13,
    },
    reportTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 6,
    },
    reportDescription: {
        fontSize: 14,
        marginBottom: 8,
    },
    locationText: {
        fontSize: 13,
        marginBottom: 4,
    },
    distanceText: {
        fontSize: 13,
        fontWeight: '600',
        marginBottom: 12,
    },
    buttonRow: {
        flexDirection: 'row',
        gap: 10,
    },
    detailsButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: radii.sm,
        alignItems: 'center',
    },
    detailsButtonText: {
        fontSize: 15,
        fontWeight: '600',
    },
    navigateButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: radii.sm,
        alignItems: 'center',
    },
    navigateButtonText: {
        color: 'white',
        fontSize: 15,
        fontWeight: 'bold',
    },
    countBadge: {
        position: 'absolute',
        top: 60,
        right: 20,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: radii.pill,
    },
    countText: {
        fontSize: 13,
        fontWeight: '600',
    },
});

export default MapScreen;
