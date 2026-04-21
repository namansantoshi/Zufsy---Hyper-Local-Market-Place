import React, { useEffect, useState } from 'react';
import {
    View, Text, StyleSheet, FlatList, TouchableOpacity, Image, Alert, ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../theme/colors';
import { getListingsBySeller, deleteListing, updateListing } from '../services/listingService';
import { getCurrentUser } from '../services/authService';

const TABS = ['Active', 'Pending', 'Rejected'];

export default function SellerDashboardScreen({ navigation }) {
    const insets = useSafeAreaInsets();
    const [activeTab, setActiveTab] = useState('Active');
    const [listings, setListings] = useState([]);
    const [loading, setLoading] = useState(true);
    const user = getCurrentUser();

    useEffect(() => { loadListings(); }, []);

    const loadListings = async () => {
        setLoading(true);
        const data = await getListingsBySeller(user.uid);
        setListings(data);
        setLoading(false);
    };

    const filtered = listings.filter(l => l.status?.toLowerCase() === activeTab.toLowerCase());

    const handleDelete = (id) => {
        Alert.alert('Delete Listing', 'Are you sure you want to delete this listing?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete', style: 'destructive', onPress: async () => {
                    await deleteListing(id);
                    setListings(prev => prev.filter(l => l.id !== id));
                }
            },
        ]);
    };

    const statusColor = (status) => ({
        active: colors.statusActive, pending: colors.statusPending, rejected: colors.statusRejected
    })[status?.toLowerCase()] || colors.textMuted;

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <MaterialIcons name="arrow-back" size={22} color={colors.text} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>My Listings</Text>
                <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
                    <Image source={require('../../assets/logo.png')} style={styles.logoMark} resizeMode="contain" />
                </TouchableOpacity>
            </View>

            {/* Stats */}
            <View style={styles.statsRow}>
                {TABS.map(tab => {
                    const count = listings.filter(l => l.status?.toLowerCase() === tab.toLowerCase()).length;
                    return (
                        <View key={tab} style={styles.stat}>
                            <Text style={[styles.statNum, { color: statusColor(tab) }]}>{count}</Text>
                            <Text style={styles.statLabel}>{tab}</Text>
                        </View>
                    );
                })}
            </View>

            {/* Tabs */}
            <View style={styles.tabs}>
                {TABS.map(tab => (
                    <TouchableOpacity
                        key={tab}
                        style={[styles.tab, activeTab === tab && styles.tabActive]}
                        onPress={() => setActiveTab(tab)}
                    >
                        <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>{tab}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            {loading ? (
                <View style={styles.centered}><ActivityIndicator color={colors.primary} /></View>
            ) : (
                <FlatList
                    data={filtered}
                    keyExtractor={item => item.id}
                    contentContainerStyle={{ padding: 16, paddingBottom: 30 }}
                    ListEmptyComponent={
                        <View style={styles.centered}>
                            <Text style={styles.emptyEmoji}>📦</Text>
                            <Text style={styles.emptyText}>No {activeTab.toLowerCase()} listings</Text>
                        </View>
                    }
                    renderItem={({ item }) => (
                        <View style={styles.listingCard}>
                            {item.images?.[0] ? (
                                <Image source={{ uri: item.images[0] }} style={styles.listingImg} />
                            ) : (
                                <View style={[styles.listingImg, styles.listingImgPlaceholder]}>
                                    <MaterialIcons name="image" size={24} color={colors.textMuted} />
                                </View>
                            )}
                            <View style={styles.listingInfo}>
                                <Text style={styles.listingTitle} numberOfLines={2}>{item.title}</Text>
                                <Text style={styles.listingPrice}>₹{item.price}</Text>
                                <View style={[styles.statusBadge, { backgroundColor: statusColor(item.status) + '20', borderColor: statusColor(item.status) }]}>
                                    <Text style={[styles.statusText, { color: statusColor(item.status) }]}>● {item.status}</Text>
                                </View>
                            </View>
                            <View style={styles.actions}>
                                <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(item.id)}>
                                    <MaterialIcons name="delete-outline" size={20} color={colors.error} />
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
    headerTitle: { flex: 1, fontSize: 20, fontWeight: '800', color: colors.text },
    logoMark: { width: 32, height: 32 },
    statsRow: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 16, gap: 0 },
    stat: { flex: 1, alignItems: 'center' },
    statNum: { fontSize: 28, fontWeight: '800' },
    statLabel: { fontSize: 11, color: colors.textMuted },
    tabs: { flexDirection: 'row', marginHorizontal: 16, backgroundColor: colors.surface, borderRadius: radius.md, padding: 4, marginBottom: 12 },
    tab: { flex: 1, paddingVertical: 9, alignItems: 'center', borderRadius: radius.sm },
    tabActive: { backgroundColor: colors.primary },
    tabText: { fontSize: 13, color: colors.textSecondary, fontWeight: '600' },
    tabTextActive: { color: colors.black, fontWeight: '800' },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 60 },
    emptyEmoji: { fontSize: 44, marginBottom: 10 },
    emptyText: { fontSize: 15, color: colors.textSecondary },
    listingCard: { flexDirection: 'row', gap: 12, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12, marginBottom: 10, alignItems: 'center' },
    listingImg: { width: 72, height: 72, borderRadius: radius.sm, backgroundColor: colors.surface2 },
    listingImgPlaceholder: { justifyContent: 'center', alignItems: 'center' },
    listingInfo: { flex: 1 },
    listingTitle: { fontSize: 13, color: colors.text, fontWeight: '600', marginBottom: 4 },
    listingPrice: { fontSize: 16, fontWeight: '800', color: colors.primary, marginBottom: 6 },
    statusBadge: { alignSelf: 'flex-start', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1 },
    statusText: { fontSize: 11, fontWeight: '700' },
    actions: { alignItems: 'center', gap: 8 },
    deleteBtn: { padding: 6 },
});
