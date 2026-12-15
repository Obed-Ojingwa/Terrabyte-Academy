import Image from "next/image";
import Link from "next/link";
import { FaFacebookF, FaInstagram, FaLinkedinIn, FaYoutube } from "react-icons/fa";
import { MapPin, Phone } from "lucide-react";
import academyLogo from "@/app/public/terrabyte_academy_logo.png";
import {
  CONTACT_EMAIL,
  CONTACT_PHONE_NUMBERS,
  OFFICE_ADDRESS,
  OFFICE_DIRECTIONS_URL,
} from "@/lib/contact";

const socialLinks = [
  { name: "LinkedIn", href: "https://www.linkedin.com/company/terrabyte-global-limited/", icon: FaLinkedinIn },
  { name: "Instagram", href: "https://www.instagram.com/terrabyteholdings/", icon: FaInstagram },
  { name: "Facebook", href: "https://web.facebook.com/terrabyteglobal/", icon: FaFacebookF },
  { name: "YouTube", href: "https://www.youtube.com/@Terrabyte-global-ltd", icon: FaYoutube },
];

export default function PublicFooter() {
  return (
    <footer className="bg-[#07152f] px-5 pb-6 pt-10 text-white sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-8 border-b border-white/10 pb-8 sm:grid-cols-2 lg:grid-cols-[1.25fr_.8fr_.8fr_1fr]">
          <div>
            <Link href="/" aria-label="Terrabyte Academy home" className="inline-flex rounded-md bg-white p-2">
              <Image src={academyLogo} alt="Terrabyte Academy" className="h-10 w-auto object-contain" />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-blue-100/60">
              Practical, career-focused learning for people ready to build what comes next.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {socialLinks.map(({ name, href, icon: Icon }) => (
                <a
                  key={name}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Visit Terrabyte Global on ${name} (opens in a new tab)`}
                  title={name}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-blue-100/65 transition hover:border-white/20 hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
                >
                  <Icon size={14} aria-hidden="true" />
                  <span>{name}</span>
                </a>
              ))}
            </div>
          </div>

          <div>
            <h2 className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-blue-200">Explore</h2>
            <div className="flex flex-col gap-3 text-sm text-blue-100/65">
              <Link href="/public/courses" className="transition hover:text-white">All courses</Link>
              <Link href="/about" className="transition hover:text-white">About us</Link>
              <Link href="/public/blog" className="transition hover:text-white">Blog & news</Link>
              <Link href="/public/events" className="transition hover:text-white">Events</Link>
            </div>
          </div>

          <div>
            <h2 className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-blue-200">Learning</h2>
            <div className="flex flex-col gap-3 text-sm text-blue-100/65">
              <Link href="/public/courses" className="transition hover:text-white">Browse courses</Link>
              <Link href="/auth/register" className="transition hover:text-white">Create an account</Link>
              <Link href="/auth/login" className="transition hover:text-white">Student login</Link>
              <Link href="/public/verify-certificate" className="transition hover:text-white">Verify certificate</Link>
            </div>
          </div>

          <div>
            <h2 className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-blue-200">Get in touch</h2>
            <div className="flex flex-col gap-3 text-sm text-blue-100/65">
              <a href={`mailto:${CONTACT_EMAIL}`} className="break-all transition hover:text-white">{CONTACT_EMAIL}</a>
              {CONTACT_PHONE_NUMBERS.map((phone) => (
                <a key={phone.href} href={phone.href} className="inline-flex items-center gap-2 transition hover:text-white">
                  <Phone size={14} className="shrink-0 text-blue-300" aria-hidden="true" />
                  {phone.display}
                </a>
              ))}
              <Link href="/contact" className="transition hover:text-white">Contact our team</Link>
              <a
                href={OFFICE_DIRECTIONS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-start gap-2 transition hover:text-white"
              >
                <MapPin size={14} className="mt-0.5 shrink-0 text-blue-300" aria-hidden="true" />
                <span>{OFFICE_ADDRESS}</span>
              </a>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 pt-5 text-xs text-blue-100/40 sm:flex-row">
          <p>© {new Date().getFullYear()} Terrabyte Academy. All rights reserved.</p>
          <div className="flex gap-5">
            <Link href="/contact" className="transition hover:text-white">Privacy</Link>
            <Link href="/contact" className="transition hover:text-white">Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
