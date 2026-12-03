import React, { useContext, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { FiChevronRight, FiChevronLeft, FiFilter, FiGrid, FiList, FiX } from 'react-icons/fi'
import SideBar, { PRICE_MIN, PRICE_MAX, ratingFrom } from '../../components/sideBar'
import ProductItem from '../../components/ProductItem'
import ProductItemListView from '../../components/ProductItemListView'
import { postData } from '../../utils/api'
import { MyContext } from '../../App'

const PER_PAGE = 12

const emptyFilters = () => ({
  catId: [],
  subCatId: [],
  thirdSubCatId: [],
  minPrice: PRICE_MIN,
  maxPrice: PRICE_MAX,
  rating: [],
  availability: [],
  size: [],
  minDiscount: 0,
  search: '',
})

const sortOptions = [
  { label: 'Relevance', sortBy: '', order: '' },
  { label: 'Newest first', sortBy: 'createdAt', order: 'desc' },
  { label: 'Price: low to high', sortBy: 'price', order: 'asc' },
  { label: 'Price: high to low', sortBy: 'price', order: 'desc' },
  { label: 'Biggest discount', sortBy: 'discount', order: 'desc' },
  { label: 'Top rated', sortBy: 'rating', order: 'desc' },
  { label: 'Name: A to Z', sortBy: 'name', order: 'asc' },
]

// Category tree mein id dhoondho (breadcrumb / chips ke naam ke liye)
const findCatName = (tree = [], id) => {
  for (const cat of tree) {
    if (cat._id === id) return cat.name
    const found = findCatName(cat.children, id)
    if (found) return found
  }
  return null
}

const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`

// 1 … 4 5 [6] 7 8 … 20
const pageList = (page, total) => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const out = [1]
  const from = Math.max(2, page - 1), to = Math.min(total - 1, page + 1)
  if (from > 2) out.push('…')
  for (let i = from; i <= to; i++) out.push(i)
  if (to < total - 1) out.push('…')
  out.push(total)
  return out
}

const ProductListing = () => {
  const [view, setView] = useState('grid')
  const [filters, setFilters] = useState(emptyFilters)
  const [sortIndex, setSortIndex] = useState(0)
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ products: [], total: 0, totalPages: 0 })
  const [isLoading, setIsLoading] = useState(true)
  const [showFilters, setShowFilters] = useState(false) // mobile drawer

  const context = useContext(MyContext)
  const location = useLocation()

  // URL (?catId= / ?subCatId= / ?thirdSubCatId= / ?q= / price) badle to filters reset karke wahi lagao
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const next = emptyFilters()
    if (params.get('catId')) next.catId = [params.get('catId')]
    if (params.get('subCatId')) next.subCatId = [params.get('subCatId')]
    if (params.get('thirdSubCatId')) next.thirdSubCatId = [params.get('thirdSubCatId')]
    if (params.get('q')) next.search = params.get('q').trim()
    // Home ke 'Deals under ₹X' tiles se
    if (params.get('maxPrice') && !isNaN(+params.get('maxPrice'))) next.maxPrice = +params.get('maxPrice')
    if (params.get('minPrice') && !isNaN(+params.get('minPrice'))) next.minPrice = +params.get('minPrice')
    setFilters(next)
    setPage(1)
    window.scrollTo(0, 0)
  }, [location.search])

  // Filters / sort / page badle to products dobara lao
  useEffect(() => {
    let ignore = false
    setIsLoading(true)
    const { sortBy, order } = sortOptions[sortIndex]
    postData('/api/product/filters', { ...filters, sortBy, order, page, limit: PER_PAGE }).then((res) => {
      if (ignore) return
      setData(res?.error === false
        ? { products: res.products || [], total: res.total || 0, totalPages: res.totalPages || 0 }
        : { products: [], total: 0, totalPages: 0 })
      setIsLoading(false)
    })
    return () => { ignore = true }
  }, [filters, sortIndex, page])

  // Mobile drawer khula ho to peeche scroll band
  useEffect(() => {
    document.body.style.overflow = showFilters ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [showFilters])

  // Sidebar se filter change → page 1 se shuru
  const updateFilters = (updater) => {
    setFilters((prev) => (typeof updater === 'function' ? updater(prev) : updater))
    setPage(1)
  }
  // Search (URL se aaya) rakho, baaki sab saaf
  const clearAll = () => updateFilters((prev) => ({ ...emptyFilters(), search: prev.search }))

  const goPage = (p) => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }) }

  const cats = context?.catData
  const selectedId = filters.thirdSubCatId[0] || filters.subCatId[0] || (filters.catId.length === 1 ? filters.catId[0] : null)
  const catName = selectedId ? findCatName(cats, selectedId) : null
  const title = filters.search ? `Results for "${filters.search}"` : (catName || 'All Products')

  // Lage hue filters → chips
  const rating = ratingFrom(filters.rating)
  const hasPrice = filters.minPrice > PRICE_MIN || filters.maxPrice < PRICE_MAX
  const without = (key, id) => () => updateFilters((prev) => ({ ...prev, [key]: prev[key].filter((v) => v !== id) }))
  const chips = [
    ...filters.catId.map((id) => [findCatName(cats, id) || 'Category', without('catId', id)]),
    ...filters.subCatId.map((id) => [findCatName(cats, id) || 'Sub-category', without('subCatId', id)]),
    ...filters.thirdSubCatId.map((id) => [findCatName(cats, id) || 'Category', without('thirdSubCatId', id)]),
    ...(hasPrice ? [[filters.maxPrice >= PRICE_MAX ? `${inr(filters.minPrice)} & above` : `${inr(filters.minPrice)} – ${inr(filters.maxPrice)}`, () => updateFilters((prev) => ({ ...prev, minPrice: PRICE_MIN, maxPrice: PRICE_MAX }))]] : []),
    ...(rating ? [[`${rating}★ & above`, () => updateFilters((prev) => ({ ...prev, rating: [] }))]] : []),
    ...(filters.minDiscount ? [[`${filters.minDiscount}%+ off`, () => updateFilters((prev) => ({ ...prev, minDiscount: 0 }))]] : []),
    ...filters.size.map((s) => [`Size ${s}`, without('size', s)]),
    ...filters.availability.map((a) => [a === 'inStock' ? 'In stock' : 'Out of stock', without('availability', a)]),
  ]

  const from = data.total ? (page - 1) * PER_PAGE + 1 : 0
  const to = Math.min(page * PER_PAGE, data.total)

  return (
    <section className='pt-4 pb-14 bg-white'>
      <div className='container'>
        {/* Breadcrumb + heading */}
        <nav className='flex items-center gap-1.5 text-[13px] text-gray-500'>
          <Link to='/' className='hover:text-gray-900'>Home</Link>
          <FiChevronRight />
          <span className='text-gray-800'>{filters.search ? 'Search' : (catName || 'All Products')}</span>
        </nav>
        <h1 className='mt-2 text-[22px] md:text-[26px] font-[800] text-gray-900 leading-tight'>{title}</h1>

        <div className='mt-5 flex gap-6 items-start'>
          {/* Sidebar (lg+) / drawer (mobile) */}
          {showFilters && <div className='fixed inset-0 bg-black/40 z-[99] lg:hidden' onClick={() => setShowFilters(false)} />}
          <div className={`${showFilters ? 'fixed inset-y-0 left-0 z-[100] w-[300px] max-w-[85vw] overflow-y-auto bg-white shadow-xl' : 'hidden'} lg:block lg:static lg:w-[260px] lg:shadow-none lg:overflow-visible shrink-0`}>
            <div className='lg:sticky lg:top-4'>
              <SideBar filters={filters} setFilters={updateFilters} activeCount={chips.length} onClear={clearAll} onClose={() => setShowFilters(false)} />
              <div className='lg:hidden p-4'>
                <button type='button' onClick={() => setShowFilters(false)} className='w-full h-[42px] rounded-md bg-primary text-white text-[14px] font-[600]'>
                  Show {data.total} product{data.total === 1 ? '' : 's'}
                </button>
              </div>
            </div>
          </div>

          <div className='flex-1 min-w-0'>
            {/* Toolbar */}
            <div className='flex flex-wrap items-center gap-3 pb-3 border-b border-gray-200'>
              <span className='text-[14px] text-gray-600 mr-auto'>
                {isLoading ? 'Loading…' : data.total === 0 ? 'No products' : <>Showing <b className='text-gray-900'>{from}–{to}</b> of <b className='text-gray-900'>{data.total}</b> product{data.total === 1 ? '' : 's'}</>}
              </span>

              <button type='button' onClick={() => setShowFilters(true)} className='lg:hidden h-[38px] px-3 rounded-md border border-gray-200 text-[13px] font-[500] flex items-center gap-1.5'>
                <FiFilter /> Filters{chips.length ? <span className='ml-0.5 px-1.5 rounded-full bg-primary text-white text-[11px]'>{chips.length}</span> : null}
              </button>

              <label className='flex items-center gap-2 text-[13px] text-gray-500'>
                <span className='hidden sm:inline'>Sort by</span>
                <select value={sortIndex} onChange={(e) => { setSortIndex(+e.target.value); setPage(1) }} className='h-[38px] pl-3 pr-8 rounded-md border border-gray-200 text-[13px] text-gray-900 bg-white outline-none focus:border-gray-900'>
                  {sortOptions.map((o, i) => <option key={o.label} value={i}>{o.label}</option>)}
                </select>
              </label>

              <div className='hidden sm:flex items-center rounded-md border border-gray-200 overflow-hidden'>
                {[['grid', FiGrid, 'Grid view'], ['list', FiList, 'List view']].map(([v, Icon, label]) => (
                  <button key={v} type='button' onClick={() => setView(v)} title={label} aria-label={label}
                    className={`w-[38px] h-[36px] flex items-center justify-center text-[16px] transition-colors ${view === v ? 'bg-gray-900 text-white' : 'text-gray-500 hover:text-gray-900'}`}>
                    <Icon />
                  </button>
                ))}
              </div>
            </div>

            {/* Active filter chips */}
            {chips.length > 0 && (
              <div className='mt-3 flex flex-wrap items-center gap-2'>
                {chips.map(([label, remove], i) => (
                  <button key={label + i} type='button' onClick={remove} className='flex items-center gap-1 px-2.5 py-1 rounded-full bg-gray-100 text-[12px] font-[500] text-gray-700 hover:bg-gray-200'>
                    {label} <FiX />
                  </button>
                ))}
                <button type='button' onClick={clearAll} className='text-[12px] font-[600] text-primary ml-1'>Clear all</button>
              </div>
            )}

            {/* Products */}
            <div className='mt-4'>
              {isLoading ? (
                view === 'grid'
                  ? <div className='grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4'>{[...Array(8)].map((_, i) => <div key={i} className='h-[320px] rounded-md bg-gray-100 animate-pulse' />)}</div>
                  : <div className='flex flex-col gap-4'>{[...Array(4)].map((_, i) => <div key={i} className='h-[200px] rounded-md bg-gray-100 animate-pulse' />)}</div>
              ) : data.products.length === 0 ? (
                <div className='py-16 px-4 text-center rounded-md border border-dashed border-gray-200'>
                  <h3 className='text-[18px] font-[700] text-gray-900'>
                    {filters.search ? `No products found for "${filters.search}"` : 'No products match your filters'}
                  </h3>
                  <p className='mt-1 text-[14px] text-gray-500'>
                    {filters.search ? 'Try a different word or remove some filters.' : 'Try removing a filter or two.'}
                  </p>
                  <div className='mt-4 flex items-center justify-center gap-3'>
                    {chips.length > 0 && <button type='button' onClick={clearAll} className='h-[40px] px-4 rounded-md border border-gray-900 text-[14px] font-[600]'>Clear filters</button>}
                    <Link to='/' className='h-[40px] px-4 rounded-md bg-primary text-white text-[14px] font-[600] inline-flex items-center'>Continue shopping</Link>
                  </div>
                </div>
              ) : view === 'grid' ? (
                <div className='grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4'>
                  {data.products.map((item) => <ProductItem key={item._id} item={item} />)}
                </div>
              ) : (
                <div className='flex flex-col gap-4'>
                  {data.products.map((item) => <ProductItemListView key={item._id} item={item} />)}
                </div>
              )}
            </div>

            {/* Pagination */}
            {!isLoading && data.totalPages > 1 && (
              <nav className='mt-10 flex flex-col items-center gap-2' aria-label='Pagination'>
                <div className='flex items-center gap-1.5'>
                  <button type='button' disabled={page <= 1} onClick={() => goPage(page - 1)} className='h-[38px] px-3 rounded-md border border-gray-200 text-[13px] font-[500] flex items-center gap-1 disabled:opacity-40 hover:border-gray-400'>
                    <FiChevronLeft /> <span className='hidden sm:inline'>Previous</span>
                  </button>
                  {pageList(page, data.totalPages).map((p, i) => p === '…'
                    ? <span key={`e${i}`} className='w-[30px] text-center text-gray-400'>…</span>
                    : (
                      <button key={p} type='button' onClick={() => goPage(p)} aria-current={p === page ? 'page' : undefined}
                        className={`w-[38px] h-[38px] rounded-md text-[13px] font-[600] transition-colors ${p === page ? 'bg-gray-900 text-white' : 'border border-gray-200 text-gray-700 hover:border-gray-400'}`}>
                        {p}
                      </button>
                    ))}
                  <button type='button' disabled={page >= data.totalPages} onClick={() => goPage(page + 1)} className='h-[38px] px-3 rounded-md border border-gray-200 text-[13px] font-[500] flex items-center gap-1 disabled:opacity-40 hover:border-gray-400'>
                    <span className='hidden sm:inline'>Next</span> <FiChevronRight />
                  </button>
                </div>
                <span className='text-[12px] text-gray-500'>Page {page} of {data.totalPages}</span>
              </nav>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export default ProductListing
