import { useCallback, useState } from 'react'
import { useFocusEffect } from '@react-navigation/native'
import { format, isToday, isTomorrow, parseISO, startOfDay } from 'date-fns'
import { fi } from 'date-fns/locale'
import axios from '../api/client'
import { useLogin } from '../context/LoginProvider'
import { fetchPublicRecipes } from '../services/recipesApi'
import { parsePantryFetchResponse } from '../utils/pantryFetch'
import { getServerUrl } from '../utils/getServerUrl'
import storage from '../utils/storage'

const toDayKey = (value) => {
    try {
        const date = value instanceof Date ? value : new Date(value)
        if (Number.isNaN(date.getTime())) return null
        return format(date, 'yyyy-MM-dd')
    } catch {
        return null
    }
}

const labelForDayKey = (dayKey) => {
    if (!dayKey) return ''
    const date = parseISO(dayKey)
    if (isToday(date)) return 'Tänään'
    if (isTomorrow(date)) return 'Huomenna'
    return format(date, 'EEEE d.M.', { locale: fi })
}

/**
 * Aggregates home-screen insight data (today's meals, pantry, lists, recipes).
 */
const useHomeDashboard = () => {
    const { isLoggedIn } = useLogin()
    const [loading, setLoading] = useState(true)
    const [todaysMeals, setTodaysMeals] = useState([])
    const [nextMealDayLabel, setNextMealDayLabel] = useState('')
    const [mealCount, setMealCount] = useState(0)
    const [pantryItemCount, setPantryItemCount] = useState(0)
    const [removalSuggestionCount, setRemovalSuggestionCount] = useState(0)
    const [shoppingListCount, setShoppingListCount] = useState(0)
    const [shoppingItemCount, setShoppingItemCount] = useState(0)
    const [featuredRecipes, setFeaturedRecipes] = useState([])

    const load = useCallback(async () => {
        setLoading(true)
        try {
            const recipesPromise = fetchPublicRecipes('').then((rows) =>
                (rows || []).slice(0, 8)
            )

            if (!isLoggedIn) {
                const recipes = await recipesPromise
                setFeaturedRecipes(recipes)
                setTodaysMeals([])
                setNextMealDayLabel('')
                setMealCount(0)
                setPantryItemCount(0)
                setRemovalSuggestionCount(0)
                setShoppingListCount(0)
                setShoppingItemCount(0)
                return
            }

            const token = await storage.getItem('userToken')
            if (!token) {
                const recipes = await recipesPromise
                setFeaturedRecipes(recipes)
                return
            }

            const headers = { Authorization: `Bearer ${token}` }
            const [mealsRes, pantryRes, listsRes, recipes] = await Promise.all([
                axios.get(getServerUrl('/meals'), { headers }).catch(() => null),
                axios.get(getServerUrl('/pantry'), { headers }).catch(() => null),
                axios
                    .get(getServerUrl('/shopping-lists'), { headers })
                    .catch(() => null),
                recipesPromise.catch(() => []),
            ])

            setFeaturedRecipes(recipes || [])

            const meals = mealsRes?.data?.success
                ? mealsRes.data.meals || []
                : []
            setMealCount(meals.length)

            const todayKey = format(startOfDay(new Date()), 'yyyy-MM-dd')
            const byDay = new Map()

            meals.forEach((meal) => {
                const dates = []
                // Match useMealCalendar: eating dates win; cooking date is fallback only.
                if (
                    Array.isArray(meal.plannedEatingDates) &&
                    meal.plannedEatingDates.length > 0
                ) {
                    meal.plannedEatingDates.forEach((d) => {
                        const key = toDayKey(d)
                        if (key) dates.push(key)
                    })
                } else if (meal.plannedCookingDate) {
                    const key = toDayKey(meal.plannedCookingDate)
                    if (key) dates.push(key)
                }
                dates.forEach((key) => {
                    if (!byDay.has(key)) byDay.set(key, [])
                    byDay.get(key).push(meal)
                })
            })

            const todayMeals = byDay.get(todayKey) || []
            if (todayMeals.length) {
                setTodaysMeals(todayMeals.slice(0, 3))
                setNextMealDayLabel('Tänään')
            } else {
                const upcoming = [...byDay.keys()]
                    .filter((key) => key >= todayKey)
                    .sort()
                const nextKey = upcoming[0]
                if (nextKey) {
                    setTodaysMeals((byDay.get(nextKey) || []).slice(0, 3))
                    setNextMealDayLabel(labelForDayKey(nextKey))
                } else {
                    setTodaysMeals([])
                    setNextMealDayLabel('')
                }
            }

            if (pantryRes?.data?.success) {
                const parsed = parsePantryFetchResponse(pantryRes.data)
                setPantryItemCount(parsed.items?.length || 0)
                setRemovalSuggestionCount(
                    parsed.removalSuggestions?.length || 0
                )
            } else {
                setPantryItemCount(0)
                setRemovalSuggestionCount(0)
            }

            const lists = listsRes?.data?.success
                ? listsRes.data.shoppingLists || []
                : []
            setShoppingListCount(lists.length)
            setShoppingItemCount(
                lists.reduce(
                    (sum, list) => sum + (list.items?.length || 0),
                    0
                )
            )
        } catch (error) {
            console.error('Home dashboard load failed:', error)
        } finally {
            setLoading(false)
        }
    }, [isLoggedIn])

    useFocusEffect(
        useCallback(() => {
            load()
        }, [load])
    )

    return {
        loading,
        isLoggedIn,
        todaysMeals,
        nextMealDayLabel,
        mealCount,
        pantryItemCount,
        removalSuggestionCount,
        shoppingListCount,
        shoppingItemCount,
        featuredRecipes,
        refresh: load,
    }
}

export default useHomeDashboard
