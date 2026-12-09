import { StyleSheet, View } from 'react-native'
import { MaterialIcons } from '@expo/vector-icons'
import ListItem from './ListItem'
import CustomText from './CustomText'
import { FOOD_PLACEHOLDER_IMAGE_URL } from '../constants/images'
import { getFoodItemImageUrl } from '../utils/openFoodFactsMapper'
import { isSpiceItem } from '../utils/spiceItem'

const FoodListItemRow = ({
    item,
    onPress,
    onLongPress,
    onImagePress,
    trailingAction,
    onDelete,
    deleteAccessibilityLabel,
    bought = false,
    showImageInfoIcon = false,
    hideQuantityInDetails = false,
    detail = '',
    placeholderImageUrl = FOOD_PLACEHOLDER_IMAGE_URL,
    variant = 'row',
    style,
    presenceMode = false,
}) => {
        const spice = isSpiceItem(item)
        const quantityText = hideQuantityInDetails
            ? item.isFood === false
                ? 'Muu tuote'
                : ''
            : presenceMode && spice
              ? item.quantity > 0
                  ? 'Kaapissa'
                  : 'Ei kaapissa'
              : `${item.quantity} ${item.unit || ''}`.trim()
        const locationBit = item.locationName ? ` · ${item.locationName}` : ''
        const spiceBit = spice ? ' · Mauste' : ''
        const subtitleBase = hideQuantityInDetails
            ? [quantityText, spice && !quantityText ? 'Mauste' : null]
                  .filter(Boolean)
                  .join(' · ')
            : `${quantityText}${locationBit}${item.isFood === false ? ' · Muu tuote' : ''}${spiceBit}`
        const subtitle = [subtitleBase, detail].filter(Boolean).join(' · ')

    return (
        <ListItem
            variant={variant}
            image={{
                uri: getFoodItemImageUrl(item) || placeholderImageUrl,
            }}
            title={item.name}
            subtitle={subtitle}
            onPress={onPress}
            onLongPress={onLongPress}
            onImagePress={onImagePress}
            trailing={trailingAction}
            onDelete={trailingAction ? undefined : onDelete}
            deleteAccessibilityLabel={deleteAccessibilityLabel}
            muted={bought}
            leadingBadge={
                showImageInfoIcon || spice ? (
                    <View style={styles.badgeStack}>
                        {spice ? (
                            <View style={styles.spiceBadge}>
                                <CustomText style={styles.spiceBadgeText}>
                                    M
                                </CustomText>
                            </View>
                        ) : null}
                        {showImageInfoIcon ? (
                            <View style={styles.imageInfoBadge}>
                                <MaterialIcons
                                    name="info-outline"
                                    size={14}
                                    color="#000000"
                                />
                            </View>
                        ) : null}
                    </View>
                ) : null
            }
            style={style}
        />
    )
}

const styles = StyleSheet.create({
    badgeStack: {
        position: 'absolute',
        right: -2,
        bottom: -2,
        flexDirection: 'row',
        gap: 2,
    },
    imageInfoBadge: {
        backgroundColor: '#AE9CFC',
        borderRadius: 10,
        width: 20,
        height: 20,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderColor: '#fff',
    },
    spiceBadge: {
        backgroundColor: '#F59E0B',
        borderRadius: 10,
        width: 20,
        height: 20,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderColor: '#fff',
    },
    spiceBadgeText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#111',
        lineHeight: 12,
    },
})

export default FoodListItemRow
