import { useEffect, useRef, useState } from "react";

import { API_URL } from "../config";
import { SITE_URL, describeFigures } from "../data/siteInfo";
import apiClient from "../services/apiClient";
import { getPrerendered } from "../services/prerenderData";
import JsonLd from "./JsonLd";

const COUNT_UP_MS = 1200;
const GRID_STEP = 500;

const number = new Intl.NumberFormat("en-US");
const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const plural = (count, noun) => `${number.format(count)} ${noun}${count === 1 ? "" : "s"}`;

const minutesSince = (iso) => Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
const formatAge = (minutes) => {
    if (minutes < 1) return "just now";
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.round(minutes / 60);
    return hours < 48 ? `${hours}h ago` : `${Math.round(hours / 24)} days ago`;
};

// 0 while the element is still below the screen, then eases to 1 once it scrolls into view.
// Stays at 1 if it was visible from the start or the visitor prefers reduced motion.
function useRevealProgress(ready) {
    const ref = useRef(null);
    const [progress, setProgress] = useState(1);

    useEffect(() => {
        if (!ready || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

        let frame;
        let hidden = false;
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) {
                hidden = true;
                setProgress(0);
                return;
            }
            observer.disconnect();
            if (!hidden) return;
            const start = performance.now();
            const tick = (now) => {
                const t = Math.min(1, Math.max(0, now - start) / COUNT_UP_MS);
                setProgress(1 - (1 - t) ** 3);
                if (t < 1) frame = requestAnimationFrame(tick);
            };
            frame = requestAnimationFrame(tick);
        });
        observer.observe(ref.current);

        return () => {
            observer.disconnect();
            cancelAnimationFrame(frame);
        };
    }, [ready]);

    return [ref, progress];
}

// Google's Dataset markup: https://developers.google.com/search/docs/appearance/structured-data/dataset
const toDataset = (figures) => ({
    "@type": "Dataset",
    "@id": `${SITE_URL}/#figures`,
    name: "Micro Jam figures: registrations and games submitted per game jam",
    description: describeFigures(figures),
    url: `${SITE_URL}/`,
    creator: { "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: "Micro Jam", url: `${SITE_URL}/` },
    dateModified: figures.updatedAt,
    temporalCoverage: `${figures.jams[0].startsAt.slice(0, 10)}/..`,
    isAccessibleForFree: true,
    variableMeasured: [
        { "@type": "PropertyValue", name: "Total registrations", value: figures.totals.joined },
        { "@type": "PropertyValue", name: "Games submitted", value: figures.totals.entries },
        { "@type": "PropertyValue", name: "Jams run", value: figures.totals.jams },
    ],
    distribution: [{ "@type": "DataDownload", encodingFormat: "application/json", contentUrl: `${API_URL}/figures` }],
});

function Stat({ value, label, progress }) {
    return (
        <div>
            <p className="text-primary text-2xl md:text-4xl font-bold">
                {progress === 1 ? number.format(value) : (
                    <>
                        {/* Screen readers and crawlers get the real number while the visible one counts up. */}
                        <span className="sr-only">{number.format(value)}</span>
                        <span aria-hidden="true">{number.format(Math.round(value * progress))}</span>
                    </>
                )}
            </p>
            <p className="text-li text-xs md:text-sm font-bold mt-1">{label}</p>
        </div>
    );
}

function JamChart({ jams, series, shown, asOf }) {
    const [active, setActive] = useState(null);
    const max = Math.max(...jams.map((jam) => jam.joined));
    const height = (count) => `${(count / max) * 100}%`;
    const jam = active === null ? null : jams[active];

    const gridlines = Array.from({ length: Math.floor(max / GRID_STEP) }, (_, i) => (i + 1) * GRID_STEP);
    const years = jams
        .map((j, index) => ({ year: j.startsAt.slice(0, 4), left: index / jams.length }))
        // A label starting in the last few percent would run off the edge.
        .filter(({ year, left }, index, all) => year !== all[index - 1]?.year && left < 0.93);

    const pickFromPointer = (event) => {
        const box = event.currentTarget.getBoundingClientRect();
        const index = Math.floor(((event.clientX - box.left) / box.width) * jams.length);
        setActive(Math.min(jams.length - 1, Math.max(0, index)));
    };

    const pickFromKey = (event) => {
        const last = jams.length - 1;
        const from = active ?? last + 1;
        const next = { ArrowLeft: Math.max(0, from - 1), ArrowRight: Math.min(last, from + 1), Home: 0, End: last }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        setActive(next);
    };

    const describe = (j) => {
        const registrations = plural(j.joined, "registration");
        const day = date.format(new Date(j.startsAt));
        return Date.parse(j.startsAt) > Date.parse(asOf)
            ? `${registrations} so far, starts ${day}`
            : `${registrations}, ${plural(j.entries, "game")}, ${day}`;
    };
    const dimmed = (j, index) => (jam ? index !== active : series !== null && j.series !== series);

    return (
        <div className="mt-[2rem] font-bold">
            <div className="min-h-[2.75rem] md:min-h-[3.25rem]">
                <p className="text-white text-sm md:text-base truncate">{jam ? jam.title : "every jam, oldest to newest"}</p>
                <p className="text-li text-xs md:text-sm before:content-['//_']">
                    {jam ? describe(jam) : "hover or tap a bar for its numbers"}
                </p>
            </div>

            <div
                role="slider"
                tabIndex={0}
                aria-label="Registrations and games per jam"
                aria-valuemin={1}
                aria-valuemax={jams.length}
                aria-valuenow={(active ?? jams.length - 1) + 1}
                aria-valuetext={jam ? `${jam.title}: ${describe(jam)}` : `${jams.length} jams`}
                className="relative mt-3 h-40 md:h-52 flex items-end border-b border-li/40 touch-pan-y cursor-crosshair"
                onPointerMove={pickFromPointer}
                onPointerDown={pickFromPointer}
                onPointerLeave={() => setActive(null)}
                onKeyDown={pickFromKey}
                onBlur={() => setActive(null)}
            >
                {gridlines.map((value) => (
                    <div key={value} className="absolute inset-x-0 border-t border-li/20 pointer-events-none" style={{ bottom: height(value) }}>
                        <span className="absolute left-0 bottom-0.5 text-li text-[10px] md:text-xs">{number.format(value)}</span>
                    </div>
                ))}
                {jams.map((j, index) => (
                    <div
                        key={j.slug}
                        className={`relative flex-1 min-w-0 h-full px-[0.5px] md:px-px flex flex-col justify-end transition-opacity duration-300 ${dimmed(j, index) ? "opacity-25" : ""}`}
                    >
                        <div
                            className="flex flex-col justify-end gap-px md:gap-0.5 origin-bottom transition-transform duration-700 ease-out"
                            style={{ height: height(j.joined), transform: shown ? "none" : "scaleY(0)", transitionDelay: `${index * 8}ms` }}
                        >
                            <div className="flex-1 min-h-px bg-li rounded-t-sm" />
                            {j.entries > 0 && <div className="bg-primary" style={{ height: `${(j.entries / j.joined) * 100}%` }} />}
                        </div>
                    </div>
                ))}
            </div>

            <div className="relative h-5 mt-1 text-li text-[10px] md:text-xs">
                {years.map(({ year, left }) => (
                    <span key={year} className="absolute" style={{ left: `${left * 100}%` }}>{year}</span>
                ))}
            </div>
            <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-nm text-xs md:text-sm">
                <span className="flex items-center gap-2"><span className="w-3 h-3 bg-primary" />submitted a game</span>
                <span className="flex items-center gap-2"><span className="w-3 h-3 bg-li" />registered only</span>
            </div>
        </div>
    );
}

// Opens while the mouse is over it. A tap, click or key press keeps it open until the next one.
function SeriesBreakdown({ series, active, onActivate }) {
    const [hovered, setHovered] = useState(false);
    const [pinned, setPinned] = useState(false);
    const open = hovered || pinned;

    return (
        <div
            onPointerEnter={(event) => setHovered(event.pointerType === "mouse")}
            onPointerLeave={() => {
                setHovered(false);
                onActivate(null);
            }}
            className={`mt-[1.5rem] p-4 md:p-5 font-bold transition-all duration-300 ${open ? "border-l-[24px] border-primary" : "border-l-4 border-li"}`}
        >
            <button type="button" aria-expanded={open} onClick={() => setPinned((value) => !value)} className="block w-full text-left">
                <span className="text-primary text-lg md:text-xl mr-3">figures by event</span>
                <span className={`text-li text-xs md:text-sm before:content-['//_'] transition-opacity duration-300 ${open ? "opacity-0" : ""}`}>
                    hover or tap
                </span>
            </button>
            <div className={`grid transition-all duration-300 ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                <div className="overflow-hidden">
                    {series.map((s) => (
                        <div
                            key={s.key}
                            onPointerEnter={() => onActivate(s.key)}
                            className={`pt-4 transition-opacity duration-300 ${active !== null && active !== s.key ? "opacity-30" : ""}`}
                        >
                            <p className="text-nm text-base md:text-lg">{s.name}</p>
                            <p className="text-li text-sm md:text-base before:content-['//_']">
                                {plural(s.jams, "jam")}, {plural(s.joined, "registration")}, {plural(s.entries, "game")}
                            </p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

function JamTable({ jams, hidden }) {
    return (
        <div hidden={hidden} className="mt-[1rem] border-l-4 border-primary max-h-96 overflow-auto">
            <table className="w-full text-xs md:text-sm font-bold">
                <thead>
                    <tr>
                        {["Jam", "Started", "Registered", "Games"].map((heading, i) => (
                            <th
                                key={heading}
                                className={`sticky top-0 bg-[#131313] text-primary py-2 px-3 ${i > 1 ? "text-right" : "text-left"} ${heading === "Started" ? "hidden md:table-cell" : ""}`}
                            >
                                {heading}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {[...jams].reverse().map((jam) => (
                        <tr key={jam.slug} className="text-li">
                            <td className="py-2 px-3 border-t border-li/20">
                                <a href={`https://itch.io/jam/${jam.slug}`} target="_blank" rel="noreferrer" className="text-nm underline hover:text-primary">
                                    {jam.title}
                                </a>
                            </td>
                            <td className="hidden md:table-cell py-2 px-3 border-t border-li/20 whitespace-nowrap">{date.format(new Date(jam.startsAt))}</td>
                            <td className="py-2 px-3 border-t border-li/20 text-right">{number.format(jam.joined)}</td>
                            <td className="py-2 px-3 border-t border-li/20 text-right">{number.format(jam.entries)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function Figures() {
    const [figures, setFigures] = useState(() => getPrerendered("/figures") ?? null);
    const [ageMinutes, setAgeMinutes] = useState(null);
    const [series, setSeries] = useState(null);
    const [showTable, setShowTable] = useState(false);
    const [ref, progress] = useRevealProgress(figures !== null);

    useEffect(() => {
        let ignore = false;

        apiClient.get("/figures")
            .then(({ data }) => {
                if (ignore || !data?.jams?.length) return;
                setFigures(data);
                setAgeMinutes(minutesSince(data.updatedAt));
            })
            .catch((error) => console.error("Failed to load figures", error));

        return () => {
            ignore = true;
        };
    }, []);

    if (!figures) return null;

    const { totals, discordMembers, jams } = figures;
    const isLive = ageMinutes !== null && ageMinutes < 60;

    return (
        <div ref={ref} className="mt-[3rem] md:mt-[5rem] px-4 md:px-0">
            <JsonLd data={toDataset(figures)} />
            <h2 className="text-white text-xl md:text-2xl font-bold mt-[3rem] md:mt-[4rem]">📈 our figures</h2>
            <p className="text-li text-xs md:text-sm font-bold mt-2">
                {isLive && <span className="inline-block w-2 h-2 mr-2 rounded-full bg-ac animate-pulse motion-reduce:animate-none" />}
                {isLive ? "live" : "counted"} from itch.io{ageMinutes !== null && `, updated ${formatAge(ageMinutes)}`}. all editions! Micro Jam + other events we co-host
            </p>

            <div className="mt-[1.5rem] grid grid-cols-2 md:grid-cols-4 gap-x-3 gap-y-6 md:gap-8">
                <Stat value={totals.joined} label="total registrations" progress={progress} />
                <Stat value={totals.entries} label="games submitted" progress={progress} />
                <Stat value={totals.jams} label="jams run" progress={progress} />
                {discordMembers && <Stat value={discordMembers} label="discord members" progress={progress} />}
            </div>

            <JamChart jams={jams} series={series} shown={progress > 0} asOf={figures.updatedAt} />

            <SeriesBreakdown series={figures.series} active={series} onActivate={setSeries} />

            <button
                type="button"
                onClick={() => setShowTable((open) => !open)}
                aria-expanded={showTable}
                className="mt-[1rem] text-primary underline font-bold text-sm md:text-base hover:text-ac"
            >
                {showTable ? "- hide the full list" : "+ show every jam"}
            </button>
            {/* Always in the page, so search engines and bots can read every jam's numbers. */}
            <JamTable jams={jams} hidden={!showTable} />
        </div>
    );
}

export default Figures;
