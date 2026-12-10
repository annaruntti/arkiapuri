import { useCallback, useState } from 'react'
import {
    ActivityIndicator,
    Alert,
    Image,
    ScrollView,
    StyleSheet,
    View,
} from 'react-native'
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native'
import AppStoreBadges from '../components/AppStoreBadges'
import Button from '../components/Button'
import ContentContainer from '../components/ContentContainer'
import CustomText from '../components/CustomText'
import ResponsiveLayout from '../components/ResponsiveLayout'
import { useLogin } from '../context/LoginProvider'
import {
    copyPublicRecipeToMeals,
    fetchPublicRecipe,
} from '../services/recipesApi'
import { MEAL_PLACEHOLDER_IMAGE_URL } from '../constants/images'
import { openAuthScreen } from '../utils/authNavigation'
import {
    getDifficultyText,
    getMealCategoryText,
} from '../utils/mealUtils'
import { normalizeRecipeSteps, resolveRecipeSteps } from '../utils/recipeSteps'
import { useResponsiveDimensions } from '../utils/responsive'
import { clearWebPageMeta, setWebPageMeta } from '../utils/webPageMeta'
import { buttonStyles } from '../styles/formStyles'

/**
 * Public cookbook recipe detail + save CTA.
 */
const RecipeDetailScreen = () => {
    const navigation = useNavigation()
    const route = useRoute()
    const { isLoggedIn } = useLogin()
    const { isDesktop, isTablet } = useResponsiveDimensions()
    const recipeId = route.params?.recipeId
    const [recipe, setRecipe] = useState(null)
    const [loading, setLoading] = useState(true)
    const [copying, setCopying] = useState(false)
    const [error, setError] = useState('')

    const load = useCallback(async () => {
        if (!recipeId) {
            setError('Reseptiä ei löytynyt')
            setLoading(false)
            return
        }
        try {
            setLoading(true)
            setError('')
            const data = await fetchPublicRecipe(recipeId)
            if (!data) {
                setError('Reseptiä ei löytynyt')
                setRecipe(null)
                return
            }
            setRecipe(data)
            const desc =
                String(data.recipe || '').trim().slice(0, 160) ||
                `${data.name} – Arkiapurin reseptikirja`
            setWebPageMeta({
                title: `${data.name} | Arkiapuri`,
                description: desc,
            })
        } catch (err) {
            console.error('Public recipe detail failed:', err)
            if (err?.response?.status === 404) {
                setError('Reseptiä ei löytynyt')
            } else {
                setError('Reseptin lataus epäonnistui')
            }
            setRecipe(null)
        } finally {
            setLoading(false)
        }
    }, [recipeId])

    useFocusEffect(
        useCallback(() => {
            load()
            return () => clearWebPageMeta()
        }, [load])
    )

    const handleCopy = async () => {
        if (!recipeId) return
        try {
            setCopying(true)
            await copyPublicRecipeToMeals(recipeId)
            Alert.alert(
                'Lisätty',
                'Resepti kopioitiin omiin aterioihisi. Voit synkata ainekset pentteriin ja ostoslistoihin aterianäkymästä.'
            )
        } catch (err) {
            if (err?.code === 'AUTH_REQUIRED') {
                openAuthScreen(navigation, 'Luo tunnus', { fromPrompt: true })
                return
            }
            Alert.alert(
                'Virhe',
                err?.response?.data?.message || 'Kopiointi epäonnistui'
            )
        } finally {
            setCopying(false)
        }
    }

    const steps = recipe
        ? normalizeRecipeSteps(
              resolveRecipeSteps(recipe.recipeSteps, recipe.recipe)
          ).filter(Boolean)
        : []

    const ingredients = recipe?.foodItems || []

    return (
        <ResponsiveLayout
            activeRoute="RecipesStack"
            contentBackgroundColor="#f9fafb"
        >
            <ContentContainer>
                <ScrollView
                    style={[
                        styles.scroll,
                        styles.container,
                        isDesktop && styles.desktopContainer,
                    ]}
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                >
                    <Button
                        title="Takaisin resepteihin"
                        type="TERTIARY"
                        size="small"
                        onPress={() => navigation.navigate('Reseptit')}
                        style={styles.backButton}
                    />

                    {loading ? (
                        <ActivityIndicator
                            color="#5844BB"
                            style={{ marginTop: 40 }}
                        />
                    ) : error ? (
                        <CustomText style={styles.error}>{error}</CustomText>
                    ) : recipe ? (
                        <>
                            <Image
                                source={{
                                    uri:
                                        recipe.image?.url ||
                                        MEAL_PLACEHOLDER_IMAGE_URL,
                                }}
                                style={styles.hero}
                                resizeMode="cover"
                            />
                            <CustomText style={styles.title}>
                                {recipe.name}
                            </CustomText>
                            <CustomText style={styles.meta}>
                                {[
                                    getMealCategoryText(recipe.mealCategory),
                                    getDifficultyText(recipe.difficultyLevel),
                                    recipe.cookingTime
                                        ? `${recipe.cookingTime} min`
                                        : null,
                                    recipe.servings
                                        ? `${recipe.servings} annosta`
                                        : null,
                                ]
                                    .filter(Boolean)
                                    .join(' • ')}
                            </CustomText>

                            {isLoggedIn ? (
                                <View
                                    style={
                                        isTablet
                                            ? buttonStyles.actionsRow
                                            : styles.ctaColumn
                                    }
                                >
                                    <Button
                                        title={
                                            copying
                                                ? 'Lisätään…'
                                                : 'Lisää omiin aterioihin'
                                        }
                                        onPress={handleCopy}
                                        disabled={copying}
                                        style={
                                            isTablet
                                                ? buttonStyles.contentButton
                                                : undefined
                                        }
                                    />
                                </View>
                            ) : (
                                <View style={styles.accountPromo}>
                                    <CustomText style={styles.promoTitle}>
                                        Tallenna resepti omiin aterioihin
                                    </CustomText>
                                    <CustomText style={styles.promoBody}>
                                        Luo käyttäjätili, jotta voit kopioida
                                        reseptin omiin aterioihisi ja synkata
                                        tarvittavat elintarvikkeet oman
                                        pentterisi ja ostoslistojesi kanssa.
                                    </CustomText>
                                    <View style={styles.promoActions}>
                                        <Button
                                            title="Luo käyttäjätunnus"
                                            onPress={() =>
                                                openAuthScreen(
                                                    navigation,
                                                    'Luo tunnus',
                                                    { fromPrompt: true }
                                                )
                                            }
                                            style={buttonStyles.contentButton}
                                        />
                                        <Button
                                            title="Kirjaudu sisään"
                                            type="SECONDARY"
                                            onPress={() =>
                                                openAuthScreen(
                                                    navigation,
                                                    'Kirjaudu sisään',
                                                    { fromPrompt: true }
                                                )
                                            }
                                            style={buttonStyles.contentButton}
                                        />
                                    </View>
                                </View>
                            )}

                            <AppStoreBadges />

                            <CustomText style={styles.sectionTitle}>
                                Raaka-aineet
                            </CustomText>
                            {ingredients.length ? (
                                ingredients.map((item, index) => {
                                    const name =
                                        item.name ||
                                        item.globalFoodId?.name ||
                                        'Ainesosa'
                                    const qty = item.quantity
                                    const unit =
                                        item.unit ||
                                        item.globalFoodId?.unit ||
                                        ''
                                    return (
                                        <CustomText
                                            key={`${name}-${index}`}
                                            style={styles.ingredient}
                                        >
                                            {qty != null
                                                ? `${qty} ${unit} ${name}`.trim()
                                                : name}
                                        </CustomText>
                                    )
                                })
                            ) : (
                                <CustomText style={styles.muted}>
                                    Ei raaka-aineita
                                </CustomText>
                            )}

                            <CustomText style={styles.sectionTitle}>
                                Valmistusohje
                            </CustomText>
                            {steps.length ? (
                                steps.map((step, index) => (
                                    <CustomText
                                        key={`step-${index}`}
                                        style={styles.step}
                                    >
                                        {`${index + 1}. ${step}`}
                                    </CustomText>
                                ))
                            ) : (
                                <CustomText style={styles.muted}>
                                    Ei valmistusohjetta
                                </CustomText>
                            )}
                        </>
                    ) : null}
                </ScrollView>
            </ContentContainer>
        </ResponsiveLayout>
    )
}

const styles = StyleSheet.create({
    scroll: {
        flex: 1,
    },
    container: {
        backgroundColor: '#f9fafb',
        padding: 15,
    },
    desktopContainer: {
        paddingHorizontal: 0,
    },
    content: {
        paddingBottom: 48,
    },
    backButton: {
        alignSelf: 'flex-start',
        marginBottom: 12,
    },
    hero: {
        width: '100%',
        height: 220,
        borderRadius: 12,
        backgroundColor: '#eee',
        marginBottom: 16,
    },
    title: {
        fontSize: 26,
        fontWeight: '700',
        color: '#1f2937',
        marginBottom: 6,
    },
    meta: {
        fontSize: 14,
        color: '#6b7280',
        marginBottom: 16,
    },
    ctaColumn: {
        marginBottom: 8,
    },
    accountPromo: {
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#E9ECEF',
        borderRadius: 10,
        padding: 14,
        marginBottom: 8,
    },
    promoTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#333',
        marginBottom: 6,
    },
    promoBody: {
        fontSize: 14,
        color: '#4b5563',
        lineHeight: 20,
        marginBottom: 12,
    },
    promoActions: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1f2937',
        marginTop: 20,
        marginBottom: 10,
    },
    ingredient: {
        fontSize: 15,
        color: '#333',
        paddingVertical: 4,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#E5E7EB',
    },
    step: {
        fontSize: 15,
        color: '#333',
        lineHeight: 22,
        marginBottom: 10,
    },
    muted: {
        color: '#888',
        fontSize: 14,
    },
    error: {
        color: '#b91c1c',
        marginTop: 24,
        textAlign: 'center',
    },
})

export default RecipeDetailScreen
