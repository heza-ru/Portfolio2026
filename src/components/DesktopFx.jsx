import GlobalGrain from './GlobalGrain'
import GlobalDigitalEffect from './GlobalDigitalEffect'

/** Desktop-only fixed overlays, bundled as one lazy chunk (see App.jsx). */
export default function DesktopFx() {
    return (
        <>
            <GlobalGrain />
            <GlobalDigitalEffect />
        </>
    )
}
