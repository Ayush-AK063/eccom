import React, { useContext, useEffect, useState } from 'react'
import { FiChevronDown, FiX } from 'react-icons/fi'
import { FaStar } from 'react-icons/fa'
import { MyContext } from '../../App'
import { getData } from '../../utils/api'
import './style.css'

export const PRICE_MIN = 0
export const PRICE_MAX = 100000

const PRICE_RANGES = [[0, 499, 'Under ₹499'], [500, 999, '₹500 – ₹999'], [1000, 1999, '₹1,000 – ₹1,999'], [2000, PRICE_MAX, '₹2,000 & above']]
const RATINGS = [4, 3, 2]
const DISCOUNTS = [10, 25, 40, 50]

// "4★ & above" → API ko [4, 5]
export const ratingFrom = (list = []) => (list.length ? Math.min(...list) : 0)
const ratingList = (r) => (r ? [5, 4, 3, 2, 1].filter((x) => x >= r) : [])

const Section = ({ title, count, defaultOpen = true, children }) => {
    const [open, setOpen] = useState(defaultOpen)
    return (
        <div className='fBox'>
            <button type='button' onClick={() => setOpen(!open)} className='fBox__head'>
                <span>{title}{count > 0 && <em className='fBox__count'>{count}</em>}</span>
                <FiChevronDown className={`transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && <div className='fBox__body'>{children}</div>}
        </div>
    )
}

const Check = ({ checked, onChange, label, type = 'checkbox', name, right }) => (
    <label className='fCheck'>
        <input type={type} name={name} checked={checked} onChange={onChange} />
        <span className='flex-1'>{label}</span>
        {right}
    </label>
)

// Listing page ka filter sidebar. filters + setFilters parent (ProductListing) se.
const SideBar = ({ filters, setFilters, activeCount = 0, onClear, onClose }) => {
    const context = useContext(MyContext)
    const [sizes, setSizes] = useState([])
    const [price, setPrice] = useState({ min: '', max: '' })

    useEffect(() => {
        // Admin → Variant Options ka "Size"
        getData('/api/variantOption').then((res) => {
            const opt = (res?.data || []).find((o) => o.name?.toLowerCase() === 'size')
            setSizes((opt?.values || []).map((v) => v.value).filter(Boolean))
        })
    }, [])

    // Bahar se price badla (reset / chip hatana / URL) → inputs bhi
    useEffect(() => {
        setPrice({
            min: filters.minPrice > PRICE_MIN ? String(filters.minPrice) : '',
            max: filters.maxPrice < PRICE_MAX ? String(filters.maxPrice) : '',
        })
    }, [filters.minPrice, filters.maxPrice])

    const toggleValue = (key, value) => setFilters((prev) => {
        const list = prev[key] || []
        return { ...prev, [key]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value] }
    })

    // Root category: sub / third filter hata do taaki selection saaf rahe
    const toggleCategory = (id) => setFilters((prev) => ({
        ...prev, subCatId: [], thirdSubCatId: [],
        catId: prev.catId.includes(id) ? prev.catId.filter((v) => v !== id) : [...prev.catId, id],
    }))
    const toggleSub = (id) => setFilters((prev) => ({
        ...prev, thirdSubCatId: [],
        subCatId: prev.subCatId.includes(id) ? prev.subCatId.filter((v) => v !== id) : [...prev.subCatId, id],
    }))

    const setRange = (min, max) => setFilters((prev) => ({ ...prev, minPrice: min, maxPrice: max }))
    const applyPrice = (e) => {
        e.preventDefault()
        const min = price.min === '' ? PRICE_MIN : Math.max(0, Number(price.min))
        const max = price.max === '' ? PRICE_MAX : Math.max(min, Number(price.max))
        setRange(min, max)
    }

    const cats = context?.catData || []
    // Chuni hui root categories ki sub-categories
    const subs = cats.filter((c) => filters.catId.includes(c._id)).flatMap((c) => c.children || [])
    const rating = ratingFrom(filters.rating)

    return (
        <aside className='sideBar'>
            <div className='sideBar__head'>
                <span className='text-[16px] font-[700] text-gray-900'>Filters</span>
                <div className='flex items-center gap-3'>
                    {activeCount > 0 && <button type='button' onClick={onClear} className='text-[13px] font-[600] text-primary'>Clear all</button>}
                    {onClose && <button type='button' onClick={onClose} className='lg:hidden text-[18px] text-gray-600' aria-label='Close filters'><FiX /></button>}
                </div>
            </div>

            {cats.length > 0 && (
                <Section title='Category' count={filters.catId.length + filters.subCatId.length}>
                    <div className='fScroll'>
                        {cats.map((cat) => (
                            <Check key={cat._id} checked={filters.catId.includes(cat._id)} onChange={() => toggleCategory(cat._id)} label={cat.name} />
                        ))}
                    </div>
                    {subs.length > 0 && (
                        <div className='mt-2 pt-2 border-t border-dashed border-gray-200'>
                            <div className='text-[12px] font-[600] text-gray-500 mb-1'>Sub-category</div>
                            <div className='fScroll'>
                                {subs.map((s) => <Check key={s._id} checked={filters.subCatId.includes(s._id)} onChange={() => toggleSub(s._id)} label={s.name} />)}
                            </div>
                        </div>
                    )}
                </Section>
            )}

            <Section title='Price' count={filters.minPrice > PRICE_MIN || filters.maxPrice < PRICE_MAX ? 1 : 0}>
                <div className='flex flex-col gap-0.5'>
                    {PRICE_RANGES.map(([min, max, label]) => (
                        <Check key={label} type='radio' name='priceRange' label={label}
                            checked={filters.minPrice === min && filters.maxPrice === max}
                            onChange={() => setRange(min, max)} />
                    ))}
                </div>
                <form onSubmit={applyPrice} className='mt-2.5 flex items-center gap-2'>
                    <input type='number' min='0' value={price.min} onChange={(e) => setPrice((p) => ({ ...p, min: e.target.value }))} placeholder='Min ₹' className='fInput' />
                    <span className='text-gray-400'>–</span>
                    <input type='number' min='0' value={price.max} onChange={(e) => setPrice((p) => ({ ...p, max: e.target.value }))} placeholder='Max ₹' className='fInput' />
                    <button type='submit' className='h-[36px] px-3 rounded-md bg-gray-900 text-white text-[13px] font-[600] shrink-0'>Go</button>
                </form>
            </Section>

            <Section title='Customer rating' count={rating ? 1 : 0}>
                {RATINGS.map((r) => (
                    <Check key={r} type='radio' name='rating' checked={rating === r}
                        onChange={() => setFilters((prev) => ({ ...prev, rating: ratingList(r) }))}
                        label={<span className='inline-flex items-center gap-1'>{r}<FaStar className='text-amber-500 text-[12px]' /> & above</span>} />
                ))}
                {rating > 0 && <button type='button' onClick={() => setFilters((prev) => ({ ...prev, rating: [] }))} className='mt-1 text-[12px] text-gray-500 hover:text-primary'>Any rating</button>}
            </Section>

            <Section title='Discount' count={filters.minDiscount ? 1 : 0}>
                {DISCOUNTS.map((d) => (
                    <Check key={d} type='radio' name='discount' checked={filters.minDiscount === d}
                        onChange={() => setFilters((prev) => ({ ...prev, minDiscount: d }))} label={`${d}% or more`} />
                ))}
                {filters.minDiscount > 0 && <button type='button' onClick={() => setFilters((prev) => ({ ...prev, minDiscount: 0 }))} className='mt-1 text-[12px] text-gray-500 hover:text-primary'>Any discount</button>}
            </Section>

            {sizes.length > 0 && (
                <Section title='Size' count={filters.size.length}>
                    <div className='flex flex-wrap gap-2'>
                        {sizes.map((s) => (
                            <button key={s} type='button' onClick={() => toggleValue('size', s)}
                                className={`min-w-[40px] h-[34px] px-2.5 rounded-md border text-[13px] font-[500] transition-colors ${filters.size.includes(s) ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-200 text-gray-700 hover:border-gray-400'}`}>
                                {s}
                            </button>
                        ))}
                    </div>
                </Section>
            )}

            <Section title='Availability' count={filters.availability.length}>
                <Check checked={filters.availability.includes('inStock')} onChange={() => toggleValue('availability', 'inStock')} label='In stock' />
                <Check checked={filters.availability.includes('outOfStock')} onChange={() => toggleValue('availability', 'outOfStock')} label='Out of stock' />
            </Section>
        </aside>
    )
}

export default SideBar
