import axios from 'axios'
import { getServerUrl } from '../utils/getServerUrl'
import { getAuthHeaders } from './foodItemApi'

export const fetchSpices = async (q = '') => {
    const headers = await getAuthHeaders()
    const query = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''
    const response = await axios.get(getServerUrl(`/spices${query}`), {
        headers,
    })
    if (!response.data?.success) {
        throw new Error(response.data?.message || 'Mausteiden haku epäonnistui')
    }
    return response.data.spices || []
}
