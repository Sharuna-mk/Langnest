import React from 'react'
import { Link } from 'react-router-dom'
import hero from '../../../assets/ero.png'
import CountUp from '../CountUp'
import { trustStats } from '../../data/landingContent'

function Hero() {
  return (
    <section className="relative overflow-hidden band">
      {/* Ambient animated background blobs */}
      <div className="blob w-[420px] h-[420px] -top-20 -left-20 bg-[#66c2dd]"></div>
      <div className="blob w-[460px] h-[460px] top-40 -right-24 bg-[#7c83fd] [animation-delay:-6s]"></div>
      <div className="blob w-[380px] h-[380px] top-[60%] left-[30%] bg-[#4f46e5] opacity-40 [animation-delay:-3s]"></div>

      <div className="relative z-10 mx-auto max-w-6xl px-4">
        <div className="flex justify-center pt-28 sm:pt-36">
          <span className="fade-up bob inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs sm:text-sm text-[#9fdcef] backdrop-blur tracking-wide">
            <span className="pulse-dot inline-block h-2 w-2 rounded-full bg-[#66c2dd]"></span>
            Join the next-gen developer community
          </span>
        </div>

        {/* Single H1 for the whole page */}
        <h1 className="fade-up delay-1 text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-center pt-8 leading-tight">
          <span className="text-white">Where Developers Ask, Learn,</span> <br />
          <span className="gradient-text">and Grow Together.</span>
        </h1>

        <p className="fade-up delay-2 mt-8 italic text-base sm:text-xl text-gray-300 text-center max-w-3xl mx-auto">
          A next-gen community where developers solve doubts together —Python, Java, JavaScript,
          C++, and beyond. Learn faster, build smarter.
        </p>

        <div className="fade-up delay-3 flex flex-col sm:flex-row items-center justify-center gap-4 mt-10">
          <Link
            to="/register"
            className="btn-shine breathe group relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-teal-400 via-blue-500 to-purple-500 px-8 py-4 font-semibold text-white transition-transform duration-300 ease-in-out hover:scale-105 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#66c2dd] focus-visible:ring-offset-2 focus-visible:ring-offset-[#010336]"
          >
            <span className="relative z-10">Get Started</span>
            <span className="nudge relative z-10">→</span>
          </Link>
          <a
            href="#how-it-works"
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-7 py-4 font-semibold text-white backdrop-blur transition-colors hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#66c2dd]"
          >
            See how it works
          </a>
        </div>

        {/* Trust bar — illustrative metrics. TODO: replace with real numbers. */}
        <div className="fade-up delay-4 mt-16 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto border-y border-white/10 py-8">
          {trustStats.map((stat) => (
            <div key={stat.label} className="text-center">
              <div className="text-2xl sm:text-3xl font-bold gradient-text">
                <CountUp end={stat.end} suffix={stat.suffix} />
              </div>
              <div className="mt-1 text-xs sm:text-sm text-gray-400">{stat.label}</div>
            </div>
          ))}
        </div>

        <div className="fade-up delay-4 mt-14 pb-20 flex items-center justify-center">
          <div className="relative w-full max-w-md sm:max-w-lg">
            {/* soft glow halo + slow rotating ring so the mascot feels grounded */}
            <div className="absolute left-1/2 top-1/2 -z-0 h-[120%] w-[120%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(102,194,221,0.28),transparent_62%)]"></div>
            <div className="spin-slow absolute left-1/2 top-1/2 -z-0 h-[115%] w-[115%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-white/10"></div>

            {/* floating glass code chips around the mascot */}
            <span className="chip bob absolute -top-2 left-2 sm:left-6">&lt;/&gt;</span>
            <span className="chip bob absolute top-1/3 -left-3 sm:-left-6 [animation-delay:-2s]">{'{ }'}</span>
            <span className="chip bob absolute top-8 right-2 sm:right-4 [animation-delay:-1s]">JS</span>
            <span className="chip bob absolute bottom-16 -right-2 sm:-right-6 [animation-delay:-3s]">Py</span>
            <span className="chip bob absolute bottom-4 left-6 sm:left-10 [animation-delay:-2.5s]">( )</span>

            <img
              src={hero}
              alt="LangNest developer assistant mascot"
              loading="eager"
              className="float relative z-10 mx-auto w-1/2 sm:w-1/2 md:w-2/3 object-cover drop-shadow-[0_20px_60px_rgba(102,194,221,0.35)]"
            />
          </div>
        </div>
      </div>
    </section>
  )
}

export default Hero
