import React, { useEffect, useState, useRef } from 'react';
import {
    View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity,
    KeyboardAvoidingView, Platform, Alert, Keyboard
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../theme/colors';
import { subscribeToMessages, sendMessage, markChatAsRead } from '../services/chatService';

import { getCurrentUser } from '../services/authService';

export default function ChatScreen({ route, navigation }) {
    const insets = useSafeAreaInsets();
    const { chatId, otherUser, listing } = route.params;
    const [messages, setMessages] = useState([]);
    const [text, setText] = useState('');
    const [sending, setSending] = useState(false);
    const flatListRef = useRef(null);
    const inputRef = useRef(null);

    // Check demo mode
    let user = null;
    try { user = getCurrentUser(); } catch (e) { }
    const isDemo = !user || user.uid === 'demo-user';
    const userId = user?.uid || 'demo-user';

    const [kbVisible, setKbVisible] = useState(false);

    useEffect(() => {
        if (Platform.OS === 'android') {
            const showSub = Keyboard.addListener('keyboardDidShow', () => setKbVisible(true));
            const hideSub = Keyboard.addListener('keyboardDidHide', () => {
                setKbVisible(false);
                if (inputRef.current) inputRef.current.blur();
            });
            return () => {
                showSub.remove();
                hideSub.remove();
            };
        }
    }, []);

    // Demo auto-replies
    const DEMO_REPLIES = [
        'Hey! Yes, it\'s still available 👍',
        'Sure, when can you come pick it up?',
        'I can give you a small discount if you buy today!',
        'It\'s in great condition, barely used for a semester.',
        'I\'m available in the evening near the main gate.',
        'Can we meet near the campus cafeteria?',
    ];

    useEffect(() => {
        if (isDemo) {
            // Preload some demo messages
            setMessages([
                { id: 'demo-1', senderId: userId, text: `Hi! Is the "${listing?.title || 'item'}" still available?`, timestamp: new Date(Date.now() - 120000) },
                { id: 'demo-2', senderId: listing?.sellerId || 'other', text: DEMO_REPLIES[0], timestamp: new Date(Date.now() - 60000) },
            ]);
            return;
        }
        let unsub = () => { };
        try {
            unsub = subscribeToMessages(chatId, (msgs) => {
                setMessages(msgs);
                setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
                
                // Mark as read when messages arrive while screen is focused
                if (!isDemo) markChatAsRead(chatId, userId);
            });
        } catch (e) { }

        return unsub;
    }, [chatId]);

    const handleSend = async () => {
        const trimmed = text.trim();
        if (!trimmed || sending) return;
        setSending(true);
        setText('');

        if (isDemo) {
            // Add message locally
            const newMsg = { id: 'msg-' + Date.now(), senderId: userId, text: trimmed, timestamp: new Date() };
            setMessages(prev => [...prev, newMsg]);
            setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
            setSending(false);

            // Simulate seller auto-reply after 1.5s
            setTimeout(() => {
                const reply = DEMO_REPLIES[Math.floor(Math.random() * DEMO_REPLIES.length)];
                const replyMsg = { id: 'reply-' + Date.now(), senderId: listing?.sellerId || 'other', text: reply, timestamp: new Date() };
                setMessages(prev => [...prev, replyMsg]);
                setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
            }, 1500);
            return;
        }

        try {
            await sendMessage(chatId, userId, trimmed);
        } catch (err) {
            Alert.alert('Error', 'Could not send message. Please try again.');
            setText(trimmed);
        } finally {
            setSending(false);
        }
    };

    const sharePhone = () => {
        Alert.alert(
            'Share Phone Number?',
            'This will send your phone number to the other user in the chat.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Share', onPress: () => {
                        if (isDemo) {
                            const msg = { id: 'phone-' + Date.now(), senderId: userId, text: '📞 Phone: +91-98765-43210 (shared contact)', timestamp: new Date() };
                            setMessages(prev => [...prev, msg]);
                        } else {
                            try { sendMessage(chatId, userId, '📞 Phone: +91-XXXXX-XXXXX (shared contact)'); } catch (e) { }
                        }
                    }
                },
            ]
        );
    };

    const formatTime = (ts) => {
        if (!ts) return '';
        const d = ts?.toDate ? ts.toDate() : (ts instanceof Date ? ts : new Date(ts));
        return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const renderMessage = ({ item }) => {
        const isMe = item.senderId === userId;
        return (
            <View style={[styles.messageRow, isMe ? styles.messageRowMe : styles.messageRowOther]}>
                {!isMe && (
                    <View style={styles.msgAvatar}>
                        <Text style={styles.msgAvatarText}>{otherUser?.name?.[0] || '?'}</Text>
                    </View>
                )}
                <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleOther]}>
                    <Text style={[styles.bubbleText, isMe ? styles.bubbleTextMe : styles.bubbleTextOther]}>
                        {item.text}
                    </Text>
                    <Text style={[styles.bubbleTime, isMe ? { color: 'rgba(0,0,0,0.5)' } : { color: colors.textMuted }]}>
                        {formatTime(item.timestamp)}
                    </Text>
                </View>
            </View>
        );
    };

    return (
        <View style={[styles.container]}>
            {/* Header */}
            <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <MaterialIcons name="arrow-back" size={22} color={colors.text} />
                </TouchableOpacity>
                <View style={styles.headerAvatar}>
                    <Text style={styles.headerAvatarText}>{otherUser?.name?.[0] || '?'}</Text>
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={styles.headerName}>{otherUser?.name || 'User'}</Text>
                    {listing && <Text style={styles.headerListing} numberOfLines={1}>Re: {listing.title}</Text>}
                </View>
                <TouchableOpacity style={styles.phoneBtn} onPress={sharePhone}>
                    <MaterialIcons name="phone" size={20} color={colors.primary} />
                </TouchableOpacity>
            </View>

            <KeyboardAvoidingView
                style={styles.kav}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 25}
                enabled={Platform.OS === 'ios' || kbVisible}
            >
                <FlatList
                    ref={flatListRef}
                    data={messages}
                    keyExtractor={item => item.id}
                    renderItem={renderMessage}
                    contentContainerStyle={styles.messageList}
                    ListEmptyComponent={
                        <View style={styles.emptyChat}>
                            <Text style={styles.emptyChatEmoji}>👋</Text>
                            <Text style={styles.emptyChatText}>Say hello to start the deal!</Text>
                        </View>
                    }
                    onLayout={() => flatListRef.current?.scrollToEnd({ animated: false })}
                />
                <View style={[styles.inputRow, { paddingBottom: insets.bottom + 8 }]}>
                    <TextInput
                        ref={inputRef}
                        style={styles.input}
                        value={text}
                        onChangeText={setText}
                        placeholder="Type a message..."
                        placeholderTextColor={colors.textMuted}
                        multiline
                        maxLength={500}
                    />
                    <TouchableOpacity
                        style={[styles.sendBtn, (!text.trim() || sending) && styles.sendBtnDisabled]}
                        onPress={handleSend}
                        disabled={!text.trim() || sending}
                    >
                        <MaterialIcons name="send" size={20} color={!text.trim() ? colors.textMuted : colors.black} />
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
        flexDirection: 'row', alignItems: 'center', gap: 10,
        paddingHorizontal: 14, paddingBottom: 12,
        borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface,
    },
    backBtn: { padding: 4 },
    headerAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
    headerAvatarText: { fontSize: 16, fontWeight: '800', color: colors.black },
    headerName: { fontSize: 15, fontWeight: '700', color: colors.text },
    headerListing: { fontSize: 11, color: colors.textMuted },
    phoneBtn: { padding: 8 },
    kav: { flex: 1 },
    messageList: { padding: 16, paddingBottom: 4 },
    emptyChat: { alignItems: 'center', paddingTop: 60 },
    emptyChatEmoji: { fontSize: 40, marginBottom: 8 },
    emptyChatText: { color: colors.textSecondary, fontSize: 14 },
    messageRow: { flexDirection: 'row', marginBottom: 10, alignItems: 'flex-end' },
    messageRowMe: { justifyContent: 'flex-end' },
    messageRowOther: { justifyContent: 'flex-start' },
    msgAvatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', marginRight: 6 },
    msgAvatarText: { fontSize: 11, fontWeight: '700', color: colors.black },
    bubble: { maxWidth: '75%', borderRadius: 16, padding: 12 },
    bubbleMe: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
    bubbleOther: { backgroundColor: colors.surface, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: colors.border },
    bubbleText: { fontSize: 14, lineHeight: 20 },
    bubbleTextMe: { color: colors.black },
    bubbleTextOther: { color: colors.text },
    bubbleTime: { fontSize: 9, marginTop: 4, textAlign: 'right' },
    inputRow: {
        flexDirection: 'row', alignItems: 'flex-end', gap: 10,
        paddingHorizontal: 14, paddingTop: 10,
        borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface,
    },
    input: {
        flex: 1, backgroundColor: colors.surface2, borderRadius: 20,
        borderWidth: 1, borderColor: colors.border,
        color: colors.text, fontSize: 14, paddingHorizontal: 16, paddingVertical: 10,
        maxHeight: 100,
    },
    sendBtn: {
        width: 44, height: 44, borderRadius: 22,
        backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center',
    },
    sendBtnDisabled: { backgroundColor: colors.surface2 },
});
