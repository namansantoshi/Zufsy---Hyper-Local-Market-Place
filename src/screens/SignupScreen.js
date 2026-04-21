import React, { useState } from 'react';
import {
    View, Text, StyleSheet, TextInput, TouchableOpacity,
    KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator, Image
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, radius } from '../theme/colors';
import { signUp } from '../services/authService';

export default function SignupScreen({ navigation, onDemoMode }) {
    const [loading, setLoading] = useState(false);
    
    // Form fields
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');

    const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).toLowerCase());
    const validatePhone = (phone) => /^[0-9]{10}$/.test(phone);

    const handleSignup = async () => {
        const trimmedName = name.trim();
        const trimmedEmail = email.trim().toLowerCase();
        const trimmedPhone = phone.trim();

        if (!trimmedName || !trimmedEmail || !trimmedPhone) {
            return Alert.alert('Required Fields', 'Please fill in all details.');
        }

        if (!validateEmail(trimmedEmail)) {
            return Alert.alert('Invalid Email', 'Please enter a valid email address.');
        }

        if (!validatePhone(trimmedPhone)) {
            return Alert.alert('Invalid Phone', 'Please enter a valid 10-digit phone number.');
        }

        setLoading(true);
        try {
            await signUp({ 
                name: trimmedName, 
                email: trimmedEmail, 
                phone: trimmedPhone
            });
            // Navigation handled by AppNavigator state change
        } catch (err) {
            Alert.alert('Signup Failed', err.message || 'Could not create account.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView 
            style={styles.container} 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
            <ScrollView 
                contentContainerStyle={styles.scroll} 
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                <View style={styles.header}>
                    <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
                        <MaterialIcons name="arrow-back" size={24} color={colors.text} />
                    </TouchableOpacity>
                    <View style={styles.logoContainer}>
                        <Image source={require('../../assets/logo.png')} style={styles.logoMark} resizeMode="contain" />
                    </View>
                    <Text style={styles.title}>Create Account</Text>
                    <Text style={styles.sub}>Join the Zufsy community today.</Text>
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
                                placeholderTextColor={colors.textMuted}
                            />
                        </View>
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Email Address</Text>
                        <View style={styles.inputWrapper}>
                            <MaterialIcons name="mail-outline" size={20} color={colors.textMuted} />
                            <TextInput
                                style={styles.input}
                                value={email}
                                onChangeText={setEmail}
                                placeholderTextColor={colors.textMuted}
                                keyboardType="email-address"
                                autoCapitalize="none"
                            />
                        </View>
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Phone Number</Text>
                        <View style={styles.inputWrapper}>
                            <MaterialIcons name="smartphone" size={20} color={colors.textMuted} />
                            <TextInput
                                style={styles.input}
                                value={phone}
                                onChangeText={setPhone}
                                placeholderTextColor={colors.textMuted}
                                keyboardType="phone-pad"
                                maxLength={10}
                            />
                        </View>
                    </View>

                    <TouchableOpacity style={styles.btn} onPress={handleSignup} disabled={loading}>
                        {loading ? <ActivityIndicator color={colors.black} /> : <Text style={styles.btnText}>Sign Up</Text>}
                    </TouchableOpacity>
                </View>

                <View style={styles.footer}>
                    <View style={styles.loginRow}>
                        <Text style={styles.loginText}>Already have an account? </Text>
                        <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                            <Text style={styles.loginLink}>Sign in</Text>
                        </TouchableOpacity>
                    </View>

                    {onDemoMode && (
                        <TouchableOpacity style={styles.guestBtn} onPress={onDemoMode}>
                            <MaterialIcons name="explore" size={20} color={colors.primary} />
                            <Text style={styles.guestBtnText}>Try Demo Mode</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scroll: { flexGrow: 1, paddingHorizontal: 28, paddingBottom: 40 },
    header: { paddingTop: 60, marginBottom: 32 },
    backBtn: { alignSelf: 'flex-start', marginBottom: 16 },
    logoContainer: { alignItems: 'center', marginBottom: 20 },
    logoMark: { width: 60, height: 60 },
    title: { fontSize: 28, fontWeight: '800', color: colors.text, textAlign: 'center' },
    sub: { fontSize: 15, color: colors.textSecondary, textAlign: 'center', marginTop: 8, marginBottom: 24 },
    
    form: { gap: 4 },
    inputGroup: { marginBottom: 16 },
    label: { fontSize: 13, color: colors.textSecondary, marginBottom: 8, fontWeight: '600' },
    inputWrapper: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        backgroundColor: colors.surface, borderRadius: radius.lg,
        borderWidth: 1.5, borderColor: colors.border, paddingHorizontal: 16,
    },
    input: { flex: 1, color: colors.text, fontSize: 16, paddingVertical: 14 },
    
    btn: {
        backgroundColor: colors.primary, borderRadius: radius.lg,
        paddingVertical: 18, alignItems: 'center', marginTop: 10,
        shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
    },
    btnText: { fontSize: 16, fontWeight: '800', color: colors.black },
    
    footer: { marginTop: 32 },
    loginRow: { flexDirection: 'row', justifyContent: 'center' },
    loginText: { color: colors.textSecondary, fontSize: 14 },
    loginLink: { color: colors.primary, fontSize: 14, fontWeight: '800' },
    guestBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
        paddingVertical: 14, borderRadius: radius.md,
        borderWidth: 1, borderColor: colors.border, marginTop: 24,
    },
    guestBtnText: { fontSize: 14, fontWeight: '700', color: colors.textSecondary },
});
