import { MaterialIcons } from '@expo/vector-icons'
import { StyleSheet, TouchableOpacity, View } from 'react-native'
import CustomText from './CustomText'
import { getDifficultyText, getMealRoleText } from '../utils/mealUtils'

const ActiveFilterBanner = ({
    filterDifficulty,
    selectedDifficultyFilter,
    filterMaxCookingTime,
    selectedCookingTimeFilter,
    filterMealType,
    selectedDietFilters = [],
    dietCategories = [],
    onClear,
}) => {
    const difficulty = filterDifficulty || selectedDifficultyFilter
    const cookingTime = filterMaxCookingTime || selectedCookingTimeFilter
    const dietLabels = (selectedDietFilters || [])
        .map((id) => {
            const match = dietCategories.find(
                (cat) => String(cat.id) === String(id)
            )
            return match?.name || null
        })
        .filter(Boolean)

    const parts = []
    if (difficulty) parts.push(getDifficultyText(difficulty))
    if (cookingTime) parts.push(`Valmistusaika ≤ ${cookingTime} min`)
    if (filterMealType) parts.push(getMealRoleText(filterMealType))
    if (dietLabels.length) parts.push(dietLabels.join(', '))

    if (parts.length === 0) {
        return null
    }

    return (
        <View style={styles.activeFilterBanner}>
            <MaterialIcons name="filter-list" size={20} color="#5844BB" />
            <CustomText style={styles.activeFilterText}>
                Näytetään: {parts.join(', ')}
            </CustomText>
            <TouchableOpacity
                onPress={onClear}
                style={styles.activeFilterCloseButton}
            >
                <MaterialIcons name="close" size={20} color="#666" />
            </TouchableOpacity>
        </View>
    )
}

const styles = StyleSheet.create({
    activeFilterBanner: {
        backgroundColor: '#F3F0FF',
        borderLeftWidth: 4,
        borderLeftColor: '#5844BB',
        padding: 12,
        marginTop: 10,
        marginBottom: 10,
        borderRadius: 8,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    activeFilterText: {
        fontSize: 14,
        color: '#333',
        fontWeight: '500',
        flex: 1,
    },
    activeFilterCloseButton: {
        padding: 4,
        marginLeft: 8,
    },
})

export default ActiveFilterBanner
