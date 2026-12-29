import { useEffect, useMemo, useState } from "react";
import apiClient from "../services/apiClient";

import Figures from "../components/Figures";
import Jam from "../components/Jam";
import JsonLd from "../components/JsonLd";
import PageMeta from "../components/PageMeta";
import { getPrerendered } from "../services/prerenderData";
import { AI_POLICY, DISCORD_INVITE_URL, FAQS, SITE_DESCRIPTION, SITE_URL, describeSite } from "../data/siteInfo";

const ORGANIZATION_ID = `${SITE_URL}/#organization`;

// The WebSite name is what Google shows as the site name above search results.
const STRUCTURED_DATA = {
    "@graph": [
        {
            "@type": "WebSite",
            "@id": `${SITE_URL}/#website`,
            name: "Micro Jam",
            alternateName: ["MicroJam", "microjam.xyz"],
            url: `${SITE_URL}/`,
            description: SITE_DESCRIPTION,
            inLanguage: "en",
            publisher: { "@id": ORGANIZATION_ID },
        },
        {
            "@type": "Organization",
            "@id": ORGANIZATION_ID,
            name: "Micro Jam",
            url: `${SITE_URL}/`,
            logo: `${SITE_URL}/microjam.svg`,
            description: SITE_DESCRIPTION,
            foundingDate: "2023-12",
            founder: { "@type": "Person", name: "Tommy Zhou", url: "https://itch.io/profile/t33dev" },
            sameAs: [DISCORD_INVITE_URL],
        },
    ],
};

function Home() {
    const [jams, setJams] = useState([]);
    const [loadingJams, setLoadingJams] = useState(true);
    const [jamsError, setJamsError] = useState(null);

    useEffect(() => {
        let ignore = false;

        const fetchJams = async () => {
            try {
                const { data } = await apiClient.get('/jams');
                if (ignore) return;

                const jamList = Array.isArray(data) ? data : [];
                setJams(jamList);
                setJamsError(null);
            } catch (error) {
                if (!ignore) {
                    console.error('Failed to load jams', error);
                    setJamsError('Failed to load the upcoming jam.');
                }
            } finally {
                if (!ignore) {
                    setLoadingJams(false);
                }
            }
        };

        fetchJams();

        return () => {
            ignore = true;
        };
    }, []);

    const featuredJam = useMemo(
        () => jams.find((jam) => jam.status === "active")
            || jams.find((jam) => jam.status === "voting")
            || jams.find((jam) => jam.status === "upcoming"),
        [jams],
    );

    const featuredLabel = featuredJam?.status === "active"
        ? "🔥 active micro jam"
        : featuredJam?.status === "voting"
            ? "🎮 vote on micro jam"
            : "⏳ upcoming micro jam";
  return (
    <>
        <PageMeta
            title="48-hour Biweekly Game Jam with Prizes | Micro Jam"
            description={describeSite(getPrerendered("/figures"))}
            path="/"
        />
        <JsonLd data={STRUCTURED_DATA} />
        <div className="px-4 md:px-0">
            <h1 className="text-white text-xl md:text-2xl font-bold mt-[3rem] md:mt-[6rem]">👋 hello, welcome to Micro Jam: a 48-hour Game Jam!</h1>
            <p className="text-nm text-sm md:text-base font-bold mt-[1rem]">Micro Jam is a 48-hour Game Jam (game dev competition) that runs once every 2 weeks. We host our Jams on itch.io, and we're trying to become the world's largest weekend Jam.</p>
            <p className="text-nm text-sm md:text-base font-bold mt-[1rem]">We offer $300+ worth of prizes every event, thanks to our sponsor <span className="italic underline">Ziva</span>! Since our creation in December of 2023, our generous sponsors helped us grow to a community of 4,900+ members.</p>

            <div className="mt-[1rem] text-base md:text-lg font-bold">
                <p className="text-muted">
                    <span className="text-muted">* </span>
                    <a target="_blank" href={DISCORD_INVITE_URL} className="text-primary underline">
                        join our discord server
                    </a>
                </p>
                <div className="mt-[2rem] flex flex-col md:flex-row gap-8 items-start">
                    <iframe
                        className="w-full max-w-[350px] shrink-0"
                        src="https://discord.com/widget?id=1190868995226730616&theme=dark"
                        width="350"
                        height="500"
                        allowtransparency="true"
                        frameBorder="0"
                        sandbox="allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-scripts"
                    ></iframe>
                    <div>
                        <h2 className="text-white text-xl md:text-2xl font-bold">{featuredLabel}</h2>
                        {loadingJams ? (
                            <p className="text-li text-base font-bold mt-4">Loading jam...</p>
                        ) : jamsError ? (
                            <p className="text-primary text-base font-bold mt-4">{jamsError}</p>
                        ) : featuredJam ? (
                            <Jam
                                key={featuredJam.id}
                                name={featuredJam.title}
                                url={featuredJam.itchUrl}
                                imageUrl={featuredJam.img}
                            />
                        ) : (
                            <p className="text-li text-base font-bold mt-4">No upcoming jam has been announced yet. Check back soon!</p>
                        )}
                    </div>
                </div>
            </div>
        </div>

        <Figures />

        <div className="mt-[3rem] md:mt-[5rem] px-4 md:px-0">
            <h2 className="text-white text-xl md:text-2xl font-bold mt-[3rem] md:mt-[4rem]">🤖 our AI policy</h2>
            <div className="mt-[1rem] border-l-4 border-primary p-4 md:p-5">
                <p className="text-primary text-lg md:text-xl font-bold">{AI_POLICY.rule}</p>
                <p className="text-li font-bold before:content-['//_'] mt-3">{AI_POLICY.note}</p>
            </div>
        </div>

        <div className="mt-[3rem] md:mt-[5rem] px-4 md:px-0">
            <h2 className="text-white text-xl md:text-2xl font-bold mt-[3rem] md:mt-[4rem]">🤝 our beloved partners</h2>
            <div className="text-base md:text-lg font-bold">
                <section id="list" className="group mt-[1rem]">
                    <div className="flex flex-col justify-between border-l-4 border-li p-4 md:p-5 transition-all duration-300 group-hover:opacity-30 group-hover:border-bg group-hover:hover:opacity-100 group-hover:hover:border-l-[24px] group-hover:hover:border-primary">
                        <a target="_blank" href="https://ziva.sh/?utm_source=microjam" className="text-primary text-lg md:text-xl underline">Ziva</a>
                        <span className="text-li font-bold before:content-['//_']">top tier dev godot AI assistant</span>
                    </div>
                    <div className="flex flex-col justify-between border-l-4 border-li p-4 md:p-5 transition-all duration-300 group-hover:opacity-30 group-hover:border-bg group-hover:hover:opacity-100 group-hover:hover:border-l-[24px] group-hover:hover:border-primary">
                        <a href="" target="_blank" className="text-primary text-lg md:text-xl underline">Easel</a>
                        <span className="text-li font-bold before:content-['//_']">special programming lang for games</span>
                    </div>
                    <div className="flex flex-col justify-between border-l-4 border-li p-4 md:p-5 transition-all duration-300 group-hover:opacity-30 group-hover:border-bg group-hover:hover:opacity-100 group-hover:hover:border-l-[24px] group-hover:hover:border-primary">
                        <a href="https://craftpix.net/?utm_source=microjam" target="_blank" className="text-primary text-lg md:text-xl underline">CraftPix</a>
                        <span className="text-li font-bold before:content-['//_']">pixel art game assets for every genre</span>
                    </div>
                    <div className="flex flex-col justify-between border-l-4 border-li p-4 md:p-5 transition-all duration-300 group-hover:opacity-30 group-hover:border-bg group-hover:hover:opacity-100 group-hover:hover:border-l-[24px] group-hover:hover:border-primary">
                        <a href="https://1bitdragon.com/?utm_source=microjam" target="_blank" className="text-primary text-lg md:text-xl underline">1BitDragon</a>
                        <span className="text-li font-bold before:content-['//_']">simple music-making tool for game devs</span>
                    </div>
                </section>
            </div>
        </div>

        <div className="mt-[3rem] md:mt-[5rem] px-4 md:px-0">
            <h2 className="text-white text-xl md:text-2xl font-bold mt-[3rem] md:mt-[4rem]">❓ frequently asked questions</h2>
            <p className="text-li text-xs md:text-sm font-bold mt-2">hover a question to reveal the answer.</p>
            <div className="text-base md:text-lg font-bold">
                <section className="mt-[1rem]">
                    {FAQS.map((f) => (
                        <div key={f.q} className="group/card flex flex-col justify-between border-l-4 border-li p-4 md:p-5 transition-all duration-300 hover:border-l-[24px] hover:border-primary">
                            <span className="text-primary text-lg md:text-xl">{f.q}</span>
                            <span className="hidden group-hover/card:block text-li font-bold before:content-['//_'] mt-1">{f.a}</span>
                        </div>
                    ))}
                </section>
            </div>
        </div>
    </>
  )
}

export default Home