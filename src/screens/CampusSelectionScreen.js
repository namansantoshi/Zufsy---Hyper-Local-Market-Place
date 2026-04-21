import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, TextInput, TouchableOpacity,
    FlatList, Alert, ActivityIndicator, Image, StatusBar,
    Modal, KeyboardAvoidingView, Platform, ScrollView
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { colors, spacing, radius } from '../theme/colors';
import { setUserCampus, getCurrentUser } from '../services/authService';

const POPULAR_CAMPUSES = [
    { name: 'NIT Bhopal', location: 'Bhopal, Madhya Pradesh', type: 'Engineering' },
    { name: 'IIT Bombay', location: 'Mumbai, Maharashtra', type: 'Engineering' },
    { name: 'IIT Delhi', location: 'New Delhi, Delhi', type: 'Engineering' },
    { name: 'IIT Madras', location: 'Chennai, Tamil Nadu', type: 'Engineering' },
    { name: 'BITS Pilani', location: 'Pilani, Rajasthan', type: 'University' },
    { name: 'SRCC (DU)', location: 'New Delhi, Delhi', type: 'Commerce' },
    { name: 'VIT Vellore', location: 'Vellore, Tamil Nadu', type: 'Engineering' },
    { name: 'Manipal IT', location: 'Manipal, Karnataka', type: 'Engineering' },
    { name: 'IIT Kharagpur', location: 'Kharagpur, West Bengal', type: 'Engineering' },
    { name: 'Christ University', location: 'Bangalore, Karnataka', type: 'University' },
];

const ALL_CAMPUSES = [
    'NIT Bhopal', 'IIT Bombay', 'IIT Delhi', 'IIT Madras', 'IIT Kharagpur', 'IIT Kanpur',
    'IIT Roorkee', 'IIT Hyderabad', 'IIT Guwahati', 'IIT BHU', 'IIT Indore',
    'NIT Trichy', 'NIT Warangal', 'NIT Surathkal', 'NIT Calicut', 'NIT Rourkela',
    'BITS Pilani', 'BITS Goa', 'BITS Hyderabad',
    'SRCC (DU)', 'Hindu College (DU)', 'St. Stephens (DU)',
    'LSR (DU)', 'Miranda House (DU)', 'Ramjas College (DU)',
    'Mumbai University', 'Anna University', 'Osmania University',
    'Jadavpur University', 'VIT Vellore', 'SRM Chennai',
    'Manipal Institute of Technology', 'Christ University Bangalore',
    'NMIMS Mumbai', 'Symbiosis Pune', 'Amity University Noida',
    'LPU Punjab', 'Chandigarh University', 'KIIT Bhubaneswar',
    'Thapar Patiala', 'PSG Tech Coimbatore', 'RVCE Bangalore',
    'PES University Bangalore', 'MSRIT Bangalore', 'BMS College Bangalore',
    'Jamia Millia Islamia', 'BHU Varanasi', 'AMU Aligarh',
    'IISC Bangalore', 'ISI Kolkata', 'BITS Pilani Dubai',
];


export default function CampusSelectionScreen({ navigation, onDone }) {
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(false);
    const [locLoading, setLocLoading] = useState(false);
    const [customModal, setCustomModal] = useState(false);
    const [customCampus, setCustomCampus] = useState('');
    const [customLoc, setCustomLoc] = useState('');
    const insets = useSafeAreaInsets();

    const filtered = search.length > 0
        ? ALL_CAMPUSES.filter(c => c.toLowerCase().includes(search.toLowerCase()))
            .map(c => ({ name: c, location: 'India' }))
        : POPULAR_CAMPUSES;

    const handleConfirm = async (selected) => {
        if (!selected) return;
        setLoading(true);
        try {
            const user = getCurrentUser();
            if (!user) throw new Error("No user found");
            await setUserCampus(user.uid, selected);
            onDone();
        } catch (err) {
            console.error(err);
            Alert.alert('Update Failed', 'We couldn\'t save your campus. Please check your internet connection and try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleUseCurrentLocation = async () => {
        setLocLoading(true);
        try {
            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission Denied', 'ZUFSY needs location access to find your campus.');
                return;
            }

            let location = await Location.getCurrentPositionAsync({});
            let address = await Location.reverseGeocodeAsync({
                latitude: location.coords.latitude,
                longitude: location.coords.longitude
            });

            if (address && address[0]) {
                const place = address[0].name || address[0].district || address[0].city;
                // Since we don't have a Google Places API for colleges, 
                // we'll just suggest the city name as their area.
                Alert.alert(
                    'Location Found', 
                    `You are near ${place}. Do you want to set your campus manually for better accuracy?`,
                    [
                        { text: 'Set Manually', style: 'cancel' },
                        { text: 'Proceed', onPress: () => handleConfirm(place) }
                    ]
                );
            }
        } catch (err) {
            Alert.alert('Error', 'Could not get your location.');
        } finally {
            setLocLoading(false);
        }
    };

    const handleAddCustom = async () => {
        if (!customCampus.trim()) return Alert.alert('Missing Name', 'Please enter your campus name.');
        setCustomModal(false);
        await handleConfirm(customCampus.trim());
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="#F6F7F9" />

            {/* Header */}
            <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
                <View style={styles.logoRow}>
                    <View style={styles.logoIconBox}>
                        <MaterialIcons name="school" size={20} color={colors.black} />
                    </View>
                    <Text style={styles.logoText}>ZUFSY</Text>
                </View>
            </View>

            <ScrollView 
                showsVerticalScrollIndicator={false} 
                contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
            >
                {/* Hero Section */}
                <View style={styles.hero}>
                    <View style={styles.badge}>
                        <MaterialIcons name="near-me" size={12} color={colors.primary} />
                        <Text style={styles.badgeText}>NEARBY CAMPUS</Text>
                    </View>
                    <Text style={styles.title}>Where are you {'\n'}
                        <Text style={styles.titleHighlight}>studying?</Text>
                    </Text>
                    <Text style={styles.subtitle}>Select your university to see items listed by students near you.</Text>
                </View>

                {/* Operations */}
                <View style={styles.ops}>
                    <View style={styles.searchBox}>
                        <MaterialIcons name="search" size={22} color={colors.textMuted} />
                        <TextInput
                            style={styles.searchInput}
                            value={search}
                            onChangeText={setSearch}
                            placeholder=""
                            placeholderTextColor={colors.textMuted}
                        />
                    </View>

                    <TouchableOpacity 
                        style={styles.locationBtn} 
                        onPress={handleUseCurrentLocation}
                        disabled={locLoading}
                        activeOpacity={0.8}
                    >
                        {locLoading ? (
                            <ActivityIndicator color={colors.black} size="small" />
                        ) : (
                            <>
                                <MaterialIcons name="my-location" size={20} color={colors.black} />
                                <Text style={styles.locationText}>Use My Current Location</Text>
                            </>
                        )}
                    </TouchableOpacity>
                </View>

                {/* List Header */}
                <View style={styles.listHeader}>
                    <Text style={styles.listSectionTitle}>
                        {search.length > 0 ? "SEARCH RESULTS" : "POPULAR IN INDIA"}
                    </Text>
                    <View style={styles.hLine} />
                </View>

                {/* List */}
                {loading ? (
                    <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} size="large" />
                ) : (
                    <View style={styles.campusGrid}>
                        {filtered.map((item, idx) => (
                            <TouchableOpacity 
                                key={idx}
                                style={styles.campusCard}
                                onPress={() => handleConfirm(item.name)}
                                activeOpacity={0.7}
                            >
                                <View style={styles.campusIcon}>
                                    <MaterialIcons name="apartment" size={24} color={colors.primary} />
                                </View>
                                <View style={styles.campusInfo}>
                                    <Text style={styles.campusName} numberOfLines={1}>{item.name}</Text>
                                    <Text style={styles.campusSub}>{item.location || 'India'}</Text>
                                </View>
                                <MaterialIcons name="chevron-right" size={20} color={colors.border} />
                            </TouchableOpacity>
                        ))}
                    </View>
                )}

                {/* Custom Add Trigger */}
                <TouchableOpacity 
                    style={styles.addStatic} 
                    onPress={() => setCustomModal(true)}
                >
                    <Text style={styles.addStaticText}>Can't find your campus? </Text>
                    <Text style={styles.addStaticLink}>Add it now</Text>
                </TouchableOpacity>
            </ScrollView>

            {/* Modal for Custom Campus */}
            <Modal
                visible={customModal}
                transparent
                animationType="slide"
                onRequestClose={() => setCustomModal(false)}
            >
                <KeyboardAvoidingView 
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={styles.modalOverlay}
                >
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Add Your Campus</Text>
                            <TouchableOpacity onPress={() => setCustomModal(false)}>
                                <MaterialIcons name="close" size={24} color={colors.text} />
                            </TouchableOpacity>
                        </View>
                        <Text style={styles.modalSub}>Enter your college name to join the ZUFSY community there.</Text>
                        
                        <TextInput
                            style={styles.modalInput}
                            placeholder=""
                            value={customCampus}
                            onChangeText={setCustomCampus}
                            autoFocus
                        />
                        
                        <TouchableOpacity style={styles.saveBtn} onPress={handleAddCustom}>
                            <Text style={styles.saveBtnText}>Continue</Text>
                        </TouchableOpacity>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F6F7F9' },
    header: { paddingHorizontal: 24, paddingVertical: 12 },
    logoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    logoIconBox: { width: 36, height: 36, backgroundColor: colors.primary, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
    logoText: { fontSize: 22, fontWeight: '900', color: colors.text, letterSpacing: -0.5 },
    
    hero: { paddingHorizontal: 24, paddingTop: 20, paddingBottom: 30 },
    badge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,215,0,0.1)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, alignSelf: 'flex-start', marginBottom: 16 },
    badgeText: { fontSize: 10, fontWeight: '800', color: colors.primary, letterSpacing: 1 },
    title: { fontSize: 34, fontWeight: '900', color: colors.text, lineHeight: 40, letterSpacing: -0.5 },
    titleHighlight: { color: colors.primary },
    subtitle: { fontSize: 15, color: colors.textSecondary, marginTop: 12, lineHeight: 22 },

    ops: { paddingHorizontal: 24, gap: 16, marginBottom: 30 },
    searchBox: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: radius.lg, paddingHorizontal: 16, height: 56, borderWidth: 1, borderColor: colors.border },
    searchInput: { flex: 1, fontSize: 16, color: colors.text, fontWeight: '500' },
    locationBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: colors.primary, borderRadius: radius.lg, height: 56 },
    locationText: { fontSize: 16, fontWeight: '800', color: colors.black },

    listHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 24, marginBottom: 20 },
    listSectionTitle: { fontSize: 11, fontWeight: '800', color: colors.textMuted, letterSpacing: 1.5 },
    hLine: { flex: 1, height: 1, backgroundColor: colors.border },

    campusGrid: { paddingHorizontal: 24, gap: 12 },
    campusCard: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#fff', borderRadius: radius.md, padding: 16, borderWidth: 1, borderColor: colors.border },
    campusIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,215,0,0.1)', justifyContent: 'center', alignItems: 'center' },
    campusInfo: { flex: 1 },
    campusName: { fontSize: 15, fontWeight: '700', color: colors.text },
    campusSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },

    addStatic: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 30, paddingVertical: 20 },
    addStaticText: { fontSize: 14, color: colors.textMuted },
    addStaticLink: { fontSize: 14, fontWeight: '800', color: colors.primary },

    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 24, paddingBottom: 40 },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    modalTitle: { fontSize: 22, fontWeight: '800', color: colors.text },
    modalSub: { fontSize: 14, color: colors.textSecondary, marginBottom: 24, lineHeight: 20 },
    modalInput: { backgroundColor: colors.surface, borderRadius: radius.md, padding: 16, fontSize: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 24 },
    saveBtn: { backgroundColor: colors.primary, height: 56, borderRadius: radius.md, justifyContent: 'center', alignItems: 'center' },
    saveBtnText: { fontSize: 16, fontWeight: '800', color: colors.black },
});

