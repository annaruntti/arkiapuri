import { useNavigation } from '@react-navigation/native'
import { LinearGradient } from 'expo-linear-gradient'
import { useState } from 'react'
import {
    Image,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native'
import Svg, { Path } from 'react-native-svg'
import CustomText from '../components/CustomText'
import HomeInsightSections from '../components/HomeInsightSections'
import HomeLoggedInHero from '../components/HomeLoggedInHero'
import MealItemDetail from '../components/MealItemDetail'
import ContentContainer from '../components/ContentContainer'
import ResponsiveLayout from '../components/ResponsiveLayout'
import useHomeDashboard from '../hooks/useHomeDashboard'
import { getDietCategories } from '../utils/mealFilters'
import { useResponsiveDimensions } from '../utils/responsive'
import { HOME_CARD_IMAGES } from '../constants/images'

const dietIdByName = (name, fallback) =>
    String(
        getDietCategories().find((cat) => cat.name === name)?.id ?? fallback
    )

const KASVIS_DIET_ID = dietIdByName('Kasvisruoka', 15)
const GLUTEN_FREE_DIET_ID = dietIdByName('Gluteeniton', 11)

const mealImage = HOME_CARD_IMAGES.meals
const pantryImage = HOME_CARD_IMAGES.pantry
const shoppingListImage = HOME_CARD_IMAGES.shoppingList
const readingOrderImage = HOME_CARD_IMAGES.readingOrder
const recipesImage = HOME_CARD_IMAGES.recipes

const staticWavePathData =
    'M0,96L40,112C80,128,160,160,240,186.7C320,213,400,235,480,208C560,181,640,107,720,69.3C800,32,880,32,960,74.7C1040,117,1120,203,1200,229.3C1280,256,1360,224,1400,208L1440,192L1440,320L1400,320C1360,320,1280,320,1200,320C1120,320,1040,320,960,320C880,320,800,320,720,320C640,320,560,320,480,320C400,320,320,320,240,320C160,320,80,320,40,320L0,320Z'

const desktopWavePathData =
    'M0,80L48,85C96,90,192,100,288,125C384,150,480,190,576,210C672,230,768,210,864,185C960,160,1056,120,1152,135C1248,150,1344,210,1392,225L1440,240L1440,320L0,320Z'

const NAV_DESTINATIONS = [
    {
        title: 'Ateriat',
        image: mealImage,
        route: 'MealsStack',
        screen: 'Ateriat',
        text: 'Selaa ja luo aterioita. Puuttuvat ainekset voit lisätä ostoslistalle.',
    },
    {
        title: 'Reseptit',
        image: recipesImage,
        route: 'RecipesStack',
        screen: 'Reseptit',
        text: 'Selaa Arkiapurin yhteistä reseptikirjaa ja tallenna reseptejä omiin aterioihisi.',
    },
    {
        title: 'Pentteri',
        image: pantryImage,
        route: 'PantryStack',
        screen: 'Pentteri',
        text: 'Virtuaalinen ruokavarastosi. Skannaa kaappi tai lisää tuotteita käsin.',
    },
    {
        title: 'Ostoslista',
        image: shoppingListImage,
        route: 'ShoppingListStack',
        screen: 'Ostoslista',
        text: 'Listat ateriasuunnitelmasta. Ostetut tuotteet siirtyvät pentteriin.',
    },
    {
        title: 'Lukujärjestys',
        image: readingOrderImage,
        route: 'ReadingOrderStack',
        screen: 'Lukujärjestys',
        text: 'Ateriat päiville ja kellonoille — suunnittele viikko kerralla.',
    },
]

const FILTER_SHORTCUTS = [
    {
        label: 'Helpot & nopeat',
        params: { filterDifficulty: 'easy', filterMaxCookingTime: 30 },
    },
    {
        label: 'Nopea aamiainen',
        params: { filterMealType: 'breakfast', filterMaxCookingTime: 20 },
    },
    {
        label: 'Pikainen lounas',
        params: { filterMealType: 'lunch', filterMaxCookingTime: 30 },
    },
    {
        label: 'Helppo päivällinen',
        params: { filterMealType: 'dinner', filterDifficulty: 'easy' },
    },
    {
        label: 'Pääruoat',
        params: { filterMealType: 'main' },
    },
    {
        label: 'Jälkiruoka',
        params: { filterMealType: 'dessert' },
    },
    {
        label: 'Alle 15 min',
        params: { filterMaxCookingTime: 15 },
    },
    {
        label: 'Kasvis & nopea',
        params: {
            filterDietIds: [KASVIS_DIET_ID],
            filterMaxCookingTime: 30,
        },
    },
    {
        label: 'Gluteeniton & nopea',
        params: {
            filterDietIds: [GLUTEN_FREE_DIET_ID],
            filterMaxCookingTime: 30,
        },
    },
]

const HomeScreen = () => {
    const navigation = useNavigation()
    const { isDesktop, isTablet } = useResponsiveDimensions()
    const [selectedMeal, setSelectedMeal] = useState(null)
    const [detailModalVisible, setDetailModalVisible] = useState(false)
    const dashboard = useHomeDashboard()

    const sectionPad = [
        styles.sectionPad,
        isTablet && styles.sectionPadTablet,
        isDesktop && styles.sectionPadDesktop,
    ]
    const scrollEdgePad = [
        styles.scrollEdgePad,
        isTablet && styles.scrollEdgePadTablet,
        isDesktop && styles.scrollEdgePadDesktop,
    ]

    const handleMealPress = (meal) => {
        setSelectedMeal(meal)
        setDetailModalVisible(true)
    }

    const openDestination = (card) => {
        navigation.navigate(card.route, { screen: card.screen })
    }

    const openMealFilter = (params) => {
        navigation.navigate('MealsStack', {
            screen: 'Ateriat',
            params,
        })
    }

    const guestHero = (
        <View style={styles.header}>
            <CustomText
                style={[
                    styles.introTitle,
                    isDesktop && styles.desktopIntroTitle,
                ]}
            >
                Tervetuloa käyttämään Arkiapuria!
            </CustomText>
            <CustomText
                style={[styles.introText, isDesktop && styles.desktopIntroText]}
            >
                Suunnittele ateriat, selaa reseptikirjaa, pidä pentteri ajan
                tasalla ja tee ostoslistat sekä lukujärjestys samassa paikassa.
            </CustomText>
        </View>
    )

    const loggedInHero = (
        <HomeLoggedInHero
            navigation={navigation}
            todaysMeals={dashboard.todaysMeals}
            nextMealDayLabel={dashboard.nextMealDayLabel}
            onOpenMeal={handleMealPress}
            isDesktop={isDesktop}
        />
    )

    const hero = dashboard.isLoggedIn ? loggedInHero : guestHero

    const mainCards = (
        <View style={[styles.navList, sectionPad]}>
            {NAV_DESTINATIONS.map((card) => (
                <TouchableOpacity
                    key={card.route}
                    style={[
                        styles.navCard,
                        isTablet && styles.tabletNavCard,
                        isDesktop && styles.desktopNavCard,
                    ]}
                    onPress={() => openDestination(card)}
                    activeOpacity={0.9}
                >
                    <Image
                        source={card.image}
                        style={[
                            styles.navCardImage,
                            isTablet && styles.tabletNavCardImage,
                            isDesktop && styles.desktopNavCardImage,
                        ]}
                        resizeMode="contain"
                    />
                    <View style={styles.navCardBody}>
                        <CustomText
                            style={[
                                styles.navCardTitle,
                                isDesktop && styles.desktopNavCardTitle,
                            ]}
                        >
                            {card.title}
                        </CustomText>
                        <CustomText
                            style={[
                                styles.navCardText,
                                isDesktop && styles.desktopNavCardText,
                            ]}
                        >
                            {card.text}
                        </CustomText>
                    </View>
                </TouchableOpacity>
            ))}
        </View>
    )

    const shortcutTags = (
        <View style={[styles.shortcutTags, sectionPad]}>
            {FILTER_SHORTCUTS.map((item) => (
                <TouchableOpacity
                    key={item.label}
                    style={styles.shortcutTag}
                    onPress={() => openMealFilter(item.params)}
                    activeOpacity={0.85}
                >
                    <CustomText style={styles.shortcutTagText}>
                        {item.label}
                    </CustomText>
                </TouchableOpacity>
            ))}
        </View>
    )

    const shortcuts = (
        <View style={styles.shortcutsBlock}>
            <CustomText style={[styles.shortcutsHeading, sectionPad]}>
                Oikotiet aterioihin
            </CustomText>
            {shortcutTags}
        </View>
    )

    const insights = (
        <HomeInsightSections
            navigation={navigation}
            isLoggedIn={dashboard.isLoggedIn}
            todaysMeals={dashboard.todaysMeals}
            nextMealDayLabel={dashboard.nextMealDayLabel}
            mealCount={dashboard.mealCount}
            pantryItemCount={dashboard.pantryItemCount}
            removalSuggestionCount={dashboard.removalSuggestionCount}
            shoppingListCount={dashboard.shoppingListCount}
            shoppingItemCount={dashboard.shoppingItemCount}
            featuredRecipes={dashboard.featuredRecipes}
            onOpenMeal={handleMealPress}
            contentPadStyle={sectionPad}
            scrollEdgePadStyle={scrollEdgePad}
            hideSchedule={dashboard.isLoggedIn}
        />
    )

    const mealDetail = selectedMeal ? (
        <MealItemDetail
            visible={detailModalVisible}
            onClose={() => {
                setDetailModalVisible(false)
                setSelectedMeal(null)
            }}
            meal={selectedMeal}
        />
    ) : null

    if (isDesktop) {
        return (
            <ResponsiveLayout activeRoute="HomeStack">
                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContentContainer}
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.desktopHeaderSection}>
                        <ContentContainer
                            maxWidth={760}
                            style={styles.desktopColumn}
                        >
                            <View style={styles.desktopHeaderCard}>{hero}</View>
                        </ContentContainer>
                    </View>

                    <View style={styles.desktopSvgContainer}>
                        <Svg
                            height={203}
                            width="100%"
                            viewBox="0 0 1440 320"
                            preserveAspectRatio="none"
                            style={styles.waveAbsolute}
                        >
                            <Path d={desktopWavePathData} fill="#7B61F8" />
                        </Svg>
                    </View>

                    <LinearGradient
                        colors={['#7B61F8', '#C4B5FD']}
                        style={styles.desktopNavigationWithWave}
                    >
                        <ContentContainer
                            maxWidth={760}
                            insetTop={false}
                            style={styles.desktopColumn}
                        >
                            {mainCards}
                        </ContentContainer>
                        <ContentContainer
                            maxWidth={760}
                            insetTop={false}
                            style={styles.desktopColumn}
                        >
                            <View style={styles.desktopShortcutsWrap}>
                                <CustomText style={styles.shortcutsHeading}>
                                    Oikotiet aterioihin
                                </CustomText>
                                <View style={styles.shortcutTags}>
                                    {FILTER_SHORTCUTS.map((item) => (
                                        <TouchableOpacity
                                            key={item.label}
                                            style={styles.shortcutTag}
                                            onPress={() =>
                                                openMealFilter(item.params)
                                            }
                                            activeOpacity={0.85}
                                        >
                                            <CustomText
                                                style={styles.shortcutTagText}
                                            >
                                                {item.label}
                                            </CustomText>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>
                        </ContentContainer>
                    </LinearGradient>

                    {insights}
                </ScrollView>
                {mealDetail}
            </ResponsiveLayout>
        )
    }

    return (
        <ScrollView
            style={[styles.scrollView, styles.mobileScrollView]}
            contentContainerStyle={styles.scrollContentContainer}
            showsVerticalScrollIndicator={false}
        >
            <View style={[styles.homeViewTop, sectionPad]}>
                {hero}
            </View>

            {isTablet ? (
                <View style={styles.tabletSvgContainer}>
                    <Svg
                        height={163}
                        width="100%"
                        viewBox="0 0 1440 320"
                        preserveAspectRatio="none"
                        style={styles.waveAbsolute}
                    >
                        <Path d={staticWavePathData} fill="#7B61F8" />
                    </Svg>
                </View>
            ) : (
                <View style={styles.svgContainer}>
                    <Svg
                        height={84}
                        width="100%"
                        viewBox="0 0 1440 320"
                        preserveAspectRatio="none"
                        style={styles.waveBleed}
                    >
                        <Path d={staticWavePathData} fill="#7B61F8" />
                    </Svg>
                </View>
            )}

            <LinearGradient
                colors={['#7B61F8', '#C4B5FD']}
                style={[
                    styles.linkAreaGradient,
                    isTablet && styles.tabletLinkAreaGradient,
                ]}
            >
                {mainCards}
                {shortcuts}
            </LinearGradient>

            {insights}
            {mealDetail}
        </ScrollView>
    )
}

export default HomeScreen

const styles = StyleSheet.create({
    scrollView: {
        flex: 1,
    },
    mobileScrollView: {
        backgroundColor: '#fff',
    },
    scrollContentContainer: {
        flexGrow: 1,
    },
    sectionPad: {
        paddingHorizontal: 16,
    },
    sectionPadTablet: {
        paddingHorizontal: 40,
    },
    sectionPadDesktop: {
        paddingHorizontal: 0,
    },
    // Left inset only — horizontal carousels bleed to the right edge.
    scrollEdgePad: {
        paddingLeft: 16,
        paddingRight: 0,
    },
    scrollEdgePadTablet: {
        paddingLeft: 40,
        paddingRight: 0,
    },
    scrollEdgePadDesktop: {
        paddingLeft: 0,
        paddingRight: 0,
    },
    homeViewTop: {
        backgroundColor: '#fff',
        paddingTop: 25,
        paddingBottom: 0,
    },
    header: {
        alignItems: 'center',
        paddingBottom: 20,
    },
    introTitle: {
        textAlign: 'center',
        fontSize: 25,
        fontWeight: 'bold',
        color: '#333',
        paddingTop: 15,
    },
    introText: {
        fontSize: 18,
        textAlign: 'center',
        color: '#555',
        paddingTop: 20,
        paddingHorizontal: 10,
        lineHeight: 26,
    },
    desktopIntroTitle: {
        fontSize: 32,
        textAlign: 'left',
        marginBottom: 15,
        paddingTop: 0,
        marginRight: 'auto',
    },
    desktopIntroText: {
        fontSize: 21,
        textAlign: 'left',
        lineHeight: 28,
        maxWidth: '100%',
        paddingHorizontal: 0,
        paddingVertical: 16,
        paddingTop: 0,
    },
    svgContainer: {
        width: '100%',
        height: 81,
        minHeight: 81,
        backgroundColor: 'transparent',
        overflow: 'visible',
        zIndex: 1,
        // Pull gradient up under the wave so white scroll bg can't show
        marginBottom: -3,
    },
    tabletSvgContainer: {
        width: '100%',
        position: 'relative',
        overflow: 'visible',
        height: 160,
        minHeight: 160,
        backgroundColor: 'transparent',
        zIndex: 1,
        marginBottom: -3,
    },
    desktopSvgContainer: {
        width: '100%',
        minHeight: 200,
        alignSelf: 'stretch',
        position: 'relative',
        overflow: 'visible',
        backgroundColor: 'transparent',
        zIndex: 1,
        marginBottom: -3,
    },
    waveAbsolute: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
    },
    // Slightly taller than the layout box so fill covers the seam
    waveBleed: {
        marginBottom: -3,
    },
    linkAreaGradient: {
        flex: 1,
        paddingTop: 20,
        paddingBottom: 28,
        justifyContent: 'center',
        zIndex: 0,
    },
    tabletLinkAreaGradient: {
        paddingTop: 28,
        paddingBottom: 36,
    },
    desktopHeaderSection: {
        paddingTop: 20,
        width: '100%',
    },
    desktopHeaderCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        paddingTop: 20,
        alignItems: 'flex-start',
    },
    desktopNavigationWithWave: {
        paddingBottom: 40,
        paddingTop: 24,
        width: '100%',
    },
    desktopColumn: {
        flexGrow: 0,
        flexShrink: 0,
        flexBasis: 'auto',
        minHeight: 0,
    },
    desktopShortcutsWrap: {
        marginTop: 12,
        marginBottom: 12,
        width: '100%',
        alignSelf: 'stretch',
        paddingTop: 8,
    },
    navList: {
        gap: 18,
        marginBottom: 28,
        width: '100%',
    },
    navCard: {
        backgroundColor: '#fff',
        borderRadius: 18,
        paddingVertical: 20,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 10,
        elevation: 5,
        minHeight: 140,
        width: '100%',
        maxWidth: '100%',
        overflow: 'hidden',
    },
    tabletNavCard: {
        paddingVertical: 24,
        paddingHorizontal: 22,
        minHeight: 160,
        gap: 20,
    },
    desktopNavCard: {
        minHeight: 168,
        paddingVertical: 26,
        paddingHorizontal: 28,
        gap: 28,
    },
    navCardImage: {
        width: 96,
        height: 96,
        flexShrink: 0,
    },
    tabletNavCardImage: {
        width: 110,
        height: 110,
    },
    desktopNavCardImage: {
        width: 128,
        height: 128,
    },
    navCardBody: {
        flex: 1,
        minWidth: 0,
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingRight: 4,
    },
    navCardTitle: {
        fontSize: 19,
        fontWeight: '700',
        color: '#333',
        marginBottom: 6,
        textAlign: 'left',
    },
    desktopNavCardTitle: {
        fontSize: 22,
        marginBottom: 8,
    },
    navCardText: {
        fontSize: 14,
        color: '#555',
        textAlign: 'left',
        lineHeight: 21,
        flexShrink: 1,
    },
    desktopNavCardText: {
        fontSize: 16,
        lineHeight: 24,
    },
    shortcutsBlock: {
        marginTop: 4,
        marginBottom: 8,
        width: '100%',
        alignSelf: 'stretch',
    },
    shortcutsHeading: {
        fontSize: 17,
        fontWeight: '700',
        color: '#1f2937',
        marginBottom: 12,
    },
    shortcutTags: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        width: '100%',
    },
    shortcutTag: {
        backgroundColor: 'rgba(255,255,255,0.92)',
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(88,68,187,0.18)',
    },
    shortcutTagText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#3B2F7A',
    },
})
