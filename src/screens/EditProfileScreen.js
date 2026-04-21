import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView,
    Alert, ActivityIndicator, Image, KeyboardAvoidingView, Platform
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../theme/colors';
import { getCurrentUser, getUserProfile, updateUserProfile } from '../services/authService';
import { uploadImageToCloudinary } from '../services/cloudinaryService';

export default function EditProfileScreen({ navigation }) {
    const insets = useSafeAreaInsets();
    const user = getCurrentUser();
    
    // States
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [campus, setCampus] = useState('');
    const [photoURL, setPhotoURL] = useState(null);
    
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);

    useEffect(() => {
        const load = async () => {
            if (!user) return;
            try {
                const profile = await getUserProfile(user.uid);
                if (profile) {
                    setName(profile.name || '');
                    setEmail(profile.email || '');
                    setPhone(profile.phone || '');
                    setCampus(profile.campus || '');
                    setPhotoURL(profile.photoURL || null);
                }
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    const handlePickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
        });

        if (!result.canceled && result.assets[0].uri) {
            setUploading(true);
            try {
                const url = await uploadImageToCloudinary(result.assets[0].uri, 'avatars');
                setPhotoURL(url);
                await updateUserProfile(user.uid, { photoURL: url });
                Alert.alert('Success', 'Profile photo updated!');
            } catch (e) {
                Alert.alert('Error', 'Failed to upload image.');
                console.error(e);
            } finally {
                setUploading(false);
            }
        }
    };

    const handleSave = async () => {
        if (!name.trim()) return Alert.alert('Error', 'Name is required.');
        if (phone && phone.length !== 10) return Alert.alert('Error', 'Phone must be 10 digits.');

        setSaving(true);
        try {
            await updateUserProfile(user.uid, { 
                name: name.trim(),
                phone: phone.trim(),
                campus: campus.trim()
            });
            Alert.alert('Profile Updated', 'Your changes have been saved successfully.');
            navigation.goBack();
        } catch (e) {
            Alert.alert('Error', 'Could not save profile changes.');
            console.error(e);
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <View style={[styles.container, styles.centered]}>
                <ActivityIndicator color={colors.primary} size="large" />
            </View>
        );
    }

    return (
        <KeyboardAvoidingView 
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
            <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
                    <MaterialIcons name="close" size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Edit Profile</Text>
                <TouchableOpacity onPress={handleSave} disabled={saving} style={styles.saveBtn}>
                    {saving ? <ActivityIndicator size="small" color={colors.black} /> : <Text style={styles.saveText}>Save</Text>}
                </TouchableOpacity>
            </View>

            <ScrollView 
                contentContainerStyle={styles.content} 
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                <View style={styles.avatarSection}>
                    <View style={styles.avatarWrap}>
                        {photoURL ? (
                            <Image source={{ uri: photoURL }} style={styles.avatarImg} />
                        ) : (
                            <View style={styles.avatarPlaceholder}>
                                <Text style={styles.avatarInitial}>{name[0]?.toUpperCase() || '?'}</Text>
                            </View>
                        )}
                        {uploading && (
                            <View style={styles.uploadOverlay}>
                                <ActivityIndicator color="white" />
                            </View>
                        )}
                        <TouchableOpacity style={styles.cameraIcon} onPress={handlePickImage}>
                            <MaterialIcons name="camera-alt" size={18} color={colors.black} />
                        </TouchableOpacity>
                    </View>
                    <Text style={styles.avatarEmail}>{email}</Text>
                </View>

                <View style={styles.form}>
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Full Name</Text>
                        <View style={styles.inputWrapper}>
                            <MaterialIcons name="person-outline" size={20} color={colors.textMuted} />
                            <TextInput
                                style={styles.input}
                                value={name}
                                onChangeText={setName}
                                placeholder="Edit name"
                            />
                        </View>
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Phone Number</Text>
                        <View style={styles.inputWrapper}>
                            <MaterialIcons name="phone-iphone" size={20} color={colors.textMuted} />
                            <TextInput
                                style={styles.input}
                                value={phone}
                                onChangeText={setPhone}
                                placeholder="10-digit number"
                                keyboardType="phone-pad"
                                maxLength={10}
                            />
                        </View>
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Campus</Text>
                        <View style={styles.inputWrapper}>
                            <MaterialIcons name="school" size={20} color={colors.textMuted} />
                            <TextInput
                                style={styles.input}
                                value={campus}
                                onChangeText={setCampus}
                                placeholder="Your university"
                            />
                        </View>
                    </View>

                    <View style={styles.infoBox}>
                        <MaterialIcons name="lock-outline" size={16} color={colors.textMuted} />
                        <Text style={styles.infoText}>Email address is linked to your account and cannot be changed.</Text>
                    </View>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    centered: { justifyContent: 'center', alignItems: 'center' },
    header: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    headerTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
    saveBtn: { backgroundColor: colors.primary, paddingHorizontal: 20, paddingVertical: 8, borderRadius: radius.md },
    saveText: { fontWeight: '800', color: colors.black, fontSize: 14 },
    content: { padding: 24, paddingBottom: 60 },
    avatarSection: { alignItems: 'center', marginBottom: 40 },
    avatarWrap: { width: 100, height: 100, position: 'relative' },
    avatarImg: { width: 100, height: 100, borderRadius: 50, borderWidth: 4, borderColor: colors.surface2 },
    avatarPlaceholder: { width: 100, height: 100, borderRadius: 50, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', borderWidth: 4, borderColor: colors.surface2 },
    avatarInitial: { fontSize: 36, fontWeight: '800', color: colors.black },
    cameraIcon: { position: 'absolute', bottom: 0, right: 0, backgroundColor: colors.primary, padding: 8, borderRadius: 20, borderWidth: 3, borderColor: colors.background },
    uploadOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.4)', borderRadius: 50, justifyContent: 'center', alignItems: 'center' },
    avatarEmail: { fontSize: 14, color: colors.textSecondary, marginTop: 12, fontWeight: '500' },
    form: { gap: 24 },
    inputGroup: { gap: 8 },
    label: { fontSize: 13, fontWeight: '700', color: colors.textSecondary, marginLeft: 4 },
    inputWrapper: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        backgroundColor: colors.surface, borderRadius: radius.lg,
        borderWidth: 1.5, borderColor: colors.border, paddingHorizontal: 16,
    },
    input: { flex: 1, color: colors.text, fontSize: 16, paddingVertical: 14 },
    infoBox: { flexDirection: 'row', gap: 10, backgroundColor: colors.surface2, padding: 14, borderRadius: radius.md, marginTop: 12 },
    infoText: { flex: 1, fontSize: 12, color: colors.textMuted, lineHeight: 18 },
});
