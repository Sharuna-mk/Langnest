import React, { useContext, useState } from 'react'
import { NavLink, Outlet, useParams } from 'react-router-dom'
import { FiBell, FiChevronLeft, FiChevronRight, FiHome, FiMessageSquare, FiPlus, FiSettings, FiUser } from 'react-icons/fi'
import { HiOutlineSparkles } from 'react-icons/hi2'
import logo from '../../assets/logobg.png'
import Avatar from '../components/ui/Avatar'
import { NotificationContext } from '../../context/notificationContext'
import { shareContext } from '../../context/SearchContextShare'

function Userhome() {
  const { selectedLanguage } = useParams()
  const [collapsed, setCollapsed] = useState(false)
  let userData = {}
  try {
    userData = JSON.parse(sessionStorage.getItem("userDetails") || '{}') || {}
  } catch {
    userData = {}
  }
  const userLanguage = userData.selectedLanguage
  const language = selectedLanguage || userLanguage || 'javascript'
  const notificationContext = useContext(NotificationContext)
  const notificationCount = notificationContext?.unreadCount || 0
  const { userChat } = useContext(shareContext)
  const messageCount = (Array.isArray(userChat) ? userChat : [])
    .reduce((total, chat) => total + (Number(chat?.unreadCount) || 0), 0)
  const formatBadge = (count) => count > 99 ? '99+' : count
  const profilePhoto = userData.profilePic || userData.profile || userData.avatar || ''
  const displayName = userData.username || userData.fullName || 'Your Name'

  const home = { to: `/user/${language}/feed`, label: 'Home', icon: <FiHome aria-hidden="true" /> }
  const messages = { to: '/user/message', label: 'Messages', icon: <FiMessageSquare aria-hidden="true" /> }
  const notifications = { to: '/user/notification', label: 'Notifications', icon: <FiBell aria-hidden="true" /> }
  const create = { to: `/user/${language}/create-post`, label: 'Create', icon: <FiPlus aria-hidden="true" /> }
  const profile = { to: '/user/profile', label: 'Profile', icon: <FiUser aria-hidden="true" /> }
  const premium = { to: '/user/premium', label: 'Premium', icon: <HiOutlineSparkles aria-hidden="true" /> }
  const settings = { to: '/user/setting', label: 'Settings', icon: <FiSettings aria-hidden="true" /> }

  // Messages needs the room, so opening it folds the menu
  const sideLink = ({ to, label, icon, badge }) => (
    <NavLink
      key={label}
      to={to}
      className={({ isActive }) =>
        `flex min-h-11 flex-none items-center gap-3.5 rounded-lg px-3 text-sm font-medium whitespace-nowrap no-underline transition-colors ${
          collapsed ? 'w-12 justify-center px-0' : 'w-full'
        } ${isActive
          ? 'bg-zinc-200 text-black dark:bg-zinc-800 dark:text-white'
          : 'text-zinc-600 hover:bg-zinc-100 hover:text-black dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-white'}`
      }
      title={collapsed ? label : undefined}
      aria-label={label}
      onClick={() => setCollapsed(to === messages.to)}
    >
      <span className="[&>svg]:h-[22px] [&>svg]:w-[22px]">{icon}</span>
      {!collapsed && <span className="flex-1">{label}</span>}
      {!collapsed && badge > 0 && (
        <span className="grid h-[22px] min-w-[22px] place-items-center rounded-full bg-blue-600 px-1.5 text-[10px] font-extrabold text-white">
          {formatBadge(badge)}
        </span>
      )}
    </NavLink>
  )

  return (
    <div className="ln-user min-h-screen bg-white text-zinc-950 dark:bg-black dark:text-white">
      <aside className={`fixed inset-y-0 left-0 z-30 hidden h-screen flex-col border-r border-zinc-200 bg-white px-3 py-3.5 pb-2.5 text-zinc-950 dark:border-zinc-800 dark:bg-black dark:text-white sm:flex ${collapsed ? 'w-[78px]' : 'w-[255px]'}`}>
        <div className={`mb-3 flex min-h-12 items-center justify-between gap-2 ${collapsed ? 'justify-center' : 'mx-2'}`}>
          <div className="flex items-center gap-2.5">
            <img src={logo} alt="LangNest" className="h-10 w-10 rounded-lg object-cover" />
            {!collapsed && <span aria-hidden="true">LangNest</span>}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`grid h-8 place-items-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-600 cursor-pointer hover:bg-zinc-100 hover:text-black dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-900 dark:hover:text-white ${collapsed ? 'absolute right-[-12px] z-40 w-6 rounded-l-none' : 'w-8'}`}
          >
            {collapsed
              ? <FiChevronRight className="h-4 w-4" aria-hidden="true" />
              : <FiChevronLeft className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
        <nav aria-label="Main navigation" className="flex flex-col gap-1">
          <NavLink
            to={`/user/${language}/create-post`}
            className={`mx-0.5 mb-2 flex h-12 items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-zinc-100 text-sm font-bold no-underline text-zinc-950 transition-colors hover:bg-zinc-200 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:hover:bg-zinc-800 ${collapsed ? 'w-12' : 'w-[calc(100%-4px)]'}`}
            aria-label="Create post"
            title={collapsed ? 'Create post' : undefined}
          >
            <FiPlus className="h-[18px] w-[18px]" aria-hidden="true" />
            {!collapsed && <span>Create post</span>}
          </NavLink>
          <div className={`h-6 px-2.5 pt-1 text-[11px] font-extrabold tracking-[0.08em] text-zinc-400 ${collapsed ? 'hidden' : ''}`}>{!collapsed && 'MENU'}</div>
          {[home,
            { ...messages, badge: messageCount },
            { ...notifications, badge: notificationCount },
            profile
          ].map(sideLink)}
        </nav>
        <div className={`mt-auto flex flex-col gap-0.5 ${collapsed ? 'items-center' : ''}`}>
          {!collapsed && (
            <NavLink to="/user/premium" className="mx-px mb-2 block rounded-lg border border-zinc-200 bg-zinc-50 p-2.5 no-underline text-zinc-950 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-white dark:hover:bg-zinc-900">
              <div className="flex items-center gap-1.5 text-[13px] font-extrabold text-amber-500">
                <HiOutlineSparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>LangNest Premium</span>
              </div>
              <p className="my-2 text-[11px] leading-4 text-zinc-600 dark:text-zinc-300">Unlock every feature and learn without ads.</p>
              <span className="grid h-[34px] w-full place-items-center rounded-md bg-amber-400 text-xs font-extrabold text-zinc-900">Upgrade</span>
            </NavLink>
          )}
          {collapsed && sideLink(premium)}
          {sideLink(settings)}
          <NavLink
            to="/user/profile"
            className={`flex min-h-[58px] items-center gap-2.5 border-t border-zinc-200 px-3.5 py-2 no-underline text-zinc-950 dark:border-zinc-800 dark:text-white ${collapsed ? 'w-[58px] justify-center px-0' : '-mx-3 -mb-2.5 w-[255px] px-3.5'}`}
            aria-label={displayName}
            title={collapsed ? displayName : undefined}
          >
            {profilePhoto
              ? <Avatar src={profilePhoto} size="sm" className="!h-9 !w-9 flex-none" />
              : <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-zinc-200 text-xs font-extrabold text-zinc-800 dark:bg-zinc-800 dark:text-zinc-100">{displayName.charAt(0).toUpperCase()}</span>}
            {!collapsed && (
              <div className="flex min-w-0 flex-col">
                <strong className="max-w-[145px] truncate text-[13px]">{displayName}</strong>
              </div>
            )}
          </NavLink>
        </div>
      </aside>

      <div className={`flex min-h-screen w-full min-w-0 justify-center ${collapsed ? 'sm:pl-24' : 'sm:pl-64'}`}>
        <Outlet />
      </div>

      <nav aria-label="Main navigation" className="fixed inset-x-0 bottom-0 z-30 flex h-14 items-center justify-around border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-black sm:hidden">
        {[home, messages, create, notifications, profile].map(({ to, label, icon }) => (
          <NavLink
            key={label}
            to={to}
            aria-label={label}
            className={({ isActive }) =>
              `grid h-[46px] w-14 place-items-center rounded-xl text-zinc-500 dark:text-zinc-400 ${
                label === 'Create'
                  ? 'bg-black text-white dark:bg-white dark:text-black'
                  : isActive
                    ? 'text-black dark:text-white'
                    : ''
              }`
            }
          >
            <span className="[&>svg]:h-[23px] [&>svg]:w-[23px]">{icon}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export default Userhome
