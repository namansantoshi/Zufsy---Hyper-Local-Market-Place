import React, { useEffect, useState } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, ScrollView,
    Image, Alert, ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../theme/colors';
import { getListingById } from '../services/listingService';
import { saveItem, unsaveItem, getSavedItem } from '../services/savedItemsService';
import { getOrCreateChat } from '../services/chatService';
import { getCurrentUser, getUserProfile } from '../services/authService';
import AdBanner from '../components/AdBanner';
import { useRewardedAd } from '../hooks/useRewardedAd';

export default function ProductDetailScreen({ route, navigation }) {
    const insets = useSafeAreaInsets();
    const { showAdAndProceed } = useRewardedAd();
    const { listing: initialListing } = route.params;
    const [listing, setListing] = useState(initialListing);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [isSaved, setIsSaved] = useState(false);
    const [savedDocId, setSavedDocId] = useState(null);
    const [loadingChat, setLoadingChat] = useState(false);
    const [seller, setSeller] = useState(null);

    // Check if we're in demo mode (demo user uid)
    let user = null;
    try { user = getCurrentUser(); } catch (e) { }
    const isDemo = !user || user.uid === 'demo-user';

    // Demo seller names
    const DEMO_SELLERS = {
        'demo-seller-1': { name: 'Arjun Mehta', campus: 'IIT Delhi' },
        'demo-seller-2': { name: 'Priya Sharma', campus: 'IIT Delhi' },
        'demo-seller-3': { name: 'Rahul Gupta', campus: 'DTU' },
        'demo-seller-4': { name: 'Sneha Patel', campus: 'IIT Delhi' },
        'demo-seller-5': { name: 'Karan Singh', campus: 'NSUT' },
        'demo-seller-6': { name: 'Ananya Roy', campus: 'IIT Delhi' },
        'demo-seller-7': { name: 'Vikram Joshi', campus: 'DTU' },
        'demo-seller-8': { name: 'Neha Kapoor', campus: 'IIT Delhi' },
        'demo-seller-9': { name: 'Aditya Kumar', campus: 'NSUT' },
        'demo-seller-10': { name: 'Riya Verma', campus: 'IIT Delhi' },
        'demo-seller-11': { name: 'Mohit Agarwal', campus: 'DTU' },
        'demo-seller-12': { name: 'Ishita Das', campus: 'IIT Delhi' },
    };

    useEffect(() => {
        if (isDemo) {
            // Use mock seller data
            const demoSeller = DEMO_SELLERS[listing.sellerId] || { name: 'Campus Seller', campus: listing.campus };
            setSeller(demoSeller);
        } else {
            try {
                getListingById(listing.id).then(l => { if (l) setListing(l); }).catch(() => { });
                if (user) {
                    getSavedItem(user.uid, listing.id).then(docId => {
                        if (docId) { setIsSaved(true); setSavedDocId(docId); }
                    }).catch(() => { });
                }
                if (listing.sellerId) {
                    getUserProfile(listing.sellerId).then(p => setSeller(p)).catch(() => { });
                }
            } catch (e) { }
        }
    }, []);

    const toggleSave = async () => {
        if (isDemo) {
            // Just toggle locally in demo mode
            setIsSaved(prev => !prev);
            return;
        }
        if (!user) return;
        try {
            if (isSaved) {
                await unsaveItem(user.uid, listing.id);
                setIsSaved(false);
            } else {
                const id = await saveItem(user.uid, listing.id);
                setSavedDocId(id);
                setIsSaved(true);
            }
        } catch (e) {
            // Fallback: toggle locally
            setIsSaved(prev => !prev);
        }
    };

    const handleChat = async () => {
        if (!user && !isDemo) return;

        // Trigger Reward Video before proceeding
        showAdAndProceed(async () => {
            if (isDemo) {
                // Navigate to chat with mock data
                const demoSeller = DEMO_SELLERS[listing.sellerId] || { name: 'Campus Seller', campus: listing.campus };
                navigation.navigate('ChatDetail', {
                    chatId: 'demo-chat-' + listing.id,
                    listing,
                    otherUserId: listing.sellerId,
                    otherUser: demoSeller,
                });
                return;
            }
            
            if (user.uid === listing.sellerId) return Alert.alert('Oops', "You can't chat with yourself!");
            setLoadingChat(true);
            try {
                const chatId = await getOrCreateChat(user.uid, listing.sellerId, listing.id);
                navigation.navigate('ChatDetail', { chatId, listing, otherUserId: listing.sellerId, otherUser: seller });
            } catch (err) {
                Alert.alert('Error', 'Could not open chat. Please try again.');
            } finally {
                setLoadingChat(false);
            }
        });
    };

    const images = listing.images?.length ? listing.images : [null];

    return (
        <View style={[styles.container, { paddingBottom: insets.bottom }]}>
            {/* Header */}
            <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
                <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
                    <MaterialIcons name="arrow-back" size={22} color={colors.text} />
                </TouchableOpacity>
                <Text style={styles.headerTitle} numberOfLines={1}>{listing.title}</Text>
                <TouchableOpacity style={styles.iconBtn} onPress={toggleSave}>
                    <MaterialIcons
                        name={isSaved ? 'favorite' : 'favorite-border'}
                        size={22}
                        color={isSaved ? '#FF4466' : colors.text}
                    />
                </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Image Carousel */}
                <ScrollView
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    onMomentumScrollEnd={(e) => {
                        setCurrentImageIndex(Math.round(e.nativeEvent.contentOffset.x / 390));
                    }}
                    style={styles.imageScroll}
                >
                    {images.map((img, i) => (
                        <View key={i} style={styles.imageContainer}>
                            {img ? (
                                <Image source={{ uri: img }} style={styles.image} resizeMode="cover" />
                            ) : (
                                <View style={[styles.image, styles.imagePlaceholder]}>
                                    <MaterialIcons name="photo-camera" size={60} color={colors.textMuted} />
                                    <Text style={styles.imagePlaceholderText}>No Image</Text>
                                </View>
                            )}
                        </View>
                    ))}
                </ScrollView>

                {/* Image dots */}
                {images.length > 1 && (
                    <View style={styles.dots}>
                        {images.map((_, i) => (
                            <View key={i} style={[styles.dot, i === currentImageIndex && styles.dotActive]} />
                        ))}
                    </View>
                )}

                {/* Content */}
                <View style={styles.content}>
                    {/* Price & Title */}
                    <View style={styles.priceRow}>
                        <Text style={styles.price}>₹{listing.price}</Text>
                        <View style={styles.conditionBadge}>
                            <Text style={styles.conditionText}>{listing.condition || 'Used'}</Text>
                        </View>
                    </View>
                    <Text style={styles.title}>{listing.title}</Text>

                    {/* Category & Location */}
                    <View style={styles.metaRow}>
                        <View style={styles.metaTag}>
                            <MaterialIcons name="category" size={14} color={colors.primary} />
                            <Text style={styles.metaText}>{listing.category || 'General'}</Text>
                        </View>
                        <View style={styles.metaTag}>
                            <MaterialIcons name="location-on" size={14} color={colors.primary} />
                            <Text style={styles.metaText}>{listing.campus || 'Unknown Campus'}</Text>
                        </View>
                    </View>

                    {/* Divider */}
                    <View style={styles.divider} />

                    {/* Description */}
                    <Text style={styles.sectionTitle}>Description</Text>
                    <Text style={styles.description}>{listing.description || 'No description provided.'}</Text>

                    <View style={styles.divider} />

                    {/* Seller */}
                    <Text style={styles.sectionTitle}>Seller</Text>
                    <View style={styles.sellerCard}>
                        <View style={styles.avatarCircle}>
                            <Text style={styles.avatarText}>
                                {seller?.name?.[0]?.toUpperCase() || '?'}
                            </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.sellerName}>{seller?.name || 'Anonymous Seller'}</Text>
                            <View style={styles.sellerMeta}>
                                <MaterialIcons name="school" size={12} color={colors.textMuted} />
                                <Text style={styles.sellerCampus}>{seller?.campus || listing.campus}</Text>
                            </View>
                        </View>
                        <View style={styles.verifiedBadge}>
                            <MaterialIcons name="verified" size={14} color={colors.primary} />
                            <Text style={styles.verifiedText}>Verified</Text>
                        </View>
                    </View>

                    {/* Ad Banner */}
                    <View style={styles.adBanner}>
                        <View style={styles.adBadge}><Text style={styles.adBadgeText}>AD</Text></View>
                        <Text style={styles.adText}>📱 Download ZUFSY for the best campus deals!</Text>
                    </View>
                </View>
            </ScrollView>

            {/* Bottom Action */}
            {user?.uid !== listing.sellerId && (
                <View style={styles.bottomBar}>
                    <TouchableOpacity style={styles.chatBtn} onPress={handleChat} disabled={loadingChat}>
                        {loadingChat
                            ? <ActivityIndicator color={colors.black} />
                            : <>
                                <MaterialIcons name="chat-bubble" size={20} color={colors.black} />
                                <Text style={styles.chatBtnText}>Chat with Seller</Text>
                            </>
                        }
                    </TouchableOpacity>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 14, paddingBottom: 10,
        borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    iconBtn: {
        width: 40, height: 40, backgroundColor: colors.surface,
        borderRadius: 20, justifyContent: 'center', alignItems: 'center',
    },
    headerTitle: { flex: 1, textAlign: 'center', color: colors.text, fontWeight: '700', fontSize: 15, marginHorizontal: 8 },
    imageScroll: { height: 300 },
    imageContainer: { width: 390, height: 300 },
    image: { width: '100%', height: '100%', backgroundColor: colors.surface2 },
    imagePlaceholder: { justifyContent: 'center', alignItems: 'center' },
    imagePlaceholderText: { color: colors.textMuted, marginTop: 8 },
    dots: { flexDirection: 'row', justifyContent: 'center', marginTop: 8, gap: 6 },
    dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.textMuted },
    dotActive: { backgroundColor: colors.primary, width: 16 },
    content: { padding: 20 },
    priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
    price: { fontSize: 32, fontWeight: '800', color: colors.primary },
    conditionBadge: { backgroundColor: colors.surface2, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: colors.border },
    conditionText: { fontSize: 12, color: colors.text, fontWeight: '600' },
    title: { fontSize: 22, fontWeight: '800', color: colors.text, marginBottom: 12, lineHeight: 28 },
    metaRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
    metaTag: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.surface2, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 5 },
    metaText: { fontSize: 12, color: colors.textSecondary },
    divider: { height: 1, backgroundColor: colors.border, marginVertical: 16 },
    sectionTitle: { fontSize: 14, fontWeight: '700', color: colors.textSecondary, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 },
    description: { fontSize: 15, color: colors.text, lineHeight: 22 },
    sellerCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderRadius: radius.md, padding: 14, borderWidth: 1, borderColor: colors.border },
    avatarCircle: { width: 48, height: 48, backgroundColor: colors.primary, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
    avatarText: { fontSize: 20, fontWeight: '800', color: colors.black },
    sellerName: { fontSize: 15, fontWeight: '700', color: colors.text },
    sellerMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
    sellerCampus: { fontSize: 11, color: colors.textMuted },
    verifiedBadge: { flexDirection: 'row', alignItems: 'center', gap: 3 },
    verifiedText: { fontSize: 11, color: colors.primary, fontWeight: '600' },
    adBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.surface, borderRadius: radius.md, padding: 12, marginTop: 16, borderWidth: 1, borderColor: colors.primary },
    adBadge: { backgroundColor: colors.primary, borderRadius: 3, paddingHorizontal: 5, paddingVertical: 2 },
    adBadgeText: { fontSize: 9, fontWeight: '800', color: colors.black },
    adText: { flex: 1, fontSize: 12, color: colors.textSecondary },
    bottomBar: { padding: 16, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.background },
    chatBtn: {
        backgroundColor: colors.primary, borderRadius: radius.md,
        paddingVertical: 16, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8,
    },
    chatBtnText: { fontSize: 16, fontWeight: '800', color: colors.black },
});
