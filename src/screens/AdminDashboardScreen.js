import React, { useEffect, useState } from 'react';
import {
    View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, ActivityIndicator, Image,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../theme/colors';
import { getPendingListings, updateListing, deleteListing } from '../services/listingService';
import { getUserProfile, updateUserProfile } from '../services/authService';
import { createNotification } from '../services/notificationService';

const TABS = ['Pending', 'All'];

export default function AdminDashboardScreen({ navigation }) {
    const insets = useSafeAreaInsets();
    const [activeTab, setActiveTab] = useState('Pending');
    const [pending, setPending] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => { loadPending(); }, []);

    const loadPending = async () => {
        setLoading(true);
        const data = await getPendingListings();
        const enriched = await Promise.all(data.map(async (listing) => {
            const seller = listing.sellerId ? await getUserProfile(listing.sellerId) : null;
            return { ...listing, seller };
        }));
        setPending(enriched);
        setLoading(false);
    };

    const handleApprove = async (listing) => {
        await updateListing(listing.id, { status: 'active' });
        await createNotification(listing.sellerId, 'approved', `✅ Your listing "${listing.title}" has been approved and is now live!`);
        setPending(prev => prev.filter(l => l.id !== listing.id));
        Alert.alert('Approved!', `"${listing.title}" is now live.`);
    };

    const handleReject = (listing) => {
        Alert.alert(
            'Reject Listing',
            'Are you sure you want to reject this listing?',
            [
                { text: 'Cancel', style: 'cancel' },
                { 
                    text: 'Reject', 
                    style: 'destructive', 
                    onPress: () => doReject(listing, 'Does not meet guidelines') 
                },
            ]
        );
    };

    const doReject = async (listing, reason) => {
        try {
            await updateListing(listing.id, { status: 'rejected', rejectionReason: reason });
            await createNotification(listing.sellerId, 'rejected', `❌ Your listing "${listing.title}" was rejected. Reason: ${reason}`);
            setPending(prev => prev.filter(l => l.id !== listing.id));
            Alert.alert('Rejected', 'The listing has been removed from the queue.');
        } catch (error) {
            console.error('Rejection failed:', error);
            Alert.alert('Error', 'Failed to reject the listing. Please try again.');
        }
    };


    const handleDelete = async (listing) => {
        Alert.alert('Delete', 'Permanently delete this listing?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete', style: 'destructive', onPress: async () => {
                    await deleteListing(listing.id);
                    setPending(prev => prev.filter(l => l.id !== listing.id));
                }
            },
        ]);
    };

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <MaterialIcons name="arrow-back" size={22} color={colors.text} />
                </TouchableOpacity>
                <View>
                    <Text style={styles.headerTitle}>Admin Dashboard</Text>
                    <Text style={styles.headerSub}>Listing Moderation</Text>
                </View>
                <View style={styles.adminBadge}>
                    <MaterialIcons name="admin-panel-settings" size={16} color={colors.black} />
                    <Text style={styles.adminBadgeText}>ADMIN</Text>
                </View>
                <TouchableOpacity onPress={() => navigation.navigate('Profile')} style={{ marginLeft: 8 }}>
                    <Image source={require('../../assets/logo.png')} style={styles.logoMark} resizeMode="contain" />
                </TouchableOpacity>
            </View>

            {/* Stats Bar */}
            <View style={styles.statsBar}>
                <View style={styles.stat}>
                    <Text style={styles.statNum}>{pending.length}</Text>
                    <Text style={styles.statLabel}>Pending</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.stat}>
                    <MaterialIcons name="pending-actions" size={24} color={colors.statusPending} />
                    <Text style={styles.statLabel}>Review Queue</Text>
                </View>
            </View>

            {loading ? (
                <View style={styles.centered}><ActivityIndicator color={colors.primary} size="large" /></View>
            ) : (
                <FlatList
                    data={pending}
                    keyExtractor={item => item.id}
                    contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
                    ListEmptyComponent={
                        <View style={styles.centered}>
                            <Text style={styles.emptyEmoji}>✅</Text>
                            <Text style={styles.emptyText}>All caught up!</Text>
                            <Text style={styles.emptySub}>No listings pending review.</Text>
                        </View>
                    }
                    renderItem={({ item }) => (
                        <View style={styles.card}>
                            {/* Listing Info */}
                            <View style={styles.cardTop}>
                                {item.images?.[0] ? (
                                    <Image source={{ uri: item.images[0] }} style={styles.cardImg} />
                                ) : (
                                    <View style={[styles.cardImg, styles.cardImgPlaceholder]}>
                                        <MaterialIcons name="image" size={24} color={colors.textMuted} />
                                    </View>
                                )}
                                <View style={styles.cardInfo}>
                                    <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
                                    <Text style={styles.cardPrice}>₹{item.price}</Text>
                                    <View style={styles.cardMeta}>
                                        <MaterialIcons name="category" size={11} color={colors.textMuted} />
                                        <Text style={styles.cardMetaText}>{item.category}</Text>
                                        <View style={styles.dot} />
                                        <MaterialIcons name="stars" size={11} color={colors.textMuted} />
                                        <Text style={styles.cardMetaText}>{item.condition}</Text>
                                    </View>
                                </View>
                            </View>

                            {/* Seller */}
                            <View style={styles.sellerRow}>
                                <View style={styles.sellerAvatar}>
                                    <Text style={styles.sellerAvatarText}>{item.seller?.name?.[0] || '?'}</Text>
                                </View>
                                <View>
                                    <Text style={styles.sellerName}>{item.seller?.name || 'Unknown Seller'}</Text>
                                    <Text style={styles.sellerCampus}>{item.campus}</Text>
                                </View>
                                <View style={styles.pendingBadge}>
                                    <Text style={styles.pendingBadgeText}>⏳ PENDING</Text>
                                </View>
                            </View>

                            {/* Description preview */}
                            {item.description ? (
                                <Text style={styles.descPreview} numberOfLines={2}>{item.description}</Text>
                            ) : null}

                            {/* Action Buttons */}
                            <View style={styles.actions}>
                                <TouchableOpacity style={styles.approveBtn} onPress={() => handleApprove(item)}>
                                    <MaterialIcons name="check-circle" size={16} color={colors.black} />
                                    <Text style={styles.approveBtnText}>Approve</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.rejectBtn} onPress={() => handleReject(item)}>
                                    <MaterialIcons name="cancel" size={16} color={colors.error} />
                                    <Text style={styles.rejectBtnText}>Reject</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(item)}>
                                    <MaterialIcons name="delete-forever" size={16} color={colors.textMuted} />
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
    headerTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
    headerSub: { fontSize: 11, color: colors.textMuted },
    adminBadge: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.primary, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
    adminBadgeText: { fontSize: 10, fontWeight: '800', color: colors.black },
    logoMark: { width: 34, height: 34 },
    statsBar: { flexDirection: 'row', backgroundColor: colors.surface, paddingVertical: 14, paddingHorizontal: 24, borderBottomWidth: 1, borderBottomColor: colors.border },
    stat: { flex: 1, alignItems: 'center' },
    statNum: { fontSize: 28, fontWeight: '800', color: colors.primary },
    statLabel: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
    statDivider: { width: 1, backgroundColor: colors.border, marginVertical: 4 },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 80 },
    emptyEmoji: { fontSize: 48, marginBottom: 10 },
    emptyText: { fontSize: 16, fontWeight: '700', color: colors.text },
    emptySub: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
    card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 14 },
    cardTop: { flexDirection: 'row', gap: 12, marginBottom: 12 },
    cardImg: { width: 80, height: 80, borderRadius: radius.sm, backgroundColor: colors.surface2 },
    cardImgPlaceholder: { justifyContent: 'center', alignItems: 'center' },
    cardInfo: { flex: 1 },
    cardTitle: { fontSize: 14, fontWeight: '700', color: colors.text, marginBottom: 4 },
    cardPrice: { fontSize: 18, fontWeight: '800', color: colors.primary, marginBottom: 4 },
    cardMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    cardMetaText: { fontSize: 11, color: colors.textMuted },
    dot: { width: 3, height: 3, borderRadius: 1.5, backgroundColor: colors.textMuted },
    sellerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border, marginBottom: 10 },
    sellerAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
    sellerAvatarText: { fontSize: 14, fontWeight: '800', color: colors.black },
    sellerName: { fontSize: 13, fontWeight: '700', color: colors.text },
    sellerCampus: { fontSize: 11, color: colors.textMuted },
    pendingBadge: { marginLeft: 'auto', backgroundColor: colors.statusPending + '20', borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: colors.statusPending },
    pendingBadgeText: { fontSize: 10, fontWeight: '700', color: colors.statusPending },
    descPreview: { fontSize: 12, color: colors.textSecondary, lineHeight: 17, marginBottom: 10 },
    actions: { flexDirection: 'row', gap: 8 },
    approveBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 10 },
    approveBtnText: { fontSize: 13, fontWeight: '800', color: colors.black },
    rejectBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: colors.error + '15', borderRadius: radius.md, paddingVertical: 10, borderWidth: 1, borderColor: colors.error },
    rejectBtnText: { fontSize: 13, fontWeight: '700', color: colors.error },
    deleteBtn: { width: 44, backgroundColor: colors.surface2, borderRadius: radius.md, justifyContent: 'center', alignItems: 'center' },
});
