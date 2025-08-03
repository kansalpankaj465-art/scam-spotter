import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { Shield, Plus, Bell, MapPin, TrendingUp, AlertTriangle } from 'lucide-react-native';
import { FraudReport } from '../types/schema';
import { apiRequest } from '../lib/api';

const { width, height } = Dimensions.get('window');

export default function HomeScreen() {
  const router = useRouter();
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const { data: reports = [], refetch } = useQuery<FraudReport[]>({
    queryKey: ['/api/fraud/reports'],
    queryFn: async () => {
      const response = await apiRequest('GET', '/api/fraud/reports');
      return response.json();
    },
  });

  const { data: stats } = useQuery<{
    totalReports: number;
    todayReports: number;
    blockedScams: number;
    fraudTypeCounts: Record<string, number>;
  }>({
    queryKey: ['/api/fraud/stats'],
    queryFn: async () => {
      const response = await apiRequest('GET', '/api/fraud/stats');
      return response.json();
    },
  });

  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission denied', 'Permission to access location was denied');
        return;
      }

      let location = await Location.getCurrentPositionAsync({});
      setLocation(location);
    })();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const getFraudTypeColor = (type: string) => {
    switch (type) {
      case 'ponzi': return '#EF4444';
      case 'tax': return '#F59E0B';
      case 'phishing': return '#10B981';
      case 'job': return '#F97316';
      case 'romance': return '#8B5CF6';
      default: return '#6B7280';
    }
  };

  const getFraudTypeIcon = (type: string) => {
    switch (type) {
      case 'ponzi': return '💰';
      case 'tax': return '🏛️';
      case 'phishing': return '🎣';
      case 'job': return '💼';
      case 'romance': return '💕';
      default: return '⚠️';
    }
  };

  const formatTimeAgo = (date: string) => {
    const now = new Date();
    const reportDate = new Date(date);
    const diffMs = now.getTime() - reportDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.logo}>
            <Shield color="#ffffff" size={24} />
          </View>
          <View>
            <Text style={styles.title}>FraudRadar</Text>
            <Text style={styles.subtitle}>Real-Time Scam Protection</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.notificationButton}>
          <Bell color="#6B7280" size={24} />
          <View style={styles.notificationBadge}>
            <Text style={styles.notificationBadgeText}>3</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Stats Bar */}
      <View style={styles.statsBar}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{stats?.todayReports || 0}</Text>
          <Text style={styles.statLabel}>Reports Today</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{stats?.blockedScams || 0}</Text>
          <Text style={styles.statLabel}>Scams Blocked</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{stats?.totalReports || 0}</Text>
          <Text style={styles.statLabel}>Total Reports</Text>
        </View>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Map */}
        <View style={styles.mapContainer}>
          <MapView
            style={styles.map}
            initialRegion={{
              latitude: location?.coords.latitude || 37.7749,
              longitude: location?.coords.longitude || -122.4194,
              latitudeDelta: 0.0922,
              longitudeDelta: 0.0421,
            }}
          >
            {reports.map((report) => (
              <Marker
                key={report.id}
                coordinate={{
                  latitude: report.latitude || 37.7749 + (Math.random() - 0.5) * 0.1,
                  longitude: report.longitude || -122.4194 + (Math.random() - 0.5) * 0.1,
                }}
                pinColor={getFraudTypeColor(report.fraudType)}
                title={`${getFraudTypeIcon(report.fraudType)} ${report.fraudType}`}
                description={`${report.identifier} - ${Math.round(report.trustScore || 0)}% Trust`}
              />
            ))}
          </MapView>
          
          {/* Map Legend */}
          <View style={styles.mapLegend}>
            <Text style={styles.legendTitle}>Fraud Types</Text>
            {Object.entries(stats?.fraudTypeCounts || {}).map(([type, count]) => (
              <View key={type} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: getFraudTypeColor(type) }]} />
                <Text style={styles.legendText}>
                  {getFraudTypeIcon(type)} {type} ({count})
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Recent Reports */}
        <View style={styles.reportsSection}>
          <Text style={styles.sectionTitle}>Recent Reports</Text>
          {reports.slice(0, 10).map((report) => (
            <View key={report.id} style={styles.reportCard}>
              <View style={styles.reportHeader}>
                <View style={styles.reportType}>
                  <View style={[styles.typeDot, { backgroundColor: getFraudTypeColor(report.fraudType) }]} />
                  <Text style={styles.typeText}>{report.fraudType}</Text>
                </View>
                <Text style={styles.timeAgo}>{formatTimeAgo(report.reportedAt!)}</Text>
              </View>
              
              <Text style={styles.reportTitle}>{report.title}</Text>
              <Text style={styles.reportIdentifier}>{report.identifier}</Text>
              
              {report.description && (
                <Text style={styles.reportDescription}>{report.description}</Text>
              )}
              
              <View style={styles.reportFooter}>
                <View style={styles.voteSection}>
                  <TouchableOpacity style={styles.voteButton}>
                    <TrendingUp color="#10B981" size={16} />
                    <Text style={styles.voteText}>{report.upvotes}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.voteButton}>
                    <AlertTriangle color="#EF4444" size={16} />
                    <Text style={styles.voteText}>{report.downvotes}</Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.trustScore}>
                  {Math.round(report.trustScore || 0)}% Trust
                </Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push('/report')}
      >
        <Plus color="#ffffff" size={24} />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logo: {
    width: 40,
    height: 40,
    backgroundColor: '#3B82F6',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  subtitle: {
    fontSize: 12,
    color: '#6B7280',
  },
  notificationButton: {
    position: 'relative',
    padding: 8,
  },
  notificationBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  statsBar: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#3B82F6',
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  content: {
    flex: 1,
  },
  mapContainer: {
    height: 300,
    margin: 16,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  mapLegend: {
    position: 'absolute',
    top: 16,
    left: 16,
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  legendTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  legendText: {
    fontSize: 12,
    color: '#6B7280',
  },
  reportsSection: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  reportCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  reportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  reportType: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  typeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  typeText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
    textTransform: 'capitalize',
  },
  timeAgo: {
    fontSize: 12,
    color: '#6B7280',
  },
  reportTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  reportIdentifier: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  reportDescription: {
    fontSize: 14,
    color: '#4B5563',
    marginBottom: 12,
  },
  reportFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  voteSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  voteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
    padding: 4,
  },
  voteText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 4,
  },
  trustScore: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10B981',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    backgroundColor: '#3B82F6',
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});