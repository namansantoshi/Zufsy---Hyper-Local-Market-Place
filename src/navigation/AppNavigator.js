import React, { createContext, useContext, useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { colors } from '../theme/colors';
import { subscribeToAuth, getUserProfile } from '../services/authService';
import { subscribeToUnreadChatCount } from '../services/chatService';
import { subscribeToUnreadNotificationCount } from '../services/notificationService';



// Demo mode context — available to all screens
export const DemoContext = createContext({ isDemo: false });
export const useDemo = () => useContext(DemoContext);

// Screens
import SplashScreen from '../screens/SplashScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import LoginScreen from '../screens/LoginScreen';
import SignupScreen from '../screens/SignupScreen';
import CampusSelectionScreen from '../screens/CampusSelectionScreen';
import HomeScreen from '../screens/HomeScreen';
import SearchScreen from '../screens/SearchScreen';
import ProductDetailScreen from '../screens/ProductDetailScreen';
import ChatListScreen from '../screens/ChatListScreen';
import ChatScreen from '../screens/ChatScreen';
import SavedItemsScreen from '../screens/SavedItemsScreen';
import SellProductScreen from '../screens/SellProductScreen';
import SellerDashboardScreen from '../screens/SellerDashboardScreen';
import ProfileScreen from '../screens/ProfileScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import AdminDashboardScreen from '../screens/AdminDashboardScreen';
import EditProfileScreen from '../screens/EditProfileScreen';
import VerificationScreen from '../screens/VerificationScreen';



const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
import { useRewardedAd } from '../hooks/useRewardedAd';


// Bottom Tab Navigator
function MainTabs({ unreadChatCount, unreadNotifCount }) {
    const { showAdAndProceed } = useRewardedAd();

    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarStyle: styles.tabBar,
                tabBarActiveTintColor: colors.primary,
                tabBarInactiveTintColor: colors.textMuted,
                tabBarLabelStyle: styles.tabLabel,
                tabBarIcon: ({ color, size, focused }) => {
                    const icons = {
                        Home: focused ? 'home' : 'home',
                        Chat: focused ? 'chat-bubble' : 'chat-bubble-outline',
                        Sell: 'add-circle',
                        Saved: focused ? 'favorite' : 'favorite-border',
                        Profile: focused ? 'person' : 'person-outline',
                    };
                    const iconName = icons[route.name] || 'home';
                    const iconSize = route.name === 'Sell' ? 32 : size;
                    const iconColor = route.name === 'Sell' ? colors.primary : color;
                    return <MaterialIcons name={iconName} size={iconSize} color={iconColor} />;
                },
            })}
        >
            <Tab.Screen name="Home" component={HomeScreen} />
            <Tab.Screen 
                name="Chat" 
                component={ChatListScreen} 
                options={{ 
                    tabBarBadge: unreadChatCount > 0 ? unreadChatCount : null,
                    tabBarBadgeStyle: { backgroundColor: '#4CAF50', color: 'white', fontSize: 10, fontWeight: '800' }
                }} 
            />
            <Tab.Screen 
                name="Sell" 
                component={SellProductScreen} 
                listeners={({ navigation }) => ({
                    tabPress: (e) => {
                        // Prevent the default navigation
                        e.preventDefault();
                        
                        // Show ad and then navigate manually
                        showAdAndProceed(() => {
                            navigation.navigate('Sell');
                        });
                    },
                })}
            />
            <Tab.Screen name="Saved" component={SavedItemsScreen} />
            <Tab.Screen 
                name="Profile" 
                component={ProfileScreen} 
                options={{ 
                    tabBarBadge: unreadNotifCount > 0 ? '' : null,
                    tabBarBadgeStyle: { backgroundColor: '#4CAF50', width: 10, height: 10, borderRadius: 5, minWidth: 10 }
                }} 
            />
        </Tab.Navigator>
    );
}

export default function AppNavigator() {
    const [isLoading, setIsLoading] = useState(true);
    const [user, setUser] = useState(null);
    const [hasCampus, setHasCampus] = useState(false);
    const [isVerified, setIsVerified] = useState(false);
    const [unreadChatCount, setUnreadChatCount] = useState(0);
    const [unreadNotifCount, setUnreadNotifCount] = useState(0);
    const [demoMode, setDemoMode] = useState(false);


    const [showSplash, setShowSplash] = useState(true);
    const [showOnboarding, setShowOnboarding] = useState(true);

    useEffect(() => {
        let unsub = () => { };
        try {
            unsub = subscribeToAuth(async (firebaseUser) => {
                if (firebaseUser) {
                    setIsLoading(true);
                    setIsVerified(false); // Default to false for logged in users until profile is fetched
                    try {
                        const profile = await getUserProfile(firebaseUser.uid);
                        setHasCampus(!!profile?.campus);
                        setIsVerified(!!profile?.emailVerified);
                    } catch (e) {
                        console.warn('Could not fetch user profile:', e.message);
                    }
                    setUser(firebaseUser);
                } else {
                    setUser(null);
                    setHasCampus(false);
                    setIsVerified(true);
                }
                setIsLoading(false);
            });
        } catch (e) {
            console.warn('Firebase auth not configured:', e.message);
            setIsLoading(false);
        }

        // Fallback timeout — if Firebase never responds, still show the app
        const timeout = setTimeout(() => setIsLoading(false), 3000);
        return () => { unsub(); clearTimeout(timeout); };
    }, []);

    // Effect for unread counts
    useEffect(() => {
        if (user && user.uid !== 'demo-user') {
            const unsubChat = subscribeToUnreadChatCount(user.uid, setUnreadChatCount);
            const unsubNotif = subscribeToUnreadNotificationCount(user.uid, setUnreadNotifCount);
            return () => {
                unsubChat();
                unsubNotif();
            };
        }
    }, [user]);



    if (isLoading) {
        return (
            <View style={styles.loading}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    const enterDemoMode = () => {
        setDemoMode(true);
        setUser({ uid: 'demo-user', displayName: 'Demo Student' });
        setHasCampus(true);
        setIsVerified(true);
        setShowSplash(false);
        setShowOnboarding(false);
    };

    return (
        <DemoContext.Provider value={{ isDemo: demoMode }}>
            <NavigationContainer>
                <Stack.Navigator screenOptions={{ headerShown: false }}>
                    {showSplash ? (
                        <Stack.Screen name="Splash">
                            {(props) => <SplashScreen {...props} onDone={() => setShowSplash(false)} />}
                        </Stack.Screen>
                    ) : showOnboarding && !user ? (
                        <Stack.Screen name="Onboarding">
                            {(props) => <OnboardingScreen {...props} onDone={() => setShowOnboarding(false)} />}
                        </Stack.Screen>
                    ) : !user ? (
                        <>
                            <Stack.Screen name="Login">
                                {(props) => <LoginScreen {...props} onDemoMode={enterDemoMode} />}
                            </Stack.Screen>
                            <Stack.Screen name="Signup">
                                {(props) => <SignupScreen {...props} onDemoMode={enterDemoMode} />}
                            </Stack.Screen>
                        </>
                    ) : !hasCampus ? (
                        <Stack.Screen name="CampusSelection">
                            {(props) => <CampusSelectionScreen {...props} onDone={() => setHasCampus(true)} />}
                        </Stack.Screen>
                    ) : !isVerified ? (
                        <Stack.Screen name="Verification">
                            {(props) => <VerificationScreen {...props} onVerified={() => setIsVerified(true)} />}
                        </Stack.Screen>
                    ) : (
                        <>
                            <Stack.Screen name="Main">
                                {(props) => <MainTabs {...props} unreadChatCount={unreadChatCount} unreadNotifCount={unreadNotifCount} />}
                            </Stack.Screen>

                            <Stack.Screen name="ProductDetail" component={ProductDetailScreen} />


                            <Stack.Screen name="ChatDetail" component={ChatScreen} />
                            <Stack.Screen name="Search" component={SearchScreen} />
                            <Stack.Screen name="SellerDashboard" component={SellerDashboardScreen} />
                            <Stack.Screen name="Notifications" component={NotificationsScreen} />
                            <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
                            <Stack.Screen name="EditProfile" component={EditProfileScreen} />

                        </>
                    )}
                </Stack.Navigator>
            </NavigationContainer>
        </DemoContext.Provider>
    );
}

const styles = StyleSheet.create({
    loading: {
        flex: 1,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
    },
    tabBar: {
        backgroundColor: colors.surface,
        borderTopColor: colors.border,
        borderTopWidth: 1,
        paddingTop: 6,
        paddingBottom: 8,
        height: 62,
    },
    tabLabel: {
        fontSize: 10,
        fontWeight: '600',
    },
});
