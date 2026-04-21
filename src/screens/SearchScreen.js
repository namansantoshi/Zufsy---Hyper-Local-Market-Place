import React, { useState, useCallback } from 'react';
import {
    View, Text, StyleSheet, TextInput, TouchableOpacity, FlatList,
    Image, ActivityIndicator, ScrollView, Alert
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../theme/colors';
import { searchListings } from '../services/listingService';
import { getCurrentUser, getUserProfile } from '../services/authService';

const CATEGORIES = ['Electronics', 'Books', 'Fashion', 'Dorm', 'Sports', 'Bikes', 'Stationery'];
const CONDITIONS = ['Like New', 'Good', 'Fair', 'Poor'];

export default function SearchScreen({ navigation }) {
    const insets = useSafeAreaInsets();
    const [searchText, setSearchText] = useState('');
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [selectedCondition, setSelectedCondition] = useState(null);
    const [minPrice, setMinPrice] = useState('');
    const [maxPrice, setMaxPrice] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searched, setSearched] = useState(false);

    const handleSearch = useCallback(async () => {
        setLoading(true);
        setSearched(true);
        try {
            const user = getCurrentUser();
            const profile = user ? await getUserProfile(user.uid) : null;
            const searchPromise = searchListings({
                searchText,
                category: selectedCategory,
                condition: selectedCondition,
                minPrice: minPrice ? parseFloat(minPrice) : 0,
                maxPrice: maxPrice ? parseFloat(maxPrice) : 999999,
                campus: profile?.campus || null,
            });
            const timeoutPromise = new Promise((_, reject) => 
                setTimeout(() => reject(new Error('Search request timed out. Please check your connection.')), 6000)
            );
            
            const data = await Promise.race([searchPromise, timeoutPromise]);
            setResults(data);
        } catch (err) {
            console.error('Search error:', err);
            Alert.alert('Search Error', err.message || 'An error occurred while searching.');
        } finally {
            setLoading(false);
        }
    }, [searchText, selectedCategory, selectedCondition, minPrice, maxPrice]);

    const clearFilters = () => {
        setSelectedCategory(null);
        setSelectedCondition(null);
        setMinPrice('');
        setMaxPrice('');
    };

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            {/* Search Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <MaterialIcons name="arrow-back" size={22} color={colors.text} />
                </TouchableOpacity>
                <View style={styles.searchBar}>
                    <MaterialIcons name="search" size={18} color={colors.textMuted} />
                    <TextInput
                        style={styles.searchInput}
                        value={searchText}
                        onChangeText={setSearchText}
                        placeholder="Search listings..."
                        placeholderTextColor={colors.textMuted}
                        returnKeyType="search"
                        onSubmitEditing={handleSearch}
                        autoFocus
                    />
                    {searchText.length > 0 && (
                        <TouchableOpacity onPress={() => setSearchText('')}>
                            <MaterialIcons name="close" size={16} color={colors.textMuted} />
                        </TouchableOpacity>
                    )}
                </View>
                <TouchableOpacity
                    style={[styles.filterBtn, showFilters && styles.filterBtnActive]}
                    onPress={() => setShowFilters(v => !v)}
                >
                    <MaterialIcons name="tune" size={20} color={showFilters ? colors.black : colors.primary} />
                </TouchableOpacity>
            </View>

            {/* Filters Panel Modal Overlay */}
            {showFilters && (
                <View style={styles.filtersOverlay}>
                    <ScrollView 
                        style={styles.filtersPanel} 
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={{ paddingBottom: 20 }}
                    >
                    <View style={styles.filterSection}>
                        <Text style={styles.filterLabel}>Category</Text>
                        <View style={styles.chips}>
                            {CATEGORIES.map(c => (
                                <TouchableOpacity
                                    key={c}
                                    style={[styles.chip, selectedCategory === c && styles.chipActive]}
                                    onPress={() => setSelectedCategory(selectedCategory === c ? null : c)}
                                >
                                    <Text style={[styles.chipText, selectedCategory === c && styles.chipTextActive]}>{c}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>

                    <View style={styles.filterSection}>
                        <Text style={styles.filterLabel}>Condition</Text>
                        <View style={styles.chips}>
                            {CONDITIONS.map(c => (
                                <TouchableOpacity
                                    key={c}
                                    style={[styles.chip, selectedCondition === c && styles.chipActive]}
                                    onPress={() => setSelectedCondition(selectedCondition === c ? null : c)}
                                >
                                    <Text style={[styles.chipText, selectedCondition === c && styles.chipTextActive]}>{c}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>

                    <View style={styles.filterSection}>
                        <Text style={styles.filterLabel}>Price Range (₹)</Text>
                        <View style={styles.priceRow}>
                            <TextInput
                                style={styles.priceInput}
                                value={minPrice}
                                onChangeText={setMinPrice}
                                placeholder="Min"
                                placeholderTextColor={colors.textMuted}
                                keyboardType="numeric"
                            />
                            <Text style={styles.priceSep}>—</Text>
                            <TextInput
                                style={styles.priceInput}
                                value={maxPrice}
                                onChangeText={setMaxPrice}
                                placeholder="Max"
                                placeholderTextColor={colors.textMuted}
                                keyboardType="numeric"
                            />
                        </View>
                    </View>

                    <View style={styles.filterActions}>
                        <TouchableOpacity style={styles.clearBtn} onPress={clearFilters}>
                            <Text style={styles.clearBtnText}>Clear All</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.applyBtn} onPress={() => { setShowFilters(false); handleSearch(); }}>
                            <Text style={styles.applyBtnText}>Apply Filters</Text>
                        </TouchableOpacity>
                    </View>
                    </ScrollView>
                </View>
            )}

            {/* Results */}
            {loading ? (
                <View style={styles.centered}>
                    <ActivityIndicator color={colors.primary} size="large" />
                    <Text style={styles.loadingText}>Searching...</Text>
                </View>
            ) : !searched ? (
                <View style={styles.centered}>
                    <Text style={styles.promptEmoji}>🔍</Text>
                    <Text style={styles.promptText}>Search for anything on campus</Text>
                </View>
            ) : (
                <FlatList
                    data={results}
                    keyExtractor={item => item.id}
                    numColumns={2}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={styles.results}
                    ListEmptyComponent={
                        <View style={styles.centered}>
                            <Text style={styles.promptEmoji}>😕</Text>
                            <Text style={styles.promptText}>No results found</Text>
                            <Text style={styles.promptSub}>Try different keywords or filters</Text>
                        </View>
                    }
                    renderItem={({ item }) => (
                        <TouchableOpacity
                            style={styles.resultCard}
                            onPress={() => navigation.navigate('ProductDetail', { listing: item })}
                            activeOpacity={0.85}
                        >
                            {item.images?.[0] ? (
                                <Image source={{ uri: item.images[0] }} style={styles.resultImg} />
                            ) : (
                                <View style={[styles.resultImg, styles.resultImgPlaceholder]}>
                                    <MaterialIcons name="image" size={28} color={colors.textMuted} />
                                </View>
                            )}
                            <View style={styles.resultInfo}>
                                <Text style={styles.resultTitle} numberOfLines={2}>{item.title}</Text>
                                <Text style={styles.resultPrice}>₹{item.price}</Text>
                                <Text style={styles.resultCampus} numberOfLines={1}>{item.campus}</Text>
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
    header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 12 },
    backBtn: { padding: 4 },
    searchBar: {
        flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8,
        backgroundColor: colors.surface, borderRadius: radius.md,
        borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 10,
    },
    searchInput: { flex: 1, color: colors.text, fontSize: 14 },
    filterBtn: {
        width: 42, height: 42, borderRadius: radius.md, backgroundColor: colors.surface,
        borderWidth: 1, borderColor: colors.primary, justifyContent: 'center', alignItems: 'center',
    },
    filterBtnActive: { backgroundColor: colors.primary },
    filtersOverlay: {
        position: 'absolute',
        top: 130, // Below header
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 100,
        elevation: 10,
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    filtersPanel: {
        backgroundColor: colors.surface,
        borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg,
        maxHeight: 320, paddingHorizontal: 16, paddingVertical: 16,
    },
    filterSection: { marginBottom: 14 },
    filterLabel: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: 8 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
        paddingHorizontal: 12, paddingVertical: 6, backgroundColor: colors.surface2,
        borderRadius: radius.full, borderWidth: 1, borderColor: colors.border,
    },
    chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipText: { fontSize: 12, color: colors.text },
    chipTextActive: { color: colors.black, fontWeight: '700' },
    priceRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    priceInput: {
        flex: 1, backgroundColor: colors.surface2, borderRadius: radius.md,
        borderWidth: 1, borderColor: colors.border,
        color: colors.text, fontSize: 14, paddingHorizontal: 12, paddingVertical: 8,
    },
    priceSep: { color: colors.textMuted, fontSize: 16 },
    filterActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
    clearBtn: { flex: 1, paddingVertical: 10, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
    clearBtnText: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },
    applyBtn: { flex: 1, paddingVertical: 10, borderRadius: radius.md, backgroundColor: colors.primary, alignItems: 'center' },
    applyBtnText: { color: colors.black, fontSize: 13, fontWeight: '700' },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 80 },
    loadingText: { color: colors.textSecondary, marginTop: 12 },
    promptEmoji: { fontSize: 50, marginBottom: 12 },
    promptText: { fontSize: 16, fontWeight: '600', color: colors.text },
    promptSub: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
    results: { paddingHorizontal: 11, paddingTop: 12 },
    resultCard: {
        flex: 1, margin: 5, backgroundColor: colors.card, borderRadius: radius.md,
        borderWidth: 1, borderColor: colors.border, overflow: 'hidden',
    },
    resultImg: { width: '100%', aspectRatio: 1, backgroundColor: colors.surface2 },
    resultImgPlaceholder: { justifyContent: 'center', alignItems: 'center' },
    resultInfo: { padding: 10 },
    resultTitle: { fontSize: 12, color: colors.text, fontWeight: '600', marginBottom: 4 },
    resultPrice: { fontSize: 15, fontWeight: '800', color: colors.primary, marginBottom: 2 },
    resultCampus: { fontSize: 10, color: colors.textMuted },
});
