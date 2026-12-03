import React from 'react';
import { Link } from 'react-router-dom';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import { IoMdClose } from "react-icons/io";
import { RiMenu2Fill } from "react-icons/ri";
import { FiArrowRight } from "react-icons/fi";
import CategoryCollapse from '../../CategoryCollapse';


const CategoryPanel = (props) => {

    const toggleDrawer = (newOpen) => () => {
        props.setIsOpenCatPanel(newOpen);
    }

  const DrawerList = (
    <Box sx={{ width: 300 }} role="presentation" className='categoryPanel flex flex-col h-full'>

        <div className='flex items-center justify-between px-4 py-4 border-b border-gray-200'>
            <h3 className='text-[16px] font-[700] text-gray-900 flex items-center gap-2'>
                <RiMenu2Fill className='text-[18px] text-primary' />
                Shop By Categories
            </h3>
            <button type='button' onClick={toggleDrawer(false)} aria-label='Close'
                className='w-[32px] h-[32px] rounded-full flex items-center justify-center text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors'>
                <IoMdClose className='text-[20px]' />
            </button>
        </div>

        <div className='flex-1 overflow-y-auto py-2'>
            <CategoryCollapse onNavigate={toggleDrawer(false)} />
        </div>

        <Link to='/productListing' onClick={toggleDrawer(false)}
            className='flex items-center justify-between px-4 py-4 border-t border-gray-200 text-[14px] font-[600] text-gray-900 hover:text-primary transition-colors'>
            View all products <FiArrowRight />
        </Link>

    </Box>
  );


  return (
    <>
        <Drawer open={props.isopenCatPanel} onClose={toggleDrawer(false)}>
            {DrawerList}
        </Drawer>
    </>
  )
}

export default CategoryPanel
