import axios from 'axios'
import { getServerUrl } from '../utils/getServerUrl'
import storage from '../utils/storage'

/**
 * Search published GlobalFoodItems (non-spice by default).
 * Requires auth — returns [] when logged out.
 */
export const fetchCatalogFoodItems = async (q = '', { isSpice } = {}) => {
    const token = await storage.getItem('userToken')
    if (!token) return []

    const params = new URLSearchParams()
    if (q.trim()) params.set('q', q.trim())
    if (isSpice === true) params.set('isSpice', 'true')
    if (isSpice === false) params.set('isSpice', 'false')
    const qs = params.toString() ? `?${params.toString()}` : ''

    const response = await axios.get(getServerUrl(`/catalog/food-items${qs}`), {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 15000,
    })
    return response.data?.foodItems || []
}

/**
 * Copy a published GlobalFoodItem into the signed-in user's personal catalog
 * (nutrition, image, OFF data included).
 */
export const copyCatalogFood = async (globalId) => {
    const token = await storage.getItem('userToken')
    if (!token) {
        const error = new Error('Kirjautuminen vaaditaan')
        error.code = 'AUTH_REQUIRED'
        throw error
    }
    const response = await axios.post(
        getServerUrl(
            `/catalog/food-items/${encodeURIComponent(globalId)}/copy`
        ),
        {},
        {
            headers: { Authorization: `Bearer ${token}` },
            timeout: 30000,
        }
    )
    if (!response.data?.success || !response.data?.foodItem) {
        throw new Error(
            response.data?.message || 'Katalogituotteen kopiointi epäonnistui'
        )
    }
    return response.data.foodItem
}
