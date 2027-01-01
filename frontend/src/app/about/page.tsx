import Link from "next/link";
import PublicHeader from "@/components/ui/PublicHeader";
import PublicFooter from "@/components/ui/PublicFooter";
import TeamSection from "@/components/about/TeamSection";
import AboutHeroImage from "@/components/about/AboutHeroImage";

const missionPillars = [
  {
    label: "Our Mission",
    text: "To provide Nigeria's most career-relevant technology education — making every course a direct pathway to employment, entrepreneurship, or advancement.",
  },
  {
    label: "Our Vision",
    text: "A future where every African professional has access to world-class tech skills, enabling them to compete globally and build transformative solutions locally.",
  },
  {
    label: "Our Promise",
    text: "We don't just teach — we transform. Every student who completes a programme leaves with verified skills, a certificate, and a community behind them.",
  },
];

const values = [
  { title: "Excellence", desc: "We hold ourselves to the highest standard in curriculum design, instruction, and student support." },
  { title: "Community", desc: "We believe in learning together. Our alumni network spans Nigeria and the diaspora." },
  { title: "Practical Learning", desc: "Every course is built around real-world projects, not just theory." },
  { title: "Career Outcomes", desc: "We measure success by where our students go, not just whether they finish." },
];

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-white font-sans text-slate-950">
      <PublicHeader />

      <section className="relative mt-16 h-[380px] overflow-hidden bg-[#11264f] text-white sm:h-[390px]">
        <AboutHeroImage />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#10275a_0%,#10275af5_42%,rgba(16,39,90,0.78)_58%,rgba(16,39,90,0.08)_100%)]" />
        <div className="relative z-10 mx-auto flex h-full max-w-7xl items-center px-6 sm:px-10 lg:px-12">
          <div className="max-w-[520px]">
            <h1 className="text-[38px] font-black leading-[1.08] tracking-[-0.035em] text-white sm:text-[46px] lg:text-[48px]">
              Building Africa&apos;s next
              <br />generation of
              <br /><span className="text-[#5ba3ff]">tech professionals.</span>
            </h1>
            <p className="mt-5 max-w-[430px] text-[13px] leading-[1.65] text-white/85 sm:text-[15px]">
              Terrabyte Academy was founded with a single mission,
              <br className="hidden sm:block" /> to close the tech skills gap in Nigeria by providing world-class,
              <br className="hidden sm:block" /> accessible, and career-focused technology education.
            </p>
            <Link
              href="/public/courses"
              className="mt-6 inline-flex h-[48px] items-center justify-center rounded-full bg-[#246be0] px-7 text-[13px] font-bold text-white shadow-lg shadow-blue-950/20 transition hover:bg-[#1f5fc8]"
            >
              Explore Courses <span className="ml-2 text-lg" aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-white px-6 py-8 sm:px-8 sm:py-10">
        <p className="text-center text-[11px] font-black uppercase tracking-[0.22em] text-[#172033]">
          Our Mission, Vision &amp; Promise
        </p>
        <div className="mx-auto mt-7 grid max-w-5xl gap-4 sm:grid-cols-3">
          {missionPillars.map((pillar) => (
            <article
              key={pillar.label}
              className="rounded-[18px] bg-[#f4f6f8] px-7 py-7 text-left"
            >
              <h2 className="text-[21px] font-black tracking-[-0.02em] text-[#172033] sm:text-[22px]">
                {pillar.label}
              </h2>
              <p className="mt-3 text-[13px] leading-[1.55] text-[#344054]">
                {pillar.text}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="px-6 pb-10 sm:px-8">
        <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[22px] bg-[#0d2a66] md:h-[430px] md:grid-cols-[46%_54%]">
          <div className="relative h-[300px] overflow-hidden md:h-full">
            <img
              src="/about/core-left.jpg"
              alt="Terrabyte Academy learner working on a laptop"
              loading="eager"
              className="absolute inset-0 h-full w-full object-cover object-[center_42%]"
            />
          </div>
          <div className="relative flex flex-col justify-center px-8 py-9 text-white sm:px-10 md:px-12">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_25%,rgba(45,113,220,0.32),transparent_35%),linear-gradient(135deg,#10244f,#0b315f)]" />
            <div className="relative">
              <h2 className="text-[34px] font-black leading-none tracking-[-0.03em] sm:text-[38px]">
                Our Core <span className="text-[#5ba3ff]">Values</span>
              </h2>
              <p className="mt-4 max-w-md text-[13px] leading-5 text-white/80">
                The principles that guide our training, mentorship,
                <br className="hidden sm:block" /> and community.
              </p>
            {values.map((value) => (
              <article key={value.title} className="mt-5">
                <h3 className="text-[15px] font-black text-white">{value.title}</h3>
                <p className="mt-1 max-w-md text-[12px] leading-[1.45] text-white/75">
                  {value.desc}
                </p>
              </article>
            ))}
            </div>
          </div>
        </div>
      </section>

      <TeamSection />

      <section className="px-6 py-14 text-center sm:px-8 sm:py-16">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
          Ready to join our community?
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Take the first step towards a future-proof tech career today.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/auth/register"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800"
          >
            Enroll Now <span aria-hidden="true">→</span>
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-800 transition hover:border-slate-500 hover:bg-slate-50"
          >
            Contact Us
          </Link>
        </div>
      </section>
      <PublicFooter />
    </main>
  );
}
