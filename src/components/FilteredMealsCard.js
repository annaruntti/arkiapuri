import { Image, StyleSheet, TouchableOpacity, View } from 'react-native'
import { MaterialIcons } from '@expo/vector-icons'
import { useResponsiveDimensions } from '../utils/responsive'
import CustomText from './CustomText'

const FilteredMealsCard = ({
    title,
    subtitle,
    image,
    onPress,
    compact = false,
    ctaLabel = 'Näytä',
}) => {
    const { isTablet, isDesktop } = useResponsiveDimensions()

    if (compact) {
        return (
            <TouchableOpacity
                style={styles.compactCard}
                onPress={onPress}
                activeOpacity={0.85}
            >
                <View style={styles.compactImageWrap}>
                    <Image
                        source={image}
                        style={styles.compactImage}
                        resizeMode="cover"
                    />
                </View>
                <View style={styles.compactBody}>
                    <View style={styles.compactTextBlock}>
                        <CustomText
                            style={styles.compactTitle}
                            numberOfLines={2}
                        >
                            {title}
                        </CustomText>
                        {subtitle ? (
                            <CustomText
                                style={styles.compactSubtitle}
                                numberOfLines={2}
                            >
                                {subtitle}
                            </CustomText>
                        ) : (
                            <View style={styles.compactSubtitleSpacer} />
                        )}
                    </View>
                    <View style={styles.compactCta}>
                        <CustomText style={styles.compactCtaText}>
                            {ctaLabel}
                        </CustomText>
                        <MaterialIcons
                            name="arrow-forward"
                            size={16}
                            color="#5844BB"
                        />
                    </View>
                </View>
            </TouchableOpacity>
        )
    }

    return (
        <TouchableOpacity
            style={[
                styles.card,
                isTablet && styles.tabletCard,
                isDesktop && styles.desktopCard,
            ]}
            onPress={onPress}
        >
            <Image
                source={image}
                style={[styles.image, isDesktop && styles.desktopImage]}
            />
            <View style={styles.content}>
                <CustomText
                    style={[styles.title, isDesktop && styles.desktopTitle]}
                >
                    {title}
                </CustomText>
                <CustomText
                    style={[
                        styles.subtitle,
                        isDesktop && styles.desktopSubtitle,
                    ]}
                >
                    {subtitle}
                </CustomText>
            </View>
            <MaterialIcons
                name="arrow-forward"
                size={isDesktop ? 28 : 24}
                color="#5844BB"
                style={styles.arrow}
            />
        </TouchableOpacity>
    )
}

const styles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        width: '96%',
        marginHorizontal: 8,
    },
    tabletCard: {
        padding: 20,
        marginBottom: 20,
        marginHorizontal: 15,
        alignSelf: 'center',
        width: '97%',
    },
    desktopCard: {
        padding: 24,
        marginBottom: 24,
        marginHorizontal: 0,
        maxWidth: '100%',
        alignSelf: 'stretch',
        width: '100%',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 8,
        elevation: 4,
    },
    image: {
        width: 60,
        height: 60,
        borderRadius: 12,
        marginRight: 16,
    },
    desktopImage: {
        width: 80,
        height: 80,
        borderRadius: 16,
        marginRight: 20,
    },
    content: {
        flex: 1,
    },
    title: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1f2937',
        marginBottom: 4,
    },
    desktopTitle: {
        fontSize: 20,
        marginBottom: 6,
    },
    subtitle: {
        fontSize: 14,
        color: '#6b7280',
    },
    desktopSubtitle: {
        fontSize: 16,
    },
    arrow: {
        marginLeft: 8,
    },
    compactCard: {
        width: 168,
        minHeight: 248,
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 14,
        marginRight: 12,
        borderWidth: 1,
        borderColor: '#E9ECEF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
        elevation: 2,
        flexShrink: 0,
        alignSelf: 'stretch',
    },
    compactImageWrap: {
        width: 140,
        height: 96,
        borderRadius: 12,
        marginBottom: 10,
        overflow: 'hidden',
        backgroundColor: '#F5F3FF',
    },
    compactImage: {
        width: '100%',
        height: '100%',
    },
    compactBody: {
        width: 140,
        minWidth: 0,
        flex: 1,
        justifyContent: 'space-between',
    },
    compactTextBlock: {
        width: '100%',
    },
    compactTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: '#1f2937',
        marginBottom: 4,
        minHeight: 40,
    },
    compactSubtitle: {
        fontSize: 12,
        color: '#6b7280',
        lineHeight: 16,
        marginBottom: 10,
        minHeight: 32,
    },
    compactSubtitleSpacer: {
        minHeight: 32,
        marginBottom: 10,
    },
    compactCta: {
        marginTop: 'auto',
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 4,
        paddingVertical: 7,
        paddingHorizontal: 12,
        borderRadius: 20,
        backgroundColor: '#F3F0FF',
    },
    compactCtaText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#5844BB',
    },
})

export default FilteredMealsCard
