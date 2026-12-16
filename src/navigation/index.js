import * as React from 'react'
import {
    Image,
    Linking,
    Platform,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import {
    NavigationContainer,
    getPathFromState as getPathFromStateDefault,
    useFocusEffect,
    useNavigation,
} from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { AntDesign, Feather, FontAwesome6 } from '@expo/vector-icons'

import { useLogin } from '../context/LoginProvider'
import { useResponsiveDimensions } from '../utils/responsive'
import storage from '../utils/storage'
import { LOGO_IMAGE_SOURCE } from '../constants/images'

import CustomText from '../components/CustomText'
import ResponsiveLayout from '../components/ResponsiveLayout'
import AcceptInviteScreen from '../screens/AcceptInviteScreen'
import AuthCallbackScreen from '../screens/AuthCallbackScreen'
import ConfirmEmailScreen from '../screens/ConfirmEmailScreen'
import EditProfileScreen from '../screens/EditProfileScreen'
import FamilyManagementScreen from '../screens/FamilyManagementScreen'
import AdminCatalogScreen from '../screens/AdminCatalogScreen'
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen'
import HomeScreen from '../screens/HomeScreen'
import ImageUploadScreen from '../screens/ImageUploadScreen'
import PersonalizationScreen from '../screens/PersonalizationScreen'
import LandingScreen from '../screens/LandingScreen'
import OnboardingScreen from '../screens/OnboardingScreen'
import MealsScreen from '../screens/MealsScreen'
import PantryScreen from '../screens/PantryScreen'
import RecipesScreen from '../screens/RecipesScreen'
import RecipeDetailScreen from '../screens/RecipeDetailScreen'
import PrivacyPolicyScreen from '../screens/PrivacyPolicyScreen'
import ProfileScreen from '../screens/ProfileScreen'
import ReadingOrderScreen from '../screens/ReadingOrderScreen'
import ResetPasswordScreen from '../screens/ResetPasswordScreen'
import ShoppingListDetailScreen from '../screens/ShoppingListDetailScreen'
import ShoppingListScreen from '../screens/ShoppingListsScreen'
import SignInScreen from '../screens/SignInScreen'
import SignUpScreen from '../screens/SignUpScreen'
import TermsOfServiceScreen from '../screens/TermsOfServiceScreen'

const HomeStack = createNativeStackNavigator()

// Navigation History Context
const NavigationHistoryContext = React.createContext()

const NavigationHistoryProvider = ({ children }) => {
    const [navigationHistory, setNavigationHistory] = React.useState([])

    const addToHistory = React.useCallback((screenName) => {
        setNavigationHistory((prev) => {
            // Don't add if it's the same as the last entry
            if (prev.length > 0 && prev[prev.length - 1] === screenName) {
                return prev
            }
            const newHistory = [...prev, screenName]
            // Keep only the last 10 entries to prevent memory issues
            return newHistory.slice(-10)
        })
    }, [])

    const getPreviousScreen = React.useCallback(() => {
        return navigationHistory.length >= 2
            ? navigationHistory[navigationHistory.length - 2]
            : null
    }, [navigationHistory])

    const clearHistory = React.useCallback(() => {
        setNavigationHistory([])
    }, [])

    const contextValue = React.useMemo(
        () => ({
            addToHistory,
            getPreviousScreen,
            clearHistory,
            navigationHistory,
        }),
        [addToHistory, getPreviousScreen, clearHistory, navigationHistory]
    )

    return (
        <NavigationHistoryContext.Provider value={contextValue}>
            {children}
        </NavigationHistoryContext.Provider>
    )
}

const useNavigationHistory = () => {
    const context = React.useContext(NavigationHistoryContext)
    if (!context) {
        throw new Error(
            'useNavigationHistory must be used within NavigationHistoryProvider'
        )
    }
    return context
}

const IS_IOS_26 =
    Platform.OS === 'ios' && parseInt(String(Platform.Version), 10) >= 26

function useStackChrome() {
    const insets = useSafeAreaInsets()

    if (!IS_IOS_26) {
        return {
            headerStyle: { backgroundColor: '#fff' },
        }
    }

    // iOS 26 lays the screen under an opaque navigation bar. Native stack
    // does not inset the content, so the first line is drawn under the bar.
    const statusBar = insets.top > 0 ? insets.top : 62
    const navigationBar = Platform.isPad ? 50 : 54

    return {
        headerStyle: { backgroundColor: '#fff' },
        contentStyle: { paddingTop: statusBar + navigationBar },
    }
}

function LogoTitle() {
    const navigation = useNavigation()
    const { isLoggedIn, hasCompletedOnboarding } = useLogin()

    const image = LOGO_IMAGE_SOURCE

    const handleLogoPress = () => {
        if (!isLoggedIn && !hasCompletedOnboarding) {
            return
        }

        navigation.navigate('Main', {
            screen: 'HomeStack',
            params: { screen: 'Arkiapuri' },
        })
    }

    return (
        <TouchableOpacity
            onPress={handleLogoPress}
            style={{ flexDirection: 'row' }}
        >
            <Image
                style={{ width: 40, height: 40 }}
                source={image}
                alt="Arkiapuri-logo"
            />
            <CustomText
                style={{
                    marginVertical: 'auto',
                    fontWeight: 'bold',
                    paddingHorizontal: 5,
                    fontSize: 18,
                }}
            >
                Arkiapuri
            </CustomText>
        </TouchableOpacity>
    )
}

const BackButton = () => {
    const navigation = useNavigation()
    const { getPreviousScreen } = useNavigationHistory()
    const { isLoggedIn } = useLogin()

    const handleBackPress = () => {
        const previousScreen = getPreviousScreen()

        if (previousScreen) {
            if (isLoggedIn) {
                // For logged in users, navigate within Main tab navigator
                navigation.navigate('Main', { screen: previousScreen })
            } else {
                // For non-logged in users, navigate within Auth stack
                navigation.navigate('Auth', { screen: previousScreen })
            }
        } else if (navigation.canGoBack()) {
            // Fallback to default goBack behavior
            navigation.goBack()
        }
    }

    return (
        <HeaderIconButton
            onPress={handleBackPress}
            accessibilityLabel="Takaisin"
        >
            <BackChevron />
        </HeaderIconButton>
    )
}

// Component to track screen focus and update navigation history
const NavigationTracker = ({ screenName }) => {
    const { addToHistory } = useNavigationHistory()

    useFocusEffect(
        React.useCallback(() => {
            addToHistory(screenName)
        }, [screenName, addToHistory])
    )

    return null
}

const ConditionalBackButton = () => {
    const navigation = useNavigation()

    // Simply show back button if can't go back
    const canGoBack = navigation.canGoBack()

    return canGoBack ? <BackButton /> : null
}

/** Back control for Auth modal: pop within Auth, else return to origin in Main. */
const AuthBackButton = ({ route, navigation }) => {
    const { isLoggedIn, hasCompletedOnboarding } = useLogin()

    const handleBackPress = () => {
        if (!navigation.canGoBack()) {
            const returnTo = route.params?.returnTo
            if (returnTo) {
                // Return to the exact Main tab/screen that opened Auth
                navigation.navigate('Main', returnTo)
                return
            }

            const parent = navigation.getParent()
            if (parent?.canGoBack?.()) {
                parent.goBack()
                return
            }

            if (!isLoggedIn && !hasCompletedOnboarding) {
                navigation.navigate('Tervetuloa')
                return
            }

            navigation.navigate('Main')
            return
        }

        navigation.goBack()
    }

    return (
        <HeaderIconButton
            onPress={handleBackPress}
            accessibilityLabel="Takaisin"
        >
            <BackChevron />
        </HeaderIconButton>
    )
}

const UserProfile = ({ isActive = false }) => {
    const navigation = useNavigation()

    const handlePress = () => {
        navigation.navigate('Main', {
            screen: 'ProfileStack',
            params: {
                screen: 'Omat tiedot',
                params: {
                    from:
                        navigation.getState().routes[
                            navigation.getState().index
                        ]?.name || 'HomeStack',
                },
            },
        })
    }

    return (
        <HeaderIconButton
            onPress={handlePress}
            accessibilityLabel="Profiili"
            style={styles.profileButton}
        >
            <FontAwesome6
                name="circle-user"
                size={22}
                color={isActive ? '#5844BB' : 'black'}
            />
        </HeaderIconButton>
    )
}

const HEADER_ICON_BUTTON_SIZE = 36

const BackChevron = () => (
    <Feather
        name="chevron-left"
        size={22}
        color="black"
        style={styles.backIcon}
    />
)

const HeaderIconButton = ({
    onPress,
    children,
    accessibilityLabel,
    style,
}) => (
    <TouchableOpacity
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        hitSlop={
            Platform.OS === 'web'
                ? undefined
                : { top: 6, bottom: 6, left: 6, right: 6 }
        }
        style={[styles.iconButton, style]}
    >
        {children}
    </TouchableOpacity>
)

const styles = StyleSheet.create({
    iconButton: {
        width: HEADER_ICON_BUTTON_SIZE,
        height: HEADER_ICON_BUTTON_SIZE,
        minWidth: HEADER_ICON_BUTTON_SIZE,
        minHeight: HEADER_ICON_BUTTON_SIZE,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        borderRadius: HEADER_ICON_BUTTON_SIZE / 2,
    },
    profileButton: {
        marginRight: Platform.OS === 'web' ? 16 : 0,
    },
    backIcon: {
        marginLeft: Platform.OS === 'ios' ? 1 : 0,
    },
})

function HomeStackScreen() {
    const chrome = useStackChrome()

    return (
        <HomeStack.Navigator
            screenOptions={{
                ...chrome,
                headerTitle: (props) => <LogoTitle {...props} />,
                headerLeft: () => <ConditionalBackButton />,
                headerRight: () => <UserProfile />,
            }}
        >
            <HomeStack.Screen
                name="Arkiapuri"
                options={{
                    headerLeft: () => null, // Remove back button for home screen
                }}
            >
                {(props) => (
                    <>
                        <NavigationTracker screenName="HomeStack" />
                        <HomeScreen {...props} />
                    </>
                )}
            </HomeStack.Screen>
        </HomeStack.Navigator>
    )
}

const MealsStack = createNativeStackNavigator()

function MealsStackScreen() {
    const chrome = useStackChrome()

    return (
        <MealsStack.Navigator
            screenOptions={{
                ...chrome,
                headerTitle: (props) => <LogoTitle {...props} />,
                headerLeft: () => <ConditionalBackButton />,
                headerRight: () => <UserProfile />,
            }}
        >
            <MealsStack.Screen name="Ateriat">
                {(props) => (
                    <>
                        <NavigationTracker screenName="MealsStack" />
                        <MealsScreen {...props} />
                    </>
                )}
            </MealsStack.Screen>
        </MealsStack.Navigator>
    )
}

const RecipesStack = createNativeStackNavigator()

function RecipesStackScreen() {
    const chrome = useStackChrome()

    return (
        <RecipesStack.Navigator
            screenOptions={{
                ...chrome,
                headerTitle: (props) => <LogoTitle {...props} />,
                headerLeft: () => <ConditionalBackButton />,
                headerRight: () => <UserProfile />,
            }}
        >
            <RecipesStack.Screen name="Reseptit">
                {(props) => (
                    <>
                        <NavigationTracker screenName="RecipesStack" />
                        <RecipesScreen {...props} />
                    </>
                )}
            </RecipesStack.Screen>
            <RecipesStack.Screen
                name="Resepti"
                component={RecipeDetailScreen}
            />
        </RecipesStack.Navigator>
    )
}

const PantryStack = createNativeStackNavigator()

function PantryStackScreen() {
    const chrome = useStackChrome()

    return (
        <PantryStack.Navigator
            screenOptions={{
                ...chrome,
                headerTitle: (props) => <LogoTitle {...props} />,
                headerLeft: () => <ConditionalBackButton />,
                headerRight: () => <UserProfile />,
            }}
        >
            <PantryStack.Screen name="Pentteri">
                {(props) => (
                    <>
                        <NavigationTracker screenName="PantryStack" />
                        <PantryScreen {...props} />
                    </>
                )}
            </PantryStack.Screen>
        </PantryStack.Navigator>
    )
}

const ShoppingListStack = createNativeStackNavigator()

function ShoppingListStackScreen() {
    const chrome = useStackChrome()

    return (
        <ShoppingListStack.Navigator
            screenOptions={{
                ...chrome,
                headerTitle: (props) => <LogoTitle {...props} />,
                headerLeft: () => <ConditionalBackButton />,
                headerRight: () => <UserProfile />,
            }}
        >
            <ShoppingListStack.Screen name="Ostoslista">
                {(props) => (
                    <>
                        <NavigationTracker screenName="ShoppingListStack" />
                        <ShoppingListScreen {...props} />
                    </>
                )}
            </ShoppingListStack.Screen>
            <ShoppingListStack.Screen name="Ostoslistan tiedot">
                {(props) => (
                    <>
                        <NavigationTracker screenName="ShoppingListStack" />
                        <ShoppingListDetailScreen {...props} />
                    </>
                )}
            </ShoppingListStack.Screen>
        </ShoppingListStack.Navigator>
    )
}

const ReadingOrderStack = createNativeStackNavigator()

function ReadingOrderStackScreen() {
    const chrome = useStackChrome()

    return (
        <ReadingOrderStack.Navigator
            screenOptions={{
                ...chrome,
                headerTitle: (props) => <LogoTitle {...props} />,
                headerLeft: () => <ConditionalBackButton />,
                headerRight: () => <UserProfile />,
            }}
        >
            <ReadingOrderStack.Screen name="Lukujärjestys">
                {(props) => (
                    <>
                        <NavigationTracker screenName="ReadingOrderStack" />
                        <ReadingOrderScreen {...props} />
                    </>
                )}
            </ReadingOrderStack.Screen>
        </ReadingOrderStack.Navigator>
    )
}

const ProfileStack = createNativeStackNavigator()

function ProfileStackScreen() {
    const chrome = useStackChrome()

    return (
        <ProfileStack.Navigator
            screenOptions={({ route, navigation }) => ({
                ...chrome,
                headerTitle: (props) => <LogoTitle {...props} />,
                headerLeft: () => (
                    <HeaderIconButton
                        onPress={() => {
                            if (route.name !== 'Omat tiedot') {
                                navigation.navigate('Omat tiedot')
                                return
                            }

                            const fromScreen =
                                route.params?.from || 'HomeStack'
                            const parent = navigation.getParent()
                            if (parent) {
                                parent.navigate(fromScreen)
                                return
                            }
                            navigation.navigate(fromScreen)
                        }}
                        accessibilityLabel="Takaisin"
                    >
                        <BackChevron />
                    </HeaderIconButton>
                ),
                headerRight: () => <UserProfile isActive={true} />,
            })}
        >
            <ProfileStack.Screen name="Omat tiedot" component={ProfileScreen} />
            <ProfileStack.Screen
                name="Muokkaa tietoja"
                component={EditProfileScreen}
            />
            <ProfileStack.Screen
                name="Hallinnoi perhettä"
                component={FamilyManagementScreen}
            />
            <ProfileStack.Screen
                name="Ylläpito"
                component={AdminCatalogScreen}
            />
        </ProfileStack.Navigator>
    )
}

const Tab = createBottomTabNavigator()

const tabBarItemStyle = {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 5,
    paddingBottom: 15,
    paddingHorizontal: 0,
    borderTopWidth: 0,
    flex: 1,
}

const tabBarLabelStyle = {
    fontSize: 10,
    color: '#000',
    marginTop: 2,
    textAlign: 'center',
}

function TabNavigator() {
    const { isDesktop } = useResponsiveDimensions()

    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                tabBarShowLabel: false,
                headerShown: false,
                tabBarStyle: isDesktop
                    ? { display: 'none' }
                    : {
                          height: 80,
                          paddingHorizontal: 0,
                          paddingBottom: 10,
                          paddingTop: 0,
                          flexDirection: 'row',
                      },
                tabBarIcon: ({ focused }) => {
                    let iconName
                    let iconColor = focused ? '#5844BB' : 'black'
                    let IconComponent
                    let finnishLabel = ''

                    switch (route.name) {
                        case 'HomeStack':
                            IconComponent = Feather
                            iconName = 'home'
                            finnishLabel = 'Arkiapuri'
                            break
                        case 'MealsStack':
                            IconComponent = FontAwesome6
                            iconName = 'bowl-food'
                            finnishLabel = 'Ateriat'
                            break
                        case 'RecipesStack':
                            IconComponent = Feather
                            iconName = 'book-open'
                            finnishLabel = 'Reseptit'
                            break
                        case 'PantryStack':
                            IconComponent = AntDesign
                            iconName = 'database'
                            finnishLabel = 'Pentteri'
                            break
                        case 'ShoppingListStack':
                            IconComponent = Feather
                            iconName = 'shopping-cart'
                            finnishLabel = 'Ostoslista'
                            break
                        case 'ReadingOrderStack':
                            IconComponent = AntDesign
                            iconName = 'calendar'
                            finnishLabel = 'Lukujärjestys'
                            break
                        default:
                            IconComponent = Feather
                            iconName = 'alert-circle'
                            finnishLabel = route.name.replace('Stack', '')
                    }

                    return (
                        <View
                            style={[
                                tabBarItemStyle,
                                focused && {
                                    borderTopWidth: 3,
                                    borderTopColor: '#5844BB',
                                },
                            ]}
                        >
                            <IconComponent
                                name={iconName}
                                size={24}
                                color={iconColor}
                            />
                            <CustomText
                                style={[
                                    tabBarLabelStyle,
                                    focused && { color: '#5844BB' },
                                ]}
                            >
                                {finnishLabel}
                            </CustomText>
                        </View>
                    )
                },
            })}
        >
            <Tab.Screen name="HomeStack" component={HomeStackScreen} />
            <Tab.Screen name="MealsStack" component={MealsStackScreen} />
            <Tab.Screen name="RecipesStack" component={RecipesStackScreen} />
            <Tab.Screen name="PantryStack" component={PantryStackScreen} />
            <Tab.Screen
                name="ShoppingListStack"
                component={ShoppingListStackScreen}
                listeners={({ navigation }) => ({
                    tabPress: (e) => {
                        e.preventDefault()
                        navigation.navigate('ShoppingListStack', {
                            screen: 'Ostoslista',
                        })
                    },
                })}
            />
            <Tab.Screen
                name="ReadingOrderStack"
                component={ReadingOrderStackScreen}
            />
            <Tab.Screen
                name="ProfileStack"
                component={ProfileStackScreen}
                options={{
                    tabBarButton: () => null,
                }}
                listeners={({ navigation }) => ({
                    tabPress: (e) => {
                        e.preventDefault()
                        navigation.navigate('ProfileStack', {
                            screen: 'Omat tiedot',
                        })
                    },
                })}
            />
        </Tab.Navigator>
    )
}

const RootStack = createNativeStackNavigator()

// Navigation state persistence (for mobile only - web uses URL-based linking)
const NAVIGATION_STATE_KEY = '@navigation_state'

const getStoredState = async () => {
    if (Platform.OS !== 'web') {
        try {
            const state = await storage.getItem(NAVIGATION_STATE_KEY)

            return state ?? undefined
        } catch (e) {
            console.warn('Failed to get navigation state', e)
            return undefined
        }
    }

    return undefined
}

const setStoredState = async (state) => {
    if (Platform.OS !== 'web') {
        try {
            await storage.setItem(
                NAVIGATION_STATE_KEY,
                state
            )
        } catch (e) {
            console.warn('Failed to save navigation state', e)
        }
    }
}

// Web linking configuration
const APP_SCHEME = 'arkiapuri://'

const isAppDeepLink = (url) =>
    typeof url === 'string' && url.startsWith(APP_SCHEME)

const linking = {
    prefixes: [
        APP_SCHEME,
        'http://localhost:8081',
        'http://localhost:19006',
        'https://yourdomain.com',
    ],
    enabled: true,
    // Expo Go opens the project with exp:// or the dev-server URL. Those are
    // not user deep links. Treating them as links sent a logged-out launch to
    // the last matched screen, including sign-in, instead of the landing page.
    ...(Platform.OS === 'web'
        ? {}
        : {
              async getInitialURL() {
                  const url = await Linking.getInitialURL()
                  return isAppDeepLink(url) ? url : null
              },
              subscribe(listener) {
                  const subscription = Linking.addEventListener(
                      'url',
                      ({ url }) => {
                          if (isAppDeepLink(url)) listener(url)
                      }
                  )
                  return () => subscription.remove()
              },
          }),
    config: {
        screens: {
            Auth: {
                screens: {
                    Tervetuloa: '',
                    Tutustu: 'tutustu',
                    'Kirjaudu sisään': 'sign-in',
                    'Luo tunnus': 'sign-up',
                    'Unohtunut salasana': 'forgot-password',
                    'Vaihda salasana': 'reset-password',
                    'Vahvista sähköposti': 'confirm-email',
                    'Lataa profiilikuva': 'upload-image',
                    'Personoi Arkiapuri': 'personalize',
                    AuthCallback: 'AuthCallback',
                },
            },
            Main: {
                screens: {
                    HomeStack: {
                        screens: {
                            Arkiapuri: 'home',
                            Käyttöehdot: 'terms-of-service',
                            Tietosuojaseloste: 'privacy-policy',
                        },
                    },
                    MealsStack: {
                        screens: {
                            Ateriat: 'meals',
                        },
                    },
                    RecipesStack: {
                        screens: {
                            Reseptit: 'reseptit',
                            Resepti: 'reseptit/:recipeId',
                        },
                    },
                    PantryStack: {
                        screens: {
                            Pentteri: 'pantry',
                        },
                    },
                    ShoppingListStack: {
                        screens: {
                            Ostoslista: 'shopping-list',
                            'Ostoslistan tiedot': 'shopping-list/:listId',
                        },
                    },
                    ReadingOrderStack: {
                        screens: {
                            Lukujärjestys: 'reading-order',
                        },
                    },
                    ProfileStack: {
                        screens: {
                            'Omat tiedot': 'profile',
                            'Muokkaa tietoja': 'edit-profile',
                            'Hallinnoi perhettä': 'family-management',
                            Ylläpito: 'admin-catalog',
                        },
                    },
                },
            },
            AcceptInvite: 'accept-invite/:token',
        },
    },
    getPathFromState(state, options) {
        const path = getPathFromStateDefault(state, options)
        if (!path || !path.includes('?')) return path

        const [pathname, query] = path.split('?')
        const params = new URLSearchParams(query)
        params.delete('shoppingList')
        params.delete('updatedShoppingList')
        params.delete('resetView')
        const search = params.toString()
        return search ? `${pathname}?${search}` : pathname
    },
}

export default function Navigation() {
    const { isLoading, isLoggedIn, hasCompletedOnboarding } = useLogin()
    const [isReady, setIsReady] = React.useState(false)
    const [initialState, setInitialState] = React.useState()
    // On the phone, a logged-out open always starts at the landing screen so
    // the intro stages stay reachable. On the web, a guest who already
    // finished the intro continues in the app.
    const startInApp =
        Platform.OS === 'web'
            ? isLoggedIn || hasCompletedOnboarding
            : isLoggedIn

    React.useEffect(() => {
        if (isLoading) {
            return
        }

        const restoreState = async () => {
            try {
                // Only restore state on mobile (web uses URL-based linking).
                // A logged-out phone launch starts at the landing screen.
                if (Platform.OS !== 'web' && isLoggedIn) {
                    const savedState = await getStoredState()
                    if (savedState !== undefined) {
                        setInitialState(savedState)
                    }
                }
            } catch (e) {
                console.warn('Failed to restore navigation state', e)
            } finally {
                setIsReady(true)
            }
        }

        if (!isReady) {
            restoreState()
        }
    }, [isReady, isLoading, isLoggedIn])

    // Wait for auth loading to complete before rendering navigation.
    // Never return a bare null on web — that looks like a blank/white screen.
    if (!isReady || isLoading) {
        return (
            <View
                style={{
                    flex: 1,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: '#fff',
                }}
            >
                <CustomText>Ladataan…</CustomText>
            </View>
        )
    }

    return (
        <NavigationHistoryProvider>
            <NavigationContainer
                linking={linking}
                initialState={Platform.OS === 'web' ? undefined : initialState}
                onStateChange={(state) => setStoredState(state)}
            >
                <RootStack.Navigator
                    initialRouteName={startInApp ? 'Main' : 'Auth'}
                    screenOptions={{ headerShown: false }}
                >
                    <RootStack.Screen name="Main" component={TabNavigator} />
                    <RootStack.Screen
                        name="Auth"
                        component={AuthStackScreen}
                        options={{
                            // Full screen so Auth shares the same chrome as Main
                            // (sidebar / bottom tabs), not a floating card modal.
                            presentation: 'card',
                            animation: 'slide_from_right',
                        }}
                    />
                    <RootStack.Screen
                        name="AcceptInvite"
                        component={AcceptInviteScreen}
                        options={{
                            presentation: 'modal',
                            headerShown: false,
                        }}
                    />
                </RootStack.Navigator>
            </NavigationContainer>
        </NavigationHistoryProvider>
    )
}

function AuthStackScreen({ route }) {
    const chrome = useStackChrome()
    const initialRoute =
        route?.state?.routes?.[route.state?.index ?? 0]?.name ?? 'Tervetuloa'
    const [currentRoute, setCurrentRoute] = React.useState(initialRoute)
    const showAppNav =
        currentRoute !== 'Tervetuloa' && currentRoute !== 'Tutustu'

    React.useEffect(() => {
        const name =
            route?.state?.routes?.[route.state?.index ?? 0]?.name
        if (name) {
            setCurrentRoute(name)
        }
    }, [route?.state])

    return (
        <ResponsiveLayout
            showMobileTabs={showAppNav}
            showDesktopNav={showAppNav}
        >
            <HomeStack.Navigator
                initialRouteName="Tervetuloa"
                screenListeners={({ route: screenRoute }) => ({
                    focus: () => setCurrentRoute(screenRoute.name),
                })}
                screenOptions={({ route: screenRoute, navigation }) => ({
                    ...chrome,
                    headerTitle: (props) => <LogoTitle {...props} />,
                    headerLeft: () => (
                        <AuthBackButton
                            route={screenRoute}
                            navigation={navigation}
                        />
                    ),
                    headerRight: () => <UserProfile />,
                })}
            >
            <HomeStack.Screen
                name="Tervetuloa"
                options={{
                    headerLeft: () => null,
                    headerRight: () => null,
                }}
            >
                {(props) => (
                    <>
                        <NavigationTracker screenName="Tervetuloa" />
                        <LandingScreen {...props} />
                    </>
                )}
            </HomeStack.Screen>
            <HomeStack.Screen
                name="Tutustu"
                options={{
                    headerRight: () => null,
                }}
            >
                {(props) => (
                    <>
                        <NavigationTracker screenName="Tutustu" />
                        <OnboardingScreen {...props} />
                    </>
                )}
            </HomeStack.Screen>
            <HomeStack.Screen name="Kirjaudu sisään">
                {(props) => (
                    <>
                        <NavigationTracker screenName="Kirjaudu sisään" />
                        <SignInScreen {...props} />
                    </>
                )}
            </HomeStack.Screen>
            <HomeStack.Screen
                name="AuthCallback"
                options={{
                    headerShown: false,
                    contentStyle: { paddingTop: 0 },
                }}
            >
                {(props) => (
                    <>
                        <NavigationTracker screenName="AuthCallback" />
                        <AuthCallbackScreen {...props} />
                    </>
                )}
            </HomeStack.Screen>
            <HomeStack.Screen name="Luo tunnus">
                {(props) => (
                    <>
                        <NavigationTracker screenName="Luo tunnus" />
                        <SignUpScreen {...props} />
                    </>
                )}
            </HomeStack.Screen>
            <HomeStack.Screen name="Lataa profiilikuva">
                {(props) => (
                    <>
                        <NavigationTracker screenName="Lataa profiilikuva" />
                        <ImageUploadScreen {...props} />
                    </>
                )}
            </HomeStack.Screen>
            <HomeStack.Screen name="Personoi Arkiapuri">
                {(props) => (
                    <>
                        <NavigationTracker screenName="Personoi Arkiapuri" />
                        <PersonalizationScreen {...props} />
                    </>
                )}
            </HomeStack.Screen>
            <HomeStack.Screen name="Vahvista sähköposti">
                {(props) => (
                    <>
                        <NavigationTracker screenName="Vahvista sähköposti" />
                        <ConfirmEmailScreen {...props} />
                    </>
                )}
            </HomeStack.Screen>
            <HomeStack.Screen name="Unohtunut salasana">
                {(props) => (
                    <>
                        <NavigationTracker screenName="Unohtunut salasana" />
                        <ForgotPasswordScreen {...props} />
                    </>
                )}
            </HomeStack.Screen>
            <HomeStack.Screen name="Vaihda salasana">
                {(props) => (
                    <>
                        <NavigationTracker screenName="Vaihda salasana" />
                        <ResetPasswordScreen {...props} />
                    </>
                )}
            </HomeStack.Screen>
            <HomeStack.Screen name="Käyttöehdot">
                {(props) => (
                    <>
                        <NavigationTracker screenName="Käyttöehdot" />
                        <TermsOfServiceScreen {...props} />
                    </>
                )}
            </HomeStack.Screen>
            <HomeStack.Screen name="Tietosuojaseloste">
                {(props) => (
                    <>
                        <NavigationTracker screenName="Tietosuojaseloste" />
                        <PrivacyPolicyScreen {...props} />
                    </>
                )}
            </HomeStack.Screen>
        </HomeStack.Navigator>
        </ResponsiveLayout>
    )
}
