import React from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../Reveal'
import { steps } from '../../data/landingContent'

function HowItWorks() {
  return (
    <section id="how-it-works" className="band-alt py-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <Reveal className="text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#66c2dd]">How it works</p>
          <h2 className="mt-3 text-3xl md:text-5xl font-bold text-white">From doubt to mastery in 5 steps</h2>
          <p className="mt-4 mx-auto max-w-xl text-gray-300">
            A simple path that takes you from picking a language to growing with the community.
          </p>
        </Reveal>

        <ol className="timeline mt-16 space-y-8">
          {steps.map((step, i) => (
            <Reveal
              as="li"
              key={step.title}
              variant="left"
              delay={i * 80}
              className="relative flex items-start gap-5 sm:gap-7 pl-1"
            >
              <div className="timeline-node">{i + 1}</div>
              <div className="feature flex-1 p-6">
                <h3 className="text-lg font-bold text-white">{step.title}</h3>
                <p className="mt-2 text-gray-300 leading-relaxed">{step.desc}</p>
              </div>
            </Reveal>
          ))}
        </ol>

        <Reveal className="mt-14 text-center">
          <Link
            to="/register"
            className="btn-shine relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-teal-400 via-blue-500 to-purple-500 px-8 py-4 font-semibold text-white transition-transform duration-300 hover:scale-105 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#66c2dd] focus-visible:ring-offset-2 focus-visible:ring-offset-[#070a47]"
          >
            Start your journey
            <span className="nudge">→</span>
          </Link>
        </Reveal>
      </div>
    </section>
  )
}

export default HowItWorks
