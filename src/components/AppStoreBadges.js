import { Linking, Platform, StyleSheet, View } from 'react-native'
import Button from './Button'
import CustomText from './CustomText'

const APP_STORE_URL = String(
    process.env.EXPO_PUBLIC_APP_STORE_URL || ''
).trim()
const PLAY_STORE_URL = String(
    process.env.EXPO_PUBLIC_PLAY_STORE_URL || ''
).trim()

/**
 * Web-only App Store / Play badges. Hidden until store URLs are configured.
 */
const AppStoreBadges = ({ style, title = 'Lataa Arkiapuri' }) => {
    if (Platform.OS !== 'web') return null
    if (!APP_STORE_URL && !PLAY_STORE_URL) return null

    const openUrl = async (url) => {
        try {
            await Linking.openURL(url)
        } catch (error) {
            console.warn('Could not open store URL', error)
        }
    }

    return (
        <View style={[styles.wrap, style]}>
            <CustomText style={styles.title}>{title}</CustomText>
            <View style={styles.row}>
                {APP_STORE_URL ? (
                    <Button
                        title="App Store"
                        type="SECONDARY"
                        size="small"
                        onPress={() => openUrl(APP_STORE_URL)}
                        style={styles.button}
                    />
                ) : null}
                {PLAY_STORE_URL ? (
                    <Button
                        title="Google Play"
                        type="SECONDARY"
                        size="small"
                        onPress={() => openUrl(PLAY_STORE_URL)}
                        style={styles.button}
                    />
                ) : null}
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    wrap: {
        marginTop: 16,
        marginBottom: 8,
        padding: 14,
        backgroundColor: '#fff',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#E9ECEF',
    },
    title: {
        fontSize: 15,
        fontWeight: '600',
        color: '#333',
        marginBottom: 10,
    },
    row: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    button: {
        alignSelf: 'flex-start',
    },
})

export default AppStoreBadges
