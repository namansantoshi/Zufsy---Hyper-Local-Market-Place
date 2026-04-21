import React, { useState, useEffect, useRef } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, Alert, 
    ActivityIndicator, TextInput, ScrollView, Platform, KeyboardAvoidingView
} from 'react-native';

import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../theme/colors';
import { 
    getCurrentUser, 
    updateUserProfile, getUserProfile, updateEmailAddress, 
    logOut
} from '../services/authService';

export default function VerificationScreen({ onVerified }) {
    const insets = useSafeAreaInsets();
    const [user, setUser] = useState(getCurrentUser());
    const [profile, setProfile] = useState(null);
    
    // Email OTP states
    const [emailOtpCode, setEmailOtpCode] = useState('');
    const [emailStateId, setEmailStateId] = useState(null);
    const [sendingEmailOTP, setSendingEmailOTP] = useState(false);
    const [verifyingEmailOTP, setVerifyingEmailOTP] = useState(false);
    const [emailOtpSent, setEmailOtpSent] = useState(false);
    
    // Editing states
    const [isEditingEmail, setIsEditingEmail] = useState(false);
    const [newEmail, setNewEmail] = useState('');
    const [updating, setUpdating] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        if (user) {
            console.log('[VERIFICATION] Loading profile for UID:', user.uid);
            const p = await getUserProfile(user.uid);
            setProfile(p);
            setNewEmail(user.email || '');

            // Auto-send OTP if not verified yet
            if (p && !p.emailVerified && !emailOtpSent) {
                console.log('[VERIFICATION] Auto-sending email OTP...');
                handleSendEmailOTP();
            }
        }
    };

    const handleUpdateEmail = async () => {
        if (!newEmail.includes('@')) return Alert.alert('Invalid Email');
        setUpdating(true);
        try {
            await updateEmailAddress(newEmail);
            setIsEditingEmail(false);
            Alert.alert('Updated!', 'Email address updated. Sending new code...');
            handleSendEmailOTP();
        } catch (err) {
            Alert.alert('Error', err.message);
        } finally {
            setUpdating(false);
        }
    };

    const handleSendEmailOTP = async () => {
        if (!user?.email) return Alert.alert('Error', 'No email address found.');
        setSendingEmailOTP(true);
        try {
            const { sendEmailOTP: apiSendOTP } = require('../services/authService');
            console.log('[VERIFICATION] Calling MojoAuth for:', user.email);
            const res = await apiSendOTP(user.email);
            
            // CRITICAL: Store the state_id for verification
            setEmailStateId(res.state_id);
            setEmailOtpSent(true);
            console.log('[VERIFICATION] MojoAuth response:', res);
            Alert.alert('Code Sent', 'A 6-digit code has been sent to ' + user.email);
        } catch (err) {
            console.error('[VERIFICATION] MojoAuth fail:', err.message);
            Alert.alert('Mail Delivery Issue', 'We couldn\'t send the code. Please check your internet or try another email.');
        } finally {
            setSendingEmailOTP(false);
        }
    };

    const handleVerifyEmailOTP = async () => {
        if (!emailOtpCode || emailOtpCode.length < 6) {
            return Alert.alert('Invalid Code', 'Please enter the 6-digit code sent to your email.');
        }
        if (!emailStateId) {
            return Alert.alert('Session Expired', 'Please click "Resend" to get a new code.');
        }

        setVerifyingEmailOTP(true);
        try {
            const { verifyEmailOTP, updateUserProfile } = require('../services/authService');
            await verifyEmailOTP(user.email || newEmail, emailStateId, emailOtpCode);
            
            // Mark verified in database
            await updateUserProfile(user.uid, { emailVerified: true });
            
            // Update local state for UI
            setProfile(prev => ({ ...prev, emailVerified: true }));
            setEmailOtpSent(false);

            // Final bridge to the app
            onVerified?.();
        } catch (err) {
            console.error('[VERIFICATION] Fail:', err.message);
            Alert.alert('Verification Failed', 'The code you entered is invalid or expired. Please try again.');
        } finally {
            setVerifyingEmailOTP(false);
        }
    };

    const isEmailOk = !!profile?.emailVerified;

    return (
        <KeyboardAvoidingView 
            style={styles.container} 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <View style={{ flex: 1, paddingTop: insets.top }}>
                <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
                    <View style={styles.header}>
                        <View style={styles.iconCircle}>
                            <MaterialIcons name="security" size={40} color={colors.primary} />
                        </View>
                        <Text style={styles.title}>Account Verification</Text>
                        <Text style={styles.subtitle}>To keep ZUFSY safe, we verify all campus users.</Text>
                    </View>

                    {/* Verification Card */}
                    <View style={[styles.card, isEmailOk && styles.cardSuccess]}>
                        <View style={styles.cardHeader}>
                            <MaterialIcons 
                                name={isEmailOk ? "check-circle" : "mail"} 
                                size={28} 
                                color={isEmailOk ? "#4CAF50" : colors.primary} 
                            />
                            <View style={{ flex: 1, marginLeft: 16 }}>
                                <Text style={styles.cardTitle}>Email Verification</Text>
                                {isEditingEmail ? (
                                    <View style={styles.inlineEditRow}>
                                        <TextInput
                                            style={styles.inlineInput}
                                            value={newEmail}
                                            onChangeText={setNewEmail}
                                            autoCapitalize="none"
                                            keyboardType="email-address"
                                        />
                                        <TouchableOpacity onPress={handleUpdateEmail} style={styles.actionIconBtn}>
                                            <MaterialIcons name="check" size={24} color="#4CAF50" />
                                        </TouchableOpacity>
                                        <TouchableOpacity onPress={() => setIsEditingEmail(false)} style={styles.actionIconBtn}>
                                            <MaterialIcons name="close" size={24} color={colors.error} />
                                        </TouchableOpacity>
                                    </View>
                                ) : (
                                    <View style={styles.inlineTextRow}>
                                        <Text style={styles.cardSub}>{user?.email}</Text>
                                        {!isEmailOk && (
                                            <TouchableOpacity onPress={() => setIsEditingEmail(true)} style={styles.editIconBtn}>
                                                <MaterialIcons name="edit" size={14} color={colors.primary} />
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                )}
                            </View>
                            {isEmailOk && <Text style={styles.verifiedTag}>Done</Text>}
                        </View>
                        
                        {!isEmailOk && !isEditingEmail && (
                            <View style={styles.cardAction}>
                                {!emailOtpSent ? (
                                    <>
                                        <Text style={styles.actionText}>We'll send a 6-digit code to your mailbox.</Text>
                                        <TouchableOpacity 
                                            style={styles.actionBtn} 
                                            onPress={handleSendEmailOTP}
                                            disabled={sendingEmailOTP}
                                        >
                                            {sendingEmailOTP ? <ActivityIndicator size="small" color={colors.black} /> : (
                                                <Text style={styles.actionBtnText}>Send OTP Code</Text>
                                            )}
                                        </TouchableOpacity>
                                    </>
                                ) : (
                                    <View style={styles.otpInputRow}>
                                        <TextInput
                                            style={styles.otpInput}
                                            value={emailOtpCode}
                                            onChangeText={setEmailOtpCode}
                                            placeholder="Enter 6-digit code"
                                            placeholderTextColor={colors.textMuted}
                                            keyboardType="number-pad"
                                            maxLength={6}
                                        />
                                        <TouchableOpacity 
                                            style={[styles.verifyBtn, verifyingEmailOTP && { opacity: 0.7 }]} 
                                            onPress={handleVerifyEmailOTP}
                                            disabled={verifyingEmailOTP}
                                        >
                                            {verifyingEmailOTP ? <ActivityIndicator size="small" color={colors.black} /> : (
                                                <Text style={styles.verifyBtnText}>Verify</Text>
                                            )}
                                        </TouchableOpacity>
                                    </View>
                                )}
                            </View>
                        )}
                    </View>

                    {isEmailOk ? (
                        <TouchableOpacity style={styles.finishBtn} onPress={() => onVerified?.()}>
                            <Text style={styles.finishBtnText}>Continue to App</Text>
                        </TouchableOpacity>
                    ) : (
                        <View style={styles.waitingCont}>
                            <ActivityIndicator color={colors.primary} size="small" />
                            <Text style={styles.waitingText}>Waiting for email verification...</Text>
                        </View>
                    )}

                    <TouchableOpacity style={styles.switchAccountBtn} onPress={() => logOut()}>
                        <MaterialIcons name="logout" size={18} color={colors.textSecondary} />
                        <Text style={styles.switchAccountText}>Sign in with a different account</Text>
                    </TouchableOpacity>

                    <View style={{ height: 40 }} />
                </ScrollView>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scroll: { padding: 24, paddingBottom: 60 },
    header: { alignItems: 'center', marginBottom: 44, marginTop: 20 },
    iconCircle: { width: 88, height: 88, borderRadius: 44, backgroundColor: 'rgba(255,215,0,0.1)', justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
    title: { fontSize: 26, fontWeight: '800', color: colors.text, marginBottom: 10 },
    subtitle: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 22 },
    
    card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.border, padding: 20, marginBottom: 24 },
    cardSuccess: { borderColor: '#4CAF50', backgroundColor: 'rgba(76,175,80,0.05)' },
    cardHeader: { flexDirection: 'row', alignItems: 'center' },
    cardTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
    cardSub: { fontSize: 14, color: colors.textMuted, marginTop: 4 },
    verifiedTag: { backgroundColor: '#4CAF50', color: 'white', fontSize: 11, fontWeight: '800', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, overflow: 'hidden' },
    
    cardAction: { marginTop: 20, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 20 },
    actionText: { fontSize: 14, color: colors.textSecondary, marginBottom: 16, textAlign: 'center' },
    actionBtn: { backgroundColor: colors.primary, paddingVertical: 14, borderRadius: radius.md, alignItems: 'center' },
    actionBtnText: { fontSize: 15, fontWeight: '800', color: colors.black },
    
    otpInputRow: { flexDirection: 'row', gap: 12 },
    otpInput: { flex: 1, backgroundColor: colors.surface2, borderRadius: radius.md, paddingHorizontal: 16, fontSize: 18, fontWeight: '700', color: colors.text, borderWidth: 1.5, borderColor: colors.border, height: 54 },
    verifyBtn: { backgroundColor: colors.primary, paddingHorizontal: 24, borderRadius: radius.md, justifyContent: 'center', height: 54 },
    verifyBtnText: { fontSize: 15, fontWeight: '800', color: colors.black },
    
    finishBtn: { backgroundColor: colors.primary, paddingVertical: 18, borderRadius: radius.lg, alignItems: 'center', marginTop: 12, shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6 },
    finishBtnText: { fontSize: 17, fontWeight: '800', color: colors.black },
    
    waitingCont: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, marginTop: 20 },
    waitingText: { fontSize: 14, color: colors.textMuted, fontWeight: '500' },
    
    inlineTextRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
    editIconBtn: { padding: 6, backgroundColor: 'rgba(255,215,0,0.1)', borderRadius: 6 },
    inlineEditRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, backgroundColor: colors.surface2, borderRadius: 10, padding: 6, borderWidth: 1, borderColor: colors.border },
    inlineInput: { flex: 1, height: 44, color: colors.text, fontSize: 14, paddingHorizontal: 12 },
    actionIconBtn: { padding: 8, justifyContent: 'center', alignItems: 'center' },
    
    switchAccountBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 48, padding: 12, alignSelf: 'center' },
    switchAccountText: { fontSize: 14, color: colors.textSecondary, fontWeight: '700', textDecorationLine: 'underline' },
});
