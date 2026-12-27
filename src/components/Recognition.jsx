import { RECOGNITION } from '../data/site'

export default function Recognition() {
    return (
        <section id="recognition" className="recog">
            <h2 className="recog-title">Recognition</h2>
            <ul>
                {RECOGNITION.map(r => {
                    const Row = r.link ? 'a' : 'div'
                    return (
                        <li key={r.title}>
                            <Row
                                className="recog-row"
                                data-cursor={r.link ? 'Open' : undefined}
                                data-cursor-dark=""
                                {...(r.link && { href: r.link, target: '_blank', rel: 'noopener noreferrer' })}
                            >
                                <h3 className="recog-name">{r.title}</h3>
                                <p className="recog-detail">{r.detail}</p>
                                <p className="recog-when">{r.when}</p>
                            </Row>
                        </li>
                    )
                })}
            </ul>
        </section>
    )
}
