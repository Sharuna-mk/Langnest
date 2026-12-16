import React from 'react'
import Reveal from '../Reveal'
import { testimonials } from '../../data/landingContent'

function Testimonials() {
  return (
    <section className="relative overflow-hidden band py-24">
      <div className="blob w-[420px] h-[420px] top-10 -left-24 bg-[#7c83fd] opacity-25"></div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal className="text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#66c2dd]">Loved by developers</p>
          <h2 className="mt-3 text-3xl md:text-5xl font-bold text-white">What the community says</h2>
        </Reveal>

        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
          {testimonials.map((t, i) => (
            <Reveal key={i} variant="scale" delay={i * 120} className="testimonial p-8 pt-12">
              <p className="text-gray-200 leading-relaxed">{t.quote}</p>
              <div className="mt-6 flex items-center gap-4">
                <img
                  src={t.avatar}
                  alt={`${t.name} avatar`}
                  loading="lazy"
                  decoding="async"
                  className="h-12 w-12 rounded-full border border-white/10"
                />
                <div>
                  <div className="font-semibold text-white">{t.name}</div>
                  <div className="text-sm text-gray-400">{t.role}</div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Testimonials
