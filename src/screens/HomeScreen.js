import React, { useEffect, useState, useCallback } from 'react';
import {
    View, Text, StyleSheet, FlatList, TouchableOpacity,
    TextInput, RefreshControl, StatusBar, Image, ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, radius } from '../theme/colors';
import { subscribeToListings } from '../services/listingService';
import { getUserProfile, getCurrentUser } from '../services/authService';
import { subscribeToUnreadNotificationCount } from '../services/notificationService';


const CATEGORIES = ['All', 'Electronics', 'Books', 'Fashion', 'Dorm', 'Sports', 'Bikes', 'Stationery'];

import AdBanner from '../components/AdBanner';

const adStyles = StyleSheet.create({
    container: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.surface2, borderRadius: radius.md,
        borderWidth: 1, borderColor: colors.primary,
        paddingHorizontal: 14, paddingVertical: 12,
        marginHorizontal: 16, marginBottom: 10,
    },
    badge: {
        backgroundColor: colors.primary, borderRadius: 4,
        paddingHorizontal: 5, paddingVertical: 2, marginRight: 10,
    },
    badgeText: { fontSize: 9, fontWeight: '800', color: colors.black },
    content: { flex: 1 },
    title: { fontSize: 13, fontWeight: '700', color: colors.text },
    subtitle: { fontSize: 11, color: colors.textSecondary },
});

// Listing Card
function ListingCard({ item, onPress }) {
    return (
        <TouchableOpacity style={cardStyles.container} onPress={() => onPress(item)} activeOpacity={0.85}>
            <View style={cardStyles.imageContainer}>
                {item.images?.[0] ? (
                    <Image source={{ uri: item.images[0] }} style={cardStyles.image} />
                ) : (
                    <View style={[cardStyles.image, cardStyles.imagePlaceholder]}>
                        <MaterialIcons name="image" size={32} color={colors.textMuted} />
                    </View>
                )}
                <View style={cardStyles.conditionBadge}>
                    <Text style={cardStyles.conditionText}>{item.condition || 'Used'}</Text>
                </View>
            </View>
            <View style={cardStyles.info}>
                <Text style={cardStyles.title} numberOfLines={2}>{item.title}</Text>
                <Text style={cardStyles.price}>₹{item.price}</Text>
                <View style={cardStyles.meta}>
                    <MaterialIcons name="location-on" size={11} color={colors.textMuted} />
                    <Text style={cardStyles.campus} numberOfLines={1}>{item.campus}</Text>
                </View>
            </View>
        </TouchableOpacity>
    );
}

const cardStyles = StyleSheet.create({
    container: {
        backgroundColor: colors.card, borderRadius: radius.md,
        borderWidth: 1, borderColor: colors.border,
        overflow: 'hidden', flex: 1, margin: 5,
    },
    imageContainer: { position: 'relative' },
    image: { width: '100%', aspectRatio: 1, backgroundColor: colors.surface2 },
    imagePlaceholder: { justifyContent: 'center', alignItems: 'center' },
    conditionBadge: {
        position: 'absolute', top: 8, left: 8,
        backgroundColor: 'rgba(0,0,0,0.7)', borderRadius: 4,
        paddingHorizontal: 6, paddingVertical: 2,
    },
    conditionText: { fontSize: 9, color: colors.primary, fontWeight: '700' },
    info: { padding: 10 },
    title: { fontSize: 12, color: colors.text, fontWeight: '600', marginBottom: 4, lineHeight: 16 },
    price: { fontSize: 16, fontWeight: '800', color: colors.primary, marginBottom: 4 },
    meta: { flexDirection: 'row', alignItems: 'center', gap: 2 },
    campus: { fontSize: 10, color: colors.textMuted, flex: 1 },
});

// Mock data for demo mode
const DEMO_LISTINGS = [
    { id: '1', title: 'MacBook Air M2 — Barely Used', price: 52000, category: 'Electronics', condition: 'Like New', campus: 'IIT Delhi', images: [], sellerId: 'demo-seller-1', description: 'Used for 6 months, perfect condition with original charger and box.' },
    { id: '2', title: 'Engineering Mathematics by B.S. Grewal', price: 250, category: 'Books', condition: 'Good', campus: 'IIT Delhi', images: [], sellerId: 'demo-seller-2', description: '3rd semester textbook, some highlight marks but all pages intact.' },
    { id: '3', title: 'Nike Air Jordan 1 — Size 9', price: 3400, category: 'Fashion', condition: 'Good', campus: 'DTU', images: [], sellerId: 'demo-seller-3', description: 'Worn a few times, no scuffs or damage.' },
    { id: '4', title: 'Study Desk + Chair Combo', price: 1800, category: 'Dorm', condition: 'Fair', campus: 'IIT Delhi', images: [], sellerId: 'demo-seller-4', description: 'Solid wood desk with adjustable chair. Minor scratches.' },
    { id: '5', title: 'Badminton Racket — Yonex Astrox 88S', price: 4500, category: 'Sports', condition: 'Like New', campus: 'NSUT', images: [], sellerId: 'demo-seller-5', description: 'Professional racket, used for one tournament.' },
    { id: '6', title: 'Firefox Road Bike 21-Speed', price: 8500, category: 'Bikes', condition: 'Good', campus: 'IIT Delhi', images: [], sellerId: 'demo-seller-6', description: 'Great for campus commute, recently serviced.' },
    { id: '7', title: 'Scientific Calculator — Casio fx-991EX', price: 800, category: 'Stationery', condition: 'Good', campus: 'DTU', images: [], sellerId: 'demo-seller-7', description: 'Works perfectly, selling because graduated.' },
    { id: '8', title: 'Sony WH-1000XM5 Headphones', price: 15000, category: 'Electronics', condition: 'Like New', campus: 'IIT Delhi', images: [], sellerId: 'demo-seller-8', description: 'Noise cancelling headphones, original packaging.' },
    { id: '9', title: 'Data Structures & Algorithms — Cormen', price: 500, category: 'Books', condition: 'Like New', campus: 'NSUT', images: [], sellerId: 'demo-seller-9', description: 'CLRS 3rd edition, barely opened.' },
    { id: '10', title: 'Mini Fridge — Samsung 45L', price: 4200, category: 'Dorm', condition: 'Fair', campus: 'IIT Delhi', images: [], sellerId: 'demo-seller-10', description: 'Great for hostel rooms, works perfectly.' },
    { id: '11', title: 'OnePlus 12 — 256GB Glacier White', price: 38000, category: 'Electronics', condition: 'Good', campus: 'DTU', images: [], sellerId: 'demo-seller-11', description: 'Upgraded to new phone. Screen guard + case included.' },
    { id: '12', title: 'Oversized Graphic Tee Bundle (5 pcs)', price: 600, category: 'Fashion', condition: 'Good', campus: 'IIT Delhi', images: [], sellerId: 'demo-seller-12', description: 'Anime + streetwear tees, sizes M-L. Worn once each.' },
];

export default function HomeScreen({ navigation }) {
    const insets = useSafeAreaInsets();
    const [listings, setListings] = useState([]);
    const [category, setCategory] = useState('All');
    const [refreshing, setRefreshing] = useState(false);
    const [userProfile, setUserProfile] = useState(null);
    const [unreadNotifCount, setUnreadNotifCount] = useState(0);
    const [loading, setLoading] = useState(true);


    useEffect(() => {
        let unsub = () => { };
        try {
            const user = getCurrentUser();
            if (user && user.uid !== 'demo-user') {
                getUserProfile(user.uid).then(p => setUserProfile(p)).catch(() => { });
                unsub = subscribeToListings(null, (data) => {
                    setListings(data.length > 0 ? data : DEMO_LISTINGS);
                    setLoading(false);
                    setRefreshing(false);
                });
            } else {
                // Demo mode — use mock data
                setUserProfile({ name: 'Demo Student', campus: 'IIT Delhi' });
                setListings(DEMO_LISTINGS);
                setLoading(false);
            }
        } catch (e) {
            // Firebase not configured — use mock data
            setUserProfile({ name: 'Demo Student', campus: 'IIT Delhi' });
            setListings(DEMO_LISTINGS);
            setLoading(false);
        }

        // Listen for unread notifications
        let unsubNotif = () => {};
        const user = getCurrentUser();
        if (user && user.uid !== 'demo-user') {
            unsubNotif = subscribeToUnreadNotificationCount(user.uid, setUnreadNotifCount);
        }

        return () => {
            unsub();
            unsubNotif();
        };
    }, []);


    const filteredListings = category === 'All'
        ? listings
        : listings.filter(l => l.category === category);

    // Build list data with ads inserted and items properly paired into rows
    const listData = [];
    let currentPair = [];
    
    filteredListings.forEach((item, i) => {
        if (i > 0 && i % 4 === 0) {
            if (currentPair.length > 0) {
                listData.push({ type: 'pair', items: [...currentPair], id: `pair-partial-${i}` });
                currentPair = [];
            }
            listData.push({ type: 'ad', id: `ad-${i}` });
        }
        currentPair.push({ ...item, type: 'item' });
        if (currentPair.length === 2) {
            listData.push({ type: 'pair', items: [...currentPair], id: `pair-full-${i}` });
            currentPair = [];
        }
    });
    if (currentPair.length > 0) {
        listData.push({ type: 'pair', items: [...currentPair], id: 'pair-rem' });
    }

    const renderItem = ({ item }) => {
        if (item.type === 'ad') return <AdBanner key={item.id} />;
        if (item.type === 'pair') {
            return (
                <View style={{ flexDirection: 'row', paddingHorizontal: 11, marginBottom: 10 }}>
                    <ListingCard item={item.items[0]} onPress={i => navigation.navigate('ProductDetail', { listing: i })} />
                    {item.items[1] ? (
                        <ListingCard item={item.items[1]} onPress={i => navigation.navigate('ProductDetail', { listing: i })} />
                    ) : <View style={{ flex: 1, margin: 5, backgroundColor: 'transparent' }} />}
                </View>
            );
        }
        return null;
    };

    const onRefresh = useCallback(() => {
        setRefreshing(true);
    }, []);

    const ListHeader = () => (
        <View>
            {/* Category Pills */}
            <FlatList
                data={CATEGORIES}
                keyExtractor={i => i}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={[styles.categoriesContainer, { paddingHorizontal: 16, marginBottom: 12 }]}
                renderItem={({ item }) => (
                    <TouchableOpacity
                        style={[styles.pill, { marginRight: 8 }, category === item && styles.pillActive]}
                        onPress={() => setCategory(item)}
                    >
                        <Text style={[styles.pillText, category === item && styles.pillTextActive]}>{item}</Text>
                    </TouchableOpacity>
                )}
            />

            {/* Deal Banner */}
            <View style={styles.dealBanner}>
                <View>
                    <Text style={styles.dealTitle}>🔥 Campus Deals</Text>
                    <Text style={styles.dealSub}>Save up to 40% on dorm essentials</Text>
                </View>
                <View style={styles.dealBadge}><Text style={styles.dealBadgeText}>This Week</Text></View>
            </View>
        </View>
    );

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity activeOpacity={0.7} onPress={() => navigation.navigate('Profile')}>
                    <Text style={styles.headerGreeting}>
                        👋 Hey, {userProfile?.name?.split(' ')[0] || 'Student'}
                    </Text>
                    <View style={styles.campusRow}>
                        <MaterialIcons name="location-on" size={12} color={colors.primary} />
                        <Text style={styles.campusText}>{userProfile?.campus || 'Your Campus'}</Text>
                    </View>
                </TouchableOpacity>
                <View style={styles.headerRight}>
                    <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate('Notifications')}>
                        <MaterialIcons name="notifications-none" size={24} color={colors.text} />
                        {unreadNotifCount > 0 && <View style={styles.badgeDot} />}
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
                        <Image source={require('../../assets/logo.png')} style={styles.logoMark} resizeMode="contain" />
                    </TouchableOpacity>
                </View>
            </View>

            {/* Search Bar */}
            <TouchableOpacity
                style={styles.searchBar}
                onPress={() => navigation.navigate('Search')}
                activeOpacity={0.9}
            >
                <MaterialIcons name="search" size={20} color={colors.textMuted} />
                <Text style={styles.searchPlaceholder}>Search campus deals...</Text>
                <MaterialIcons name="tune" size={20} color={colors.primary} />
            </TouchableOpacity>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator color={colors.primary} size="large" />
                </View>
            ) : (
                <FlatList
                    data={listData}
                    keyExtractor={(item, i) => item.id || `${i}`}
                    renderItem={renderItem}
                    ListHeaderComponent={ListHeader}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: 20 }}
                    ListEmptyComponent={
                        <View style={styles.empty}>
                            <Text style={styles.emptyEmoji}>🏪</Text>
                            <Text style={styles.emptyText}>No listings yet on your campus!</Text>
                            <Text style={styles.emptySubText}>Be the first to sell something.</Text>
                        </View>
                    }
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        paddingHorizontal: 16, paddingVertical: 12,
    },
    headerGreeting: { fontSize: 16, fontWeight: '700', color: colors.text },
    campusRow: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 2 },
    campusText: { fontSize: 11, color: colors.textMuted },
    headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    iconBtn: {
        width: 40, height: 40, backgroundColor: colors.surface,
        borderRadius: 20, justifyContent: 'center', alignItems: 'center',
    },
    logoMark: {
        width: 36, height: 36,
    },
    searchBar: {
        flexDirection: 'row', alignItems: 'center', gap: 10,
        backgroundColor: colors.surface, borderRadius: radius.md,
        borderWidth: 1, borderColor: colors.border,
        marginHorizontal: 16, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 12,
    },
    searchPlaceholder: { flex: 1, color: colors.textMuted, fontSize: 14 },
    categoriesContainer: { paddingHorizontal: 16, marginBottom: 12 },
    pill: {
        paddingHorizontal: 14, paddingVertical: 8, backgroundColor: colors.surface,
        borderRadius: radius.full, borderWidth: 1, borderColor: colors.border,
    },
    pillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    pillText: { fontSize: 13, color: colors.text, fontWeight: '500' },
    pillTextActive: { color: colors.black, fontWeight: '700' },
    dealBanner: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        backgroundColor: colors.surface2, marginHorizontal: 16, marginBottom: 12,
        borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12,
        borderLeftWidth: 4, borderLeftColor: colors.primary,
    },
    dealTitle: { fontSize: 14, fontWeight: '800', color: colors.text },
    dealSub: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
    dealBadge: { backgroundColor: colors.primary, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 },
    dealBadgeText: { fontSize: 10, fontWeight: '700', color: colors.black },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    empty: { alignItems: 'center', paddingTop: 80 },
    emptyEmoji: { fontSize: 60, marginBottom: 16 },
    emptyText: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 8 },
    emptySubText: { fontSize: 14, color: colors.textSecondary },
    badgeDot: {
        position: 'absolute',
        top: 10,
        right: 10,
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#4CAF50',
        borderWidth: 2,
        borderColor: colors.surface,
    },
});

