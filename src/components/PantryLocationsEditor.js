import { useEffect, useState } from 'react'
import {
    Alert,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native'
import CustomText from './CustomText'
import Button from './Button'
import ListItem from './ListItem'
import ResponsiveModal from './ResponsiveModal'
import { buttonStyles } from '../styles/formStyles'
import { useResponsiveDimensions } from '../utils/responsive'
import {
    LOCATION_TYPE_LABELS,
    PANTRY_LOCATION_TYPES,
    nextLocationName,
} from '../utils/pantryLocations'

const TypeChip = ({ type, selected, onPress }) => (
    <TouchableOpacity
        onPress={onPress}
        style={[styles.typeChip, selected && styles.typeChipSelected]}
    >
        <CustomText
            style={[styles.typeChipText, selected && styles.typeChipTextSelected]}
        >
            {LOCATION_TYPE_LABELS[type]}
        </CustomText>
    </TouchableOpacity>
)

const PantryLocationsEditor = ({
    visible,
    onClose,
    locations = [],
    onAdd,
    onRename,
    onDelete,
}) => {
    const { isTablet } = useResponsiveDimensions()
    const [newType, setNewType] = useState('cupboard')
    const [newName, setNewName] = useState('')
    const [editingId, setEditingId] = useState(null)
    const [editingName, setEditingName] = useState('')

    useEffect(() => {
        if (!visible) {
            setNewType('cupboard')
            setNewName('')
            setEditingId(null)
            setEditingName('')
        }
    }, [visible])

    const handleAdd = async () => {
        const name = newName.trim() || nextLocationName(newType, locations)
        await onAdd?.({ type: newType, name })
        setNewName('')
        setNewType('cupboard')
    }

    const startRename = (location) => {
        setEditingId(String(location._id))
        setEditingName(location.name)
    }

    const saveRename = async (location) => {
        const name = editingName.trim()
        if (!name) return
        await onRename?.(location._id, { name })
        setEditingId(null)
        setEditingName('')
    }

    const confirmDelete = (location) => {
        Alert.alert(
            'Poista säilytyspaikka',
            `Poistetaanko "${location.name}"? Tuotteet jäävät pentteriin ilman sijaintia.`,
            [
                { text: 'Peruuta', style: 'cancel' },
                {
                    text: 'Poista',
                    style: 'destructive',
                    onPress: () => onDelete?.(location._id),
                },
            ]
        )
    }

    return (
        <ResponsiveModal
            visible={visible}
            onClose={onClose}
            title="Säilytyspaikat"
        >
            <ScrollView contentContainerStyle={styles.content}>
                <CustomText style={styles.hint}>
                    Jaa pentteri jääkaappiin, pakastimeen ja kuivakaappeihin.
                    Voit lisätä useita saman tyyppisiä paikkoja.
                </CustomText>
                {locations.map((location) => {
                    const isEditing = editingId === String(location._id)
                    const typeLabel =
                        LOCATION_TYPE_LABELS[location.type] || location.type
                    return (
                        <ListItem
                            key={String(location._id)}
                            style={styles.listItem}
                            title={
                                isEditing ? (
                                    <TextInput
                                        style={styles.input}
                                        value={editingName}
                                        onChangeText={setEditingName}
                                        autoFocus
                                    />
                                ) : (
                                    location.name
                                )
                            }
                            subtitle={
                                <View>
                                    {!isEditing && typeLabel !== location.name ? (
                                        <CustomText style={styles.type}>
                                            {typeLabel}
                                        </CustomText>
                                    ) : null}
                                    <TouchableOpacity
                                        onPress={() =>
                                            isEditing
                                                ? saveRename(location)
                                                : startRename(location)
                                        }
                                    >
                                        <CustomText style={styles.link}>
                                            {isEditing
                                                ? 'Tallenna'
                                                : 'Nimeä uudelleen'}
                                        </CustomText>
                                    </TouchableOpacity>
                                </View>
                            }
                            onDelete={() => confirmDelete(location)}
                            deleteAccessibilityLabel={`Poista ${location.name}`}
                        />
                    )
                })}

                <CustomText style={styles.sectionLabel}>Lisää uusi säilytyspaikka</CustomText>
                <View style={styles.typeRow}>
                    {PANTRY_LOCATION_TYPES.map((type) => (
                        <TypeChip
                            key={type}
                            type={type}
                            selected={newType === type}
                            onPress={() => {
                                setNewType(type)
                                if (!newName.trim()) {
                                    setNewName(nextLocationName(type, locations))
                                }
                            }}
                        />
                    ))}
                </View>
                <TextInput
                    style={styles.input}
                    value={newName}
                    onChangeText={setNewName}
                    placeholder={nextLocationName(newType, locations)}
                />
                <Button
                    title="Lisää uusi säilytyspaikka"
                    onPress={handleAdd}
                    style={isTablet ? buttonStyles.contentButton : undefined}
                />
            </ScrollView>
        </ResponsiveModal>
    )
}

const styles = StyleSheet.create({
    content: {
        paddingBottom: 16,
        gap: 10,
    },
    hint: {
        color: '#555',
        marginBottom: 4,
    },
    listItem: {
        marginBottom: 0,
    },
    type: {
        color: '#666',
        fontSize: 14,
        marginBottom: 2,
    },
    link: {
        color: '#5844BB',
        fontWeight: '600',
        marginTop: 2,
    },
    sectionLabel: {
        fontWeight: '700',
        marginTop: 8,
    },
    typeRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    typeChip: {
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 16,
        backgroundColor: '#eee',
    },
    typeChipSelected: {
        backgroundColor: '#AE9CFC',
    },
    typeChipText: {
        fontWeight: '600',
        fontSize: 13,
    },
    typeChipTextSelected: {
        color: '#000',
    },
    input: {
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        paddingHorizontal: 10,
        paddingVertical: 8,
        backgroundColor: '#fff',
        fontSize: 16,
    },
})

export default PantryLocationsEditor
