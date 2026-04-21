import React, { useState } from 'react';
import {
    View, Text, StyleSheet, TextInput, TouchableOpacity,
    ScrollView, Alert, ActivityIndicator, Image,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../theme/colors';
import { createListing } from '../services/listingService';
import { uploadMultipleImagesToCloudinary } from '../services/cloudinaryService';
import { getCurrentUser, getUserProfile } from '../services/authService';



const CATEGORIES = ['Electronics', 'Books', 'Fashion', 'Dorm', 'Sports', 'Bikes', 'Stationery', 'Other'];
const CONDITIONS = ['Like New', 'Good', 'Fair', 'Poor'];

export default function SellProductScreen({ navigation }) {
    const insets = useSafeAreaInsets();
    const [images, setImages] = useState([]);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [price, setPrice] = useState('');
    const [category, setCategory] = useState(null);
    const [condition, setCondition] = useState(null);
    const [location, setLocation] = useState('');
    const [loading, setLoading] = useState(false);

    const pickImages = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') return Alert.alert('Permission', 'Camera roll permission is required to upload images.');
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsMultipleSelection: true,
            quality: 0.7,
            selectionLimit: 5,
        });
        if (!result.canceled) {
            setImages(prev => [...prev, ...result.assets.map(a => a.uri)].slice(0, 5));
        }
    };

    const removeImage = (index) => setImages(prev => prev.filter((_, i) => i !== index));

    const handleSubmit = async () => {
        if (!title.trim()) return Alert.alert('Required', 'Please enter a title for your listing.');
        if (!price.trim() || isNaN(parseFloat(price))) return Alert.alert('Required', 'Please enter a valid price.');
        if (!category) return Alert.alert('Required', 'Please select a category.');
        if (!condition) return Alert.alert('Required', 'Please select the item condition.');

        setLoading(true);

        // Check if in demo mode
        let user = null;
        try { user = getCurrentUser(); } catch (e) { }
        const isDemo = !user || user.uid === 'demo-user';

        if (isDemo) {
            // Demo mode — just show success without hitting Firebase
            setTimeout(() => {
                setLoading(false);
                Alert.alert(
                    '🎉 Listing Submitted!',
                    `"${title.trim()}" has been submitted for review. In a real app, this would be saved to your Firebase database and reviewed by an admin.`,
                    [{
                        text: 'OK', onPress: () => {
                            setImages([]); setTitle(''); setDescription('');
                            setPrice(''); setCategory(null); setCondition(null); setLocation('');
                        }
                    }]
                );
            }, 800);
            return;
        }

        try {
            const profile = await getUserProfile(user.uid);
            
            // Mandatory Email Check for Listing
            if (!profile?.email || profile.email.includes('@zufsy.user')) {
                setLoading(false);
                return Alert.alert(
                    'Email Required',
                    'To sell on ZUFSY, you must provide an email address so buyers can reach you. Please add one in your Profile settings.',
                    [
                        { text: 'Later', style: 'cancel' },
                        { text: 'Go to Profile', onPress: () => navigation.navigate('Profile') }
                    ]
                );
            }


            let uploadedImages = [];
            if (images.length > 0) {
                try {
                    uploadedImages = await uploadMultipleImagesToCloudinary(images);
                } catch (err) {
                    uploadedImages = images;
                    console.warn('Cloudinary upload failed, using local URIs:', err.message);
                }

            }


            await createListing({
                sellerId: user.uid,
                title: title.trim(),
                description: description.trim(),
                price: parseFloat(price),
                category,
                condition,
                images: uploadedImages,
                campus: location.trim() || profile?.campus || 'Unknown',
                sellerName: profile?.name || user.displayName,
                status: 'pending',
            });

            Alert.alert(
                '🎉 Listing Submitted!',
                'Your listing is under review. It will appear on the marketplace once approved.',
                [{
                    text: 'OK', onPress: () => {
                        // Reset form
                        setImages([]); setTitle(''); setDescription('');
                        setPrice(''); setCategory(null); setCondition(null); setLocation('');
                    }
                }]
            );
        } catch (err) {
            Alert.alert('Error', 'Could not submit listing. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Sell an Item</Text>
                <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
                    <Image source={require('../../assets/logo.png')} style={styles.logoMark} resizeMode="contain" />
                </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
                {/* Image Upload */}
                <Text style={styles.sectionLabel}>Photos (up to 5)</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imgScroll}>
                    <TouchableOpacity style={styles.addImgBtn} onPress={pickImages}>
                        <MaterialIcons name="add-photo-alternate" size={28} color={colors.primary} />
                        <Text style={styles.addImgText}>Add Photos</Text>
                    </TouchableOpacity>
                    {images.map((uri, i) => (
                        <View key={i} style={styles.imgPreview}>
                            <Image source={{ uri }} style={styles.imgPreviewImg} />
                            <TouchableOpacity style={styles.removeImgBtn} onPress={() => removeImage(i)}>
                                <MaterialIcons name="close" size={14} color={colors.white} />
                            </TouchableOpacity>
                        </View>
                    ))}
                </ScrollView>

                {/* Title */}
                <View style={styles.field}>
                    <Text style={styles.label}>Item Title *</Text>
                    <TextInput
                        style={styles.input}
                        value={title}
                        onChangeText={setTitle}
                        placeholder="e.g. Apple MacBook Air M1"
                        placeholderTextColor={colors.textMuted}
                    />
                </View>

                {/* Description */}
                <View style={styles.field}>
                    <Text style={styles.label}>Description</Text>
                    <TextInput
                        style={[styles.input, styles.textarea]}
                        value={description}
                        onChangeText={setDescription}
                        placeholder="Describe your item, any defects, accessories included..."
                        placeholderTextColor={colors.textMuted}
                        multiline
                        numberOfLines={4}
                        textAlignVertical="top"
                    />
                </View>

                {/* Price */}
                <View style={styles.field}>
                    <Text style={styles.label}>Price (₹) *</Text>
                    <View style={styles.priceInput}>
                        <Text style={styles.currencySign}>₹</Text>
                        <TextInput
                            style={styles.priceInputField}
                            value={price}
                            onChangeText={setPrice}
                            placeholder="0"
                            placeholderTextColor={colors.textMuted}
                            keyboardType="numeric"
                        />
                    </View>
                </View>

                {/* Category */}
                <View style={styles.field}>
                    <Text style={styles.label}>Category *</Text>
                    <View style={styles.chips}>
                        {CATEGORIES.map(c => (
                            <TouchableOpacity
                                key={c}
                                style={[styles.chip, category === c && styles.chipActive]}
                                onPress={() => setCategory(c)}
                            >
                                <Text style={[styles.chipText, category === c && styles.chipTextActive]}>{c}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                {/* Condition */}
                <View style={styles.field}>
                    <Text style={styles.label}>Condition *</Text>
                    <View style={styles.chips}>
                        {CONDITIONS.map(c => (
                            <TouchableOpacity
                                key={c}
                                style={[styles.chip, condition === c && styles.chipActive]}
                                onPress={() => setCondition(c)}
                            >
                                <Text style={[styles.chipText, condition === c && styles.chipTextActive]}>{c}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                {/* Location */}
                <View style={styles.field}>
                    <Text style={styles.label}>Location / Campus</Text>
                    <TextInput
                        style={styles.input}
                        value={location}
                        onChangeText={setLocation}
                        placeholder="e.g. IIT Delhi, Hostel 6"
                        placeholderTextColor={colors.textMuted}
                    />
                </View>

                {/* Ad Banner */}
                <View style={styles.adBanner}>
                    <View style={styles.adBadge}><Text style={styles.adBadgeText}>AD</Text></View>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.adTitle}>Sell 3x faster with ZUFSY Pro</Text>
                        <Text style={styles.adSub}>Boost your listing to the top of the feed!</Text>
                    </View>
                    <TouchableOpacity>
                        <Text style={styles.adCta}>Learn More</Text>
                    </TouchableOpacity>
                </View>

                {/* Submit */}
                <TouchableOpacity
                    style={[styles.submitBtn, loading && { opacity: 0.6 }]}
                    onPress={handleSubmit}
                    disabled={loading}
                >
                    {loading
                        ? <ActivityIndicator color={colors.black} />
                        : <>
                            <MaterialIcons name="sell" size={20} color={colors.black} />
                            <Text style={styles.submitText}>Submit for Review</Text>
                        </>
                    }
                </TouchableOpacity>

                <Text style={styles.reviewNote}>
                    ⏳ All listings are reviewed by our team before going live to ensure quality.
                </Text>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
    headerTitle: { fontSize: 22, fontWeight: '800', color: colors.text },
    logoMark: { width: 34, height: 34 },
    scroll: { padding: 16, paddingBottom: 40 },
    sectionLabel: { fontSize: 13, fontWeight: '700', color: colors.textSecondary, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1 },
    imgScroll: { marginBottom: 20 },
    addImgBtn: { width: 100, height: 100, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 2, borderColor: colors.primary, borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
    addImgText: { fontSize: 11, color: colors.primary, marginTop: 4, fontWeight: '600' },
    imgPreview: { marginRight: 10, position: 'relative' },
    imgPreviewImg: { width: 100, height: 100, borderRadius: radius.md },
    removeImgBtn: { position: 'absolute', top: 4, right: 4, backgroundColor: 'rgba(0,0,0,0.7)', borderRadius: 10, padding: 3 },
    field: { marginBottom: 16 },
    label: { fontSize: 13, fontWeight: '700', color: colors.textSecondary, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
    input: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, color: colors.text, fontSize: 15, paddingHorizontal: 14, paddingVertical: 12 },
    textarea: { height: 100, paddingTop: 12 },
    priceInput: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14 },
    currencySign: { fontSize: 18, fontWeight: '700', color: colors.primary, marginRight: 6 },
    priceInputField: { flex: 1, color: colors.text, fontSize: 18, fontWeight: '700', paddingVertical: 12 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { paddingHorizontal: 14, paddingVertical: 8, backgroundColor: colors.surface, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border },
    chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipText: { fontSize: 13, color: colors.text },
    chipTextActive: { color: colors.black, fontWeight: '700' },
    adBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface2, borderRadius: radius.md, padding: 12, marginVertical: 16, borderWidth: 1, borderColor: colors.border },
    adBadge: { backgroundColor: colors.primary, borderRadius: 3, paddingHorizontal: 5, paddingVertical: 2 },
    adBadgeText: { fontSize: 9, fontWeight: '800', color: colors.black },
    adTitle: { fontSize: 13, fontWeight: '700', color: colors.text },
    adSub: { fontSize: 11, color: colors.textSecondary },
    adCta: { fontSize: 12, fontWeight: '700', color: colors.primary },
    submitBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 16, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginBottom: 12 },
    submitText: { fontSize: 16, fontWeight: '800', color: colors.black },
    reviewNote: { fontSize: 12, color: colors.textMuted, textAlign: 'center', lineHeight: 18 },
});
