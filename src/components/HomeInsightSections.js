import {
    Image,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native'
import { MaterialIcons } from '@expo/vector-icons'
import Button from './Button'
import CustomText from './CustomText'
import { MEAL_PLACEHOLDER_IMAGE_URL } from '../constants/images'
import { openAuthScreen } from '../utils/authNavigation'
import { buttonStyles } from '../styles/formStyles'
import { useResponsiveDimensions } from '../utils/responsive'
import { DESKTOP_SIDEBAR_WIDTH } from './DesktopNavigation'

const HOME_CONTENT_MAX_WIDTH = 760

/**
 * Colored insight bands for the home screen.
 */
const HomeInsightSections = ({
    navigation,
    isLoggedIn,
    todaysMeals = [],
    nextMealDayLabel = '',
    mealCount = 0,
    pantryItemCount = 0,
    removalSuggestionCount = 0,
    shoppingListCount = 0,
    shoppingItemCount = 0,
    featuredRecipes = [],
    onOpenMeal,
    contentPadStyle,
    scrollEdgePadStyle,
    hideSchedule = false,
}) => {
    const { isDesktop, responsivePadding, width } = useResponsiveDimensions()
    const hasPlan = todaysMeals.length > 0
    const showStartHere = isLoggedIn && mealCount === 0

    const desktopColumnWidth = isDesktop
        ? Math.min(
              HOME_CONTENT_MAX_WIDTH,
              Math.max(0, width - DESKTOP_SIDEBAR_WIDTH - responsivePadding * 2)
          )
        : undefined

    const desktopColumnStyle = isDesktop
        ? {
              width: desktopColumnWidth,
              maxWidth: desktopColumnWidth,
              marginLeft: responsivePadding,
              alignSelf: 'flex-start',
          }
        : null

    const carouselPadStyle = isDesktop
        ? { paddingLeft: responsivePadding, paddingRight: 16 }
        : scrollEdgePadStyle

    const Padded = ({ children }) => (
        <View style={isDesktop ? desktopColumnStyle : contentPadStyle}>
            {children}
        </View>
    )

    const Band = ({ style, children }) => (
        <View style={style}>
            <View style={styles.bandInner}>
                <Padded>{children}</Padded>
            </View>
        </View>
    )

    const scheduleBand = (
        <Band style={styles.tealBand}>
            <CustomText style={styles.tealHeading}>
                {hasPlan
                    ? `${nextMealDayLabel || 'Tänään'} lukujärjestyksessä`
                    : 'Lukujärjestys'}
            </CustomText>
            {hasPlan ? (
                todaysMeals.map((meal) => (
                    <TouchableOpacity
                        key={String(meal._id)}
                        style={styles.mealCard}
                        onPress={() => onOpenMeal?.(meal)}
                        activeOpacity={0.9}
                    >
                        <Image
                            source={{
                                uri:
                                    meal.image?.url ||
                                    MEAL_PLACEHOLDER_IMAGE_URL,
                            }}
                            style={styles.mealImage}
                        />
                        <View style={styles.mealText}>
                            <CustomText
                                style={styles.mealTitle}
                                numberOfLines={2}
                            >
                                {meal.name}
                            </CustomText>
                            <CustomText style={styles.mealHint}>
                                Avaa ateria
                            </CustomText>
                        </View>
                        <MaterialIcons
                            name="chevron-right"
                            size={22}
                            color="#0f766e"
                        />
                    </TouchableOpacity>
                ))
            ) : (
                <View style={styles.emptyCard}>
                    <CustomText style={styles.emptyTitle}>
                        Ei aterioita suunnitelmassa
                    </CustomText>
                    <CustomText style={styles.emptyBody}>
                        Lisää aterioita lukujärjestykseen, niin näet päivän
                        ruoat täällä.
                    </CustomText>
                    <Button
                        title="Avaa lukujärjestys"
                        type="PRIMARY"
                        size="small"
                        onPress={() =>
                            navigation.navigate('ReadingOrderStack', {
                                screen: 'Lukujärjestys',
                            })
                        }
                        style={buttonStyles.contentButton}
                    />
                </View>
            )}
            {hasPlan ? (
                <Button
                    title="Näytä lukujärjestys"
                    type="TERTIARY"
                    size="small"
                    onPress={() =>
                        navigation.navigate('ReadingOrderStack', {
                            screen: 'Lukujärjestys',
                        })
                    }
                    style={[buttonStyles.contentButton, styles.bandLinkButton]}
                />
            ) : null}
        </Band>
    )

    return (
        <View style={styles.wrap}>
            {featuredRecipes.length > 0 ? (
                <View style={styles.recipesBand}>
                    <View style={styles.bandInner}>
                        <Padded>
                            <CustomText style={styles.recipesHeading}>
                                Reseptikirjasta
                            </CustomText>
                            <CustomText style={styles.recipesSub}>
                                Poimintoja Arkiapurin yhteisestä keittokirjasta
                            </CustomText>
                        </Padded>
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            style={styles.carouselScroll}
                            contentContainerStyle={[
                                styles.recipeRow,
                                carouselPadStyle,
                            ]}
                        >
                            {featuredRecipes.map((recipe) => (
                                <TouchableOpacity
                                    key={String(recipe._id)}
                                    style={styles.recipeCard}
                                    onPress={() =>
                                        navigation.navigate('RecipesStack', {
                                            screen: 'Resepti',
                                            params: {
                                                recipeId: String(recipe._id),
                                                recipeName: recipe.name,
                                            },
                                        })
                                    }
                                >
                                    <Image
                                        source={{
                                            uri:
                                                recipe.image?.url ||
                                                MEAL_PLACEHOLDER_IMAGE_URL,
                                        }}
                                        style={styles.recipeImage}
                                    />
                                    <View style={styles.recipeBody}>
                                        <CustomText
                                            style={styles.recipeTitle}
                                            numberOfLines={2}
                                        >
                                            {recipe.name}
                                        </CustomText>
                                        <View style={styles.recipeCta}>
                                            <CustomText
                                                style={styles.recipeCtaText}
                                            >
                                                Avaa
                                            </CustomText>
                                        </View>
                                    </View>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                        <Padded>
                            <Button
                                title="Selaa kaikkia reseptejä"
                                type="PRIMARY"
                                size="small"
                                onPress={() =>
                                    navigation.navigate('RecipesStack', {
                                        screen: 'Reseptit',
                                    })
                                }
                                style={[
                                    buttonStyles.contentButton,
                                    styles.recipesBrowseButton,
                                ]}
                            />
                        </Padded>
                    </View>
                </View>
            ) : null}

            {isLoggedIn ? (
                <Band style={styles.lavenderBand}>
                    <CustomText style={styles.lavenderHeading}>
                        Tilanteesi
                    </CustomText>
                    <View style={styles.statusRow}>
                        <TouchableOpacity
                            style={styles.statusCard}
                            onPress={() =>
                                navigation.navigate('PantryStack', {
                                    screen: 'Pentteri',
                                })
                            }
                        >
                            <CustomText style={styles.statusValue}>
                                {pantryItemCount}
                            </CustomText>
                            <CustomText style={styles.statusLabel}>
                                tuotetta pentterissä
                            </CustomText>
                            {removalSuggestionCount > 0 ? (
                                <CustomText style={styles.statusAlert}>
                                    {removalSuggestionCount} poistoehdotusta
                                </CustomText>
                            ) : (
                                <CustomText style={styles.statusMeta}>
                                    Avaa pentteri
                                </CustomText>
                            )}
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.statusCard}
                            onPress={() =>
                                navigation.navigate('ShoppingListStack', {
                                    screen: 'Ostoslista',
                                })
                            }
                        >
                            <CustomText style={styles.statusValue}>
                                {shoppingItemCount}
                            </CustomText>
                            <CustomText style={styles.statusLabel}>
                                tuotetta ostoslistoilla
                            </CustomText>
                            <CustomText style={styles.statusMeta}>
                                {shoppingListCount} listaa
                            </CustomText>
                        </TouchableOpacity>
                    </View>
                </Band>
            ) : null}

            {!isLoggedIn ? (
                <Band style={styles.guestBand}>
                    <CustomText style={styles.guestHeading}>
                        Käytä Arkiapuria osana arkeasi
                    </CustomText>
                    <CustomText style={styles.guestBody}>
                        Luo tili, jotta voit synkata ateriat, pentterin ja
                        ostoslistat, sekä tallentaa reseptikirjan ohjeita omiin
                        aterioihisi.
                    </CustomText>
                    <View style={styles.guestActions}>
                        <Button
                            title="Kirjaudu sisään"
                            type="PRIMARY"
                            onPress={() =>
                                openAuthScreen(navigation, 'Kirjaudu sisään', {
                                    fromPrompt: true,
                                })
                            }
                            style={buttonStyles.contentButton}
                        />
                        <Button
                            title="Luo käyttäjätunnus"
                            type="SECONDARY"
                            onPress={() =>
                                openAuthScreen(navigation, 'Luo tunnus', {
                                    fromPrompt: true,
                                })
                            }
                            style={buttonStyles.contentButton}
                        />
                    </View>
                </Band>
            ) : null}

            {showStartHere ? (
                <Band style={styles.startBand}>
                    <CustomText style={styles.startHeading}>
                        Aloita tästä
                    </CustomText>
                    <CustomText style={styles.startBody}>
                        Sinulla ei ole vielä aterioita. Lisää ensimmäinen ateria
                        tai selaa reseptikirjaa.
                    </CustomText>
                    <View style={styles.guestActions}>
                        <Button
                            title="Lisää ateria"
                            onPress={() =>
                                navigation.navigate('MealsStack', {
                                    screen: 'Ateriat',
                                })
                            }
                            style={buttonStyles.contentButton}
                        />
                        <Button
                            title="Avaa reseptit"
                            type="SECONDARY"
                            onPress={() =>
                                navigation.navigate('RecipesStack', {
                                    screen: 'Reseptit',
                                })
                            }
                            style={buttonStyles.contentButton}
                        />
                    </View>
                </Band>
            ) : null}

            {/* Logged-in users see schedule in the top hero instead */}
            {!hideSchedule ? scheduleBand : null}
        </View>
    )
}

const styles = StyleSheet.create({
    wrap: {
        width: '100%',
    },
    bandInner: {
        width: '100%',
        paddingVertical: 22,
    },
    tealBand: {
        backgroundColor: '#38E4D9',
        width: '100%',
    },
    tealHeading: {
        fontSize: 18,
        fontWeight: '700',
        color: '#134e4a',
        marginBottom: 12,
    },
    mealCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 14,
        padding: 12,
        marginBottom: 10,
        gap: 12,
        width: '100%',
        maxWidth: '100%',
    },
    mealImage: {
        width: 56,
        height: 56,
        borderRadius: 10,
        backgroundColor: '#ecfeff',
        flexShrink: 0,
    },
    mealText: {
        flex: 1,
        minWidth: 0,
    },
    mealTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#134e4a',
        marginBottom: 2,
    },
    mealHint: {
        fontSize: 13,
        color: '#0f766e',
    },
    emptyCard: {
        backgroundColor: '#fff',
        borderRadius: 14,
        padding: 16,
        gap: 8,
        width: '100%',
    },
    emptyTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#134e4a',
    },
    emptyBody: {
        fontSize: 14,
        color: '#115e59',
        lineHeight: 20,
        marginBottom: 4,
    },
    bandLinkButton: {
        marginTop: 4,
        alignSelf: 'flex-start',
    },
    lavenderBand: {
        backgroundColor: '#EDE9FE',
        width: '100%',
    },
    lavenderHeading: {
        fontSize: 18,
        fontWeight: '700',
        color: '#3B2F7A',
        marginBottom: 12,
    },
    statusRow: {
        flexDirection: 'row',
        gap: 12,
        width: '100%',
    },
    statusCard: {
        flex: 1,
        minWidth: 0,
        backgroundColor: '#fff',
        borderRadius: 14,
        padding: 16,
        borderWidth: 1,
        borderColor: '#DDD6FE',
    },
    statusValue: {
        fontSize: 28,
        fontWeight: '800',
        color: '#5844BB',
        marginBottom: 4,
    },
    statusLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: '#3B2F7A',
        marginBottom: 6,
    },
    statusMeta: {
        fontSize: 12,
        color: '#6b7280',
    },
    statusAlert: {
        fontSize: 12,
        fontWeight: '700',
        color: '#b45309',
    },
    recipesBand: {
        backgroundColor: '#F8F7FC',
        width: '100%',
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: '#E9ECEF',
    },
    recipesHeading: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1f2937',
        marginBottom: 4,
    },
    recipesSub: {
        fontSize: 14,
        color: '#6b7280',
        marginBottom: 14,
    },
    recipesBrowseButton: {
        marginTop: 12,
        marginBottom: 16,
    },
    carouselScroll: {
        width: '100%',
    },
    recipeRow: {
        paddingBottom: 8,
        alignItems: 'stretch',
    },
    recipeCard: {
        width: 168,
        marginRight: 12,
        backgroundColor: '#fff',
        borderRadius: 14,
        padding: 12,
        borderWidth: 1,
        borderColor: '#E9ECEF',
        flexShrink: 0,
    },
    recipeImage: {
        width: '100%',
        height: 90,
        borderRadius: 10,
        marginBottom: 8,
        backgroundColor: '#F5F3FF',
    },
    recipeBody: {
        flex: 1,
        minWidth: 0,
        width: '100%',
    },
    recipeTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: '#1f2937',
        marginBottom: 8,
        minHeight: 36,
    },
    recipeCta: {
        marginTop: 'auto',
        alignSelf: 'flex-start',
        paddingVertical: 6,
        paddingHorizontal: 10,
        borderRadius: 16,
        backgroundColor: '#F3F0FF',
    },
    recipeCtaText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#5844BB',
    },
    guestBand: {
        backgroundColor: '#F4F0FF',
        width: '100%',
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: '#D8CEF8',
    },
    guestHeading: {
        fontSize: 18,
        fontWeight: '700',
        color: '#000',
        marginBottom: 8,
    },
    guestBody: {
        fontSize: 14,
        color: '#3B2F7A',
        lineHeight: 21,
        marginBottom: 14,
    },
    guestActions: {
        gap: 10,
        alignItems: 'flex-start',
    },
    startBand: {
        backgroundColor: '#FEF3C7',
        width: '100%',
    },
    startHeading: {
        fontSize: 18,
        fontWeight: '700',
        color: '#92400e',
        marginBottom: 8,
    },
    startBody: {
        fontSize: 14,
        color: '#78350f',
        lineHeight: 21,
        marginBottom: 14,
    },
})

export default HomeInsightSections
