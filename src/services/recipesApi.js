import axios from 'axios'
import { getServerUrl } from '../utils/getServerUrl'
import storage from '../utils/storage'

/** Public cookbook list (no auth). */
export const fetchPublicRecipes = async (q = '') => {
    const query = q.trim()
        ? `?q=${encodeURIComponent(q.trim())}`
        : ''
    const response = await axios.get(getServerUrl(`/public/recipes${query}`), {
        timeout: 15000,
    })
    return response.data?.recipes || []
}

/** Public cookbook detail (no auth). */
export const fetchPublicRecipe = async (id) => {
    const response = await axios.get(
        getServerUrl(`/public/recipes/${encodeURIComponent(id)}`),
        { timeout: 15000 }
    )
    return response.data?.recipe || null
}

/** Copy published recipe into the signed-in user's meals. */
export const copyPublicRecipeToMeals = async (id) => {
    const token = await storage.getItem('userToken')
    if (!token) {
        const error = new Error('Kirjautuminen vaaditaan')
        error.code = 'AUTH_REQUIRED'
        throw error
    }
    const response = await axios.post(
        getServerUrl(`/catalog/meals/${encodeURIComponent(id)}/copy`),
        {},
        {
            headers: { Authorization: `Bearer ${token}` },
            timeout: 30000,
        }
    )
    return response.data?.meal || null
}
