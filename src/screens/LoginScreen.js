import React, { useState } from 'react';
import {
    View, Text, StyleSheet, TextInput, TouchableOpacity,
    KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator, Image
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../theme/colors';
import { signIn } from '../services/authService';

export default function LoginScreen({ navigation, onDemoMode }) {
    const insets = useSafeAreaInsets();
    const [loading, setLoading] = useState(false);
    
    // Login states
    const [identifier, setIdentifier] = useState('');

    const handleLogin = async () => {
        const trimmedIdentifier = identifier.trim();
        if (!trimmedIdentifier) {
            return Alert.alert('Missing Info', 'Please enter your email or phone.');
        }
        setLoading(true);
        try {
            await signIn({ identifier: trimmedIdentifier });
            // Navigation handled by AppNavigator state change (AppNavigator will show Verification)
        } catch (err) {
            Alert.alert('Login Failed', err.message || 'Account not found or internet error.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView 
            style={styles.container} 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <ScrollView 
                contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 20 }]} 
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                <View style={styles.header}>
                    <Image source={require('../../assets/logo.png')} style={styles.logoMark} resizeMode="contain" />
                    <Text style={styles.brand}>ZUFSY</Text>
                    <Text style={styles.welcomeTitle}>Welcome Back</Text>
                    <Text style={styles.welcomeSub}>Easy sign-in with your email or phone</Text>
                </View>

                <View style={styles.form}>
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Email or Phone</Text>
                        <View style={styles.inputWrapper}>
                            <MaterialIcons name="person-outline" size={20} color={colors.textMuted} />
                            <TextInput
                                style={styles.input}
                                value={identifier}
                                onChangeText={setIdentifier}
                                placeholder="Enter email address"
                                placeholderTextColor={colors.textMuted}
                                autoCapitalize="none"
                                keyboardType="email-address"
                            />
                        </View>
                    </View>

                    <Text style={styles.hintText}>
                        We'll send a 6-digit verification code to your email.
                    </Text>

                    <TouchableOpacity style={styles.loginBtn} onPress={handleLogin} disabled={loading}>
                        {loading ? <ActivityIndicator color={colors.black} /> : <Text style={styles.loginBtnText}>Continue</Text>}
                    </TouchableOpacity>

                    <View style={styles.signupRow}>
                        <Text style={styles.signupText}>New to Zufsy? </Text>
                        <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
                            <Text style={styles.signupLink}>Create Account</Text>
                        </TouchableOpacity>
                    </View>

                    {onDemoMode && (
                        <TouchableOpacity style={styles.guestBtn} onPress={onDemoMode}>
                            <MaterialIcons name="explore" size={20} color={colors.primary} />
                            <Text style={styles.guestBtnText}>Continue as Guest</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scroll: { paddingHorizontal: 28, paddingBottom: 40 },
    header: { alignItems: 'center', marginBottom: 40 },
    logoMark: { width: 70, height: 70, marginBottom: 12 },
    brand: { fontSize: 20, fontWeight: '800', color: colors.text, letterSpacing: 4, marginBottom: 24 },
    welcomeTitle: { fontSize: 28, fontWeight: '800', color: colors.text, marginBottom: 8 },
    welcomeSub: { fontSize: 14, color: colors.textSecondary, textAlign: 'center' },
    
    form: { gap: 4 },
    inputGroup: { marginBottom: 18 },
    label: { fontSize: 13, color: colors.textSecondary, marginBottom: 8, fontWeight: '600' },
    inputWrapper: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        backgroundColor: colors.surface, borderRadius: radius.lg,
        borderWidth: 1.5, borderColor: colors.border, paddingHorizontal: 16,
    },
    input: { flex: 1, color: colors.text, fontSize: 16, paddingVertical: 14 },
    
    hintText: { fontSize: 13, color: colors.textSecondary, textAlign: 'center', marginBottom: 20 },
    
    loginBtn: {
        backgroundColor: colors.primary, borderRadius: radius.lg,
        paddingVertical: 18, alignItems: 'center', marginTop: 10,
        shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
    },
    loginBtnText: { fontSize: 16, fontWeight: '800', color: colors.black },
    
    signupRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 32 },
    signupText: { color: colors.textSecondary, fontSize: 15 },
    signupLink: { color: colors.primary, fontSize: 15, fontWeight: '800' },
    
    guestBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
        paddingVertical: 14, borderRadius: radius.md,
        borderWidth: 1, borderColor: colors.border, marginTop: 32,
    },
    guestBtnText: { fontSize: 14, fontWeight: '700', color: colors.textSecondary },
});
