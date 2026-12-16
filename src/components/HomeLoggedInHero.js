import { Image, StyleSheet, TouchableOpacity, View } from 'react-native'
import { MaterialIcons } from '@expo/vector-icons'
import Button from './Button'
import CustomText from './CustomText'
import { useLogin } from '../context/LoginProvider'
import { MEAL_PLACEHOLDER_IMAGE_URL } from '../constants/images'
import { buttonStyles } from '../styles/formStyles'

/**
 * Top-of-home hero for logged-in users: greeting + next planned meals or empty CTA.
 */
const HomeLoggedInHero = ({
    navigation,
    todaysMeals = [],
    nextMealDayLabel = '',
    onOpenMeal,
    isDesktop = false,
}) => {
    const { profile } = useLogin()
    const hasPlan = todaysMeals.length > 0
    const username = String(profile?.username || '').trim()
    const greeting = username ? `Hei, ${username}!` : 'Hei!'

    const openSchedule = () => {
        navigation.navigate('ReadingOrderStack', {
            screen: 'Lukujärjestys',
        })
    }

    return (
        <View style={[styles.wrap, isDesktop && styles.wrapDesktop]}>
            <CustomText
                style={[styles.greeting, isDesktop && styles.greetingDesktop]}
            >
                {greeting}
            </CustomText>
            <CustomText
                style={[styles.heading, isDesktop && styles.headingDesktop]}
            >
                {hasPlan
                    ? `${nextMealDayLabel || 'Tänään'} ruokalukujärjestyksessä`
                    : 'Mitä syödään seuraavaksi?'}
            </CustomText>

            {hasPlan ? (
                <>
                    {todaysMeals.map((meal) => (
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
                                color="#5844BB"
                            />
                        </TouchableOpacity>
                    ))}
                    <Button
                        title="Katso koko viikon ateriasuunnitelma"
                        type="PRIMARY"
                        size="small"
                        onPress={openSchedule}
                        style={[
                            buttonStyles.contentButton,
                            styles.scheduleLink,
                        ]}
                    />
                </>
            ) : (
                <View style={styles.emptyCard}>
                    <CustomText style={styles.emptyTitle}>
                        Ei aterioita suunnitelmassa
                    </CustomText>
                    <CustomText style={styles.emptyBody}>
                        Lisää aterioita lukujärjestykseen, niin näet päivän
                        ruoat heti etusivulla.
                    </CustomText>
                    <Button
                        title="Suunnittele viikko"
                        type="PRIMARY"
                        size="small"
                        onPress={openSchedule}
                        style={buttonStyles.contentButton}
                    />
                </View>
            )}
        </View>
    )
}

export default HomeLoggedInHero

const styles = StyleSheet.create({
    wrap: {
        width: '100%',
        alignItems: 'stretch',
        paddingBottom: 8,
    },
    wrapDesktop: {
        alignItems: 'flex-start',
    },
    greeting: {
        fontSize: 28,
        fontWeight: '700',
        color: '#1f2937',
        textAlign: 'left',
        marginBottom: 6,
    },
    greetingDesktop: {
        fontSize: 32,
        marginBottom: 8,
    },
    heading: {
        fontSize: 17,
        fontWeight: '600',
        color: '#4b5563',
        textAlign: 'left',
        marginBottom: 14,
    },
    headingDesktop: {
        fontSize: 18,
        marginBottom: 16,
    },
    mealCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8F7FC',
        borderRadius: 14,
        padding: 12,
        marginBottom: 10,
        gap: 12,
        width: '100%',
        borderWidth: 1,
        borderColor: '#E9ECEF',
    },
    mealImage: {
        width: 56,
        height: 56,
        borderRadius: 10,
        backgroundColor: '#F5F3FF',
        flexShrink: 0,
    },
    mealText: {
        flex: 1,
        minWidth: 0,
    },
    mealTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1f2937',
        marginBottom: 2,
    },
    mealHint: {
        fontSize: 13,
        color: '#5844BB',
    },
    scheduleLink: {
        marginTop: 4,
        alignSelf: 'flex-start',
    },
    emptyCard: {
        backgroundColor: '#F8F7FC',
        borderRadius: 14,
        padding: 16,
        gap: 8,
        width: '100%',
        borderWidth: 1,
        borderColor: '#E9ECEF',
    },
    emptyTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1f2937',
    },
    emptyBody: {
        fontSize: 14,
        color: '#4b5563',
        lineHeight: 20,
        marginBottom: 4,
    },
})
