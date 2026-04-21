import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Image } from 'react-native';
import { colors, typography, spacing } from '../theme/colors';

export default function SplashScreen({ onDone }) {
    const progress = useRef(new Animated.Value(0)).current;
    const opacity = useRef(new Animated.Value(0)).current;
    const scale = useRef(new Animated.Value(0.8)).current;

    const ringScale = useRef(new Animated.Value(0.8)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(opacity, { toValue: 1, duration: 600, useNativeDriver: true }),
            Animated.spring(scale, { toValue: 1, tension: 80, friction: 8, useNativeDriver: true }),
        ]).start();

        // Continuous pulsing ring animation
        Animated.loop(
            Animated.sequence([
                Animated.timing(ringScale, { toValue: 1.1, duration: 1500, useNativeDriver: true }),
                Animated.timing(ringScale, { toValue: 0.9, duration: 1500, useNativeDriver: true })
            ])
        ).start();

        Animated.timing(progress, {
            toValue: 1,
            duration: 2500,
            useNativeDriver: false,
        }).start(() => {
            setTimeout(onDone, 200);
        });
    }, []);

    const progressWidth = progress.interpolate({
        inputRange: [0, 1],
        outputRange: ['0%', '100%'],
    });

    const progressPercent = progress.interpolate({
        inputRange: [0, 0.45, 1],
        outputRange: ['0%', '45%', '100%'],
    });

    return (
        <View style={styles.container}>
            {/* Glow Ring */}
            <Animated.View style={[styles.glowRing, { opacity, transform: [{ scale: ringScale }] }]}>
                <Animated.View style={[styles.glowInner, { transform: [{ scale: ringScale }] }]} />
            </Animated.View>

            <Animated.View style={[styles.logoContainer, { opacity, transform: [{ scale }] }]}>
                <Image source={require('../../assets/logo.png')} style={styles.logoMark} resizeMode="contain" />
                <Text style={styles.logoText}>ZUFSY</Text>
                <Text style={styles.tagline}>Modern. Clean. Hyperlocal.</Text>
            </Animated.View>

            <View style={styles.bottomSection}>
                <Text style={styles.initText}>INITIALIZING</Text>
                <View style={styles.progressBar}>
                    <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
                </View>
                <Text style={styles.secureText}>Secure Campus Infrastructure</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
    },
    glowRing: {
        position: 'absolute',
        width: 300,
        height: 300,
        borderRadius: 150,
        borderWidth: 1,
        borderColor: colors.mustard,
        opacity: 0.15, // Using opacity and solid color instead of bare rgba
        justifyContent: 'center',
        alignItems: 'center',
    },
    glowInner: {
        width: 240,
        height: 240,
        borderRadius: 120,
        borderWidth: 1,
        borderColor: colors.mustard,
        opacity: 0.15,
    },
    logoContainer: {
        alignItems: 'center',
    },
    logoMark: {
        width: 120,
        height: 120,
        marginBottom: spacing.lg,
    },
    logoText: {
        fontSize: 42,
        fontWeight: '800',
        color: colors.text,
        letterSpacing: 8,
    },
    tagline: {
        fontSize: 12,
        color: colors.textMuted,
        letterSpacing: 3,
        marginTop: spacing.sm,
        textTransform: 'uppercase',
    },
    bottomSection: {
        position: 'absolute',
        bottom: 80,
        width: '80%',
        alignItems: 'center',
    },
    initText: {
        fontSize: 10,
        color: colors.mustard,
        letterSpacing: 4,
        marginBottom: spacing.sm,
        fontWeight: '600',
    },
    progressBar: {
        width: '100%',
        height: 3,
        backgroundColor: colors.surface2,
        borderRadius: 2,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        backgroundColor: colors.mustard,
        borderRadius: 2,
    },
    secureText: {
        fontSize: 10,
        color: colors.textMuted,
        marginTop: spacing.sm,
        letterSpacing: 1,
    },
});
