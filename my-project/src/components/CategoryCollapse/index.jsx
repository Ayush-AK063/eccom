import React, { useContext, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '@mui/material/Button'
import { FaRegMinusSquare } from "react-icons/fa"
import { FaRegPlusSquare } from "react-icons/fa";
import { MyContext } from '../../App';

// Drawer ki category list (3 level). onNavigate = link click par drawer band
const CategoryCollapse = ({ onNavigate }) => {

    const context = useContext(MyContext);
    const [submenuIndex, setSubmenuIndex] = useState(null);
    const [innerSubmenuIndex, setinnerSubmenuIndex] = useState(null);

    const openSubmenu = (index) => {
        setSubmenuIndex(submenuIndex === index ? null : index);
        setinnerSubmenuIndex(null);
    }

    const openInnerSubmenu = (index) => {
        setinnerSubmenuIndex(innerSubmenuIndex === index ? null : index);
    }

    const toggleIcon = (isOpen, onClick) => (
        <button type='button' onClick={onClick} aria-label={isOpen ? 'Collapse' : 'Expand'} aria-expanded={isOpen}
            className={`absolute top-1/2 -translate-y-1/2 right-3 w-[30px] h-[30px] rounded-md flex items-center justify-center transition-colors ${isOpen ? 'text-primary' : 'text-gray-400 hover:text-gray-800'}`}>
            {isOpen ? <FaRegMinusSquare /> : <FaRegPlusSquare />}
        </button>
    )

    return (
        <>
            <div className='scroll'>
                <ul className='w-full'>
                    {context?.catData?.map((cat, index) => (
                        <li className='list-none' key={cat._id}>
                            <div className='relative'>
                                <Link to={`/productListing?catId=${cat._id}`} className='w-full block' onClick={onNavigate}>
                                    <Button className={`w-full !text-left !justify-start !px-4 !py-2 !pr-12 !gap-3 !text-[14px] !font-[500] !normal-case !rounded-none ${submenuIndex === index ? '!text-primary !bg-red-50/60' : '!text-[rgba(0,0,0,0.8)]'}`}>
                                        <span className='w-[34px] h-[34px] rounded-md bg-gray-100 overflow-hidden shrink-0 flex items-center justify-center'>
                                            {cat.images?.[0]
                                                ? <img src={cat.images[0]} alt='' className='w-full h-full object-cover' />
                                                : <span className='text-[13px] font-[700] text-gray-400'>{cat.name?.[0]?.toUpperCase()}</span>}
                                        </span>
                                        <span className='truncate capitalize'>{cat.name}</span>
                                    </Button>
                                </Link>
                                {cat.children?.length > 0 && toggleIcon(submenuIndex === index, () => openSubmenu(index))}
                            </div>

                            {submenuIndex === index && cat.children?.length > 0 && (
                                <ul className='w-full submenu ml-[33px] pl-3 my-1 border-l-2 border-gray-100'>
                                    {cat.children.map((subCat, index_) => (
                                        <li className='list-none' key={subCat._id}>
                                            <div className='relative'>
                                                <Link to={`/productListing?subCatId=${subCat._id}`} className='w-full block' onClick={onNavigate}>
                                                    <Button className='w-full !text-left !justify-start !px-3 !pr-12 !text-[14px] !normal-case !rounded-md !text-[rgba(0,0,0,0.75)] hover:!text-primary'>
                                                        <span className='truncate capitalize'>{subCat.name}</span>
                                                    </Button>
                                                </Link>
                                                {subCat.children?.length > 0 && toggleIcon(innerSubmenuIndex === index_, () => openInnerSubmenu(index_))}
                                            </div>

                                            {innerSubmenuIndex === index_ && subCat.children?.length > 0 && (
                                                <ul className='w-full inner_submenu ml-3 pl-3 mb-1 border-l-2 border-gray-100'>
                                                    {subCat.children.map((thirdCat) => (
                                                        <li className='list-none' key={thirdCat._id}>
                                                            <Link to={`/productListing?thirdSubCatId=${thirdCat._id}`} onClick={onNavigate}
                                                                className='block py-1.5 px-3 text-[13px] text-gray-600 hover:text-primary capitalize transition-colors'>
                                                                {thirdCat.name}
                                                            </Link>
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </li>
                    ))}
                </ul>
            </div>
        </>
    )
}

export default CategoryCollapse
