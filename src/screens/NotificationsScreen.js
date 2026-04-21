import React, { useEffect, useState } from 'react';
import {
    View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../theme/colors';
import { subscribeToNotifications, markNotificationRead } from '../services/notificationService';
import { getCurrentUser } from '../services/authService';

const NOTIF_ICONS = {
    message: { icon: 'chat-bubble', color: '#5B8DEF' },
    approved: { icon: 'check-circle', color: colors.statusActive },
    rejected: { icon: 'cancel', color: colors.statusRejected },
    default: { icon: 'notifications', color: colors.primary },
};

export default function NotificationsScreen({ navigation }) {
    const insets = useSafeAreaInsets();
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const user = getCurrentUser();

    useEffect(() => {
        if (!user || user.uid === 'demo-user') {
            // Mock notifications for demo
            setNotifications([
                { 
                    id: 'notif-1', 
                    type: 'message', 
                    message: 'Arjun Mehta sent you a message about "MacBook Air M2"', 
                    read: false, 
                    createdAt: new Date(Date.now() - 300000),
                    data: { 
                        chatId: 'demo-chat-1', 
                        otherUser: { name: 'Arjun Mehta', uid: 'demo-user-2' },
                        listingId: '1' 
                    }
                },
                { 
                    id: 'notif-2', 
                    type: 'approved', 
                    message: 'Your listing "Study Desk + Chair" has been approved and is live!', 
                    read: true, 
                    createdAt: new Date(Date.now() - 86400000) 
                },
                { 
                    id: 'notif-3', 
                    type: 'default', 
                    message: 'Welcome to ZUFSY! Start exploring deals on your campus.', 
                    read: true, 
                    createdAt: new Date(Date.now() - 172800000) 
                }
            ]);
            setLoading(false);
            return;
        }

        const unsub = subscribeToNotifications(user.uid, (notifs) => {
            setNotifications(notifs);
            setLoading(false);
        });
        return unsub;
    }, []);

    const handlePress = async (notif) => {
        if (!notif.read) {
            if (!user || user.uid === 'demo-user') {
                setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, read: true } : n));
            } else {
                try { await markNotificationRead(notif.id); } catch (e) { }
            }
        }

        // Handle navigation for chat messages
        if (notif.type === 'message' && notif.data?.chatId) {
            navigation.navigate('ChatDetail', { 
                chatId: notif.data.chatId,
                otherUser: notif.data.otherUser || { name: 'Student' },
                listing: notif.data.listingId ? { id: notif.data.listingId, title: 'Item' } : null
            });
        }
    };

    const formatTime = (ts) => {
        if (!ts?.toDate) return '';
        const d = ts.toDate();
        const diff = Date.now() - d;
        if (diff < 60000) return 'Just now';
        if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
        if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
        if (diff < 604800000) return `${Math.floor(diff / 86400000)}d ago`;
        return d.toLocaleDateString();
    };

    const getIcon = (type) => NOTIF_ICONS[type] || NOTIF_ICONS.default;

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <MaterialIcons name="arrow-back" size={22} color={colors.text} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Notifications</Text>
                <View style={styles.unreadBadge}>
                    <Text style={styles.unreadCount}>{notifications.filter(n => !n.read).length}</Text>
                </View>
            </View>

            {loading ? (
                <View style={styles.centered}><ActivityIndicator color={colors.primary} /></View>
            ) : (
                <FlatList
                    data={notifications}
                    keyExtractor={item => item.id}
                    contentContainerStyle={{ paddingBottom: 30 }}
                    ListEmptyComponent={
                        <View style={styles.centered}>
                            <Text style={styles.emptyEmoji}>🔔</Text>
                            <Text style={styles.emptyText}>No notifications yet</Text>
                            <Text style={styles.emptySub}>{"You'll be notified about messages, approvals, and more."}</Text>
                        </View>
                    }
                    renderItem={({ item }) => {
                        const { icon, color } = getIcon(item.type);
                        return (
                            <TouchableOpacity
                                style={[styles.notifItem, !item.read && styles.notifUnread]}
                                onPress={() => handlePress(item)}
                                activeOpacity={0.8}
                            >
                                <View style={[styles.notifIcon, { backgroundColor: color + '20' }]}>
                                    <MaterialIcons name={icon} size={20} color={color} />
                                </View>
                                <View style={styles.notifContent}>
                                    <Text style={styles.notifMessage}>{item.message}</Text>
                                    <Text style={styles.notifTime}>{formatTime(item.createdAt)}</Text>
                                </View>
                                {!item.read && <View style={[styles.unreadDot, { backgroundColor: color }]} />}
                            </TouchableOpacity>
                        );
                    }}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
    headerTitle: { flex: 1, fontSize: 22, fontWeight: '800', color: colors.text },
    unreadBadge: { backgroundColor: colors.primary, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3, minWidth: 24, alignItems: 'center' },
    unreadCount: { fontSize: 12, fontWeight: '800', color: colors.black },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 80 },
    emptyEmoji: { fontSize: 48, marginBottom: 12 },
    emptyText: { fontSize: 16, fontWeight: '700', color: colors.text },
    emptySub: { fontSize: 13, color: colors.textSecondary, marginTop: 4, textAlign: 'center', paddingHorizontal: 32 },
    notifItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
    notifUnread: { backgroundColor: 'rgba(255,215,0,0.04)' },
    notifIcon: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
    notifContent: { flex: 1 },
    notifMessage: { fontSize: 14, color: colors.text, lineHeight: 20 },
    notifTime: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
    unreadDot: { width: 8, height: 8, borderRadius: 4 },
});
