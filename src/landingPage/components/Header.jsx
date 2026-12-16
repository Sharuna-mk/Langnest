import React, { useState } from 'react'
import { GiHamburgerMenu } from "react-icons/gi";
import { IoClose } from "react-icons/io5";
import { Link } from 'react-router-dom';
import logo from '../../assets/logobg.png'



function Header() {
//to check whether navmenu is open or close
 const [nav,setNav]=useState(false)
  return (
    <>
       <header>
      <nav>
        <div className='shadow fixed top-0  z-150 w-full px-4 lg:px-6 py-1.2' style={{backgroundColor:'#010336'}}>
        <div className="flex flex-wrap justify-between items-center w-full ">
          <a href="#">
            {/* logo */}
            <div className="flex items-center">
  <img src={logo} alt="Logo" width={'100px'} />
            <span className="text-2xl font-semibold whitespace-nowrap text-[#66c2dd]">
          
              LangNest
            </span>
            </div>
            
          </a>
            {/*to show nav items */}
          <div
            className={`flex-col md:flex md:flex-row items-center w-full md:w-auto md:order-2 transition-all duration-300 ${
              nav
                ? "absolute top-14 left-0 w-full bg-[#010336] shadow-md p-4 md:relative md:top-0 md:w-auto md:bg-transparent md:shadow-none"
                : "hidden md:flex gap-6"
            }`}
          >
            {/* items */}
  			<ul className="flex flex-col gap-1 md:flex-row md:gap-8">
              <li>
                <a
                  href="#"
                    className="block rounded px-3 py-2 text-white transition-colors duration-200 hover:text-[#66c2dd] focus-visible:text-[#66c2dd] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66c2dd]/70 md:px-0 md:py-0"
                >
                  Home
                </a>
              </li>
              <li>
                <a
                href='#features'
                  className="block rounded px-3 py-2 text-white transition-colors duration-200 hover:text-[#66c2dd] focus-visible:text-[#66c2dd] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66c2dd]/70 md:px-0 md:py-0"
                >
                  Features
                </a>
              </li>
              <li>
                <Link
                 to={'/about'}
                  className="block rounded px-3 py-2 text-white transition-colors duration-200 hover:text-[#66c2dd] focus-visible:text-[#66c2dd] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66c2dd]/70 md:px-0 md:py-0"
                >
                  About
                </Link>
              </li>
              <li>
                <Link to={'/login'}
                  className="block rounded px-3 py-2 text-white transition-colors duration-200 hover:text-[#66c2dd] focus-visible:text-[#66c2dd] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66c2dd]/70 md:px-0 md:py-0"
               >
                  Log In
                </Link>
              </li>
            </ul>
            <Link to={'/register'}
              className="mt-4 md:mt-0 rounded-full bg-slate-800 py-2 px-4 border border-transparent text-center text-sm text-white transition-all shadow-md hover:shadow-lg focus:bg-slate-700 focus:shadow-none active:bg-slate-700 hover:bg-slate-700 active:shadow-none disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none"
              type="button"
            >
              Sign Up 
            </Link>
          </div>
     {/* hamburger icon for mobile devices */}
          <div className="md:hidden flex items-center">
            <button
              type="button"
              className="inline-flex items-center p-2 ml-1 text-sm text-white rounded-lg transition-colors hover:text-[#66c2dd] focus:outline-none focus:ring-2 focus:ring-[#66c2dd]/70"
              onClick={() => setNav(!nav)}
            >
             {nav?<IoClose /> :<GiHamburgerMenu />
             }
            </button>
          </div>
        </div>
        </div>
      </nav>
    </header>
    </>
  )
}

export default Header
