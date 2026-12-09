import { useCallback, useEffect, useMemo, useState } from 'react'
import {
    ActivityIndicator,
    StyleSheet,
    Switch,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native'
import { MaterialIcons } from '@expo/vector-icons'
import CustomText from './CustomText'
import { fetchSpices } from '../services/spicesApi'
import {
    DEFAULT_SPICE_UNIT,
    ensureSpiceCategory,
    isSpiceItem,
    SPICE_CATEGORY,
} from '../utils/spiceItem'
import storage from '../utils/storage'

/**
 * Presence toggles for catalog + own spices in pantry (on / not in cupboard).
 * Collapsed by default; tap header to expand the list.
 */
const PantrySpicesSection = ({
    pantryItems = [],
    onToggleSpice,
    disabled = false,
}) => {
    const [expanded, setExpanded] = useState(false)
    const [spices, setSpices] = useState([])
    const [loading, setLoading] = useState(false)
    const [query, setQuery] = useState('')
    const [busyKey, setBusyKey] = useState('')

    const presentByName = useMemo(() => {
        const map = new Map()
        for (const item of pantryItems) {
            if (!isSpiceItem(item) && !item?.isSpice) continue
            const name = String(item.name || '')
                .trim()
                .toLowerCase()
            if (!name) continue
            if (Number(item.quantity) > 0) {
                map.set(name, item)
            }
        }
        return map
    }, [pantryItems])

    const presentCount = presentByName.size

    // Guest + legacy pantry spices (Mausteet / isSpice) that may not be in /spices.
    const pantrySpiceRows = useMemo(() => {
        const map = new Map()
        for (const item of pantryItems) {
            if (!isSpiceItem(item)) continue
            const name = String(item.name || '').trim()
            if (!name) continue
            const key = name.toLowerCase()
            const foodId =
                item.foodId?._id || item.foodId || item._id || undefined
            map.set(key, {
                name,
                unit: item.unit || DEFAULT_SPICE_UNIT,
                source: 'local',
                isSpice: true,
                category: ensureSpiceCategory(
                    item.category || [SPICE_CATEGORY],
                    true
                ),
                localId: foodId ? String(foodId) : undefined,
                _id: foodId ? String(foodId) : undefined,
            })
        }
        return map
    }, [pantryItems])

    const displaySpices = useMemo(() => {
        const byName = new Map()
        for (const spice of spices) {
            const key = String(spice.name || '')
                .trim()
                .toLowerCase()
            if (!key) continue
            byName.set(key, spice)
        }
        for (const [key, row] of pantrySpiceRows) {
            if (!byName.has(key)) byName.set(key, row)
        }
        const q = query.trim().toLowerCase()
        let rows = [...byName.values()]
        if (q) {
            rows = rows.filter((row) =>
                String(row.name || '')
                    .toLowerCase()
                    .includes(q)
            )
        }
        return rows.sort((a, b) =>
            String(a.name).localeCompare(String(b.name), 'fi')
        )
    }, [spices, pantrySpiceRows, query])

    const loadSpices = useCallback(async (search = '') => {
        const token = await storage.getItem('userToken')
        if (!token) {
            setSpices([])
            return
        }
        try {
            setLoading(true)
            const rows = await fetchSpices(search)
            setSpices(rows)
        } catch (error) {
            console.error('Pantry spices load failed:', error)
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        if (!expanded) return
        loadSpices('')
    }, [expanded, loadSpices])

    useEffect(() => {
        if (!expanded) return
        const timeoutId = setTimeout(() => {
            loadSpices(query.trim())
        }, 250)
        return () => clearTimeout(timeoutId)
    }, [query, expanded, loadSpices])

    const handleToggle = async (spice, nextValue) => {
        const key = String(spice._id || spice.name)
        setBusyKey(key)
        try {
            const existing = presentByName.get(
                String(spice.name).trim().toLowerCase()
            )
            await onToggleSpice?.({
                spice: {
                    name: spice.name,
                    isSpice: true,
                    category: ensureSpiceCategory(
                        spice.category || [SPICE_CATEGORY],
                        true
                    ),
                    unit: spice.unit || DEFAULT_SPICE_UNIT,
                    // Only personal FoodItem ids — never GlobalFoodItem catalog ids.
                    foodId: spice.localId || undefined,
                    _id: spice.localId || undefined,
                },
                present: nextValue,
                existingItem: existing || null,
            })
        } finally {
            setBusyKey('')
        }
    }

    const summary =
        presentCount > 0
            ? `${presentCount} kaapissa`
            : 'Merkitse mausteet'

    return (
        <View style={styles.container}>
            <TouchableOpacity
                style={styles.header}
                onPress={() => setExpanded((prev) => !prev)}
                accessibilityRole="button"
                accessibilityState={{ expanded }}
            >
                <View style={styles.headerText}>
                    <CustomText style={styles.title}>Mausteet kaapissa</CustomText>
                    {!expanded ? (
                        <CustomText style={styles.summary}>{summary}</CustomText>
                    ) : null}
                </View>
                <MaterialIcons
                    name={expanded ? 'keyboard-arrow-up' : 'keyboard-arrow-down'}
                    size={24}
                    color="#5844BB"
                />
            </TouchableOpacity>

            {expanded ? (
                <View style={styles.body}>
                    <CustomText style={styles.hint}>
                        Merkitse onko mauste kaapissa. Määrää ei seurata.
                    </CustomText>
                    <TextInput
                        style={styles.search}
                        value={query}
                        onChangeText={setQuery}
                        placeholder="Hae mausteita…"
                        placeholderTextColor="#999"
                    />
                    {loading && !displaySpices.length ? (
                        <ActivityIndicator
                            color="#5844BB"
                            style={{ marginVertical: 8 }}
                        />
                    ) : (
                        <View style={styles.list}>
                            {displaySpices.map((spice) => {
                                const nameKey = String(spice.name)
                                    .trim()
                                    .toLowerCase()
                                const present = presentByName.has(nameKey)
                                const key = String(
                                    spice.localId || spice._id || spice.name
                                )
                                return (
                                    <View key={key} style={styles.row}>
                                        <View style={styles.rowText}>
                                            <CustomText style={styles.name}>
                                                {spice.name}
                                            </CustomText>
                                            <CustomText style={styles.meta}>
                                                {present
                                                    ? 'Kaapissa'
                                                    : 'Ei kaapissa'}
                                                {spice.source === 'local'
                                                    ? ' · oma'
                                                    : ''}
                                            </CustomText>
                                        </View>
                                        <Switch
                                            value={present}
                                            disabled={
                                                disabled || busyKey === key
                                            }
                                            onValueChange={(value) =>
                                                handleToggle(spice, value)
                                            }
                                            trackColor={{
                                                false: '#D1D5DB',
                                                true: '#AE9CFC',
                                            }}
                                            // Web ignores thumbColor when on; defaults to teal #009688.
                                            activeTrackColor="#AE9CFC"
                                            activeThumbColor="#5844BB"
                                            thumbColor="#f4f3f4"
                                            ios_backgroundColor="#D1D5DB"
                                        />
                                    </View>
                                )
                            })}
                            {!displaySpices.length ? (
                                <CustomText style={styles.empty}>
                                    Ei mausteita
                                    {query ? ` haulla "${query}"` : ''}.
                                </CustomText>
                            ) : null}
                        </View>
                    )}
                </View>
            ) : null}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        marginTop: 16,
        marginBottom: 16,
        padding: 12,
        backgroundColor: '#fff',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#E9ECEF',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
    },
    headerText: {
        flex: 1,
    },
    title: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333',
    },
    summary: {
        fontSize: 13,
        color: '#666',
        marginTop: 2,
    },
    body: {
        marginTop: 10,
    },
    hint: {
        fontSize: 13,
        color: '#666',
        marginBottom: 10,
    },
    search: {
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        marginBottom: 10,
        backgroundColor: '#FAFAFA',
        color: '#111',
    },
    list: {
        gap: 4,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 8,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#E9ECEF',
    },
    rowText: {
        flex: 1,
        paddingRight: 12,
    },
    name: {
        fontSize: 15,
        fontWeight: '600',
        color: '#222',
    },
    meta: {
        fontSize: 12,
        color: '#777',
        marginTop: 2,
    },
    empty: {
        color: '#888',
        fontSize: 13,
        paddingVertical: 8,
    },
})

export default PantrySpicesSection
