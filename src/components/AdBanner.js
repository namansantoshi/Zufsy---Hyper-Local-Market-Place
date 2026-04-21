import React from 'react';
import { View, StyleSheet } from 'react-native';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';

/**
 * Common AdBanner component for Zufsy.
 * Uses Test IDs during development to avoid policy violations.
 */
export default function AdBanner() {
    // Standard Google Banner Test ID (Android/iOS)
    const adUnitId = __DEV__ ? TestIds.BANNER : 'ca-app-pub-4720344385842889/5125852714';

    return (
        <View style={styles.container}>
            <BannerAd
                unitId={adUnitId}
                size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
                requestOptions={{
                    requestNonPersonalizedAdsOnly: true,
                }}
                onAdFailedToLoad={(error) => console.error('[ADMOB FAIL]', error)}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        backgroundColor: 'transparent',
    },
});
