import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { FiChevronRight, FiMapPin, FiTruck, FiRefreshCw, FiStar, FiPackage, FiCheckCircle, FiShield, FiHeadphones, FiPhone, FiMail, FiGlobe, FiInstagram, FiFacebook, FiYoutube, FiSearch, FiFilter, FiX } from 'react-icons/fi'
import { MdVerified } from 'react-icons/md'
import CircularProgress from '@mui/material/CircularProgress'
import { getData, postData } from '../../utils/api'
import ProductItem from '../../components/ProductItem'

const SORTS = [['', 'Newest'], ['price_asc', 'Price: low to high'], ['price_desc', 'Price: high to low'], ['discount', 'Biggest discount'], ['rating', 'Top rated']]
const PER_PAGE = 20
const NO_FILTERS = { cats: [], min: '', max: '', rating: 0, discount: 0, inStock: false }
const RATINGS = [[4, '4★ & above'], [3, '3★ & above']]
const DISCOUNTS = [[10, '10% or more'], [25, '25% or more'], [50, '50% or more']]

const FilterBlock = ({ title, children }) => (
  <div className='py-4 border-b border-gray-200 last:border-0'>
    <div className='text-[13px] font-[700] uppercase tracking-wide text-gray-900 mb-2.5'>{title}</div>
    {children}
  </div>
)
const Check = ({ checked, onChange, label, type = 'checkbox', name }) => (
  <label className='flex items-center gap-2 py-1 text-[14px] text-gray-700 cursor-pointer hover:text-gray-900'>
    <input type={type} name={name} checked={checked} onChange={onChange} className='accent-[#ff5252] w-[15px] h-[15px]' />
    {label}
  </label>
)

const sortBody = (sort) => {
  if (sort === 'price_asc') return { sortBy: 'price', order: 'asc' }
  if (sort === 'price_desc') return { sortBy: 'price', order: 'desc' }
  if (sort === 'discount') return { sortBy: 'discount', order: 'desc' }
  if (sort === 'rating') return { sortBy: 'rating', order: 'desc' }
  return {}
}

// /store/:slug — ek owner (seller) ki dukaan: info + uske saare live products
const StorePage = () => {
  const { slug } = useParams()
  const [store, setStore] = useState(undefined) // undefined = loading, null = nahi mila
  const [products, setProducts] = useState(null)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [sort, setSort] = useState('')
  const [filters, setFilters] = useState(NO_FILTERS)
  const [price, setPrice] = useState({ min: '', max: '' }) // type karte waqt; Apply par filters mein
  const [q, setQ] = useState('')
  const [search, setSearch] = useState('')
  const [showFilters, setShowFilters] = useState(false) // mobile

  // Search: rukne ke 400ms baad
  useEffect(() => { const t = setTimeout(() => setSearch(q.trim()), 400); return () => clearTimeout(t) }, [q])
  useEffect(() => { setPage(1) }, [filters, search, sort])
  // Dusri dukaan → filters saaf
  useEffect(() => { setFilters(NO_FILTERS); setPrice({ min: '', max: '' }); setQ(''); setSearch('') }, [slug])

  useEffect(() => {
    window.scrollTo(0, 0)
    setStore(undefined)
    setPage(1)
    getData(`/api/vendor/store/${encodeURIComponent(slug)}`).then((res) => setStore(res?.success ? res.data : null))
  }, [slug])

  useEffect(() => { if (store?.storeName) document.title = store.storeName }, [store?.storeName])

  useEffect(() => {
    if (!store || store.vacation) return
    setProducts(null)
    const body = { vendor: slug, page, limit: PER_PAGE, ...sortBody(sort) }
    if (filters.cats.length) body.catName = filters.cats
    if (filters.min !== '') body.minPrice = filters.min
    if (filters.max !== '') body.maxPrice = filters.max
    if (filters.rating) body.rating = [5, 4, 3, 2, 1].filter((r) => r >= filters.rating)
    if (filters.discount) body.minDiscount = filters.discount
    if (filters.inStock) body.availability = ['inStock']
    if (search) body.search = search
    postData('/api/product/filters', body).then((res) => {
      setProducts(res?.products || [])
      setTotal(res?.total || 0)
      setTotalPages(res?.totalPages || 1)
    })
  }, [store, slug, sort, page, filters, search])

  if (store === undefined) return <div className='py-24 flex justify-center'><CircularProgress size={28} /></div>
  if (store === null) {
    return (
      <div className='container py-20 text-center'>
        <h1 className='text-[22px] font-[700] text-gray-900'>Store not found</h1>
        <p className='mt-1 text-[14px] text-gray-500'>This store doesn't exist or isn't selling right now.</p>
        <Link to='/' className='inline-block mt-3 text-primary font-[600]'>Go to Home</Link>
      </div>
    )
  }

  const city = [store.pickupAddress?.city, store.pickupAddress?.state].filter(Boolean).join(', ')
  const since = store.createdAt ? new Date(store.createdAt).getFullYear() : null

  const days = store.dispatchDays || 2
  const setF = (k, v) => setFilters((f) => ({ ...f, [k]: v }))
  const toggleCat = (c) => setF('cats', filters.cats.includes(c) ? filters.cats.filter((x) => x !== c) : [...filters.cats, c])
  const applyPrice = (e) => { e?.preventDefault(); setFilters((f) => ({ ...f, min: price.min, max: price.max })) }
  const clearAll = () => { setFilters(NO_FILTERS); setPrice({ min: '', max: '' }); setQ('') }
  const chips = [
    ...filters.cats.map((c) => [c, () => toggleCat(c)]),
    ...(filters.min !== '' || filters.max !== '' ? [[`₹${filters.min || 0} – ${filters.max ? '₹' + filters.max : 'any'}`, () => { setPrice({ min: '', max: '' }); setFilters((f) => ({ ...f, min: '', max: '' })) }]] : []),
    ...(filters.rating ? [[`${filters.rating}★ & above`, () => setF('rating', 0)]] : []),
    ...(filters.discount ? [[`${filters.discount}%+ off`, () => setF('discount', 0)]] : []),
    ...(filters.inStock ? [['In stock', () => setF('inStock', false)]] : []),
    ...(search ? [[`"${search}"`, () => setQ('')]] : []),
  ]
  const socials = [['Website', store.social?.website, FiGlobe], ['Instagram', store.social?.instagram, FiInstagram], ['Facebook', store.social?.facebook, FiFacebook], ['YouTube', store.social?.youtube, FiYoutube]]
    .filter(([, url]) => /^https?:\/\//i.test(url || ''))
  const boxes = [
    { icon: FiTruck, title: `Ships in ${days} ${days === 1 ? 'day' : 'days'}`, text: `Packed and dispatched by the seller${city ? ` from ${store.pickupAddress.city}` : ''}.` },
    { icon: FiRefreshCw, title: 'Return policy', text: store.returnPolicy || 'As mentioned on each product.' },
    { icon: FiShield, title: 'Warranty & quality', text: store.warrantyPolicy || 'Every item is checked before dispatch. Warranty as shown on each product.' },
    {
      icon: FiHeadphones, title: 'Customer support', text: store.supportHours || 'Reach out through your order page.',
      extra: (store.phone || store.email) && (
        <div className='mt-1.5 flex flex-col gap-0.5 text-[12px]'>
          {store.phone && <a href={`tel:${store.phone}`} className='flex items-center gap-1.5 text-gray-700 hover:text-primary'><FiPhone /> {store.phone}</a>}
          {store.email && <a href={`mailto:${store.email}`} className='flex items-center gap-1.5 text-gray-700 hover:text-primary break-all'><FiMail /> {store.email}</a>}
        </div>
      ),
    },
  ]

  return (
    <section className='pb-14 bg-white'>
      {/* Breadcrumb */}
      <div className='container py-3'>
        <nav className='flex items-center gap-1.5 text-[13px] text-gray-500'>
          <Link to='/' className='hover:text-gray-900'>Home</Link><FiChevronRight /><span className='text-gray-800'>{store.storeName}</span>
        </nav>
      </div>

      {/* Banner */}
      <div className={`relative overflow-hidden ${store.banner ? 'h-[200px] md:h-[300px] bg-gray-200' : 'h-[140px] md:h-[180px] bg-gradient-to-r from-gray-100 via-red-50 to-gray-100'}`}>
        {store.banner && <img src={store.banner} alt='' className='absolute inset-0 w-full h-full object-cover' />}
      </div>

      {/* Store info */}
      <div className='container'>
        <div className='relative flex flex-col sm:flex-row gap-3 sm:gap-5'>
          <div className='-mt-10 md:-mt-12 w-[84px] h-[84px] md:w-[100px] md:h-[100px] rounded-md border-4 border-white bg-white shadow-md overflow-hidden flex items-center justify-center shrink-0'>
            {store.logo
              ? <img src={store.logo} alt={store.storeName} className='w-full h-full object-cover' />
              : <span className='w-full h-full flex items-center justify-center bg-primary text-white text-[34px] font-[800]'>{store.storeName?.[0]?.toUpperCase()}</span>}
          </div>
          <div className='flex-1 sm:pt-3'>
            <div className='flex flex-wrap items-center gap-2'>
              <h1 className='text-[24px] md:text-[28px] font-[800] text-gray-900 leading-tight'>{store.storeName}</h1>
              {store.verified && (
                <span title='GST registered seller, approved by the store' className='inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[12px] font-[600]'>
                  <MdVerified className='text-[15px]' /> Verified seller
                </span>
              )}
            </div>
            {store.tagline && <p className='mt-1 text-[14px] text-gray-600'>{store.tagline}</p>}
            <div className='mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-gray-500'>
              {store.rating > 0
                ? <span className='flex items-center gap-1 text-gray-800 font-[600]'><FiStar className='text-amber-500 fill-amber-500' /> {store.rating.toFixed(1)} <span className='font-[400] text-gray-500'>({store.reviewCount} review{store.reviewCount === 1 ? '' : 's'})</span></span>
                : <span className='flex items-center gap-1'><FiStar /> No ratings yet</span>}
              {store.deliveredOrders > 0 && <span className='flex items-center gap-1'><FiCheckCircle /> {store.deliveredOrders} order{store.deliveredOrders === 1 ? '' : 's'} delivered</span>}
              <span className='flex items-center gap-1'><FiPackage /> {store.productCount || 0} product{store.productCount === 1 ? '' : 's'}</span>
              {city && <span className='flex items-center gap-1'><FiMapPin /> {city}</span>}
              {since && <span>Selling since {since}</span>}
            </div>
          </div>
          {socials.length > 0 && (
            <div className='flex items-center gap-2 sm:pt-4'>
              {socials.map(([k, url, Icon]) => (
                <a key={k} href={url} target='_blank' rel='noopener noreferrer nofollow' title={k} className='w-[36px] h-[36px] rounded-full border border-gray-200 flex items-center justify-center text-gray-600 hover:text-primary hover:border-primary'>
                  <Icon />
                </a>
              ))}
            </div>
          )}
        </div>

        {store.categories?.length > 0 && (
          <div className='mt-4 flex flex-wrap items-center gap-2'>
            <span className='text-[13px] text-gray-500'>Sells:</span>
            {store.categories.map((c) => (
              <span key={c} className='px-2.5 py-1 rounded-full border border-gray-200 bg-gray-50 text-[12px] font-[500] text-gray-700'>{c}</span>
            ))}
          </div>
        )}

        {store.description && <p className='mt-4 text-[14px] leading-[22px] text-gray-600 whitespace-pre-line'>{store.description}</p>}

        <div className='mt-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-3'>
          {boxes.map(({ icon: Icon, title, text, extra }) => (
            <div key={title} className='flex items-start gap-3 p-4 rounded-md border border-gray-200'>
              <span className='w-[36px] h-[36px] rounded-full bg-red-50 text-primary flex items-center justify-center shrink-0'><Icon /></span>
              <div className='min-w-0'>
                <div className='text-[14px] font-[600] text-gray-900'>{title}</div>
                <div className='mt-0.5 text-[12px] leading-[18px] text-gray-500 whitespace-pre-line'>{text}</div>
                {extra}
              </div>
            </div>
          ))}
        </div>

        {/* Products */}
        {store.vacation ? (
          <div className='mt-8 py-14 text-center rounded-md bg-gray-50 border border-gray-200'>
            <h2 className='text-[18px] font-[700] text-gray-900'>This store is on a break</h2>
            <p className='mt-1 text-[14px] text-gray-500'>The seller isn't taking orders right now. Please check back soon.</p>
          </div>
        ) : (
          <>
            <div className='mt-8 flex items-center justify-between gap-3 mb-4'>
              <h2 className='text-[20px] font-[700] text-gray-900'>All products <span className='text-[13px] font-[500] text-gray-500'>{products ? `(${total})` : ''}</span></h2>
              <div className='flex items-center gap-2'>
                <button type='button' onClick={() => setShowFilters(true)} className='lg:hidden h-[38px] px-3 rounded-md border border-gray-200 text-[13px] flex items-center gap-1.5'>
                  <FiFilter /> Filters{chips.length ? ` (${chips.length})` : ''}
                </button>
                <select value={sort} onChange={(e) => setSort(e.target.value)} className='h-[38px] px-3 rounded-md border border-gray-200 text-[13px] outline-none focus:border-gray-900'>
                  {SORTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
              </div>
            </div>

            <div className='flex gap-6 items-start'>
              {/* Filters sidebar (mobile par drawer) */}
              {showFilters && <div className='fixed inset-0 bg-black/40 z-[99] lg:hidden' onClick={() => setShowFilters(false)} />}
              <aside className={`${showFilters ? 'fixed inset-y-0 left-0 z-[100] w-[290px] overflow-y-auto shadow-xl' : 'hidden'} lg:block lg:z-auto lg:w-[250px] lg:shadow-none lg:sticky lg:top-4 shrink-0 bg-white rounded-md border border-gray-200 px-4`}>
                <div className='flex items-center justify-between pt-4'>
                  <span className='text-[16px] font-[700] text-gray-900'>Filters</span>
                  <div className='flex items-center gap-3'>
                    {chips.length > 0 && <button type='button' onClick={clearAll} className='text-[13px] font-[600] text-primary'>Clear all</button>}
                    <button type='button' onClick={() => setShowFilters(false)} className='lg:hidden text-[18px] text-gray-600'><FiX /></button>
                  </div>
                </div>

                <FilterBlock title='Search in store'>
                  <div className='relative'>
                    <FiSearch className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-400' />
                    <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${store.storeName}`} className='w-full h-[38px] pl-9 pr-3 rounded-md border border-gray-200 text-[13px] outline-none focus:border-gray-900' />
                  </div>
                </FilterBlock>

                {store.categories?.length > 1 && (
                  <FilterBlock title='Category'>
                    {store.categories.map((c) => <Check key={c} checked={filters.cats.includes(c)} onChange={() => toggleCat(c)} label={c} />)}
                  </FilterBlock>
                )}

                <FilterBlock title='Price'>
                  <form onSubmit={applyPrice} className='flex items-center gap-2'>
                    <input type='number' min='0' value={price.min} onChange={(e) => setPrice((p) => ({ ...p, min: e.target.value }))} placeholder='Min ₹' className='w-full h-[36px] px-2 rounded-md border border-gray-200 text-[13px] outline-none focus:border-gray-900' />
                    <span className='text-gray-400'>–</span>
                    <input type='number' min='0' value={price.max} onChange={(e) => setPrice((p) => ({ ...p, max: e.target.value }))} placeholder='Max ₹' className='w-full h-[36px] px-2 rounded-md border border-gray-200 text-[13px] outline-none focus:border-gray-900' />
                    <button type='submit' className='h-[36px] px-3 rounded-md bg-gray-900 text-white text-[13px] font-[600]'>Go</button>
                  </form>
                </FilterBlock>

                <FilterBlock title='Customer rating'>
                  {RATINGS.map(([r, l]) => <Check key={r} type='radio' name='rating' checked={filters.rating === r} onChange={() => setF('rating', filters.rating === r ? 0 : r)} label={l} />)}
                  {filters.rating > 0 && <button type='button' onClick={() => setF('rating', 0)} className='mt-1 text-[12px] text-gray-500 hover:text-primary'>Any rating</button>}
                </FilterBlock>

                <FilterBlock title='Discount'>
                  {DISCOUNTS.map(([d, l]) => <Check key={d} type='radio' name='discount' checked={filters.discount === d} onChange={() => setF('discount', d)} label={l} />)}
                  {filters.discount > 0 && <button type='button' onClick={() => setF('discount', 0)} className='mt-1 text-[12px] text-gray-500 hover:text-primary'>Any discount</button>}
                </FilterBlock>

                <FilterBlock title='Availability'>
                  <Check checked={filters.inStock} onChange={(e) => setF('inStock', e.target.checked)} label='In stock only' />
                </FilterBlock>

                <div className='lg:hidden pb-4'>
                  <button type='button' onClick={() => setShowFilters(false)} className='w-full h-[40px] rounded-md bg-primary text-white text-[14px] font-[600]'>Show {total} product{total === 1 ? '' : 's'}</button>
                </div>
              </aside>

              <div className='flex-1 min-w-0'>
                {chips.length > 0 && (
                  <div className='mb-4 flex flex-wrap items-center gap-2'>
                    {chips.map(([label, remove]) => (
                      <button key={label} type='button' onClick={remove} className='flex items-center gap-1 px-2.5 py-1 rounded-full bg-gray-100 text-[12px] font-[500] text-gray-700 hover:bg-gray-200'>
                        {label} <FiX />
                      </button>
                    ))}
                    <button type='button' onClick={clearAll} className='text-[12px] font-[600] text-primary ml-1'>Clear all</button>
                  </div>
                )}
                {products === null ? (
                  <div className='grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4'>{[...Array(8)].map((_, i) => <div key={i} className='h-[300px] rounded-md bg-gray-100 animate-pulse' />)}</div>
                ) : products.length === 0 ? (
                  <div className='py-16 text-center rounded-md border border-dashed border-gray-200'>
                    <p className='text-gray-500'>{chips.length ? 'No products match these filters.' : 'No products in this store yet.'}</p>
                    {chips.length > 0 && <button type='button' onClick={clearAll} className='mt-2 text-primary font-[600] text-[14px]'>Clear filters</button>}
                  </div>
                ) : (
                  <div className='grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4'>{products.map((p) => <ProductItem key={p._id} item={p} />)}</div>
                )}
                {totalPages > 1 && (
                  <div className='mt-8 flex items-center justify-center gap-2'>
                    <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className='h-[36px] px-4 rounded-md border border-gray-200 text-[13px] disabled:opacity-40'>Previous</button>
                    <span className='text-[13px] text-gray-600'>Page {page} of {totalPages}</span>
                    <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className='h-[36px] px-4 rounded-md border border-gray-200 text-[13px] disabled:opacity-40'>Next</button>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  )
}

export default StorePage
