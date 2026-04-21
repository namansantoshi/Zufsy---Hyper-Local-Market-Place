import React, { useEffect, useState } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert, ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radius } from '../theme/colors';
import { getCurrentUser, getUserProfile, logOut, deleteAccount } from '../services/authService';
import { getListingsBySeller } from '../services/listingService';
import { getUserSavedItems } from '../services/savedItemsService';
import { subscribeToUnreadNotificationCount } from '../services/notificationService';


export default function ProfileScreen({ navigation }) {
    const insets = useSafeAreaInsets();
    const [profile, setProfile] = useState(null);
    const [listings, setListings] = useState([]);
    const [savedCount, setSavedCount] = useState(0);
    const [unreadNotifCount, setUnreadNotifCount] = useState(0);
    const [loading, setLoading] = useState(true);

    const user = getCurrentUser();

    useEffect(() => {
        const load = async () => {
            if (!user || user.uid === 'demo-user') {
                setProfile({ name: 'Demo Student', campus: 'IIT Delhi', role: 'student' });
                setListings([
                    { id: 'mock-listing-1', title: 'Calculus Textbook', status: 'active', price: 400 },
                    { id: 'mock-listing-2', title: 'Old Laptop', status: 'sold', price: 12000 }
                ]);
                setSavedCount(2);
                setLoading(false);
                return;
            }

            try {
                const [p, l, s] = await Promise.all([
                    getUserProfile(user.uid),
                    getListingsBySeller(user.uid),
                    getUserSavedItems(user.uid),
                ]);
                setProfile(p);
                setListings(l);
                setSavedCount(s.length);
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        };

        load();
        
        // Refresh when navigating back to profile
        const unsubFocus = navigation.addListener('focus', load);
        
        // Listen for notifications
        let unsubNotif = () => {};
        if (user && user.uid !== 'demo-user') {
            unsubNotif = subscribeToUnreadNotificationCount(user.uid, setUnreadNotifCount);
        }

        return () => {
            unsubFocus();
            unsubNotif();
        };
    }, [navigation, user]);



    const handleLogout = () => {
        Alert.alert('Log Out', 'Are you sure you want to log out?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Log Out', style: 'destructive', onPress: () => logOut() },
        ]);
    };

    const handleDeleteAccount = () => {
        Alert.alert(
            'Delete Account', 
            'Warning: This will permanently delete your account and all data. This cannot be undone.', 
            [
                { text: 'Cancel', style: 'cancel' },
                { 
                    text: 'Delete', 
                    style: 'destructive', 
                    onPress: async () => {
                        try {
                            setLoading(true);
                            await deleteAccount(user.uid);
                            // On success, the auth listener in AppNavigator handles it
                        } catch (err) {
                            Alert.alert('Error', 'Count not delete account. If you just logged in, please re-authenticate and try again.');
                            setLoading(false);
                        }
                    }
                },
            ]
        );
    };

    if (loading) {
        return (
            <View style={[styles.container, styles.centered]}>
                <ActivityIndicator color={colors.primary} size="large" />
            </View>
        );
    }

    const activeListings = listings.filter(l => l.status === 'active').length;
    const name = profile?.name || user?.displayName || 'Student';

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Header Banner */}
                <LinearGradient
                    colors={[colors.primary, colors.primaryDark]}
                    style={styles.banner}
                >
                    <View style={styles.bannerContent}>
                        <View style={styles.avatar}>
                            <Text style={styles.avatarText}>{name[0]?.toUpperCase() || 'U'}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.name}>{name}</Text>
                            <View style={styles.campusRow}>
                                <MaterialIcons name="school" size={14} color={colors.black} />
                                <Text style={styles.campus}>{profile?.campus || 'No campus selected'}</Text>
                            </View>
                        </View>
                        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
                            <MaterialIcons name="logout" size={20} color={colors.black} />
                        </TouchableOpacity>
                    </View>
                </LinearGradient>

                {/* Stats */}
                <View style={styles.statsRow}>
                    <View style={styles.stat}>
                        <Text style={styles.statNum}>{listings.length}</Text>
                        <Text style={styles.statLabel}>Total Listed</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.stat}>
                        <Text style={styles.statNum}>{activeListings}</Text>
                        <Text style={styles.statLabel}>Active</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.stat}>
                        <Text style={styles.statNum}>{savedCount}</Text>
                        <Text style={styles.statLabel}>Saved</Text>
                    </View>
                </View>

                {/* Menu */}
                <View style={styles.menuSection}>
                    {[
                        { icon: 'edit', label: 'Edit Profile', onPress: () => navigation.navigate('EditProfile') },
                        { icon: 'storefront', label: 'My Listings', onPress: () => navigation.navigate('SellerDashboard') },
                        { icon: 'favorite', label: 'Saved Items', onPress: () => navigation.navigate('Saved') },
                        { 
                            icon: 'notifications', 
                            label: 'Notifications', 
                            onPress: () => navigation.navigate('Notifications'),
                            hasBadge: unreadNotifCount > 0
                        },


                        { icon: 'admin-panel-settings', label: 'Admin Dashboard', onPress: () => navigation.navigate('AdminDashboard'), adminOnly: true },
                        { 
                            icon: 'delete-forever', 
                            label: 'Delete Account', 
                            onPress: handleDeleteAccount,
                            isDestructive: true 
                        },
                    ].filter(m => !m.adminOnly || profile?.role === 'admin').map((item, i) => (
                        <TouchableOpacity key={i} style={styles.menuItem} onPress={item.onPress} activeOpacity={0.7}>
                            <View style={[styles.menuIconWrap, item.isDestructive && { backgroundColor: 'rgba(255, 0, 0, 0.05)' }]}>
                                <MaterialIcons name={item.icon} size={20} color={item.isDestructive ? colors.error : colors.primary} />
                            </View>
                            <Text style={[styles.menuLabel, item.isDestructive && { color: colors.error }]}>{item.label}</Text>
                            {item.hasBadge && <View style={styles.menuBadge} />}
                            <MaterialIcons name="chevron-right" size={20} color={colors.textMuted} />
                        </TouchableOpacity>

                    ))}
                </View>

                {/* Info Card */}
                <View style={styles.infoCard}>
                    <MaterialIcons name="info-outline" size={16} color={colors.primary} />
                    <Text style={styles.infoText}>
                        {"You're verified on ZUFSY. Trade safely with fellow students on your campus!"}
                    </Text>
                </View>

                <TouchableOpacity style={styles.logoutFull} onPress={handleLogout}>
                    <MaterialIcons name="logout" size={18} color={colors.error} />
                    <Text style={styles.logoutFullText}>Sign Out</Text>
                </TouchableOpacity>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    centered: { justifyContent: 'center', alignItems: 'center' },
    banner: { paddingTop: 20, paddingBottom: 24, paddingHorizontal: 20 },
    bannerContent: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.black, justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: 'rgba(0,0,0,0.2)' },
    avatarText: { fontSize: 28, fontWeight: '800', color: colors.primary },
    name: { fontSize: 20, fontWeight: '800', color: colors.black },
    campusRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
    campus: { fontSize: 12, color: colors.black, opacity: 0.7 },
    logoutBtn: { padding: 8 },
    statsRow: { flexDirection: 'row', backgroundColor: colors.surface, marginHorizontal: 16, marginTop: -1, borderRadius: radius.md, paddingVertical: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 20 },
    stat: { flex: 1, alignItems: 'center' },
    statNum: { fontSize: 24, fontWeight: '800', color: colors.primary },
    statLabel: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
    statDivider: { width: 1, backgroundColor: colors.border },
    menuSection: { marginHorizontal: 16, marginBottom: 16 },
    menuItem: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16, paddingVertical: 14, marginBottom: 8 },
    menuIconWrap: { width: 36, height: 36, backgroundColor: 'rgba(255,215,0,0.1)', borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
    menuLabel: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.text },
    infoCard: { flexDirection: 'row', gap: 10, backgroundColor: 'rgba(255,215,0,0.06)', borderRadius: radius.md, borderWidth: 1, borderColor: 'rgba(255,215,0,0.2)', padding: 14, marginHorizontal: 16, marginBottom: 16, alignItems: 'flex-start' },
    infoText: { flex: 1, fontSize: 12, color: colors.textSecondary, lineHeight: 18 },
    logoutFull: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, paddingVertical: 14, marginHorizontal: 16, marginBottom: 30, borderWidth: 1, borderColor: colors.error, borderRadius: radius.md },
    logoutFullText: { fontSize: 14, fontWeight: '700', color: colors.error },
    menuBadge: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#4CAF50', marginRight: 4 },
});

