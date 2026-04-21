import React, { useEffect, useState } from 'react';
import {
    View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Image
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../theme/colors';
import { subscribeToUserChats } from '../services/chatService';
import { getCurrentUser, getUserProfile } from '../services/authService';

export default function ChatListScreen({ navigation }) {
    const insets = useSafeAreaInsets();
    const [chats, setChats] = useState([]);
    const [loading, setLoading] = useState(true);
    const user = getCurrentUser();

    useEffect(() => {
        if (!user || user.uid === 'demo-user') {
            // Mock chats for demo mode
            const mockChats = [
                { id: 'demo-chat-1', otherId: 'demo-seller-1', otherUser: { name: 'Arjun Mehta', campus: 'IIT Delhi' }, lastMessage: "Yes, it's still available!", updatedAt: new Date(Date.now() - 50000) },
                { id: 'demo-chat-2', otherId: 'demo-seller-4', otherUser: { name: 'Sneha Patel', campus: 'IIT Delhi' }, lastMessage: 'Can we meet near the main gate?', updatedAt: new Date(Date.now() - 3600000) }
            ];
            setChats(mockChats);
            setLoading(false);
            return;
        }

        const unsub = subscribeToUserChats(user.uid, async (chatList) => {
            // Enrich with other user info
            const enriched = await Promise.all(chatList.map(async (chat) => {
                const otherId = chat.participants.find(id => id !== user.uid);
                const otherUser = otherId ? await getUserProfile(otherId) : null;
                return { ...chat, otherUser, otherId };
            }));
            setChats(enriched);
            setLoading(false);
        });
        return unsub;
    }, []);

    const formatTime = (ts) => {
        if (!ts?.toDate) return '';
        const d = ts.toDate();
        const now = new Date();
        const diff = now - d;
        if (diff < 60000) return 'Just now';
        if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
        if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
        return d.toLocaleDateString();
    };

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Messages</Text>
                <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
                    <Image source={require('../../assets/logo.png')} style={styles.logoMark} resizeMode="contain" />
                </TouchableOpacity>
            </View>

            {loading ? (
                <View style={styles.centered}><ActivityIndicator color={colors.primary} /></View>
            ) : (
                <FlatList
                    data={chats}
                    keyExtractor={item => item.id}
                    contentContainerStyle={{ paddingBottom: 20 }}
                    ListEmptyComponent={
                        <View style={styles.centered}>
                            <Text style={styles.emptyEmoji}>💬</Text>
                            <Text style={styles.emptyText}>No conversations yet</Text>
                            <Text style={styles.emptySub}>Start chatting with sellers!</Text>
                        </View>
                    }
                    renderItem={({ item }) => (
                        <TouchableOpacity
                            style={styles.chatItem}
                            onPress={() => navigation.navigate('ChatDetail', {
                                chatId: item.id,
                                otherUserId: item.otherId,
                                otherUser: item.otherUser,
                            })}
                            activeOpacity={0.85}
                        >
                            <View style={styles.avatar}>
                                <Text style={styles.avatarText}>{item.otherUser?.name?.[0]?.toUpperCase() || '?'}</Text>
                            </View>
                            <View style={styles.chatInfo}>
                                <Text style={styles.chatName}>{item.otherUser?.name || 'User'}</Text>
                                <Text style={styles.lastMsg} numberOfLines={1}>
                                    {item.lastMessage || 'Start a conversation...'}
                                </Text>
                            </View>
                            <View style={styles.chatMeta}>
                                <Text style={styles.chatTime}>{formatTime(item.updatedAt)}</Text>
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
    emptySub: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
    chatItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
    avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
    avatarText: { fontSize: 20, fontWeight: '800', color: colors.black },
    chatInfo: { flex: 1 },
    chatName: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 3 },
    lastMsg: { fontSize: 13, color: colors.textSecondary },
    chatMeta: { alignItems: 'flex-end' },
    chatTime: { fontSize: 11, color: colors.textMuted },
});
