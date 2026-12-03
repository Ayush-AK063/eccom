import React from 'react'
import { Link } from 'react-router-dom'
import { FiClock, FiArrowRight } from 'react-icons/fi'
import { fmtDate, readMinutes, summary } from '../../utils/blog'

// Blog card (sirf blog pages ke liye; home wala BlogItem alag hai)
const PostCard = ({ b }) => (
  <article className='group h-full flex flex-col bg-white rounded-md border border-gray-200 overflow-hidden hover:shadow-[0_14px_30px_-12px_rgba(17,24,39,0.18)] transition-shadow'>
    <Link to={`/blog/${b._id}`} className='relative block aspect-[16/10] bg-gray-100 overflow-hidden'>
      {b.images?.[0] && <img src={b.images[0]} alt={b.title} loading='lazy' className='absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105' />}
      {b.tags?.[0] && <span className='absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[11px] font-[700] uppercase tracking-wide text-gray-900'>{b.tags[0]}</span>}
    </Link>
    <div className='flex flex-col flex-1 p-5'>
      <div className='flex items-center gap-2 text-[12px] text-gray-500'>
        <span>{fmtDate(b.createdAt)}</span><span className='text-gray-300'>•</span>
        <span className='flex items-center gap-1'><FiClock /> {readMinutes(b.description)} min read</span>
      </div>
      <h3 className='mt-2 text-[17px] font-[700] text-gray-900 leading-snug line-clamp-2'>
        <Link to={`/blog/${b._id}`} className='group-hover:text-primary transition-colors'>{b.title}</Link>
      </h3>
      <p className='mt-2 text-[14px] text-gray-600 leading-[22px] line-clamp-3'>{summary(b)}</p>
      <Link to={`/blog/${b._id}`} className='mt-auto pt-4 inline-flex items-center gap-1.5 w-fit text-[13px] font-[700] text-gray-900 group-hover:text-primary'>
        Read article <FiArrowRight className='transition-transform group-hover:translate-x-1' />
      </Link>
    </div>
  </article>
)


export default PostCard
