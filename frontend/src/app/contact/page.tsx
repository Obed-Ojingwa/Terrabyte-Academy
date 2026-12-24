"use client";

import { useState } from "react";
import { ArrowRight, ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { FaFacebookF, FaInstagram, FaLinkedinIn, FaYoutube } from "react-icons/fa";
import { toast } from "react-hot-toast";
import PublicHeader from "@/components/ui/PublicHeader";
import PublicFooter from "@/components/ui/PublicFooter";
import { usePageHeroImage } from "@/lib/pageHero";
import {
  CONTACT_EMAIL,
  CONTACT_PHONE_NUMBERS,
  OFFICE_ADDRESS,
  OFFICE_DIRECTIONS_URL,
  OFFICE_MAP_EMBED_URL,
  WHATSAPP_URL,
} from "@/lib/contact";

const socialLinks = [
  { name: "Facebook", href: "https://web.facebook.com/terrabyteglobal/", icon: FaFacebookF },
  { name: "Instagram", href: "https://www.instagram.com/terrabyteholdings/", icon: FaInstagram },
  { name: "LinkedIn", href: "https://www.linkedin.com/company/terrabyte-global-limited/", icon: FaLinkedinIn },
  { name: "YouTube", href: "https://www.youtube.com/@Terrabyte-global-ltd", icon: FaYoutube },
];

const fieldClassName =
  "w-full border-0 border-b border-slate-200 bg-transparent px-0 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-700 focus:ring-0";

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", message: "" });
  const [loading, setLoading] = useState(false);
  const heroImage = usePageHeroImage("contact");
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    // TODO: wire to backend /contact endpoint
    await new Promise((resolve) => setTimeout(resolve, 1200));
    setSent(true);
    setLoading(false);
    toast.success("Message sent! We'll get back to you within 24 hours.");
  };

  return (
    <main className="min-h-screen bg-white font-sans text-slate-950">
      <PublicHeader />

      <section className="mx-auto max-w-[1440px] px-4 pb-0 pt-[5.5rem] sm:px-6 lg:px-8">
        <div className="relative isolate flex min-h-[230px] items-center overflow-hidden rounded-[1.4rem] bg-[#091437] px-7 py-12 sm:min-h-[260px] sm:px-12 lg:px-16">
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_12%_95%,rgba(49,83,255,0.95),transparent_48%),radial-gradient(ellipse_at_56%_0%,rgba(26,41,131,0.9),transparent_45%),radial-gradient(ellipse_at_88%_44%,rgba(66,91,222,0.8),transparent_36%),linear-gradient(115deg,#10184c_0%,#07112b_55%,#111b55_100%)]"
          />
          {heroImage && (
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-10 bg-cover bg-center"
              style={{ backgroundImage: `linear-gradient(115deg, rgba(9,20,55,.88) 0%, rgba(9,20,55,.6) 55%, rgba(9,20,55,.35) 100%), url("${heroImage}")` }}
            />
          )}
          <div
          // Removed the decorative circle background
            // aria-hidden="true"
            // className="absolute -right-10 -top-32 -z-10 h-[420px] w-[420px] rounded-full border border-white/10 bg-[radial-gradient(ellipse_at_35%_35%,rgba(97,123,255,0.45),rgba(7,15,43,0.08)_58%,transparent_70%)] shadow-[inset_0_0_80px_rgba(74,101,255,0.38)] sm:-right-4"
          />
          {/* Removed "Contact" */}
          <div
            aria-hidden="true"
            className="absolute right-8 top-1/2 hidden -translate-y-1/2 rotate-90 text-6xl font-black tracking-[0.12em] text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,0.42)] lg:block"
          >
            

          </div>
          <div className="relative">
            {/* Removed the ✣ */}
            <div aria-hidden="true" className="mb-3 text-2xl font-bold leading-none text-white"></div> 
            {/* Removed "Contact" */}
            <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">Contact</h1>
          </div>
          {/* "REmoved the Home/Contacts breadcrumb" */}
          {/* <div className="absolute bottom-0 right-8 rounded-t-2xl bg-white px-5 py-3 text-xs text-slate-600 sm:right-14">
            <span>Home</span>
            <span className="mx-2 text-slate-400">/</span>
            <span className="font-semibold text-slate-900">Contacts</span>
          </div> */}
        </div>
      </section>

      <section className="mx-auto grid max-w-[1320px] gap-12 px-6 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1fr_0.92fr] lg:gap-16 lg:px-12">
        <div className="pt-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            / get in touch /
          </p>
          <h2 className="mt-4 max-w-xl text-4xl font-medium leading-[1.12] tracking-tight text-slate-950 sm:text-[2.8rem]">
            We are always ready to help you and answer your questions
          </h2>
          <p className="mt-5 max-w-xl text-sm leading-6 text-slate-600">
            Our advisory team is ready to answer questions about courses, admissions, payments,
            partnerships, and how you can start your tech career with confidence.
          </p>

          <div className="mt-8 grid gap-x-8 gap-y-7 sm:grid-cols-2">
            <section>
              <h3 className="text-sm font-bold text-slate-900">Call Center</h3>
              <div className="mt-2 space-y-1">
                {CONTACT_PHONE_NUMBERS.map((phone) => (
                  <a
                    key={phone.href}
                    href={phone.href}
                    className="block text-xs leading-5 text-slate-600 transition hover:text-blue-700"
                  >
                    {phone.display}
                  </a>
                ))}
              </div>
            </section>

            <section>
              <h3 className="text-sm font-bold text-slate-900">Our Location</h3>
              <a
                href={OFFICE_DIRECTIONS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 block text-xs leading-5 text-slate-600 transition hover:text-blue-700"
              >
                {OFFICE_ADDRESS}
              </a>
            </section>

            <section>
              <h3 className="text-sm font-bold text-slate-900">Email</h3>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="mt-2 inline-flex items-center gap-2 break-all text-xs leading-5 text-slate-600 transition hover:text-blue-700"
              >
                <Mail size={13} aria-hidden="true" />
                {CONTACT_EMAIL}
              </a>
            </section>

            <section>
              <h3 className="text-sm font-bold text-slate-900">Social Network</h3>
              <div className="mt-2 flex items-center gap-3">
                {socialLinks.map(({ name, href, icon: Icon }) => (
                  <a
                    key={name}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Terrabyte Academy on ${name} (opens in a new tab)`}
                    className="text-slate-700 transition hover:-translate-y-0.5 hover:text-blue-700"
                  >
                    <Icon size={16} aria-hidden="true" />
                  </a>
                ))}
              </div>
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-600 transition hover:text-emerald-700"
              >
                <Phone size={12} aria-hidden="true" />
                WhatsApp: {CONTACT_PHONE_NUMBERS[0].display}
              </a>
              <p className="mt-1 text-xs leading-5 text-slate-500">Office hours: Mon–Fri, 9am–6pm WAT</p>
            </section>
          </div>
        </div>

        <section className="rounded-[1.35rem] bg-[#f5f6f8] px-6 py-8 sm:px-10 sm:py-10">
          <h2 className="text-xl font-medium tracking-tight text-slate-950">Get in Touch</h2>
          <p className="mt-2 max-w-md text-xs leading-5 text-slate-600">
            Define your learning goals and find out how our tech programs can accelerate your career.
          </p>

          {sent ? (
            <div className="py-16 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-xl text-emerald-700">✓</div>
              <h3 className="mt-4 text-lg font-semibold text-slate-950">Message sent</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Thank you for reaching out. Our team will get back to you within 24 hours.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="mt-5 text-sm font-semibold text-blue-800 hover:underline"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-1">
              <label className="sr-only" htmlFor="contact-name">Full name</label>
              <input
                id="contact-name"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="Full name"
                autoComplete="name"
                required
                className={fieldClassName}
              />
              <label className="sr-only" htmlFor="contact-email">Email</label>
              <input
                id="contact-email"
                type="email"
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
                placeholder="Email"
                autoComplete="email"
                required
                className={fieldClassName}
              />
              <label className="sr-only" htmlFor="contact-phone">Phone number</label>
              <input
                id="contact-phone"
                type="tel"
                value={form.phone}
                onChange={(event) => setForm({ ...form, phone: event.target.value })}
                placeholder="Phone Number"
                autoComplete="tel"
                className={fieldClassName}
              />
              <label className="sr-only" htmlFor="contact-subject">Subject</label>
              <select
                id="contact-subject"
                value={form.subject}
                onChange={(event) => setForm({ ...form, subject: event.target.value })}
                required
                className={`${fieldClassName} cursor-pointer`}
              >
                <option value="">Subject</option>
                <option value="course">Course Enquiry</option>
                <option value="payment">Payment Support</option>
                <option value="partnership">Partnership / Sponsorship</option>
                <option value="technical">Technical Support</option>
                <option value="other">Other</option>
              </select>
              <label className="sr-only" htmlFor="contact-message">Message</label>
              <textarea
                id="contact-message"
                value={form.message}
                onChange={(event) => setForm({ ...form, message: event.target.value })}
                placeholder="Message"
                required
                rows={3}
                className={`${fieldClassName} resize-y`}
              />

              <button
                type="submit"
                disabled={loading}
                className="mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-[#101b43] px-5 py-3 text-xs font-semibold text-white transition hover:bg-blue-800 disabled:cursor-wait disabled:opacity-60"
              >
                {loading ? "Sending..." : "Send a message"}
                {!loading && <ArrowRight size={14} aria-hidden="true" />}
              </button>
            </form>
          )}
        </section>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 pb-12 sm:px-6 lg:px-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3 px-1">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Find us</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-950">Visit our Ikeja office</h2>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">{OFFICE_ADDRESS}</p>
          </div>
          <a
            href={OFFICE_DIRECTIONS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#101b43] px-5 py-3 text-xs font-semibold text-white transition hover:bg-blue-800"
          >
            Open directions <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </div>
        <div className="relative h-[300px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm sm:h-[380px] lg:h-[430px]">
          <iframe
            title="Map showing Terrabyte Academy at Ikeja Plaza, Lagos"
            src={OFFICE_MAP_EMBED_URL}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="absolute inset-0 h-full w-full border-0"
            allowFullScreen
          />
          <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-xl bg-white/95 px-3 py-2 text-xs font-semibold text-slate-800 shadow-lg backdrop-blur">
            <MapPin size={15} className="text-blue-700" aria-hidden="true" />
            Ikeja Plaza, Lagos
          </div>
        </div>
      </section>
      <PublicFooter />
    </main>
  );
}
