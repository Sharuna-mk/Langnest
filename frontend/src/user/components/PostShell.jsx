import React from 'react'
import { Outlet } from 'react-router-dom'
import Userhome from '../pages/Userhome'

// Signed-in readers get the app's sidebar around a post; visitors with a shared link get the post alone
function PostShell() {
  return sessionStorage.getItem('token') ? <Userhome /> : <Outlet />
}

export default PostShell
