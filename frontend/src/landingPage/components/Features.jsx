import React from 'react'
import { RiUserCommunityFill, RiMiniProgramLine } from 'react-icons/ri'
import { FaSearch } from 'react-icons/fa'
import { PiPathFill } from 'react-icons/pi'
import { MdSecurity } from 'react-icons/md'
import { SiImessage } from 'react-icons/si'

const features = [
  { icon: <RiUserCommunityFill aria-hidden="true" />, title: 'Community Sharing', desc: 'Post snippets, projects and solutions, and get feedback from other developers.' },
  { icon: <FaSearch aria-hidden="true" />, title: 'Smart Search & Filter', desc: 'Find the right question, answer or snippet, then narrow it down by language.' },
  { icon: <PiPathFill aria-hidden="true" />, title: 'Personalized Learning Path', desc: 'Pick the stack you want to learn and build your skills step by step.' },
  { icon: <RiMiniProgramLine aria-hidden="true" />, title: 'Multi-Language Support', desc: 'Every language has its own feed, so you see what matters to your work.' },
  { icon: <MdSecurity aria-hidden="true" />, title: 'Secure & Reliable', desc: 'Sign in with your email or Google account and keep your work in one place.' },
  { icon: <SiImessage aria-hidden="true" />, title: 'DM & Collaboration', desc: 'Message developers directly, talk through a fix and build projects together.' },
]

function Features() {
  return (
    <section id="features" className="lp-features" tabIndex={-1}>
      <div className="lp-wrap">
        <h2 className="lp-anim">Next-Gen Code Security</h2>
        <div className="lp-grid">
          {features.map(({ icon, title, desc }) => (
            <div className="lp-card lp-anim" key={title}>
              {icon}
              <h3>{title}</h3>
              <p>{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Features
