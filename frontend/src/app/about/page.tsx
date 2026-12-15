import Link from "next/link";
import PublicHeader from "@/components/ui/PublicHeader";
import PublicFooter from "@/components/ui/PublicFooter";
import TeamSection from "@/components/about/TeamSection";

const storyImage =
  "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1400&q=85&auto=format&fit=crop";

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

const stats = [
  { value: "2,400+", label: "Students Trained" },
  { value: "48", label: "Courses Offered" },
  { value: "95%", label: "Completion Rate" },
  { value: "412", label: "Certificates Issued" },
];

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-white font-sans text-slate-950">
      <PublicHeader />

      <section className="px-6 pb-12 pt-28 sm:px-8 sm:pt-32">
        <div className="mx-auto max-w-7xl text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-600">
            01 // Our Story
          </p>
          <h1 className="mx-auto mt-4 max-w-4xl text-4xl font-semibold leading-[1.08] tracking-tight text-slate-950 sm:text-5xl">
            Building Africa&apos;s next generation
            <br className="hidden sm:block" /> of tech professionals.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
            Terrabyte Academy was founded with a single mission: to close the tech skills gap in
            Nigeria by providing world-class, accessible, and career-focused technology education.
          </p>
          <img
            src={storyImage}
            alt="Learners working together around a table during a technology class"
            loading="lazy"
            className="mx-auto mt-8 aspect-[16/8] w-full max-w-2xl rounded-xl object-cover shadow-[0_16px_40px_rgba(15,23,42,0.12)]"
          />

          <div className="mx-auto mt-10 grid max-w-6xl gap-7 text-left sm:grid-cols-3 sm:gap-8">
            {missionPillars.map((pillar, index) => (
              <article key={pillar.label} className="border-t border-slate-200 pt-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600">
                  0{index + 1} — {pillar.label}
                </p>
                <p className="mt-2 text-xs leading-5 text-slate-700">{pillar.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#0d1729] px-6 py-14 text-white sm:px-8 sm:py-16">
        <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[0.8fr_1.2fr] md:gap-16">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-blue-200/75">
              02 // What Drives Us
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Our Core Values
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-6 text-slate-300/75">
              The principles that guide our training, mentorship, and community.
            </p>
          </div>
          <div>
            {values.map((value, index) => (
              <article
                key={value.title}
                className="border-b border-white/10 py-4 first:pt-0 last:border-0 last:pb-0"
              >
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/75">
                  0{index + 1} / {value.title}
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-300/75">{value.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <TeamSection />

      <section className="border-y border-slate-200/80 bg-white px-6 py-8 sm:px-8">
        <div className="mx-auto grid max-w-4xl grid-cols-2 divide-y divide-slate-200 text-center sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          {stats.map((stat) => (
            <div key={stat.label} className="px-3 py-5 sm:py-2">
              <p className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
                {stat.value}
              </p>
              <p className="mt-1 text-xs text-slate-600">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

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
