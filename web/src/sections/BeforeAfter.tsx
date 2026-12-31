import { ChevronsLeftRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'

import { Container } from '../components/Container'
import { Reveal } from '../components/Reveal'
import { SectionHeading } from '../components/SectionHeading'
import { compare, images } from '../content'
import { cx } from '../lib/cx'
import { useInView } from '../lib/useInView'

/*
  The same plumber's site, built twice. The left side is the old site, the
  right side is the new one, and the handle drags between them.

  Two images, both sized, so the page does not jump when they land. The handle
  is a real slider: it takes the mouse, a finger and the arrow keys. The two
  buttons in the bar above the picture jump to one full side.

  The clip lives on the old-site picture only. It must not carry the reveal
  picture animation: that animation also sets clip-path and, with `both`, it
  wins over the inline style and shows the old site across the whole frame.
  The reveal runs on the frame around both pictures instead.
*/
export function BeforeAfter({ size = 'home' }: { size?: 'home' | 'full' }) {
  const [pos, setPos] = useState(50)
  const [dragging, setDragging] = useState(false)
  const frame = useRef<HTMLDivElement>(null)
  const holding = useRef(false)
  const seen = useInView(frame, true)
  const nudged = useRef(false)

  /*
    One small pull the first time the slider is seen, so a visitor knows the
    handle moves. Two renders, and the CSS transition does the easing.
  */
  useEffect(() => {
    if (!seen || nudged.current) return
    nudged.current = true
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const a = window.setTimeout(() => setPos(56), 80)
    const b = window.setTimeout(() => setPos(50), 460)
    return () => {
      window.clearTimeout(a)
      window.clearTimeout(b)
    }
  }, [seen])

  const show = (v: number) => setPos(Math.min(100, Math.max(0, v)))

  const moveTo = (clientX: number) => {
    const el = frame.current
    if (!el) return
    const r = el.getBoundingClientRect()
    show(((clientX - r.left) / r.width) * 100)
  }

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    holding.current = true
    setDragging(true)
    e.currentTarget.setPointerCapture?.(e.pointerId)
    moveTo(e.clientX)
  }

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (holding.current) moveTo(e.clientX)
  }

  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    holding.current = false
    setDragging(false)
    e.currentTarget.releasePointerCapture?.(e.pointerId)
  }

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 2
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault()
      setPos((p) => Math.max(0, p - step))
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault()
      setPos((p) => Math.min(100, p + step))
    } else if (e.key === 'Home') {
      e.preventDefault()
      setPos(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      setPos(100)
    }
  }

  const beforeOn = pos >= 99
  const afterOn = pos <= 1

  const tab =
    'inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-5 font-display text-[15px] font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf'

  return (
    <section
      id="beforeafter"
      aria-labelledby="beforeafter-h"
      className={size === 'full' ? 'mt-24 scroll-mt-24' : 'pb-24 sm:pb-32'}
    >
      <Container>
        <SectionHeading id="beforeafter-h" eyebrow={compare.eyebrow} title={compare.title} lede={compare.lede} />
        <Reveal className="mt-10">
          <figure className={size === 'full' ? 'mx-auto max-w-[1040px]' : 'mx-auto max-w-[940px]'}>
            <div className="overflow-hidden rounded-[20px] border border-line bg-card shadow-raised">
              {/* The bar sits above the picture, so the labels never cover the demo. */}
              <div className="flex items-center justify-between gap-2 border-b border-line bg-wash px-3 py-2 sm:px-4">
                <button
                  type="button"
                  onClick={() => show(100)}
                  aria-pressed={beforeOn}
                  className={cx(
                    tab,
                    beforeOn
                      ? 'bg-night text-on-dark shadow-card'
                      : 'bg-card text-body ring-1 ring-inset ring-line-strong hover:bg-wash hover:text-ink',
                  )}
                >
                  {compare.before}
                </button>
                <span aria-hidden className="hidden select-none text-[13.5px] text-faint sm:block">
                  ← {compare.slider} →
                </span>
                <button
                  type="button"
                  onClick={() => show(0)}
                  aria-pressed={afterOn}
                  className={cx(
                    tab,
                    afterOn
                      ? 'bg-night text-on-dark shadow-card'
                      : 'bg-card text-body ring-1 ring-inset ring-line-strong hover:bg-wash hover:text-ink',
                  )}
                >
                  {compare.after}
                </button>
              </div>
              <div ref={frame} data-pic className="relative select-none overflow-hidden">
                <img
                  src={images.baAfter}
                  width={1200}
                  height={800}
                  alt={compare.afterAlt}
                  loading="lazy"
                  decoding="async"
                  className="block h-auto w-full"
                />
                <img
                  src={images.baBefore}
                  width={1200}
                  height={800}
                  alt={compare.beforeAlt}
                  loading="lazy"
                  decoding="async"
                  className={cx(
                    'absolute inset-0 size-full object-cover',
                    !dragging && 'transition-[clip-path] duration-300 ease-[var(--ease-out-strong)]',
                  )}
                  style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
                />

                <div
                  role="slider"
                  tabIndex={0}
                  aria-label={compare.slider}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(pos)}
                  aria-valuetext={`${Math.round(pos)}%`}
                  onPointerDown={onDown}
                  onPointerMove={onMove}
                  onPointerUp={onUp}
                  onPointerCancel={onUp}
                  onLostPointerCapture={() => {
                    holding.current = false
                    setDragging(false)
                  }}
                  onKeyDown={onKey}
                  className="absolute inset-0 cursor-ew-resize touch-pan-y focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-leaf"
                >
                  <span
                    aria-hidden
                    className={cx(
                      'pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-card/90 shadow-[0_0_0_1px_rgb(0_0_0/0.10)]',
                      !dragging && 'transition-[left] duration-300 ease-[var(--ease-out-strong)]',
                    )}
                    style={{ left: `${pos}%` }}
                  />
                  <span
                    aria-hidden
                    className={cx(
                      'pointer-events-none absolute top-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-card text-ink shadow-raised ring-1 ring-black/10',
                      !dragging && 'transition-[left] duration-300 ease-[var(--ease-out-strong)]',
                    )}
                    style={{ left: `clamp(22px, ${pos}%, calc(100% - 22px))` }}
                  >
                    <ChevronsLeftRight className="size-5" />
                  </span>
                </div>
              </div>
            </div>
            <figcaption className="mt-3 text-center text-[15px] text-faint">{compare.note}</figcaption>
          </figure>
        </Reveal>
      </Container>
    </section>
  )
}
