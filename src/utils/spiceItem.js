/**
 * Helpers for spice-marked food / pantry / shopping rows.
 */

export const SPICE_CATEGORY = 'Mausteet'
export const DEFAULT_SPICE_UNIT = 'tl'

export const categoryIncludesSpice = (category) =>
    Array.isArray(category) &&
    category.some(
        (value) =>
            typeof value === 'string' &&
            value.trim().toLowerCase() === SPICE_CATEGORY.toLowerCase()
    )

export const isSpiceItem = (item) =>
    Boolean(item?.isSpice) || categoryIncludesSpice(item?.category)

export const ensureSpiceCategory = (category, isSpice = false) => {
    const next = Array.isArray(category) ? [...category] : []
    if (!(isSpice || categoryIncludesSpice(next))) return next
    if (!categoryIncludesSpice(next)) next.push(SPICE_CATEGORY)
    return next
}
