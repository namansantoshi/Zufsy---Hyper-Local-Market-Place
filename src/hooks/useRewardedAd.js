import React, { useEffect, useState } from 'react';
import { RewardedInterstitialAd, RewardedAdEventType, TestIds } from 'react-native-google-mobile-ads';

// Standard Google Rewarded Test ID
const adUnitId = __DEV__ ? TestIds.REWARDED_INTERSTITIAL : 'ca-app-pub-4720344385842889/5512865529';

/**
 * Hook to manage Rewarded Interstitial Video Ads for ZUFSY.
 * Returns a high-level function to trigger the ad before an action.
 */
export const useRewardedAd = () => {
    const [rewarded, setRewarded] = useState(null);
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        const adInstance = RewardedInterstitialAd.createForAdRequest(adUnitId, {
            requestNonPersonalizedAdsOnly: true,
        });

        const unsubscribeLoaded = adInstance.addAdEventListener(RewardedAdEventType.LOADED, () => {
            setLoaded(true);
        });

        const unsubscribeEarned = adInstance.addAdEventListener(
            RewardedAdEventType.EARNED_REWARD,
            (reward) => {
                console.log('[ADMOB] User earned reward of ', reward);
            }
        );

        adInstance.load();
        setRewarded(adInstance);

        return () => {
            unsubscribeLoaded();
            unsubscribeEarned();
        };
    }, []);

    /**
     * Shows the ad and then executes the 'onSuccess' callback.
     * If the ad isn't loaded, it skips straight to the success callback.
     */
    const showAdAndProceed = (onSuccess) => {
        if (loaded && rewarded) {
            const unsubscribeClosed = rewarded.addAdEventListener(
                RewardedAdEventType.CLOSED,
                () => {
                    setLoaded(false);
                    onSuccess();
                    // Pre-load the next one
                    rewarded.load();
                }
            );
            rewarded.show();
        } else {
            // Fallback: If no ad is ready, don't block the user
            onSuccess();
            rewarded?.load();
        }
    };

    return { showAdAndProceed, isLoaded: loaded };
};
