import React, { useEffect, useState } from 'react';
import {
    View, Text, StyleSheet, FlatList, TouchableOpacity, Image, ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../theme/colors';
import { getUserSavedItems, unsaveItem } from '../services/savedItemsService';
import { getListingById } from '../services/listingService';
import { getCurrentUser } from '../services/authService';

export default function SavedItemsScreen({ navigation }) {
    const insets = useSafeAreaInsets();
    const [savedListings, setSavedListings] = useState([]);
    const [loading, setLoading] = useState(true);
    const user = getCurrentUser();

    useEffect(() => { loadSaved(); }, []);

    const loadSaved = async () => {
        setLoading(true);
        try {
            if (!user || user.uid === 'demo-user') {
                // Mock saved items for demo mode
                const mockListings = [
                    { id: '1', title: 'MacBook Air M2 — Barely Used', price: 52000, category: 'Electronics', condition: 'Like New', campus: 'IIT Delhi', images: [], sellerId: 'demo-seller-1', savedDocId: 'mock-1' },
                    { id: '4', title: 'Study Desk + Chair Combo', price: 1800, category: 'Dorm', condition: 'Fair', campus: 'IIT Delhi', images: [], sellerId: 'demo-seller-4', savedDocId: 'mock-2' }
                ];
                setSavedListings(mockListings);
                setLoading(false);
                return;
            }
            const saved = await getUserSavedItems(user.uid);
            const listings = await Promise.all(
                saved.map(s => getListingById(s.listingId).then(l => l ? { ...l, savedDocId: s.id } : null))
            );
            setSavedListings(listings.filter(Boolean));
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleUnsave = async (listing) => {
        if (user && user.uid !== 'demo-user') {
            await unsaveItem(user.uid, listing.id);
        }
        setSavedListings(prev => prev.filter(l => l.id !== listing.id));
    };

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Saved Items</Text>
                <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
                    <Image source={require('../../assets/logo.png')} style={styles.logoMark} resizeMode="contain" />
                </TouchableOpacity>
            </View>

            {loading ? (
                <View style={styles.centered}><ActivityIndicator color={colors.primary} /></View>
            ) : (
                <FlatList
                    data={savedListings}
                    keyExtractor={item => item.id}
                    numColumns={2}
                    contentContainerStyle={{ padding: 11, paddingBottom: 20 }}
                    ListEmptyComponent={
                        <View style={styles.centered}>
                            <Text style={styles.emptyEmoji}>🤍</Text>
                            <Text style={styles.emptyText}>No saved items yet</Text>
                            <Text style={styles.emptySub}>Tap the heart on listings to save them!</Text>
                        </View>
                    }
                    renderItem={({ item }) => (
                        <TouchableOpacity
                            style={styles.card}
                            onPress={() => navigation.navigate('ProductDetail', { listing: item })}
                            activeOpacity={0.85}
                        >
                            {item.images?.[0] ? (
                                <Image source={{ uri: item.images[0] }} style={styles.cardImg} />
                            ) : (
                                <View style={[styles.cardImg, styles.cardImgPlaceholder]}>
                                    <MaterialIcons name="image" size={28} color={colors.textMuted} />
                                </View>
                            )}
                            <TouchableOpacity style={styles.unsaveBtn} onPress={() => handleUnsave(item)}>
                                <MaterialIcons name="favorite" size={18} color="#FF4466" />
                            </TouchableOpacity>
                            <View style={styles.cardInfo}>
                                <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
                                <Text style={styles.cardPrice}>₹{item.price}</Text>
                                <Text style={styles.cardCampus} numberOfLines={1}>{item.campus}</Text>
                            </View>
                        </TouchableOpacity>
                    )}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
    headerTitle: { fontSize: 24, fontWeight: '800', color: colors.text },
    logoMark: { width: 34, height: 34 },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 80 },
    emptyEmoji: { fontSize: 50, marginBottom: 12 },
    emptyText: { fontSize: 16, fontWeight: '700', color: colors.text },
    emptySub: { fontSize: 13, color: colors.textSecondary, marginTop: 4, textAlign: 'center', paddingHorizontal: 32 },
    card: { flex: 1, margin: 5, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
    cardImg: { width: '100%', aspectRatio: 1, backgroundColor: colors.surface2 },
    cardImgPlaceholder: { justifyContent: 'center', alignItems: 'center' },
    unsaveBtn: { position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 20, padding: 5 },
    cardInfo: { padding: 10 },
    cardTitle: { fontSize: 12, color: colors.text, fontWeight: '600', marginBottom: 4 },
    cardPrice: { fontSize: 15, fontWeight: '800', color: colors.primary, marginBottom: 2 },
    cardCampus: { fontSize: 10, color: colors.textMuted },
});
