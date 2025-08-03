import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { 
  AlertTriangle, 
  Phone, 
  MessageSquare, 
  MapPin, 
  Navigation, 
  Camera, 
  Shield,
  X 
} from 'lucide-react-native';
import { apiRequest } from '../lib/api';

const fraudTypes = [
  { value: 'phishing', label: '🎣 Phishing', icon: '🎣' },
  { value: 'ponzi', label: '💰 Investment/Ponzi', icon: '💰' },
  { value: 'tax', label: '🏛️ Tax/Loan Fraud', icon: '🏛️' },
  { value: 'job', label: '💼 Job Scam', icon: '💼' },
  { value: 'romance', label: '💕 Romance Scam', icon: '💕' },
];

export default function ReportScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  
  const [formData, setFormData] = useState({
    title: '',
    identifier: '',
    fraudType: '',
    description: '',
    latitude: null as number | null,
    longitude: null as number | null,
    address: '',
    evidenceUrl: '',
  });
  
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const reportMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest('POST', '/api/fraud/report', data);
      return response.json();
    },
    onSuccess: () => {
      Alert.alert(
        'Success',
        'Your fraud report has been submitted successfully!',
        [{ text: 'OK', onPress: () => router.back() }]
      );
      queryClient.invalidateQueries({ queryKey: ['/api/fraud/reports'] });
      queryClient.invalidateQueries({ queryKey: ['/api/fraud/stats'] });
    },
    onError: (error: any) => {
      Alert.alert('Error', error.message || 'Failed to submit report');
    },
  });

  const handleDetectLocation = async () => {
    setIsDetectingLocation(true);
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission denied', 'Permission to access location was denied');
        return;
      }

      let location = await Location.getCurrentPositionAsync({});
      setLocation(location);
      
      // Reverse geocode to get address
      let address = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });
      
      if (address[0]) {
        const addr = `${address[0].street || ''} ${address[0].city || ''}, ${address[0].region || ''}`.trim();
        setFormData(prev => ({
          ...prev,
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          address: addr,
        }));
      }
    } catch (error) {
      Alert.alert('Error', 'Could not get your location');
    } finally {
      setIsDetectingLocation(false);
    }
  };

  const handleImagePicker = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission denied', 'Permission to access photos was denied');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setSelectedImage(result.assets[0].uri);
      setFormData(prev => ({ ...prev, evidenceUrl: result.assets[0].uri }));
    }
  };

  const handleSubmit = () => {
    if (!formData.title.trim()) {
      Alert.alert('Error', 'Please enter a title');
      return;
    }
    if (!formData.identifier.trim()) {
      Alert.alert('Error', 'Please enter phone number, email, or URL');
      return;
    }
    if (!formData.fraudType) {
      Alert.alert('Error', 'Please select a fraud type');
      return;
    }

    reportMutation.mutate(formData);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Title Field */}
        <View style={styles.fieldContainer}>
          <View style={styles.labelContainer}>
            <AlertTriangle color="#EF4444" size={20} />
            <Text style={styles.label}>Report Title</Text>
          </View>
          <TextInput
            style={styles.textInput}
            placeholder="e.g., Fake Bank Call, Phishing Email"
            value={formData.title}
            onChangeText={(text) => setFormData(prev => ({ ...prev, title: text }))}
          />
        </View>

        {/* Fraud Type Selection */}
        <View style={styles.fieldContainer}>
          <View style={styles.labelContainer}>
            <Shield color="#F59E0B" size={20} />
            <Text style={styles.label}>Fraud Type</Text>
          </View>
          <View style={styles.fraudTypeGrid}>
            {fraudTypes.map((type) => (
              <TouchableOpacity
                key={type.value}
                style={[
                  styles.fraudTypeButton,
                  formData.fraudType === type.value && styles.fraudTypeButtonSelected
                ]}
                onPress={() => setFormData(prev => ({ ...prev, fraudType: type.value }))}
              >
                <Text style={styles.fraudTypeIcon}>{type.icon}</Text>
                <Text style={[
                  styles.fraudTypeText,
                  formData.fraudType === type.value && styles.fraudTypeTextSelected
                ]}>
                  {type.label.replace(/^.+ /, '')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Contact Information */}
        <View style={styles.fieldContainer}>
          <View style={styles.labelContainer}>
            <Phone color="#3B82F6" size={20} />
            <Text style={styles.label}>Phone/Email/URL</Text>
          </View>
          <TextInput
            style={styles.textInput}
            placeholder="e.g., +1-555-123-4567 or suspicious@scam.com"
            value={formData.identifier}
            onChangeText={(text) => setFormData(prev => ({ ...prev, identifier: text }))}
            autoCapitalize="none"
          />
        </View>

        {/* Location Detection */}
        <View style={styles.fieldContainer}>
          <View style={styles.labelContainer}>
            <MapPin color="#10B981" size={20} />
            <Text style={styles.label}>Location</Text>
          </View>
          
          <TouchableOpacity
            style={styles.locationButton}
            onPress={handleDetectLocation}
            disabled={isDetectingLocation}
          >
            <Navigation color="#3B82F6" size={20} />
            <Text style={styles.locationButtonText}>
              {isDetectingLocation ? 'Detecting...' : 'Auto-Detect Location'}
            </Text>
          </TouchableOpacity>
          
          {formData.address && (
            <View style={styles.locationResult}>
              <Text style={styles.locationResultText}>📍 {formData.address}</Text>
            </View>
          )}
        </View>

        {/* Description */}
        <View style={styles.fieldContainer}>
          <View style={styles.labelContainer}>
            <MessageSquare color="#8B5CF6" size={20} />
            <Text style={styles.label}>Description</Text>
          </View>
          <TextInput
            style={[styles.textInput, styles.textArea]}
            placeholder="Describe what happened..."
            value={formData.description}
            onChangeText={(text) => setFormData(prev => ({ ...prev, description: text }))}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>

        {/* Evidence Upload */}
        <View style={styles.fieldContainer}>
          <View style={styles.labelContainer}>
            <Camera color="#6366F1" size={20} />
            <Text style={styles.label}>Evidence (Optional)</Text>
          </View>
          
          {!selectedImage ? (
            <TouchableOpacity style={styles.uploadButton} onPress={handleImagePicker}>
              <Camera color="#6B7280" size={32} />
              <Text style={styles.uploadButtonText}>Upload Screenshot or Photo</Text>
              <Text style={styles.uploadButtonSubtext}>PNG, JPG up to 5MB</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.imagePreview}>
              <Image source={{ uri: selectedImage }} style={styles.previewImage} />
              <TouchableOpacity
                style={styles.removeImageButton}
                onPress={() => {
                  setSelectedImage(null);
                  setFormData(prev => ({ ...prev, evidenceUrl: '' }));
                }}
              >
                <X color="#ffffff" size={16} />
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitButton, reportMutation.isPending && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={reportMutation.isPending}
        >
          <Shield color="#ffffff" size={20} />
          <Text style={styles.submitButtonText}>
            {reportMutation.isPending ? 'Submitting...' : 'Submit Report'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  fieldContainer: {
    marginBottom: 24,
  },
  labelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginLeft: 8,
  },
  textInput: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#111827',
  },
  textArea: {
    height: 100,
  },
  fraudTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  fraudTypeButton: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fraudTypeButtonSelected: {
    borderColor: '#3B82F6',
    backgroundColor: '#EBF4FF',
  },
  fraudTypeIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  fraudTypeText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    textAlign: 'center',
  },
  fraudTypeTextSelected: {
    color: '#3B82F6',
  },
  locationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
  },
  locationButtonText: {
    fontSize: 16,
    color: '#374151',
    marginLeft: 8,
  },
  locationResult: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#10B981',
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
  },
  locationResultText: {
    fontSize: 14,
    color: '#059669',
  },
  uploadButton: {
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: '#D1D5DB',
    borderStyle: 'dashed',
    borderRadius: 8,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadButtonText: {
    fontSize: 16,
    color: '#374151',
    marginTop: 8,
  },
  uploadButtonSubtext: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  imagePreview: {
    position: 'relative',
    backgroundColor: '#ffffff',
    borderRadius: 8,
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: 200,
    resizeMode: 'cover',
  },
  removeImageButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#EF4444',
    borderRadius: 16,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitButton: {
    flexDirection: 'row',
    backgroundColor: '#3B82F6',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    marginBottom: 32,
  },
  submitButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  submitButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginLeft: 8,
  },
});