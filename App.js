import 'react-native-gesture-handler'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import {
    initialWindowMetrics,
    SafeAreaProvider,
} from 'react-native-safe-area-context'
import { useFonts } from 'expo-font'
import { requireOptionalNativeModule } from 'expo'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect, useState } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import AnimatedSplashScreen from './src/components/AnimatedSplashScreen'
import LoginProvider from './src/context/LoginProvider'
import { BarcodeScannerProvider } from './src/context/BarcodeScannerProvider'
import Navigation from './src/navigation'
import { useResponsiveDimensions } from './src/utils/responsive'

// Splash screen is keep visible while we fetch resources
SplashScreen.preventAutoHideAsync()

if (__DEV__ && Platform.OS !== 'web') {
    const DevMenuPreferences = requireOptionalNativeModule('DevMenuPreferences')
    DevMenuPreferences?.setPreferencesAsync?.({
        showFloatingActionButton: false,
    })
}

// Check if splash has been shown in this session (for web)
const hasShownSplash = () => {
    if (Platform.OS === 'web') {
        return sessionStorage.getItem('splashShown') === 'true'
    }
    return false
}

const markSplashShown = () => {
    if (Platform.OS === 'web') {
        sessionStorage.setItem('splashShown', 'true')
    }
}

const App = () => {
    const [appIsReady, setAppIsReady] = useState(false)
    const [showSplash, setShowSplash] = useState(!hasShownSplash())
    useResponsiveDimensions()
    const [fontsLoaded] = useFonts({
        'FireSans-Regular': require('./src/assets/fonts/FiraSans-Regular.ttf'),
        'FiraSans-Regular': require('./src/assets/fonts/FiraSans-Regular.ttf'),
        'FiraSans-Bold': require('./src/assets/fonts/FiraSans-Bold.ttf'),
        'FiraSans-Medium': require('./src/assets/fonts/FiraSans-Medium.ttf'),
        'FiraSans-SemiBold': require('./src/assets/fonts/FiraSans-SemiBold.ttf'),
        'FiraSans-Light': require('./src/assets/fonts/FiraSans-Light.ttf'),
        'FiraSans-ExtraLight': require('./src/assets/fonts/FiraSans-ExtraLight.ttf'),
        'FiraSans-Italic': require('./src/assets/fonts/FiraSans-Italic.ttf'),
        'FiraSans-BoldItalic': require('./src/assets/fonts/FiraSans-BoldItalic.ttf'),
    })

    useEffect(() => {
        async function prepare() {
            try {
                // Keep the splash screen visible while we prepare the app
                await SplashScreen.preventAutoHideAsync()

                // Wait for fonts to load
                if (fontsLoaded) {
                    // Wait a bit longer to ensure smooth transition
                    await new Promise((resolve) => setTimeout(resolve, 1000))
                    setAppIsReady(true)
                }
            } catch (e) {
                console.warn(e)
            }
        }

        prepare()
    }, [fontsLoaded])

    const onLayoutRootView = async () => {
        if (appIsReady) {
            // Hide the native splash screen
            await SplashScreen.hideAsync()

            // Only show custom splash if it hasn't been shown yet
            if (!hasShownSplash()) {
                setShowSplash(true)
                markSplashShown()
                // Hide our custom splash screen after animation
                setTimeout(() => {
                    setShowSplash(false)
                }, 3000)
            } else {
                // Skip splash screen on subsequent loads
                setShowSplash(false)
            }
        }
    }

    if (!appIsReady) {
        return (
            <View
                style={{
                    flex: 1,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: '#fff',
                }}
            />
        )
    }

    const dynamicStyles = {
        ...styles.root,
        backgroundColor: '#fff',
    }

    return (
        <SafeAreaProvider initialMetrics={initialWindowMetrics}>
            <GestureHandlerRootView style={styles.gestureRoot}>
                <View style={styles.container}>
                    <View style={dynamicStyles} onLayout={onLayoutRootView}>
                        {showSplash ? (
                            <AnimatedSplashScreen />
                        ) : (
                            <LoginProvider>
                                <BarcodeScannerProvider>
                                    <Navigation />
                                </BarcodeScannerProvider>
                            </LoginProvider>
                        )}
                    </View>
                </View>
            </GestureHandlerRootView>
        </SafeAreaProvider>
    )
}

const styles = StyleSheet.create({
    gestureRoot: {
        flex: 1,
        width: '100%',
    },
    container: {
        flex: 1,
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
    },
    root: {
        flex: 1,
        backgroundColor: '#fff',
        width: '100%',
        fontFamily: 'FireSans-Regular',
        shadowColor: 'rgba(0, 0, 0, 0.1)',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 1,
        shadowRadius: 8,
        elevation: 5,
        // Web-specific shadow that matches your specification
        ...(Platform.OS === 'web' && {
            borderRadius: 8,
            overflow: 'hidden',
            boxShadow:
                'rgba(0, 0, 0, 0.1) 0px 2px 8px, rgba(0, 0, 0, 0.1) 0px 2px 8px',
        }),
    },
})

export default App
