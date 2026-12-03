import React, { useContext, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { FiChevronRight, FiClock, FiCalendar, FiLink, FiArrowLeft, FiArrowRight } from 'react-icons/fi'
import { FaWhatsapp, FaFacebookF, FaXTwitter } from 'react-icons/fa6'
import { getData, postData } from '../../utils/api'
import { MyContext } from '../../App'
import PostCard from '../../components/PostCard'
import { fmtDate, readMinutes } from '../../utils/blog'

// /blog/:id — article + sidebar (recent posts, tags, newsletter) + related
const BlogDetails = () => {
    const { id } = useParams()
    const context = useContext(MyContext)
    const [blog, setBlog] = useState(undefined) // undefined = loading, null = nahi mila
    const [all, setAll] = useState([])

    useEffect(() => {
        window.scrollTo(0, 0)
        setBlog(undefined)
        getData(`/api/blog/${id}`).then((res) => setBlog(res?.error === false ? res.data : null))
    }, [id])
    useEffect(() => { getData('/api/blog').then((res) => setAll(res?.error === false ? res.data || [] : [])) }, [])
    useEffect(() => { if (blog?.title) document.title = blog.title }, [blog?.title])

    if (blog === undefined) {
        return (
            <div className='container py-8'>
                <div className='h-[14px] w-[220px] bg-gray-100 rounded animate-pulse' />
                <div className='mt-6 h-[40px] w-[70%] bg-gray-100 rounded animate-pulse' />
                <div className='mt-3 h-[14px] w-[260px] bg-gray-100 rounded animate-pulse' />
                <div className='mt-6 h-[300px] md:h-[440px] w-full bg-gray-100 rounded-md animate-pulse' />
                {[...Array(5)].map((_, i) => <div key={i} className='mt-4 h-[14px] w-full lg:w-[66%] bg-gray-100 rounded animate-pulse' />)}
            </div>
        )
    }

    if (!blog) {
        return (
            <div className='container py-20 text-center'>
                <h1 className='text-[22px] font-[700] text-gray-900'>Article not found</h1>
                <p className='mt-1 text-[14px] text-gray-500'>It may have been removed or the link is wrong.</p>
                <Link to='/blog' className='inline-block mt-3 text-primary font-[600]'>See all articles</Link>
            </div>
        )
    }

    const mins = readMinutes(blog.description)
    const url = window.location.href
    const share = [
        ['WhatsApp', FaWhatsapp, `https://wa.me/?text=${encodeURIComponent(`${blog.title} ${url}`)}`],
        ['Facebook', FaFacebookF, `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`],
        ['X', FaXTwitter, `https://twitter.com/intent/tweet?text=${encodeURIComponent(blog.title)}&url=${encodeURIComponent(url)}`],
    ]
    const copyLink = () => navigator.clipboard?.writeText(url).then(() => context?.openAlertBox?.('success', 'Link copied'))
    const subscribe = async (e) => {
        e.preventDefault()
        const form = e.currentTarget
        const res = await postData('/api/settings/subscribe', { email: form.email.value })
        context?.openAlertBox?.(res?.error === false ? 'success' : 'error', res?.message || 'Could not subscribe')
        if (res?.error === false) form.reset()
    }

    const sorted = [...all].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    const idx = sorted.findIndex((b) => b._id === blog._id)
    const newer = idx > 0 ? sorted[idx - 1] : null
    const older = idx >= 0 && idx < sorted.length - 1 ? sorted[idx + 1] : null
    const others = sorted.filter((b) => b._id !== blog._id)
    const recent = others.slice(0, 4)
    const related = others
        .map((b) => ({ b, score: (b.tags || []).filter((t) => (blog.tags || []).includes(t)).length }))
        .sort((x, y) => y.score - x.score)
        .slice(0, 3)
        .map((x) => x.b)
    const allTags = [...new Set(sorted.flatMap((b) => b.tags || []))]
    // Paragraphs (khaali line se alag) — pehla paragraph thoda bada
    const paras = String(blog.description || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)

    return (
        <article className='bg-white pb-14'>
            {/* Header */}
            <div className='bg-gradient-to-b from-red-50/70 to-white'>
                <div className='container pt-5 pb-8 md:pb-10'>
                    <nav className='flex items-center gap-1.5 text-[13px] text-gray-500 min-w-0'>
                        <Link to='/' className='hover:text-gray-900 shrink-0'>Home</Link><FiChevronRight className='shrink-0' />
                        <Link to='/blog' className='hover:text-gray-900 shrink-0'>Blog</Link><FiChevronRight className='shrink-0' />
                        <span className='text-gray-800 truncate'>{blog.title}</span>
                    </nav>

                    <div className='max-w-[860px]'>
                        {blog.tags?.length > 0 && (
                            <div className='mt-6 flex flex-wrap gap-2'>
                                {blog.tags.map((t) => <Link key={t} to={`/blog?tag=${encodeURIComponent(t)}`} className='text-[11px] font-[700] uppercase tracking-wide px-2.5 py-1 rounded-full bg-white border border-red-100 text-primary hover:bg-red-50'>{t}</Link>)}
                            </div>
                        )}
                        <h1 className='mt-3 text-[28px] md:text-[42px] font-[800] text-gray-900 leading-[1.15]'>{blog.title}</h1>
                        {blog.excerpt && <p className='mt-3 text-[16px] md:text-[18px] text-gray-600 leading-relaxed'>{blog.excerpt}</p>}

                        <div className='mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-gray-500'>
                            {blog.author && (
                                <span className='flex items-center gap-2'>
                                    <span className='w-[30px] h-[30px] rounded-full bg-gray-900 text-white flex items-center justify-center text-[12px] font-[700]'>{blog.author[0]?.toUpperCase()}</span>
                                    <span className='font-[600] text-gray-800'>{blog.author}</span>
                                </span>
                            )}
                            <span className='flex items-center gap-1.5'><FiCalendar /> {fmtDate(blog.createdAt, 'long')}</span>
                            <span className='flex items-center gap-1.5'><FiClock /> {mins} min read</span>
                        </div>
                    </div>
                </div>
            </div>

            <div className='container'>
                {blog.images?.[0] && (
                    <img src={blog.images[0]} alt={blog.title} className='w-full max-h-[520px] object-cover rounded-md bg-gray-100' />
                )}

                <div className='mt-10 grid lg:grid-cols-[minmax(0,1fr)_340px] gap-10 xl:gap-12'>
                    {/* Article */}
                    <div className='min-w-0'>
                        <div>
                            {paras.map((p, i) => (
                                <p key={i} className={`whitespace-pre-line text-gray-800 ${i === 0 ? 'text-[18px] leading-[1.8] first-letter:text-[52px] first-letter:font-[800] first-letter:float-left first-letter:leading-[0.9] first-letter:mr-2 first-letter:mt-1 first-letter:text-primary' : 'mt-5 text-[16px] leading-[1.85]'}`}>{p}</p>
                            ))}

                            {blog.images?.length > 1 && (
                                <div className='grid grid-cols-2 gap-3 mt-8'>
                                    {blog.images.slice(1).map((img) => (
                                        <img key={img} src={img} alt='' className='object-cover w-full h-[180px] md:h-[240px] rounded-md bg-gray-100' />
                                    ))}
                                </div>
                            )}

                            {/* Share */}
                            <div className='mt-10 p-5 rounded-md bg-gray-50 flex flex-wrap items-center gap-3'>
                                <span className='text-[14px] font-[700] text-gray-900 mr-auto'>Enjoyed this article? Share it</span>
                                {share.map(([label, Icon, href]) => (
                                    <a key={label} href={href} target='_blank' rel='noopener noreferrer' aria-label={`Share on ${label}`}
                                        className='w-[38px] h-[38px] rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-700 hover:bg-gray-900 hover:border-gray-900 hover:text-white transition-colors'>
                                        <Icon />
                                    </a>
                                ))}
                                <button type='button' onClick={copyLink} className='h-[38px] px-3 rounded-full bg-white border border-gray-200 flex items-center gap-1.5 text-[13px] text-gray-700 hover:border-gray-900'>
                                    <FiLink /> Copy link
                                </button>
                            </div>

                            {(newer || older) && (
                                <div className='mt-6 grid sm:grid-cols-2 gap-3'>
                                    {older ? (
                                        <Link to={`/blog/${older._id}`} className='p-4 rounded-md border border-gray-200 hover:border-gray-900 transition-colors'>
                                            <span className='flex items-center gap-1 text-[12px] text-gray-500'><FiArrowLeft /> Previous article</span>
                                            <span className='mt-1 block text-[14px] font-[700] text-gray-900 line-clamp-2'>{older.title}</span>
                                        </Link>
                                    ) : <span className='hidden sm:block' />}
                                    {newer && (
                                        <Link to={`/blog/${newer._id}`} className='p-4 rounded-md border border-gray-200 hover:border-gray-900 transition-colors sm:text-right'>
                                            <span className='flex items-center sm:justify-end gap-1 text-[12px] text-gray-500'>Next article <FiArrowRight /></span>
                                            <span className='mt-1 block text-[14px] font-[700] text-gray-900 line-clamp-2'>{newer.title}</span>
                                        </Link>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Sidebar */}
                    <aside className='flex flex-col gap-6 lg:sticky lg:top-6 self-start w-full'>
                        {recent.length > 0 && (
                            <div className='rounded-md border border-gray-200 p-5'>
                                <h3 className='text-[15px] font-[700] text-gray-900 mb-4'>Recent articles</h3>
                                <ul className='flex flex-col gap-4'>
                                    {recent.map((b) => (
                                        <li key={b._id} className='list-none'>
                                            <Link to={`/blog/${b._id}`} className='group flex gap-3'>
                                                <span className='w-[72px] h-[56px] rounded-md bg-gray-100 overflow-hidden shrink-0'>
                                                    {b.images?.[0] && <img src={b.images[0]} alt='' className='w-full h-full object-cover' />}
                                                </span>
                                                <span className='min-w-0'>
                                                    <span className='block text-[13px] font-[600] text-gray-900 leading-snug line-clamp-2 group-hover:text-primary'>{b.title}</span>
                                                    <span className='block mt-1 text-[12px] text-gray-500'>{fmtDate(b.createdAt)}</span>
                                                </span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {allTags.length > 0 && (
                            <div className='rounded-md border border-gray-200 p-5'>
                                <h3 className='text-[15px] font-[700] text-gray-900 mb-3'>Topics</h3>
                                <div className='flex flex-wrap gap-2'>
                                    {allTags.map((t) => <Link key={t} to={`/blog?tag=${encodeURIComponent(t)}`} className='px-3 py-1.5 rounded-full border border-gray-200 text-[12px] font-[600] text-gray-700 capitalize hover:border-gray-900'>{t}</Link>)}
                                </div>
                            </div>
                        )}

                        <div className='rounded-md bg-gray-900 text-white p-5'>
                            <h3 className='text-[16px] font-[700]'>Get new articles first</h3>
                            <p className='mt-1 text-[13px] text-white/70'>Guides and offers in your inbox. No spam.</p>
                            <form onSubmit={subscribe} className='mt-4 flex flex-col gap-2'>
                                <input type='email' name='email' required placeholder='Your email address' className='h-[42px] px-3 rounded-md bg-white text-gray-900 text-[14px] outline-none' />
                                <button className='h-[42px] rounded-md bg-primary hover:bg-[#e94848] text-white text-[14px] font-[600]'>Subscribe</button>
                            </form>
                        </div>

                        <Link to='/productListing' className='rounded-md border border-gray-200 p-5 flex items-center justify-between gap-3 hover:border-gray-900 transition-colors'>
                            <span>
                                <span className='block text-[15px] font-[700] text-gray-900'>Shop the collection</span>
                                <span className='block text-[13px] text-gray-500'>Bags, watches, footwear & more</span>
                            </span>
                            <FiArrowRight className='text-gray-700' />
                        </Link>
                    </aside>
                </div>
            </div>

            {/* Related */}
            {related.length > 0 && (
                <div className='mt-16 pt-12 border-t border-gray-100'>
                <div className='container'>
                    <div className='flex items-end justify-between gap-3 mb-6'>
                        <h2 className='text-[22px] font-[800] text-gray-900'>You may also like</h2>
                        <Link to='/blog' className='text-[13px] font-[600] text-primary flex items-center gap-1'>View all <FiArrowRight /></Link>
                    </div>
                    <div className='grid sm:grid-cols-2 lg:grid-cols-3 gap-6'>
                        {related.map((b) => <PostCard key={b._id} b={b} />)}
                    </div>
                </div>
                </div>
            )}
        </article>
    )
}

export default BlogDetails
