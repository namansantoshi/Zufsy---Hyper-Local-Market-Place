import React, { useState, useRef } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity,
    Dimensions, Image, StatusBar, Platform, LayoutAnimation, UIManager, PanResponder
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

const { width } = Dimensions.get('window');

const SLIDES = [
    {
        id: '1',
        titlePart1: 'Buy second-hand\nitems ',
        titleHighlight: 'easily',
        titlePart2: '',
        subtitle: 'Find great deals on books, electronics, and more right on your campus.',
        image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB7gRh1RS_-ApQBj0Jey6lzi3qrJxW7g_NOeNI9r2H1zQ8kauZF6aik0G2UdWmjYORrjwWp3X9WXN0yoZotj3QZf5ub8jMwJW8Qq2PQoBLOxK7FQjDcTHF7MxY9of9JgVxJI0jyQtqUTR-cMxuE2-Rd26kkBNJq4J8adcmsHWTVBdZel4-Arbq7o1GrO00XsOzgYoBU6uSau2N2mh4kdQLOEsrwLZHJUg2i2yMBCGMsJ51qv7MyG_-Se2xSUxlSqJNuLD2diqJzrcZB',
        tag: 'BARGAIN!',
        tagType: 'rotated',
    },
    {
        id: '2',
        titlePart1: 'Sell unused items\n',
        titleHighlight: 'in your campus',
        titlePart2: '',
        subtitle: 'Declutter your room and earn extra cash by selling to fellow students nearby.',
        image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCFQ85ejwvR4sGQqpEpetNK2OicSSKFj1nPncOda3JWZxuoX1xrIxm9yBxBSvDnhh9J8qfRdq-HjIKuqxt3dCERIZizTv4dCu0a0lJw6lHF6hWkaSvS7YaljRLs0vPjvjBK0d7Ij4QXqMrilUbHgrvbIexA1e5-rJRlbQ-9YXZzrpAA_Ex2A3btXe8wNgMUGsibP-EJMjN8ecIJJarp174nC3N5RBEYQVoQuxkgRYK8LuIoRsjgUEJqo1EeNQHhVRUzoetHzsE1lbCH',
        tag: 'Sold in 5 min!',
        tagType: 'pill',
        tagIcon: 'add-a-photo',
    },
    {
        id: '3',
        titlePart1: 'Connect with\n',
        titleHighlight: 'nearby',
        titlePart2: ' students',
        subtitle: 'Build your campus community while giving your items a second life.',
        image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDOLkNfpYDCufEx0GaZB9e11s9iAVgAAw2t4IVGCll7iuz1qcGvXgwBWFWlSwx6V_S4i7se-2co5HlbNem1kD2BseJ-9jc-q6mdCx2MsfDPXQaZax6RRnTkb7x-u70UNQsBH2fGHa2RPAjWNF5xjB8xHM_UZOpqwsjbQfcYzKY8FY5n-qP45daDncQ2beYy7293xVWFA8QvR9649o_WhQEuSjcy2bbA7YkPSopYkCunBE90J2Oesdt0xOeZ-nVjG1e5p3cYBqOU9h78',
    },
];

// Helper to render comic shadow for both platforms
const ComicShadowBox = ({ children, style, offset = 6 }) => (
    <View style={style}>
        {/* Fake Shadow */}
        <View style={[StyleSheet.absoluteFill, { 
            backgroundColor: '#121212', 
            borderRadius: style.borderRadius || 16,
            top: offset, left: offset, bottom: -offset, right: -offset,
        }]} />
        {/* Main Content */}
        {children}
    </View>
);

export default function OnboardingScreen({ navigation, onDone }) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const insets = useSafeAreaInsets();
    const [boxSize, setBoxSize] = useState(width - 48); // default width

    // Track horizontal swipe gestures
    const panResponder = useRef(
        PanResponder.create({
            onMoveShouldSetPanResponder: (evt, gestureState) => {
                // Claim responder if swipe is horizontal
                return Math.abs(gestureState.dx) > 20 && Math.abs(gestureState.dx) > Math.abs(gestureState.dy);
            },
            onPanResponderRelease: (evt, gestureState) => {
                if (gestureState.dx > 50) {
                    // Swiped right -> go to previous slide
                    setCurrentIndex(i => {
                        if (i > 0) {
                            LayoutAnimation.configureNext(LayoutAnimation.create(200, 'easeInEaseOut', 'opacity'));
                            return i - 1;
                        }
                        return i;
                    });
                } else if (gestureState.dx < -50) {
                    // Swiped left -> go to next slide or done
                    setCurrentIndex(i => {
                        if (i < SLIDES.length - 1) {
                            LayoutAnimation.configureNext(LayoutAnimation.create(200, 'easeInEaseOut', 'opacity'));
                            return i + 1;
                        } else {
                            onDone();
                            return i;
                        }
                    });
                }
            },
        })
    ).current;

    const goNext = () => {
        if (currentIndex < SLIDES.length - 1) {
            LayoutAnimation.configureNext(LayoutAnimation.create(200, 'easeInEaseOut', 'opacity'));
            setCurrentIndex(i => i + 1);
        } else {
            onDone();
        }
    };

    const item = SLIDES[currentIndex];

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" />
            
            {/* Top Navigation */}
            <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
                <View style={styles.logoRow}>
                    <Image source={require('../../assets/logo.png')} style={styles.logoMark} resizeMode="contain" />
                    <Text style={styles.logoText}>ZUFSY</Text>
                </View>
            </View>

            <View style={styles.slide} {...panResponder.panHandlers}>
                {/* Illustration Area */}
                <View 
                    style={styles.illustrationWrapper} 
                    onLayout={(e) => {
                        const { width: viewW, height: viewH } = e.nativeEvent.layout;
                        // Determine the safest square size (leaving 5% margin)
                        setBoxSize(Math.min(viewW, viewH) * 0.95);
                    }}
                >
                    <View style={[styles.imageContainerRatio, { width: boxSize, height: boxSize, aspectRatio: undefined }]}>
                        {/* Rotated background shadow frame */}
                        <View style={[StyleSheet.absoluteFill, styles.comicBorder, { backgroundColor: 'rgba(255, 200, 61, 0.1)', transform: [{ rotate: '-2deg' }] }]} />
                        {/* Main image frame */}
                        <View style={[StyleSheet.absoluteFill, styles.comicBorder, { backgroundColor: '#fff', transform: [{ rotate: '1deg' }], overflow: 'hidden' }]}>
                            {/* Changed resizeMode to contain as requested to stop the top/bottom cutoff */}
                            <Image source={{ uri: item.image }} style={styles.imageFill} resizeMode="contain" />
                        </View>
                        
                        {/* Dynamic Floating Tags */}
                        {item.tagType === 'rotated' && (
                            <ComicShadowBox style={styles.rotatedTagBox} offset={4}>
                                <View style={[styles.comicBorder, styles.tagInner, { backgroundColor: colors.primary }]}>
                                    <Text style={styles.rotatedTagText}>{item.tag}</Text>
                                </View>
                            </ComicShadowBox>
                        )}

                        {item.tagType === 'pill' && (
                            <ComicShadowBox style={styles.pillTagBox} offset={4}>
                                <View style={[styles.comicBorder, styles.pillTagInner, { backgroundColor: '#fff' }]}>
                                    <View style={[styles.comicBorder, styles.pillIconCircle]}>
                                        <MaterialIcons name={item.tagIcon} size={16} color="#121212" />
                                    </View>
                                    <Text style={styles.pillTagText}>{item.tag}</Text>
                                </View>
                            </ComicShadowBox>
                        )}
                    </View>
                </View>

                {/* Content Area */}
                <View style={styles.contentArea}>
                    <Text style={styles.title}>
                        {item.titlePart1}
                        <Text style={styles.titleHighlight}>{item.titleHighlight}</Text>
                        {item.titlePart2}
                    </Text>
                    <Text style={styles.subtitle}>{item.subtitle}</Text>

                    {/* Pagination Dots */}
                    <View style={styles.dots}>
                        {SLIDES.map((_, i) => (
                            <View key={i} style={[
                                styles.dot, 
                                i === currentIndex ? styles.dotActive : styles.dotInactive
                            ]} />
                        ))}
                    </View>

                    {/* Action Button */}
                    <ComicShadowBox style={styles.actionButtonBox}>
                        <TouchableOpacity style={[styles.comicBorder, styles.actionButton]} onPress={goNext} activeOpacity={0.8}>
                            <Text style={styles.actionButtonText}>
                                {currentIndex === SLIDES.length - 1 ? 'Get Started' : 'Next Step'}
                            </Text>
                            {currentIndex < SLIDES.length - 1 && (
                                <MaterialIcons name="arrow-forward" size={24} color="#121212" style={{ fontWeight: '900' }} />
                            )}
                        </TouchableOpacity>
                    </ComicShadowBox>

                    {/* Skip / Login Text */}
                    <TouchableOpacity onPress={onDone} style={{ marginTop: 24, padding: 8 }}>
                        <Text style={styles.skipBottomText}>
                            {currentIndex === SLIDES.length - 1 ? (
                                <Text>Already have an account? <Text style={{ color: '#121212', textDecorationLine: 'underline' }}>Log in</Text></Text>
                            ) : (
                                "SKIP INTRODUCTION"
                            )}
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingBottom: 8,
        backgroundColor: 'transparent', // Changed from colors.background
        zIndex: 10,
    },
    logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    logoMark: { width: 40, height: 40 },
    logoText: { fontSize: 24, fontWeight: '900', color: '#121212', letterSpacing: -1 },
    skipTopText: { fontSize: 13, fontWeight: '800', color: '#121212', textTransform: 'uppercase', letterSpacing: 1.5 },
    
    slide: { flex: 1 },
    
    illustrationWrapper: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingBottom: 24,
    },
    imageContainerRatio: {
        width: '100%',
        aspectRatio: 1,
        maxWidth: 400,
    },
    comicBorder: {
        borderWidth: 3,
        borderColor: '#121212',
    },
    imageFill: {
        width: '100%',
        height: '100%',
    },
    
    rotatedTagBox: {
        position: 'absolute',
        top: -16,
        right: -16,
        transform: [{ rotate: '12deg' }],
        borderRadius: 12,
        zIndex: 20,
    },
    tagInner: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 12,
    },
    rotatedTagText: {
        color: '#121212',
        fontWeight: '900',
        fontSize: 18,
    },

    pillTagBox: {
        position: 'absolute',
        bottom: -8,
        right: -8,
        borderRadius: 16,
        zIndex: 20,
    },
    pillTagInner: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        borderRadius: 16,
        gap: 8,
    },
    pillIconCircle: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    pillTagText: {
        fontSize: 12,
        fontWeight: '900',
        textTransform: 'uppercase',
        letterSpacing: -0.5,
        color: '#121212',
    },

    contentArea: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 48,
        borderTopRightRadius: 48,
        paddingHorizontal: 32,
        paddingTop: 32,
        paddingBottom: 48,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -10 },
        shadowOpacity: 0.05,
        shadowRadius: 40,
        elevation: 10,
    },
    title: {
        color: '#121212',
        fontSize: 32,
        fontWeight: '900',
        textAlign: 'center',
        lineHeight: 38,
        letterSpacing: -1,
        marginBottom: 16,
    },
    titleHighlight: {
        backgroundColor: colors.primary,
    },
    subtitle: {
        color: 'rgba(18, 18, 18, 0.7)',
        fontSize: 16,
        fontWeight: '600',
        textAlign: 'center',
        lineHeight: 24,
        marginBottom: 32,
        maxWidth: 300,
    },
    dots: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        marginBottom: 40,
    },
    dot: {
        height: 12,
        borderRadius: 6,
    },
    dotActive: {
        width: 32,
        backgroundColor: '#121212',
    },
    dotInactive: {
        width: 12,
        backgroundColor: 'rgba(18, 18, 18, 0.2)',
    },
    
    actionButtonBox: {
        width: '100%',
        maxWidth: 384,
        borderRadius: 16,
    },
    actionButton: {
        backgroundColor: colors.primary,
        paddingVertical: 18,
        paddingHorizontal: 32,
        borderRadius: 16,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
    },
    actionButtonText: {
        color: '#121212',
        fontSize: 20,
        fontWeight: '900',
    },
    skipBottomText: {
        textAlign: 'center',
        fontSize: 12,
        fontWeight: '800',
        color: 'rgba(18, 18, 18, 0.5)',
        textTransform: 'uppercase',
        letterSpacing: 2,
    },
});
