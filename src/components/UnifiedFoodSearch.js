import axios from 'axios'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Platform, StyleSheet, View } from 'react-native'
import { useShowNutrition } from '../hooks/useShowNutrition'
import { useBarcodeScanner } from '../context/BarcodeScannerProvider'
import { getServerUrl } from '../utils/getServerUrl'
import { useResponsiveDimensions } from '../utils/responsive'
import storage from '../utils/storage'
import openFoodFactsApi from '../services/openFoodFactsApi'
import { addPantryItem } from '../services/collectionApi'
import MealIngredientQuantityModal from './MealIngredientQuantityModal'
import BarcodeProductReview from './BarcodeProductReview'
import { FOOD_SEARCH_TABS } from './FoodSearchSourceTabs'
import FoodSearchInputPanel from './FoodSearchInputPanel'
import {
    copyCatalogFood,
    fetchCatalogFoodItems,
} from '../services/catalogFoodApi'
import { fetchSpices } from '../services/spicesApi'
import {
    DEFAULT_SPICE_UNIT,
    ensureSpiceCategory,
    SPICE_CATEGORY,
} from '../utils/spiceItem'
import {
    applyIngredientQuantity,
    stripCatalogLocationQuantity,
} from '../utils/mealFoodItem'
import { DEFAULT_SERVINGS } from '../utils/mealServings'
import {
    dedupeFoodItems,
    filterLocalFoodItemsForQuery,
    getFoodSearchTabResults,
    normalizeOpenFoodFactsSearchResults,
} from '../utils/foodSearchDedupe'
import {
    buildShoppingListBarcodeReview,
    fetchBarcodeReviewPriceEstimate,
    mergeBarcodeReviewPriceEstimate,
} from '../utils/foodSearchBarcode'
import {
    FoodSearchLocalRow,
    FoodSearchOpenFoodFactsRow,
} from './FoodSearchResultRows'
import {
    buildGuestFoodItemFromOpenFoodFacts,
    mapOpenFoodFactsToFoodItemFields,
} from '../utils/openFoodFactsMapper'
import {
    buildOpenFoodFactsAddArgs,
    buildShoppingListItemFromOffAdd,
    parseBarcodeReviewConfirm,
} from '../utils/foodSearchOpenFoodFacts'

const UnifiedFoodSearch = ({
    onSelectItem,
    location = 'shopping-list',
    shoppingListId = null,
    mealId = null,
    pantryLocationId = null,
    allowDuplicates = false,
    onMealQuantityPromptChange,
    servings = DEFAULT_SERVINGS,
    autoOpenScanner = false,
    showBarcodeButton = true,
}) => {
    const { isDesktop } = useResponsiveDimensions()
    const { openBarcodeScanner } = useBarcodeScanner()
    const showNutrition = useShowNutrition()
    const [searchQuery, setSearchQuery] = useState('')
    const [localFoodItems, setLocalFoodItems] = useState([])
    const [openFoodFactsItems, setOpenFoodFactsItems] = useState([])
    const [filteredLocalItems, setFilteredLocalItems] = useState([])
    const [spiceItems, setSpiceItems] = useState([])
    const [catalogItems, setCatalogItems] = useState([])
    const [loading, setLoading] = useState(false)
    const [isListVisible, setIsListVisible] = useState(false)
    const [addedItems, setAddedItems] = useState(new Set())
    const [activeTab, setActiveTab] = useState(FOOD_SEARCH_TABS.ALL)
    const [pendingMealPick, setPendingMealPick] = useState(null)
    const [pendingBarcodeReview, setPendingBarcodeReview] = useState(null)
    const searchContainerRef = useRef(null)
    const searchTimeoutRef = useRef(null)
    const renderTimestampRef = useRef(Date.now())

    const onMealQuantityPromptChangeRef = useRef(onMealQuantityPromptChange)
    onMealQuantityPromptChangeRef.current = onMealQuantityPromptChange

    useEffect(() => {
        onMealQuantityPromptChangeRef.current?.(
            Boolean(pendingMealPick || pendingBarcodeReview)
        )
        return () => onMealQuantityPromptChangeRef.current?.(false)
    }, [pendingMealPick, pendingBarcodeReview])

    const handleBarcodeScannedRef = useRef(null)

    const openScanner = () => {
        openBarcodeScanner({
            onSuccess: (barcode) => handleBarcodeScannedRef.current?.(barcode),
        })
    }

    useEffect(() => {
        if (autoOpenScanner) {
            openScanner()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [autoOpenScanner])

    // Fetch local food items when component mounts
    useEffect(() => {
        fetchLocalFoodItems()
    }, [])

    // Search effect with debouncing
    useEffect(() => {
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current)
        }

        if (searchQuery.length >= 2) {
            // Clear previous results to prevent duplicates
            setFilteredLocalItems([])
            setOpenFoodFactsItems([])
            setSpiceItems([])
            setLoading(true)
            setIsListVisible(true)
            renderTimestampRef.current = Date.now()

            // Debounce search by 300ms
            searchTimeoutRef.current = setTimeout(() => {
                searchItems(searchQuery)
            }, 300)
        } else {
            setFilteredLocalItems([])
            setOpenFoodFactsItems([])
            setSpiceItems([])
            setIsListVisible(false)
            setLoading(false)
        }

        return () => {
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current)
            }
        }
    }, [searchQuery])

    // Click outside handler and cleanup
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                searchContainerRef.current &&
                !searchContainerRef.current.contains(event.target)
            ) {
                setIsListVisible(false)
                setSearchQuery('')
                setAddedItems(new Set())
            }
        }

        if (Platform.OS === 'web') {
            document.addEventListener('mousedown', handleClickOutside)
        }

        return () => {
            if (Platform.OS === 'web') {
                document.removeEventListener('mousedown', handleClickOutside)
            }
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current)
            }
        }
    }, [])

    const fetchLocalFoodItems = async () => {
        try {
            const token = await storage.getItem('userToken')
            if (!token) {
                setLocalFoodItems([])
                return
            }

            const response = await axios.get(getServerUrl('/food-items'), {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            })

            if (response.data.success) {
                setLocalFoodItems(dedupeFoodItems(response.data.foodItems || []))
            }
        } catch (error) {
            if (error?.response?.status !== 401) {
                console.error('Error fetching local food items:', error)
            }
            setLocalFoodItems([])
        }
    }

    const searchItems = async (query) => {
        if (query.length < 2) return

        renderTimestampRef.current = Date.now()

        try {
            setFilteredLocalItems(
                filterLocalFoodItemsForQuery(query, localFoodItems)
            )

            try {
                const spices = await fetchSpices(query)
                setSpiceItems(
                    (spices || []).map((spice) => ({
                        ...spice,
                        isSpice: true,
                        category: ensureSpiceCategory(
                            spice.category || [SPICE_CATEGORY],
                            true
                        ),
                        unit: spice.unit || DEFAULT_SPICE_UNIT,
                        // Avoid treating GlobalFoodItem ids as personal FoodItem ids.
                        _id: spice.localId || undefined,
                        foodId: spice.localId || undefined,
                        globalId: spice.globalId,
                        source: spice.source === 'local' ? 'local' : 'catalog',
                    }))
                )
            } catch (spiceError) {
                console.error('Error searching spices:', spiceError)
                setSpiceItems([])
            }

            try {
                const catalogFoods = await fetchCatalogFoodItems(query, {
                    isSpice: false,
                })
                setCatalogItems(
                    (catalogFoods || []).map((food) => ({
                        ...food,
                        globalId: String(food._id),
                        // Never treat GlobalFoodItem id as personal FoodItem id.
                        _id: undefined,
                        foodId: undefined,
                        source: 'catalog',
                    }))
                )
            } catch (catalogError) {
                console.error('Error searching catalog foods:', catalogError)
                setCatalogItems([])
            }

            if (activeTab === 'all' || activeTab === 'openfoodfacts') {
                try {
                    const data = await openFoodFactsApi.searchByText(
                        query,
                        1,
                        50
                    )

                    if (data.success) {
                        setOpenFoodFactsItems(
                            normalizeOpenFoodFactsSearchResults(
                                data.products || []
                            )
                        )
                    } else {
                        setOpenFoodFactsItems([])
                    }
                } catch (offError) {
                    console.error('Error searching Open Food Facts:', offError)
                    setOpenFoodFactsItems([])
                }
            } else {
                setOpenFoodFactsItems([])
            }
        } catch (error) {
            console.error('Error searching items:', error)
        } finally {
            setLoading(false)
        }
    }

    const emitSelectedItem = (item, meta = { alreadyAdded: false }) => {
        if (location === 'meal') {
            setPendingMealPick({
                item: stripCatalogLocationQuantity(item),
                meta,
            })
            setSearchQuery('')
            setIsListVisible(false)
            return
        }
        onSelectItem(item, meta)
    }

    const handleBarcodeScanned = async (barcode) => {
        setLoading(true)

        try {
            const data = await openFoodFactsApi.searchByBarcode(barcode)

            if (data.success && data.product) {
                if (location === 'shopping-list') {
                    const review = buildShoppingListBarcodeReview(
                        data.product,
                        barcode
                    )
                    setPendingBarcodeReview(review)
                    setSearchQuery('')
                    setIsListVisible(false)
                    const amount = await fetchBarcodeReviewPriceEstimate(review)
                    if (amount > 0) {
                        setPendingBarcodeReview((current) =>
                            mergeBarcodeReviewPriceEstimate(
                                current,
                                review,
                                amount
                            )
                        )
                    }
                } else {
                    Alert.alert(
                        'Tuote löytyi!',
                        `${data.product.name}\n${data.product.brands || ''}`,
                        [
                            {
                                text: 'Peruuta',
                                style: 'cancel',
                            },
                            {
                                text: 'Lisää listaan',
                                onPress: () =>
                                    addOpenFoodFactsProduct(data.product),
                            },
                        ]
                    )
                }
            } else {
                Alert.alert(
                    'Tuotetta ei löytynyt',
                    'Viivakoodi ei tuottanut tuloksia. Haluatko lisätä tuotteen manuaalisesti?',
                    [
                        {
                            text: 'Skannaa uudelleen',
                            onPress: openScanner,
                        },
                        {
                            text: 'Lisää manuaalisesti',
                            onPress: () => {
                                emitSelectedItem({
                                    name: `Tuote ${barcode}`,
                                    barcode: barcode,
                                    source: 'manual',
                                })
                            },
                        },
                        {
                            text: 'Sulje',
                            style: 'cancel',
                        },
                    ]
                )
            }
        } catch (error) {
            console.error('Error fetching product by barcode:', error)
            Alert.alert(
                'Virhe',
                'Tuotteen hakeminen epäonnistui. Yritä uudelleen.'
            )
        } finally {
            setLoading(false)
        }
    }
    handleBarcodeScannedRef.current = handleBarcodeScanned

    const addToPantry = async (foodItem, collectionData) => {
        try {
            if (!collectionData) {
                console.error('collectionData is undefined in addToPantry')
                throw new Error('Collection data is missing')
            }

            await addPantryItem({
                name: foodItem.name,
                quantity: collectionData.quantity || 1,
                unit: collectionData.unit || 'kpl',
                foodId: foodItem._id,
                category: foodItem.category || [],
                calories: foodItem.calories || 0,
                price: 0,
                addedFrom: 'pantry',
                locationId: collectionData.locationId || undefined,
            })
        } catch (error) {
            console.error('Error adding to pantry:', error)
            throw error
        }
    }

    const addOpenFoodFactsProduct = async (product, overrides = {}) => {
        try {
            const token = await storage.getItem('userToken')

            // Guest / not logged in: keep OFF product in local UI only
            if (!token) {
                const foodItem = buildGuestFoodItemFromOpenFoodFacts(
                    product,
                    location
                )
                emitSelectedItem(
                    {
                        ...foodItem,
                        name: overrides.name || foodItem.name,
                        quantity: overrides.quantity || foodItem.quantity,
                        unit: overrides.unit || foodItem.unit,
                        price: overrides.price || 0,
                        calories:
                            overrides.calories != null
                                ? overrides.calories
                                : foodItem.calories,
                        category: overrides.category || foodItem.category,
                    },
                    { alreadyAdded: false }
                )
                setSearchQuery('')
                setIsListVisible(false)
                return
            }

            // Persist OFF products immediately so meal save gets a real Mongo id
            // (avoids PUT /food-items/openfoodfacts-<barcode> 400 errors).
            if (location === 'meal') {
                const mapped = mapOpenFoodFactsToFoodItemFields(product)
                const barcode =
                    product.barcode || mapped.openFoodFactsData?.barcode
                if (!barcode) {
                    throw new Error('Product barcode is missing')
                }

                const data = await openFoodFactsApi.addToFoodItems(barcode, {
                    location: 'meal',
                    quantity: mapped.packageQuantity || 1,
                    unit: mapped.unit || 'kpl',
                    mealId,
                })

                if (!data.success || !data.foodItem) {
                    throw new Error(
                        data.message || 'Failed to add Open Food Facts product'
                    )
                }

                const foodItem = {
                    ...data.foodItem,
                    unit: data.foodItem.unit || mapped.unit || 'kpl',
                }

                emitSelectedItem(foodItem, { alreadyAdded: false })
                setSearchQuery('')
                setIsListVisible(false)
                return
            }

            // For other locations (shopping-list, pantry), use the API
            const { mapped, shoppingLine, apiBody } = buildOpenFoodFactsAddArgs(
                product,
                { location, overrides, shoppingListId, mealId }
            )
            const data = await openFoodFactsApi.addToFoodItems(
                product.barcode,
                apiBody
            )

            if (data.success) {
                // Now add to the specific collection using the same flow as manual addition
                if (
                    data.collectionData &&
                    data.collectionData.location === 'pantry'
                ) {
                    await addToPantry(data.foodItem, {
                        ...data.collectionData,
                        locationId: pantryLocationId,
                    })
                } else if (
                    data.collectionData &&
                    data.collectionData.location === 'shopping-list' &&
                    data.collectionData.shoppingListId
                ) {
                    // Parent (ShoppingListDetail) adds the row so it can
                    // detect duplicates and offer to increase quantity.
                    emitSelectedItem(
                        buildShoppingListItemFromOffAdd({
                            data,
                            product,
                            mapped,
                            shoppingLine,
                            overrides,
                        }),
                        { alreadyAdded: false }
                    )
                    setSearchQuery('')
                    setIsListVisible(false)
                    return
                } else {
                    console.error(
                        'Invalid collectionData:',
                        data.collectionData
                    )
                    throw new Error(
                        'Invalid collection data received from server'
                    )
                }
                // The FoodItem was already created AND already added to the
                // collection (pantry) above — the caller must NOT add it again.
                emitSelectedItem(data.foodItem, { alreadyAdded: true })
                setSearchQuery('')
                setIsListVisible(false)
            } else {
                Alert.alert(
                    'Virhe',
                    data.message || 'Tuotteen lisääminen epäonnistui.'
                )
            }
        } catch (error) {
            console.error('Error adding Open Food Facts product:', error)
            Alert.alert(
                'Virhe',
                error?.message ||
                    'Tuotteen lisääminen epäonnistui. Yritä uudelleen.'
            )
        }
    }

    const confirmBarcodeReview = async ({
        name,
        quantity,
        unit,
        price,
        priceIsEstimate,
        calories,
        category,
    }) => {
        const review = pendingBarcodeReview
        if (!review?.product) return
        const { details, renamed, manualItem } = parseBarcodeReviewConfirm({
            name,
            quantity,
            unit,
            price,
            priceIsEstimate,
            calories,
            category,
            review,
        })
        setPendingBarcodeReview(null)

        if (renamed && manualItem) {
            emitSelectedItem(manualItem, { alreadyAdded: false })
            setSearchQuery('')
            setIsListVisible(false)
            return
        }

        await addOpenFoodFactsProduct(review.product, details)
    }

    const selectionKeyForItem = (item) =>
        item?._id || item?.localId || item?.globalId || item?.name

    const finishLocalSelection = (item) => {
        const selectionKey = selectionKeyForItem(item)
        setAddedItems((prev) => new Set(prev).add(selectionKey))
        // Item is not yet in a collection — caller still adds it.
        emitSelectedItem(item, { alreadyAdded: false })

        setTimeout(() => {
            setSearchQuery('')
            setIsListVisible(false)
            if (allowDuplicates) {
                setAddedItems(new Set())
            }
        }, 500)
    }

    const handleSelectLocalItem = async (item) => {
        // For meal context: allow multiple selections but track for visual feedback
        // For other contexts: prevent duplicate selections
        const selectionKey = selectionKeyForItem(item)
        if (!allowDuplicates && addedItems.has(selectionKey)) return

        // Catalog rows are GlobalFoodItems — copy into personal catalog so
        // nutrition/image/OFF data is cloned (not bare find-or-create).
        if (item?.source === 'catalog' && item?.globalId) {
            try {
                setLoading(true)
                const foodItem = await copyCatalogFood(item.globalId)
                finishLocalSelection({
                    ...foodItem,
                    // Preserve spice/catalog display hints from the search row.
                    isSpice: item.isSpice ?? foodItem.isSpice,
                    unit: foodItem.unit || item.unit,
                })
                fetchLocalFoodItems()
            } catch (error) {
                console.error('Error copying catalog food:', error)
                Alert.alert(
                    'Virhe',
                    error?.response?.data?.message ||
                        error?.message ||
                        'Katalogituotteen kopiointi epäonnistui'
                )
            } finally {
                setLoading(false)
            }
            return
        }

        finishLocalSelection(item)
    }

    const handleSelectOpenFoodFactsItem = (item) => {
        addOpenFoodFactsProduct(item)
    }

    const renderLocalItem = ({ item }) => (
        <FoodSearchLocalRow
            item={item}
            showNutrition={showNutrition}
            isAdded={addedItems.has(selectionKeyForItem(item))}
            allowDuplicates={allowDuplicates}
            onPress={() => handleSelectLocalItem(item)}
        />
    )

    const renderOpenFoodFactsItem = ({ item }) => (
        <FoodSearchOpenFoodFactsRow
            item={item}
            showNutrition={showNutrition}
            onPress={() => handleSelectOpenFoodFactsItem(item)}
        />
    )

    const getFilteredData = () =>
        getFoodSearchTabResults(
            activeTab,
            filteredLocalItems,
            openFoodFactsItems,
            spiceItems,
            catalogItems
        )

    // Memoize the filtered data to prevent unnecessary re-renders
    const memoizedData = useMemo(() => {
        // Don't return any data if we're loading or have no search query
        if (loading || searchQuery.length < 2) {
            return []
        }

        const data = getFilteredData()
        // Freeze the data to prevent mutations and ensure each item has a stable reference
        return Object.freeze(
            data.map((item, index) =>
                Object.freeze({
                    ...item,
                    // Add a unique key with timestamp to prevent key conflicts across renders
                    __searchKey: `${renderTimestampRef.current}-${activeTab}-${index}-${item._id || item.globalId || item.barcode || item.name || 'unknown'}`,
                })
            )
        )
    }, [
        filteredLocalItems,
        openFoodFactsItems,
        spiceItems,
        catalogItems,
        activeTab,
        searchQuery,
        loading,
    ])

    // Memoize the renderItem function to prevent re-renders
    const memoizedRenderItem = useCallback(
        ({ item, index }) => {
            const isOpenFoodFacts = item.source === 'openfoodfacts'

            if (isOpenFoodFacts) {
                return (
                    <React.Fragment key={item.__searchKey || index}>
                        {renderOpenFoodFactsItem({ item })}
                    </React.Fragment>
                )
            }
            return (
                <React.Fragment key={item.__searchKey || index}>
                    {renderLocalItem({ item })}
                </React.Fragment>
            )
        },
        [addedItems]
    )

    return (
        <View
            style={[styles.container, isDesktop && styles.desktopContainer]}
            ref={searchContainerRef}
        >
            {pendingMealPick ? (
                <MealIngredientQuantityModal
                    visible
                    item={pendingMealPick.item}
                    servings={servings}
                    onCancel={() => setPendingMealPick(null)}
                    onConfirm={({ quantity, unit }) => {
                        const item = applyIngredientQuantity(
                            pendingMealPick.item,
                            quantity,
                            unit
                        )
                        const meta = pendingMealPick.meta
                        setPendingMealPick(null)
                        onSelectItem(item, meta)
                    }}
                />
            ) : null}
            {pendingBarcodeReview ? (
                <BarcodeProductReview
                    product={pendingBarcodeReview}
                    onCancel={() => setPendingBarcodeReview(null)}
                    onRescan={() => {
                        setPendingBarcodeReview(null)
                        openScanner()
                    }}
                    onConfirm={confirmBarcodeReview}
                />
            ) : null}
            {!pendingMealPick && !pendingBarcodeReview && (
                <FoodSearchInputPanel
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                    onFocusSearch={() =>
                        searchQuery.length >= 2 && setIsListVisible(true)
                    }
                    loading={loading}
                    showBarcodeButton={showBarcodeButton && !isDesktop}
                    onOpenScanner={openScanner}
                    isListVisible={isListVisible}
                    activeTab={activeTab}
                    onChangeTab={setActiveTab}
                    localCount={filteredLocalItems.length}
                    openFoodFactsCount={openFoodFactsItems.length}
                    spiceCount={spiceItems.length}
                    catalogCount={catalogItems.length}
                    results={memoizedData}
                    renderResult={memoizedRenderItem}
                    resultsKey={`results-${renderTimestampRef.current}`}
                />
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        position: 'relative',
        zIndex: 9998,
        width: '100%',
        alignSelf: 'center',
    },
    desktopContainer: {
        alignSelf: 'flex-start',
        width: '100%',
    },
})

export default UnifiedFoodSearch
