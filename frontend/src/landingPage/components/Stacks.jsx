import React from 'react'
import Reveal from './Reveal'
import { stacks } from '../data/landingContent'

function Stacks() {
  return (
    <section className="relative overflow-hidden band py-24">
      {/* ambient glow */}
      <div className="blob w-[420px] h-[420px] -top-10 right-0 bg-[#7c83fd] opacity-30"></div>
      <div className="blob w-[380px] h-[380px] bottom-0 -left-20 bg-[#66c2dd] opacity-30 [animation-delay:-5s]"></div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal className="text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#66c2dd]">Tech Stacks</p>
          <h2 className="mt-3 text-3xl md:text-5xl font-bold text-white">Begin With The Stack You Love</h2>
        </Reveal>

        <div className="mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {stacks.map(({ icon, name, desc }, i) => (
            <Reveal key={name} variant="scale" delay={(i % 3) * 100} className="feature group p-7 text-left">
              <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-white/5 border border-white/10 transition-transform duration-300 group-hover:scale-110">
                <img width="40" height="40" src={icon} alt={`${name} logo`} loading="lazy" decoding="async" />
              </div>
              <h3 className="text-xl font-bold mt-5 text-white tracking-wide">{name}</h3>
              <p className="mt-3 text-base text-gray-300 leading-relaxed">{desc}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Stacks
