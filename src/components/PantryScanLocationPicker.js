import { StyleSheet, View } from 'react-native'
import CustomText from './CustomText'
import ListItem from './ListItem'
import ResponsiveModal from './ResponsiveModal'
import { LOCATION_TYPE_LABELS } from '../utils/pantryLocations'

const PantryScanLocationPicker = ({
    visible,
    onClose,
    locations = [],
    onSelect,
}) => (
    <ResponsiveModal
        visible={visible}
        onClose={onClose}
        title="Minkä paikan kuvaat?"
    >
        <CustomText style={styles.hint}>
            Skannaus ehdottaa lisäyksiä ja poistoja vain valitulle paikalle.
        </CustomText>
        <View style={styles.list}>
            {locations.map((location) => (
                <ListItem
                    key={String(location._id)}
                    style={styles.listItem}
                    title={location.name}
                    subtitle={
                        (LOCATION_TYPE_LABELS[location.type] ||
                            location.type) === location.name
                            ? undefined
                            : LOCATION_TYPE_LABELS[location.type] ||
                              location.type
                    }
                    onPress={() => onSelect?.(location)}
                />
            ))}
        </View>
    </ResponsiveModal>
)

const styles = StyleSheet.create({
    hint: {
        color: '#555',
        marginBottom: 12,
    },
    list: {
        gap: 10,
        paddingBottom: 8,
    },
    listItem: {
        marginBottom: 0,
    },
})

export default PantryScanLocationPicker
