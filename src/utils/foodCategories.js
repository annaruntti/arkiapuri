import categoriesData from '../data/categories.json'

/** Full category tree used by food-item forms. */
export const getCategoryTree = () => categoriesData

/**
 * Resolve a category id (or nested child id) to a display name.
 * Falls back to the raw id/name when unknown.
 */
export const getCategoryDisplayName = (
    id,
    categories = getCategoryTree()
) => {
    if (id == null || id === '') return ''
    const needle = String(id).trim()
    for (const category of categories) {
        if (String(category.id) === needle) return category.name
        const subcategory = category.children?.find(
            (child) => String(child.id) === needle
        )
        if (subcategory) return subcategory.name
    }
    const composite = needle.match(/^(.+)-(\d+)$/)
    if (composite) {
        const parent = categories.find(
            (category) => String(category.id) === composite[1]
        )
        const child = parent?.children?.find(
            (entry) => String(entry.id) === composite[2]
        )
        if (child) return child.name
    }
    return needle
}

/** Resolve a display name back to a subcategory/category id. */
export const getCategoryIdByName = (
    name,
    categories = getCategoryTree()
) => {
    if (name == null || name === '') return name
    for (const category of categories) {
        const subcategory = category.children?.find(
            (child) => child.name === name
        )
        if (subcategory) return subcategory.id
        if (category.name === name) return category.id
    }
    return name
}

/** Normalize a category entry (id, name, or object) to a display name. */
export const toCategoryDisplayName = (entry, categories = getCategoryTree()) => {
    if (entry && typeof entry === 'object') {
        return (
            entry.name ||
            getCategoryDisplayName(
                entry.subcategoryId ?? entry.id ?? entry._id,
                categories
            )
        )
    }
    return getCategoryDisplayName(entry, categories)
}

/**
 * Normalize form category values (ids, objects, JSON strings) into name strings.
 */
export const processFormCategories = (categoryInput) => {
    if (!categoryInput) return []

    const toName = (item) => {
        if (typeof item === 'string') return getCategoryDisplayName(item)
        if (item && typeof item === 'object' && item.name) return item.name
        return getCategoryDisplayName(item)
    }

    if (Array.isArray(categoryInput)) {
        return categoryInput
            .map(toName)
            .filter((name) => name && String(name).trim() !== '')
    }

    if (typeof categoryInput === 'string') {
        try {
            const parsed = JSON.parse(categoryInput)
            if (Array.isArray(parsed)) {
                return parsed
                    .map(toName)
                    .filter((name) => name && String(name).trim() !== '')
            }
        } catch {
            // treat as single category id/name
        }
        const name = getCategoryDisplayName(categoryInput)
        return name && String(name).trim() !== '' ? [name] : []
    }

    return []
}

/** Category names for a list subtitle. Ids resolve to names; units are not included. */
export const formatFoodCategoryLabel = (category) =>
    [...new Set(processFormCategories(category))].join(', ')

/** Preferred section order when an item has multiple food categories. */
export const FOOD_CATEGORY_PRIORITY = [
    'Pakasteet',
    'Säilykkeet',
    'Maitotuotteet',
    'Kala',
    'Liha',
    'Kasviproteiinit',
    'Kasvikset',
    'Kuiva-aineet',
    'Juomat',
    'Mausteet',
    'Valmisateriat',
    'Leivontatarvikkeet',
    'Kuivatuotteet',
    'Jääkaappituotteet',
]

/** Product categories used in pantry / shopping list grouping and filters. */
export const getFoodProductCategories = () =>
    categoriesData.find((cat) => cat.id === 'ingredients')?.children || []

export const categoryMatches = (itemCategory, category) => {
    const value = String(itemCategory)
    return (
        value === String(category.id) ||
        value.toLowerCase() === String(category.name).toLowerCase()
    )
}

export const resolveFoodCategorySection = (
    item,
    categories = getFoodProductCategories()
) => {
    if (!item?.category || item.category.length === 0) return null

    for (const priorityName of FOOD_CATEGORY_PRIORITY) {
        const category = categories.find((cat) => cat.name === priorityName)
        if (!category) continue
        if (item.category.some((itemCat) => categoryMatches(itemCat, category))) {
            return category.name
        }
    }

    for (const category of categories) {
        if (item.category.some((itemCat) => categoryMatches(itemCat, category))) {
            return category.name
        }
    }

    return null
}

export const groupItemsByFoodCategory = (items) => {
    const categories = getFoodProductCategories()
    const grouped = {}
    const uncategorized = []

    items.forEach((item) => {
        const sectionName = resolveFoodCategorySection(item, categories)
        if (sectionName) {
            if (!grouped[sectionName]) grouped[sectionName] = []
            grouped[sectionName].push(item)
        } else {
            uncategorized.push(item)
        }
    })

    const sections = Object.keys(grouped)
        .sort()
        .map((title) => ({
            title,
            data: grouped[title],
        }))

    if (uncategorized.length > 0) {
        sections.push({
            title: 'Muut',
            data: uncategorized,
        })
    }

    return sections
}
