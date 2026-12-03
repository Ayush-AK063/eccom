import React, { useContext, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FiChevronRight, FiChevronLeft, FiSearch, FiClock, FiArrowRight, FiX } from 'react-icons/fi'
import { getData, postData } from '../../utils/api'
import { MyContext } from '../../App'
import PostCard from '../../components/PostCard'
import { fmtDate, plain, readMinutes, summary } from '../../utils/blog'

const PER_PAGE = 9

// /blog — featured post + tag filter + search + pages + newsletter
const BlogList = () => {
  const context = useContext(MyContext)
  const [params, setParams] = useSearchParams()
  const tag = params.get('tag') || ''
  const q = params.get('q') || ''
  const page = Math.max(1, Number(params.get('page')) || 1)
  const [all, setAll] = useState(null)
  const [search, setSearch] = useState(q)

  useEffect(() => { getData('/api/blog').then((res) => setAll(res?.error === false ? res.data || [] : [])) }, [])
  useEffect(() => { window.scrollTo(0, 0) }, [tag, page, q])
  useEffect(() => { document.title = 'Blog' }, [])
  useEffect(() => { setSearch(q) }, [q])

  const go = (next) => setParams(Object.fromEntries(Object.entries({ tag, q, page: 1, ...next }).filter(([, v]) => v && v !== 1)))
  // Search: rukne ke 400ms baad URL mein
  useEffect(() => {
    if (search.trim() === q) return
    const t = setTimeout(() => go({ q: search.trim() }), 400)
    return () => clearTimeout(t)
  }, [search]) // eslint-disable-line react-hooks/exhaustive-deps

  const sorted = useMemo(() => [...(all || [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)), [all])
  const tags = useMemo(() => {
    const count = {}
    sorted.forEach((b) => (b.tags || []).forEach((t) => { count[t] = (count[t] || 0) + 1 }))
    return Object.entries(count).sort((a, b) => b[1] - a[1]).map(([t]) => t)
  }, [sorted])

  const needle = q.toLowerCase()
  const list = sorted.filter((b) => (!tag || b.tags?.includes(tag)) && (!needle || `${b.title} ${b.excerpt || ''} ${plain(b.description)}`.toLowerCase().includes(needle)))
  // Featured: sabse naya post, sirf pehle page par jab koi filter nahi
  const featured = !tag && !q && page === 1 ? list[0] : null
  const rest = featured ? list.slice(1) : list
  const pages = Math.max(1, Math.ceil(rest.length / PER_PAGE))
  const shown = rest.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  const subscribe = async (e) => {
    e.preventDefault()
    const form = e.currentTarget
    const res = await postData('/api/settings/subscribe', { email: form.email.value })
    context?.openAlertBox?.(res?.error === false ? 'success' : 'error', res?.message || 'Could not subscribe')
    if (res?.error === false) form.reset()
  }

  return (
    <section className='bg-white pb-14'>
      {/* Header band */}
      <div className='bg-gradient-to-b from-red-50/70 to-white border-b border-gray-100'>
        <div className='container py-8 md:py-12'>
          <nav className='flex items-center gap-1.5 text-[13px] text-gray-500'>
            <Link to='/' className='hover:text-gray-900'>Home</Link><FiChevronRight /><span className='text-gray-800'>Blog</span>
          </nav>
          <div className='mt-4 flex flex-col md:flex-row md:items-end md:justify-between gap-5'>
            <div className='max-w-[620px]'>
              <span className='text-[12px] font-[700] uppercase tracking-[0.14em] text-primary'>Our blog</span>
              <h1 className='mt-1 text-[30px] md:text-[40px] font-[800] text-gray-900 leading-[1.15]'>Style tips, guides & stories</h1>
              <p className='mt-2 text-[15px] text-gray-600'>Buying guides, care tips and the latest trends — picked by our team.</p>
            </div>
            <div className='relative w-full md:w-[320px]'>
              <FiSearch className='absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400' />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder='Search articles'
                className='w-full h-[46px] pl-10 pr-9 rounded-md border border-gray-200 bg-white text-[14px] outline-none focus:border-gray-900' />
              {search && <button type='button' onClick={() => setSearch('')} aria-label='Clear search' className='absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-900'><FiX /></button>}
            </div>
          </div>

          {tags.length > 0 && (
            <div className='mt-6 flex gap-2 overflow-x-auto pb-1 -mx-1 px-1'>
              {['', ...tags].map((t) => (
                <button key={t || 'all'} type='button' onClick={() => go({ tag: t })}
                  className={`shrink-0 h-[36px] px-4 rounded-full text-[13px] font-[600] border transition-colors capitalize ${tag === t ? 'bg-gray-900 border-gray-900 text-white' : 'bg-white border-gray-200 text-gray-700 hover:border-gray-900'}`}>
                  {t || 'All posts'}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className='container pt-8'>
        {all === null ? (
          <>
            <div className='h-[340px] rounded-md bg-gray-100 animate-pulse' />
            <div className='mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-6'>{[...Array(3)].map((_, i) => <div key={i} className='h-[380px] rounded-md bg-gray-100 animate-pulse' />)}</div>
          </>
        ) : list.length === 0 ? (
          <div className='py-16 text-center rounded-md border border-dashed border-gray-200'>
            <h2 className='text-[18px] font-[700] text-gray-900'>{q || tag ? 'No articles found' : 'No posts yet'}</h2>
            <p className='mt-1 text-[14px] text-gray-500'>{q || tag ? 'Try another word or tag.' : 'Check back soon for new stories.'}</p>
            {(q || tag) && <button type='button' onClick={() => { setSearch(''); setParams({}) }} className='mt-3 text-primary font-[600] text-[14px]'>Show all articles</button>}
          </div>
        ) : (
          <>
            {(q || tag) && (
              <p className='mb-5 text-[14px] text-gray-600'>
                {list.length} article{list.length === 1 ? '' : 's'}{tag && <> in <b className='text-gray-900 capitalize'>{tag}</b></>}{q && <> for <b className='text-gray-900'>"{q}"</b></>}
              </p>
            )}

            {/* Featured */}
            {featured && (
              <Link to={`/blog/${featured._id}`} className='group grid md:grid-cols-2 rounded-md border border-gray-200 overflow-hidden bg-white hover:shadow-[0_14px_30px_-12px_rgba(17,24,39,0.18)] transition-shadow'>
                <div className='relative aspect-[16/10] md:aspect-auto md:min-h-[340px] bg-gray-100 overflow-hidden'>
                  {featured.images?.[0] && <img src={featured.images[0]} alt={featured.title} className='absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105' />}
                </div>
                <div className='p-6 md:p-10 flex flex-col justify-center'>
                  <span className='inline-flex w-fit items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 text-primary text-[11px] font-[700] uppercase tracking-wide'>Latest article</span>
                  <h2 className='mt-3 text-[22px] md:text-[30px] font-[800] text-gray-900 leading-tight group-hover:text-primary transition-colors'>{featured.title}</h2>
                  <p className='mt-3 text-[15px] text-gray-600 leading-[24px] line-clamp-3'>{summary(featured, 220)}</p>
                  <div className='mt-5 flex items-center gap-2 text-[13px] text-gray-500'>
                    {featured.author && <><span className='font-[600] text-gray-800'>{featured.author}</span><span className='text-gray-300'>•</span></>}
                    <span>{fmtDate(featured.createdAt)}</span><span className='text-gray-300'>•</span>
                    <span className='flex items-center gap-1'><FiClock /> {readMinutes(featured.description)} min read</span>
                  </div>
                  <span className='mt-6 inline-flex w-fit items-center gap-2 h-[42px] px-5 rounded-md bg-gray-900 text-white text-[14px] font-[600] group-hover:bg-primary transition-colors'>
                    Read article <FiArrowRight />
                  </span>
                </div>
              </Link>
            )}

            {shown.length > 0 && (
              <>
                {featured && <h2 className='mt-12 mb-5 text-[20px] font-[700] text-gray-900'>More articles</h2>}
                <div className='grid sm:grid-cols-2 lg:grid-cols-3 gap-6'>{shown.map((b) => <PostCard key={b._id} b={b} />)}</div>
              </>
            )}

            {pages > 1 && (
              <nav className='mt-10 flex items-center justify-center gap-1.5' aria-label='Pagination'>
                <button type='button' disabled={page <= 1} onClick={() => go({ page: page - 1 })} aria-label='Previous page' className='w-[38px] h-[38px] rounded-md border border-gray-200 flex items-center justify-center disabled:opacity-40 hover:border-gray-400'><FiChevronLeft /></button>
                {[...Array(pages)].map((_, i) => (
                  <button key={i} type='button' onClick={() => go({ page: i + 1 })} aria-current={page === i + 1 ? 'page' : undefined}
                    className={`w-[38px] h-[38px] rounded-md text-[13px] font-[600] ${page === i + 1 ? 'bg-gray-900 text-white' : 'border border-gray-200 text-gray-700 hover:border-gray-400'}`}>{i + 1}</button>
                ))}
                <button type='button' disabled={page >= pages} onClick={() => go({ page: page + 1 })} aria-label='Next page' className='w-[38px] h-[38px] rounded-md border border-gray-200 flex items-center justify-center disabled:opacity-40 hover:border-gray-400'><FiChevronRight /></button>
              </nav>
            )}
          </>
        )}

        {/* Newsletter */}
        <div className='mt-14 rounded-md bg-gray-900 text-white px-6 py-8 md:px-10 md:py-10 flex flex-col md:flex-row md:items-center md:justify-between gap-5'>
          <div>
            <h2 className='text-[20px] md:text-[24px] font-[800]'>Never miss a new article</h2>
            <p className='mt-1 text-[14px] text-white/70'>Get our latest guides and offers straight to your inbox.</p>
          </div>
          <form onSubmit={subscribe} className='flex w-full md:w-auto gap-2'>
            <input type='email' name='email' required placeholder='Your email address' className='flex-1 md:w-[280px] min-w-0 h-[46px] px-4 rounded-md bg-white text-gray-900 text-[14px] outline-none' />
            <button className='h-[46px] px-5 rounded-md bg-primary hover:bg-[#e94848] text-white text-[14px] font-[600] shrink-0'>Subscribe</button>
          </form>
        </div>
      </div>
    </section>
  )
}

export default BlogList
