import { Platform } from 'react-native'

/**
 * Set document title + meta description on web for SEO pages.
 * No-op on native.
 */
export const setWebPageMeta = ({ title, description } = {}) => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return

    if (title) {
        document.title = title
    }

    const desc = String(description || '').trim()
    if (!desc) return

    let meta = document.querySelector('meta[name="description"]')
    if (!meta) {
        meta = document.createElement('meta')
        meta.setAttribute('name', 'description')
        document.head.appendChild(meta)
    }
    meta.setAttribute('content', desc)
}

export const clearWebPageMeta = (fallbackTitle = 'Arkiapuri') => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return
    document.title = fallbackTitle
}
