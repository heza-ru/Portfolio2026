import { useEffect, useRef, useState } from 'react'
import { useLenis } from '@studio-freight/react-lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { WORKS } from '../data/site'

/* The pinned stage needs room and a wheel; everyone else gets a plain list. */
const PINNED = '(min-width: 1024px) and (min-height: 600px) and (hover: hover) and (prefers-reduced-motion: no-preference)'
const STACKED = '(prefers-reduced-motion: no-preference) and (max-width: 1023px), (prefers-reduced-motion: no-preference) and (max-height: 599px), (prefers-reduced-motion: no-preference) and (hover: none)'

/* Scroll distance per project, in viewport heights. The cut plays in the
   middle of each step, so every project also gets time at rest. */
const STEP_VH = 0.8
const REST = 0.45
const LAST = WORKS.length - 1
const NEGATIVE = 'invert(1) grayscale(1)'
const POSITIVE = 'invert(0) grayscale(0)'

/* The roles pin in WhoIAm is created after the intro, i.e. later than these
   triggers but higher up the page. A lower priority makes them measure after
   it, so its pin spacing is included. */
const refreshPriority = -1

/* A loose pile: each print sits at its own angle */
const TILT = [-1.6, 1.1, -0.7, 1.8, -1.2, 0.8, -0.5]

function Photo({ work, alt }) {
    if (!work.image) return <div className="works-blank">Coming soon</div>
    return (
        <img
            src={`/works/${work.image}.avif`}
            srcSet={`/works/${work.image}-800.avif 800w, /works/${work.image}.avif 1600w`}
            sizes="(min-width: 1024px) 62vw, 92vw"
            alt={alt}
            loading="lazy"
            decoding="async"
            draggable="false"
        />
    )
}

function Polaroid({ work, alt }) {
    return (
        <div className="works-polaroid">
            <div className="works-photo"><Photo work={work} alt={alt} /></div>
            <div className="works-caption">
                <span>{work.title}</span>
                <span>{work.year}</span>
            </div>
        </div>
    )
}

function Item({ work, active, tilt }) {
    const external = { target: '_blank', rel: 'noopener noreferrer' }
    const halves = (
        <>
            <div className="works-half works-half--top"><Polaroid work={work} alt={`${work.title} screenshot`} /></div>
            <div className="works-half works-half--bottom" aria-hidden="true"><Polaroid work={work} alt="" /></div>
        </>
    )
    return (
        <li className={`works-item${active ? ' is-active' : ''}`} style={{ '--tilt': `${tilt}deg` }}>
            {work.comingSoon
                ? <div className="works-media">{halves}</div>
                /* The text link below is the accessible one; this is a bigger target for the mouse */
                : <a className="works-media" href={work.link} {...external} tabIndex={-1} data-cursor="Open">{halves}</a>}

            <div className="works-text">
                <h3 className="works-title">{work.title}</h3>
                <div>
                    <p className="works-desc">{work.description}</p>
                    <p className="works-meta">
                        {work.category}, {work.year}
                        {work.credit && (
                            <>. Fork of <a href={work.credit.url} {...external}>{work.credit.name}</a></>
                        )}
                    </p>
                </div>
                {!work.comingSoon && (
                    <a className="works-link" href={work.link} {...external}>{work.linkLabel}</a>
                )}
            </div>
        </li>
    )
}

export default function Works() {
    const rootRef = useRef(null)
    const stageRef = useRef(null)
    const triggerRef = useRef(null)
    const [active, setActive] = useState(0)
    const lenis = useLenis()

    useEffect(() => {
        const stage = stageRef.current
        const items = gsap.utils.toArray('.works-item', stage)
        const mm = gsap.matchMedia(rootRef)

        mm.add(PINNED, () => {
            stage.classList.add('works-stage--pinned')
            /* First project on top; each one parts to uncover the next */
            gsap.set(items, { zIndex: i => items.length - i })

            const tl = gsap.timeline({
                defaults: { ease: 'power2.inOut', duration: 1 - REST },
                scrollTrigger: {
                    trigger: stage,
                    refreshPriority,
                    start: 'top top',
                    end: () => `+=${window.innerHeight * STEP_VH * LAST}`,
                    pin: true,
                    scrub: 0.6,
                    anticipatePin: 1,
                    invalidateOnRefresh: true,
                    onUpdate: self => setActive(Math.round(self.progress * LAST)),
                },
            })
            items.forEach((item, i) => {
                if (i === LAST) return
                const at = i + REST / 2
                tl.to(item.querySelector('.works-half--top'), { yPercent: -50.5 }, at)
                    .to(item.querySelector('.works-half--bottom'), { yPercent: 50.5 }, at)
                    .fromTo(items[i + 1].querySelectorAll('img, .works-blank'),
                        { scale: 1.18 }, { scale: 1 }, at)
                    /* the next print arrives as a film negative and develops */
                    .fromTo(items[i + 1].querySelectorAll('.works-photo'),
                        { filter: NEGATIVE }, { filter: POSITIVE }, at)
            })
            /* Pad to a whole number of steps so progress maps 1:1 to projects */
            tl.set({}, {}, LAST)
            triggerRef.current = tl.scrollTrigger

            return () => {
                stage.classList.remove('works-stage--pinned')
                triggerRef.current = null
            }
        })

        /* Phones and tablets: each picture opens along the same line on entry */
        mm.add(STACKED, () => {
            items.forEach(item => {
                const media = item.querySelector('.works-media')
                gsap.fromTo(media,
                    { clipPath: 'inset(50% 0% 50% 0%)' },
                    {
                        clipPath: 'inset(0% 0% 0% 0%)',
                        ease: 'none',
                        scrollTrigger: { trigger: media, refreshPriority, start: 'top 95%', end: 'top 45%', scrub: true },
                    })
                gsap.fromTo(item.querySelectorAll('.works-photo'),
                    { filter: NEGATIVE },
                    {
                        filter: POSITIVE,
                        ease: 'none',
                        scrollTrigger: { trigger: media, refreshPriority, start: 'top 60%', end: 'top 30%', scrub: true },
                    })
            })
        })

        return () => mm.revert()
    }, [])

    const goTo = i => {
        const st = triggerRef.current
        if (!st) return
        const y = st.start + ((st.end - st.start) * i) / LAST
        if (lenis) lenis.scrollTo(y)
        else window.scrollTo({ top: y, behavior: 'smooth' })
    }

    return (
        <div ref={rootRef} id="works" className="works-section">
            <h2 className="works-header">
                <span>Selected</span>{' '}
                <span>Works</span>
            </h2>

            {/* Wrapper keeps React's tree intact when GSAP adds its pin spacer */}
            <div>
                <div ref={stageRef} className="works-stage">
                    <nav className="works-index" aria-label="Projects">
                        {WORKS.map((work, i) => (
                            <button
                                key={work.id}
                                type="button"
                                aria-current={i === active}
                                onClick={() => goTo(i)}
                            >
                                {work.title}
                            </button>
                        ))}
                    </nav>
                    <ul className="works-list">
                        {WORKS.map((work, i) => <Item key={work.id} work={work} active={i === active} tilt={TILT[i % TILT.length]} />)}
                    </ul>
                </div>
            </div>

            <a href="https://github.com/heza-ru" target="_blank" rel="noopener noreferrer" className="works-link works-more">
                See all projects on GitHub
            </a>
        </div>
    )
}
