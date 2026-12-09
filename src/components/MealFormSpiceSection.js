import { useCallback, useEffect, useMemo, useState } from 'react'
import {
    ActivityIndicator,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native'
import { MaterialIcons } from '@expo/vector-icons'
import Button from './Button'
import CustomText from './CustomText'
import MealIngredientQuantityModal from './MealIngredientQuantityModal'
import UnitSelect from './UnitSelect'
import { fetchSpices } from '../services/spicesApi'
import { findOrCreateFoodItem } from '../services/foodItemApi'
import {
    DEFAULT_SPICE_UNIT,
    ensureSpiceCategory,
    SPICE_CATEGORY,
} from '../utils/spiceItem'
import { applyIngredientQuantity } from '../utils/mealFoodItem'
import { DEFAULT_SERVINGS } from '../utils/mealServings'
import { buttonStyles, formStyles } from '../styles/formStyles'
import { useResponsiveDimensions } from '../utils/responsive'
import storage from '../utils/storage'

/**
 * Dedicated spice checklist for meal forms (catalog + own/household).
 */
const MealFormSpiceSection = ({
    selectedFoodItems = [],
    servings = DEFAULT_SERVINGS,
    onSelectItem,
}) => {
    const { isTablet } = useResponsiveDimensions()
    const [spices, setSpices] = useState([])
    const [loading, setLoading] = useState(false)
    const [query, setQuery] = useState('')
    const [pendingSpice, setPendingSpice] = useState(null)
    const [showCreate, setShowCreate] = useState(false)
    const [newName, setNewName] = useState('')
    const [newUnit, setNewUnit] = useState(DEFAULT_SPICE_UNIT)
    const [unitMenuOpen, setUnitMenuOpen] = useState(false)
    const [creating, setCreating] = useState(false)
    const [error, setError] = useState('')

    const selectedNames = useMemo(() => {
        const names = new Set()
        for (const item of selectedFoodItems) {
            if (item?.name) names.add(String(item.name).trim().toLowerCase())
        }
        return names
    }, [selectedFoodItems])

    const loadSpices = useCallback(async (search = '') => {
        const token = await storage.getItem('userToken')
        if (!token) {
            setSpices([])
            return
        }
        try {
            setLoading(true)
            setError('')
            const rows = await fetchSpices(search)
            setSpices(rows)
        } catch (err) {
            console.error('Failed to load spices:', err)
            setError('Mausteiden lataus epäonnistui')
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        loadSpices('')
    }, [loadSpices])

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            loadSpices(query.trim())
        }, 250)
        return () => clearTimeout(timeoutId)
    }, [query, loadSpices])

    const confirmSpice = async ({ quantity, unit }) => {
        if (!pendingSpice) return
        try {
            const result = await findOrCreateFoodItem({
                name: pendingSpice.name,
                unit: unit || pendingSpice.unit || DEFAULT_SPICE_UNIT,
                category: ensureSpiceCategory(
                    pendingSpice.category || [SPICE_CATEGORY],
                    true
                ),
                isSpice: true,
            })
            const foodItem = result.foodItem || result
            const withQty = applyIngredientQuantity(
                {
                    ...foodItem,
                    isSpice: true,
                    category: ensureSpiceCategory(
                        foodItem.category || [SPICE_CATEGORY],
                        true
                    ),
                    foodId: foodItem._id,
                },
                quantity,
                unit
            )
            onSelectItem?.(withQty)
        } catch (err) {
            console.error('Spice select failed:', err)
            setError('Mausteen lisääminen epäonnistui')
        } finally {
            setPendingSpice(null)
        }
    }

    const handleCreateOwn = async () => {
        const name = newName.trim()
        if (!name) {
            setError('Anna mausteen nimi')
            return
        }
        try {
            setCreating(true)
            setError('')
            const result = await findOrCreateFoodItem({
                name,
                unit: newUnit || DEFAULT_SPICE_UNIT,
                category: [SPICE_CATEGORY],
                isSpice: true,
            })
            const foodItem = result.foodItem || result
            setShowCreate(false)
            setNewName('')
            setNewUnit(DEFAULT_SPICE_UNIT)
            await loadSpices(query.trim())
            setPendingSpice({
                ...foodItem,
                isSpice: true,
                category: ensureSpiceCategory(foodItem.category, true),
            })
        } catch (err) {
            console.error('Create spice failed:', err)
            setError('Oman mausteen luonti epäonnistui')
        } finally {
            setCreating(false)
        }
    }

    return (
        <View style={styles.container}>
            <CustomText style={styles.title}>Mausteet</CustomText>
            <CustomText style={styles.hint}>
                Valitse katalogista tai omista mausteista. Määrä kysytään
                valinnan jälkeen.
            </CustomText>

            <TextInput
                style={styles.search}
                value={query}
                onChangeText={setQuery}
                placeholder="Hae mausteita…"
                placeholderTextColor="#999"
            />

            {loading ? (
                <ActivityIndicator style={{ marginVertical: 12 }} color="#5844BB" />
            ) : (
                <View style={styles.chipWrap}>
                    {spices.map((spice) => {
                        const selected = selectedNames.has(
                            String(spice.name).trim().toLowerCase()
                        )
                        return (
                            <TouchableOpacity
                                key={`${spice.source}-${spice.localId || spice.globalId || spice.name}`}
                                style={[
                                    styles.chip,
                                    selected && styles.chipSelected,
                                ]}
                                onPress={() => setPendingSpice(spice)}
                                accessibilityRole="button"
                                accessibilityLabel={`Lisää mauste ${spice.name}`}
                            >
                                <CustomText
                                    style={[
                                        styles.chipText,
                                        selected && styles.chipTextSelected,
                                    ]}
                                >
                                    {spice.name}
                                </CustomText>
                                {spice.source === 'local' ? (
                                    <CustomText style={styles.chipMeta}>oma</CustomText>
                                ) : null}
                            </TouchableOpacity>
                        )
                    })}
                    {!spices.length ? (
                        <CustomText style={styles.empty}>
                            Ei mausteita{query ? ` haulla "${query}"` : ''}.
                        </CustomText>
                    ) : null}
                </View>
            )}

            <View style={styles.createRow}>
                <Button
                    title={showCreate ? 'Peruuta' : '+ Luo oma mauste'}
                    onPress={() => {
                        setShowCreate((v) => !v)
                        setError('')
                    }}
                    style={styles.tertiaryButton}
                    textStyle={styles.buttonText}
                />
            </View>

            {showCreate ? (
                <View style={styles.createForm}>
                    <View
                        style={[
                            formStyles.fieldGroup,
                            unitMenuOpen && styles.unitFieldElevated,
                        ]}
                    >
                        <CustomText style={formStyles.label}>
                            Mausteen nimi
                        </CustomText>
                        <View style={formStyles.inputRow}>
                            <TextInput
                                style={[
                                    formStyles.formInput,
                                    formStyles.inputInRow,
                                ]}
                                value={newName}
                                onChangeText={setNewName}
                                placeholder="Esim. mustapippuri"
                                placeholderTextColor="#999"
                            />
                            <View style={formStyles.inputTrailing}>
                                <UnitSelect
                                    value={newUnit}
                                    onChange={setNewUnit}
                                    open={unitMenuOpen}
                                    onOpenChange={setUnitMenuOpen}
                                />
                            </View>
                        </View>
                    </View>
                    <View
                        style={
                            isTablet
                                ? buttonStyles.actionsRow
                                : styles.saveButtonRow
                        }
                    >
                        <Button
                            title={creating ? 'Luodaan…' : 'Tallenna mauste'}
                            type="PRIMARY"
                            onPress={handleCreateOwn}
                            disabled={creating}
                            style={
                                isTablet
                                    ? buttonStyles.contentButton
                                    : undefined
                            }
                        />
                    </View>
                </View>
            ) : null}

            {error ? (
                <View style={styles.errorRow}>
                    <MaterialIcons name="error" color="#e53e3e" size={14} />
                    <CustomText style={styles.errorMsg}>{error}</CustomText>
                </View>
            ) : null}

            <MealIngredientQuantityModal
                visible={Boolean(pendingSpice)}
                item={pendingSpice}
                servings={servings}
                onCancel={() => setPendingSpice(null)}
                onConfirm={confirmSpice}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        marginTop: 8,
        marginBottom: 8,
        padding: 12,
        backgroundColor: '#fff',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#E9ECEF',
    },
    title: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 4,
    },
    hint: {
        fontSize: 13,
        color: '#666',
        marginBottom: 10,
    },
    search: {
        borderWidth: 1,
        borderColor: '#DDD',
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        marginBottom: 10,
        backgroundColor: '#FAFAFA',
        color: '#111',
    },
    chipWrap: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 8,
    },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#C4B5FD',
        backgroundColor: '#F5F3FF',
    },
    chipSelected: {
        backgroundColor: '#AE9CFC',
        borderColor: '#5844BB',
    },
    chipText: {
        fontSize: 13,
        color: '#3B2F7A',
        fontWeight: '600',
    },
    chipTextSelected: {
        color: '#000',
        fontWeight: '700',
    },
    chipMeta: {
        fontSize: 11,
        color: '#6B7280',
    },
    empty: {
        color: '#888',
        fontSize: 13,
        paddingVertical: 8,
    },
    createRow: {
        marginTop: 4,
    },
    createForm: {
        marginTop: 8,
    },
    unitFieldElevated: {
        zIndex: 200,
        elevation: 200,
    },
    saveButtonRow: {
        alignItems: 'flex-start',
        width: '100%',
        marginTop: 4,
    },
    tertiaryButton: {
        borderRadius: 25,
        paddingTop: 7,
        paddingBottom: 7,
        paddingLeft: 10,
        paddingRight: 10,
        backgroundColor: '#fff',
        borderWidth: 3,
        borderColor: '#5844BB',
        alignSelf: 'flex-start',
    },
    buttonText: {
        color: '#000',
        fontWeight: 'bold',
        textAlign: 'center',
    },
    errorRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
    },
    errorMsg: {
        color: '#e53e3e',
        marginLeft: 5,
        fontSize: 13,
    },
})

export default MealFormSpiceSection
