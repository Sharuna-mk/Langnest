import { Route,  Routes } from 'react-router-dom'
import './App.css'
import HeroSection from './landingPage/pages/HeroSection'
import Userhome from './user/pages/Userhome'
import Settings from './user/components/Settings'
import Createpost from './user/components/Createpost'
import Home from './user/components/Home'
import Profile from './user/components/Profile'
import Mainlayout from './admin/components/Mainlayout'
import Message from './user/components/Message'
import Language from './user/pages/Language'
import Dashboard from './admin/pages/Dashboard'
import Billing from './admin/pages/Billing'
import Reports from './admin/pages/Reports'
import Userlist from './admin/pages/Userlist'
import Adminprofile from './admin/pages/Adminprofile'
import Auth from './authentication/Auth'
import ForgotPassword from './authentication/ForgotPassword'
import ResetPassword from './authentication/ResetPassword'
import Protectedroute from './user/components/Protectedroute'
import SinglePost from './user/components/SinglePost'
import PostShell from './user/components/PostShell'
import EditProfile from './user/components/EditProfile'
import Premium from './user/components/Premium'
import PaymentSucess from './user/components/payment/PaymentSucess'
import PaymentFailed from './user/components/payment/PaymentFailed'
import PageNotFound from './pages/PageNotFound'
import Notification from './user/components/Notification'
import PublicProfile from './user/components/publicProfile/PublicProfile'


function App() {
  return (
    <>
 
   <Routes>
    <Route path='/' element={<HeroSection />} />
    <Route path='/login' element={<Auth key='login'/>}/>
    <Route path='/forgot-password' element={<ForgotPassword />}/>
    <Route path='/reset-password/:token' element={<ResetPassword />}/>
    <Route path='/register' element={ <Auth key='register' register/>}/>
    <Route path='/*' element={<PageNotFound/>}/>
   

  {/* user */}
   <Route path='/language' element={<Protectedroute><Language/></Protectedroute>}/>
    <Route path="/user" element={<Userhome />}>
   <Route index path=":language/feed"  element={ <Home />}/>
   <Route path="message" element={ <Message />}/>
   <Route path="premium" element={ <Premium />}/>
   <Route path="notification" element={ <Notification />}/>
   <Route path="editProfile" element={ <EditProfile />}/>
   <Route path=":language/create-post" element={ <Createpost />}/>
   <Route path="profile" element={ <Profile />}/>
   <Route path="profile/:id" element={<PublicProfile />}/>
   <Route path="setting" element={ <Settings />}/>
    </Route>
    <Route path='/payment-success' element={<PaymentSucess/>}/>
    <Route path='/payment-failed' element={<PaymentFailed/>}/>
    {/* a shared post link: inside the app shell when signed in, on its own when not */}
    <Route element={<PostShell />}>
      <Route path="/posts/:id" element={<SinglePost />}/>
    </Route>
    
    {/* admin */}
    <Route path='/admin' element={<Mainlayout/>}>
    <Route index element={<Dashboard/>}/>
    <Route path='billing' element={<Billing/>}/>
    <Route path='userlist' element={<Userlist/>}/>
    <Route path='report' element={<Reports/>}/>
    <Route path='profile' element={<Adminprofile/>}/>

    </Route>

   </Routes>
  
   
  
    </>
  )
}

export default App
