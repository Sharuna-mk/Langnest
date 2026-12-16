import React, { useState } from 'react'
import { GoHomeFill } from "react-icons/go";
import { FaSearch } from "react-icons/fa";
import { RiMessage3Fill } from "react-icons/ri";
import { IoMdNotifications } from "react-icons/io";
import { MdOutlineAdd } from "react-icons/md";
import { FaRegUserCircle } from "react-icons/fa";
import { IoMdSettings } from "react-icons/io";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import Search from '../components/Search';
import { Link, Outlet, useParams } from 'react-router-dom';
import logo from '../../assets/logobg.png';
import Home from '../components/Home';
import premium from '../../assets/premium.png'



function Userhome() {
  const { selectedLanguage } = useParams();
  const [collapsed, setCollapsed] = useState(false)
  const userDetails = sessionStorage.getItem("userDetails")
  const userData = JSON.parse(userDetails)
  const userLanguage = userData.selectedLanguage
  const language = selectedLanguage || userLanguage
  const navItemClass = `flex h-11 w-full items-center rounded-lg text-gray-800 transition-colors hover:bg-[#66c2dd]/15 hover:text-[#167b95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66c2dd] dark:text-white ${collapsed ? 'justify-center' : 'gap-3 px-3'}`

  return (

    <>

      <div className="min-h-screen text-white bg-primary dark:bg-primary-dark">

        <div className="flex min-h-screen w-full">
          <div className="relative w-full min-w-0">
            <div className={`fixed hidden h-screen overflow-hidden border-r border-gray-400 bg-primary text-black shadow dark:bg-primary-dark dark:text-white sm:block
  transition-all duration-300 ease-in-out
            ${collapsed ? "w-24 p-2" : "w-64 p-4"}`} >

              <div className="flex h-full w-full flex-col font-semibold text-base transition-all duration-300">

                <div className={`flex w-full items-center ${collapsed ? 'flex-col gap-3' : 'justify-between gap-2'}`}>
                  <div className={`flex min-w-0 items-center ${collapsed ? 'justify-center' : ''}`}>
                    <img src={logo} alt="LangNest" width={collapsed ? 48 : 80} />
                    {!collapsed && <div className="whitespace-nowrap text-lg font-semibold text-[#66c2dd]">LangNest</div>}
                  </div>
                  <button
                    type="button"
                    onClick={() => setCollapsed((value) => !value)}
                    aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                    title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-gray-700 transition-colors hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66c2dd] dark:text-white"
                  >
                    {collapsed ? <FiChevronRight aria-hidden="true" /> : <FiChevronLeft aria-hidden="true" />}
                  </button>
                </div>


                <nav aria-label="Main navigation" className="mt-8 flex w-full flex-col gap-2">
                  <Link to={`/user/${language}/feed`} title={collapsed ? 'Home' : undefined} className={navItemClass} onClick={() => setCollapsed(false)}>
                    <GoHomeFill className="shrink-0 text-2xl" aria-hidden="true" />
                    {!collapsed && <span className="whitespace-nowrap">Home</span>}
                  </Link>
                  <Link to="message" title={collapsed ? 'Messages' : undefined} className={navItemClass} onClick={() => setCollapsed(true)}>
                    <RiMessage3Fill className="shrink-0 text-2xl" aria-hidden="true" />
                    {!collapsed && <span className="whitespace-nowrap">Messages</span>}
                  </Link>
                  <Link to="notification" title={collapsed ? 'Notifications' : undefined} className={navItemClass} onClick={() => setCollapsed(false)}>
                    <IoMdNotifications className="shrink-0 text-2xl" aria-hidden="true" />
                    {!collapsed && <span className="whitespace-nowrap">Notifications</span>}
                  </Link>
                  <Link to={`/user/${language}/create-post`} title={collapsed ? 'Create' : undefined} className={navItemClass} onClick={() => setCollapsed(false)}>
                    <MdOutlineAdd className="shrink-0 text-2xl" aria-hidden="true" />
                    {!collapsed && <span className="whitespace-nowrap">Create</span>}
                  </Link>
                  <Link to="profile" title={collapsed ? 'Profile' : undefined} className={navItemClass} onClick={() => setCollapsed(false)}>
                    <FaRegUserCircle className="shrink-0 text-2xl" aria-hidden="true" />
                    {!collapsed && <span className="whitespace-nowrap">Profile</span>}
                  </Link>
                  <Link to="premium" title={collapsed ? 'Premium' : undefined} className={navItemClass} onClick={() => setCollapsed(false)}>
                    <img src={premium} alt="" className="h-7 w-7 shrink-0 object-contain" />
                    {!collapsed && <span className="whitespace-nowrap">Premium</span>}
                  </Link>
                </nav>

                <Link to="setting" title={collapsed ? 'Settings' : undefined} className={`${navItemClass} mt-auto`} onClick={() => setCollapsed(false)}>
                  <IoMdSettings className="shrink-0 text-2xl" aria-hidden="true" />
                  {!collapsed && <span className="whitespace-nowrap">Settings</span>}
                </Link>

              </div>

            </div>

            <div className={`flex w-full min-w-0 justify-center ${collapsed ? 'sm:pl-24' : 'sm:pl-64'}`}>



              <Outlet />


            </div>
          </div>
          <div className="block sm:hidden text-white fixed bottom-0 left-0 w-full border border-gray-700 text-white p-4 text-center">
            <div className="flex justify-between">
              <GoHomeFill className='text-3xl ms-5' />
              <FaSearch className='text-3xl' />
              <MdOutlineAdd className='text-3xl' />
              <RiMessage3Fill className='text-3xl' />
              <FaRegUserCircle className='text-3xl me-5' />

            </div>
          </div>
        </div>

      </div>


    </>
  )
}

export default Userhome
