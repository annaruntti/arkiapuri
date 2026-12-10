import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import AppStoreBadges from '../components/AppStoreBadges'
import ContentContainer from '../components/ContentContainer'
import CustomText from '../components/CustomText'
import MealItem from '../components/MealItem'
import ResponsiveLayout from '../components/ResponsiveLayout'
import SearchSection from '../components/SearchSection'
import StickyListLayout from '../components/StickyListLayout'
import { useLogin } from '../context/LoginProvider'
import { fetchPublicRecipes } from '../services/recipesApi'
import { useResponsiveDimensions } from '../utils/responsive'
import { clearWebPageMeta, setWebPageMeta } from '../utils/webPageMeta'

const LOGGED_IN_INTRO =
    'Selaa Arkiapurin reseptikirjaa. Voit tallentaa reseptejä omiin aterioihisi, jolloin voit lisätä ne lukujärjestykseesi, sekä synkata tarvittavat ainesosat ruokakomerosi tilanteen kanssa ja lisätä ainekset ostoslistalle.'

const GUEST_INTRO =
    'Selaa Arkiapurin reseptejä. Luo tili tallentaaksesi reseptin omiin aterioihisi ja synkataksesi ainekset pentteriin sekä ostoslistoihin.'

/**
 * Public cookbook list — Reseptit tab.
 * Intro scrolls away; search stays sticky.
 */
const RecipesScreen = () => {
    const navigation = useNavigation()
    const { isLoggedIn } = useLogin()
    const { isDesktop } = useResponsiveDimensions()
    const [query, setQuery] = useState('')
    const [debouncedQuery, setDebouncedQuery] = useState('')
    const [recipes, setRecipes] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            setDebouncedQuery(query.trim())
        }, 300)
        return () => clearTimeout(timeoutId)
    }, [query])

    useFocusEffect(
        useCallback(() => {
            setWebPageMeta({
                title: 'Arkiapurin reseptit | Arkiapuri',
                description: isLoggedIn ? LOGGED_IN_INTRO : GUEST_INTRO,
            })
            return () => clearWebPageMeta()
        }, [isLoggedIn])
    )

    const load = useCallback(async () => {
        try {
            setLoading(true)
            setError('')
            const rows = await fetchPublicRecipes(debouncedQuery)
            setRecipes(rows)
        } catch (err) {
            console.error('Public recipes load failed:', err)
            setError('Reseptien lataus epäonnistui')
            setRecipes([])
        } finally {
            setLoading(false)
        }
    }, [debouncedQuery])

    useFocusEffect(
        useCallback(() => {
            load()
        }, [load])
    )

    return (
        <ResponsiveLayout
            activeRoute="RecipesStack"
            contentBackgroundColor="#f9fafb"
        >
            <ContentContainer>
                <View
                    style={[
                        styles.container,
                        isDesktop && styles.desktopContainer,
                    ]}
                >
                    <StickyListLayout
                        chromeBackgroundColor="#f9fafb"
                        style={styles.listLayout}
                        contentContainerStyle={styles.listContent}
                        header={
                            <View>
                                <CustomText style={styles.heading}>
                                    Arkiapurin reseptit
                                </CustomText>
                                <CustomText style={styles.intro}>
                                    {isLoggedIn ? LOGGED_IN_INTRO : GUEST_INTRO}
                                </CustomText>
                                <AppStoreBadges />
                            </View>
                        }
                        sticky={
                            <View style={styles.stickySearch}>
                                <SearchSection
                                    heading="Etsi reseptejä"
                                    searchQuery={query}
                                    onSearchChange={setQuery}
                                    onClearSearch={() => setQuery('')}
                                    placeholder="Etsi reseptin nimellä…"
                                    showResultsInfo={query.length > 0}
                                    resultsCount={recipes.length}
                                    resultsText="Löytyi {count} reseptiä"
                                    noResultsText="Reseptejä ei löytynyt"
                                />
                            </View>
                        }
                    >
                        {loading ? (
                            <ActivityIndicator
                                color="#5844BB"
                                style={styles.loader}
                            />
                        ) : error ? (
                            <CustomText style={styles.emptyText}>
                                {error}
                            </CustomText>
                        ) : recipes.length ? (
                            recipes.map((item) => (
                                <MealItem
                                    key={String(item._id)}
                                    item={item}
                                    onPress={() =>
                                        navigation.navigate('Resepti', {
                                            recipeId: String(item._id),
                                            recipeName: item.name,
                                        })
                                    }
                                />
                            ))
                        ) : (
                            <CustomText style={styles.emptyText}>
                                Ei reseptejä vielä
                            </CustomText>
                        )}
                    </StickyListLayout>
                </View>
            </ContentContainer>
        </ResponsiveLayout>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f9fafb',
        padding: 15,
    },
    desktopContainer: {
        paddingHorizontal: 0,
    },
    listLayout: {
        flex: 1,
    },
    listContent: {
        paddingBottom: 40,
        gap: 8,
    },
    stickySearch: {
        paddingBottom: 4,
    },
    heading: {
        fontSize: 22,
        fontWeight: '700',
        color: '#1f2937',
        marginBottom: 8,
    },
    intro: {
        fontSize: 15,
        color: '#4b5563',
        lineHeight: 22,
        marginBottom: 8,
    },
    loader: {
        marginTop: 24,
    },
    emptyText: {
        textAlign: 'center',
        color: '#888',
        marginTop: 24,
        fontSize: 14,
    },
})

export default RecipesScreen
