import { useEffect, useMemo, useState } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { MaterialIcons } from '@expo/vector-icons'
import CustomText from './CustomText'
import Button from './Button'
import ListItem from './ListItem'
import ResponsiveModal from './ResponsiveModal'
import { buttonStyles } from '../styles/formStyles'
import { useResponsiveDimensions } from '../utils/responsive'
import { removalReasonLabel } from '../utils/pantryLocations'

const PantryRemovalSuggestionsModal = ({
    visible,
    onClose,
    suggestions = [],
    submitting = false,
    onRemove,
    onKeep,
}) => {
    const { isTablet } = useResponsiveDimensions()
    const [selectedIds, setSelectedIds] = useState([])

    useEffect(() => {
        if (!visible) return
        setSelectedIds(suggestions.map((suggestion) => String(suggestion.itemId)))
    }, [visible, suggestions])

    const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds])

    const toggle = (itemId) => {
        const id = String(itemId)
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id]
        )
    }

    const selectedSuggestions = suggestions.filter((suggestion) =>
        selectedSet.has(String(suggestion.itemId))
    )
    const keptSuggestions = suggestions.filter(
        (suggestion) => !selectedSet.has(String(suggestion.itemId))
    )

    return (
        <ResponsiveModal
            visible={visible}
            onClose={onClose}
            title="Poistoehdotukset"
        >
            <CustomText style={styles.hint}>
                Valitse tuotteet, jotka poistetaan pentteristä. Valitsematta
                jätetyt pidetään, eikä ehdotusta näytetä uudelleen ennen kuin
                tilanne muuttuu.
            </CustomText>
            <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
                {suggestions.map((suggestion) => {
                    const id = String(suggestion.itemId)
                    const selected = selectedSet.has(id)
                    return (
                        <ListItem
                            key={id}
                            style={styles.listItem}
                            selected={selected}
                            onPress={() => toggle(id)}
                            leading={
                                <MaterialIcons
                                    name={
                                        selected
                                            ? 'check-box'
                                            : 'check-box-outline-blank'
                                    }
                                    size={24}
                                    color="#000000"
                                />
                            }
                            title={
                                suggestion.quantity
                                    ? `${suggestion.itemName} · ${suggestion.quantity} ${suggestion.unit || ''}`
                                    : suggestion.itemName
                            }
                            subtitle={removalReasonLabel(suggestion)}
                        />
                    )
                })}
            </ScrollView>
            <View style={isTablet ? buttonStyles.actionsRow : styles.actions}>
                <Button
                    title={
                        submitting
                            ? 'Päivitetään...'
                            : `Poista valitut (${selectedSuggestions.length})`
                    }
                    onPress={() => onRemove?.(selectedSuggestions)}
                    disabled={submitting || selectedSuggestions.length === 0}
                    style={isTablet ? buttonStyles.contentButton : undefined}
                />
                <Button
                    type="SECONDARY"
                    title={
                        keptSuggestions.length > 0
                            ? `Pidä pentterissä (${keptSuggestions.length})`
                            : 'Pidä pentterissä'
                    }
                    onPress={() => onKeep?.(keptSuggestions)}
                    disabled={submitting || keptSuggestions.length === 0}
                    style={isTablet ? buttonStyles.contentButton : undefined}
                />
            </View>
        </ResponsiveModal>
    )
}

const styles = StyleSheet.create({
    hint: {
        color: '#555',
        marginBottom: 12,
    },
    list: {
        maxHeight: 360,
    },
    listContent: {
        gap: 10,
        paddingBottom: 8,
    },
    listItem: {
        marginBottom: 0,
    },
    actions: {
        gap: 10,
        marginTop: 12,
        paddingBottom: 8,
    },
})

export default PantryRemovalSuggestionsModal
