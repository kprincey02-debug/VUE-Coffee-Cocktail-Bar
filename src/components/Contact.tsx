import { useMemo, useState } from 'react';
import {
  ChevronDown,
  Clock,
  ExternalLink,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { submitEnquiryToCloud } from '../lib/cmsCloud';

export function MapEmbed({ className = 'h-[380px] sm:h-[440px] lg:h-[480px]' }: { className?: string }) {
  const { content } = useCms();
  const address = content.businessInfo.address;
  const directionsUrl = content.businessInfo.directionsUrl;
  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const mapEmbedUrl = mapsApiKey
    ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(
        mapsApiKey
      )}&q=${encodeURIComponent(address)}&zoom=16&solution_id=gmp_mcp_codeassist_v1_aistudio`
    : null;

  if (mapEmbedUrl) {
    return (
      <iframe
        title="Map showing VUÉ – Coffee & Cocktail Bar at Center Point Mall, Bank More, Dhanbad"
        src={mapEmbedUrl}
        className={`block w-full border-0 bg-[#1B0F14] ${className}`}
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    );
  }

  return (
    <div
      className={`flex w-full flex-col items-center justify-center bg-[#1B0F14] px-5 text-center ${className}`}
    >
      <MapPin className="mb-3 h-7 w-7 text-[#CDA67A]" strokeWidth={1.4} aria-hidden="true" />
      <p className="font-marcellus text-[22px] text-[#F4E9DF]">
        Center Point Mall, Bank More, Dhanbad
      </p>
      <p className="mt-1.5 font-roboto text-[14px] text-[#F4E9DF]/70">{address}</p>
      <a
        href={directionsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 inline-flex min-h-[48px] items-center justify-center border border-[#CDA67A] px-7 py-2.5 font-marcellus text-[14px] tracking-[0.05em] text-[#F4E9DF] transition-colors duration-200 hover:bg-[#CDA67A]/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CDA67A]"
      >
        Open in Google Maps
      </a>
    </div>
  );
}

const TIME_SLOTS = [
  '1:00 PM',
  '1:30 PM',
  '2:00 PM',
  '2:30 PM',
  '3:00 PM',
  '3:30 PM',
  '4:00 PM',
  '4:30 PM',
  '5:00 PM',
  '5:30 PM',
  '6:00 PM',
  '6:30 PM',
  '7:00 PM',
  '7:30 PM',
  '8:00 PM',
  '8:30 PM',
  '9:00 PM',
  '9:30 PM',
  '10:00 PM',
  '10:30 PM',
] as const;

const GUEST_OPTIONS = [
  '1 Guest',
  '2 Guests',
  '3 Guests',
  '4 Guests',
  '5 Guests',
  '6 Guests',
  '7 Guests',
  '8 Guests',
  '9 Guests',
  '10+ Guests',
] as const;

const OCCASION_OPTIONS = [
  'Regular Visit',
  'Birthday',
  'Anniversary',
  'Date Night',
  'Family Get-together',
  'Celebration',
  'Other',
] as const;

const FAQ_ITEMS = [
  {
    id: 'reservations',
    question: 'Are reservations required?',
    answer:
      'Yes, reservations are required. Send us an enquiry on WhatsApp or call us directly and our team will confirm your table.',
  },
  {
    id: 'hours',
    question: 'What are your opening hours?',
    answer:
      'VUÉ is open daily from 1 PM to 11 PM, with table reservation slots available between 1 PM and 10:30 PM.',
  },
  {
    id: 'happy-hour',
    question: 'Do you serve happy-hour food?',
    answer:
      'Yes, happy-hour food is available along with crafted coffee, cocktails, mocktails, and dishes from dimsums and sizzlers to sushi and pizza. Ask our team on WhatsApp or in person for current details.',
  },
] as const;

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function validatePhone(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return 'Please enter your phone number.';
  const allowedPattern = /^[+\d\s\-()]+$/;
  if (!allowedPattern.test(trimmed)) {
    return 'Please enter a valid phone number using digits only.';
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    return 'Please enter a valid 10 to 15 digit phone number.';
  }
  return null;
}

function validateDate(raw: string, minDate: string): string | null {
  if (!raw) return 'Please select a preferred date.';
  if (raw < minDate) {
    return 'Please choose today or a future date.';
  }
  return null;
}

interface FormErrors {
  name?: string;
  phone?: string;
  date?: string;
}

export function Contact() {
  const { content } = useCms();
  const { businessInfo, pages } = content;
  const PHONE_DISPLAY = businessInfo.phoneDisplay;
  const PHONE_TEL = businessInfo.phoneTel;
  const WHATSAPP_URL = businessInfo.whatsappUrl;
  const EMAIL = businessInfo.email;
  const ADDRESS = businessInfo.address;
  const DIRECTIONS_URL = businessInfo.directionsUrl;
  const INSTAGRAM_URL = businessInfo.instagramUrl;
  const FACEBOOK_URL = businessInfo.facebookUrl;
  const faqItems = pages.contactFaq.length > 0 ? pages.contactFaq : FAQ_ITEMS;

  const today = useMemo(() => getTodayDateString(), []);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState(today);
  const [time, setTime] = useState<string>('7:30 PM');
  const [guests, setGuests] = useState<string>('2 Guests');
  const [occasion, setOccasion] = useState<string>('Regular Visit');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submittedNotice, setSubmittedNotice] = useState(false);
  const [openFaqId, setOpenFaqId] = useState<string>('reservations');

  const computeErrors = (): FormErrors => {
    const next: FormErrors = {};
    if (!name.trim()) {
      next.name = 'Please enter your name.';
    }
    const phoneErr = validatePhone(phone);
    if (phoneErr) next.phone = phoneErr;

    const dateErr = validateDate(date, today);
    if (dateErr) next.date = dateErr;

    return next;
  };

  const whatsappHref = useMemo(() => {
    const lines = [
      'Hello VUÉ, I would like to enquire about a table reservation.',
      `Name: ${name.trim()}`,
      `Phone: ${phone.trim()}`,
      `Date: ${date}`,
      `Time: ${time}`,
      `Guests: ${guests}`,
      `Occasion: ${occasion}`,
    ];
    if (message.trim()) {
      lines.push(`Message: ${message.trim()}`);
    }
    return `${WHATSAPP_URL}?text=${encodeURIComponent(lines.join('\n'))}`;
  }, [name, phone, date, time, guests, occasion, message]);

  const isCurrentlyValid = useMemo(() => {
    return (
      name.trim().length > 0 &&
      validatePhone(phone) === null &&
      validateDate(date, today) === null
    );
  }, [name, phone, date, today]);

  const handleSendClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    const nextErrors = computeErrors();
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      event.preventDefault();
      setSubmittedNotice(false);
      const firstInvalidId = nextErrors.name
        ? 'enquiry-name'
        : nextErrors.phone
        ? 'enquiry-phone'
        : 'enquiry-date';
      document.getElementById(firstInvalidId)?.focus();
      return;
    }

    setSubmittedNotice(true);
    // Save reservation enquiry permanently to Cloud Firestore for the Admin Panel Enquiries tab
    void submitEnquiryToCloud({
      name: name.trim(),
      phone: phone.trim(),
      date,
      time,
      guests,
      occasion,
      message: message.trim(),
    }).catch(() => {
      // WhatsApp flow still completes cleanly even if cloud logging is temporarily offline
    });
  };

  return (
    <div className="min-h-[calc(100svh-80px)] w-full bg-[#22141A] text-[#F4E9DF]">
      {/* Top Heading */}
      <section aria-labelledby="contact-heading" className="w-full">
        <div className="mx-auto max-w-[1440px] px-5 pt-14 pb-10 sm:px-8 sm:pt-20 sm:pb-12 lg:px-12 lg:pt-24 lg:pb-14">
          <div aria-hidden="true" className="mb-5 h-[1px] w-10 bg-[#CDA67A]" />
          <h1
            id="contact-heading"
            className="font-marcellus text-[40px] leading-[1.1] font-normal tracking-[0.01em] text-[#F4E9DF] sm:text-[52px] lg:text-[64px]"
          >
            {pages.contactHeading}
          </h1>
          <p className="mt-4 max-w-[56ch] font-roboto text-[16px] leading-[1.68] text-[#F4E9DF]/82 sm:text-[18px]">
            {pages.contactSubheading}
          </p>

          {/* Quick Actions (3 large buttons) */}
          <div className="mt-9 grid grid-cols-1 gap-3.5 sm:mt-11 sm:grid-cols-3 sm:gap-5">
            <a
              href={PHONE_TEL}
              className="group flex min-h-[68px] w-full items-center justify-center gap-3 border border-[#CDA67A]/45 bg-[#2A1920]/75 px-6 py-4 font-marcellus text-[16px] tracking-[0.04em] text-[#F4E9DF] transition-[background-color,border-color,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-px hover:border-[#CDA67A] hover:bg-[#321E26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CDA67A] motion-reduce:transform-none motion-reduce:transition-none sm:min-h-[76px] sm:text-[17px]"
            >
              <Phone className="h-5 w-5 shrink-0 text-[#CDA67A]" strokeWidth={1.5} aria-hidden="true" />
              <span className="whitespace-nowrap">Call Us</span>
            </a>

            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex min-h-[68px] w-full items-center justify-center gap-3 bg-[#CDA67A] px-6 py-4 font-marcellus text-[16px] tracking-[0.04em] text-[#22141A] transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-px hover:bg-[#D8B58D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4E9DF] motion-reduce:transform-none motion-reduce:transition-none sm:min-h-[76px] sm:text-[17px]"
            >
              <MessageCircle
                className="h-5 w-5 shrink-0 text-[#22141A]"
                strokeWidth={1.6}
                aria-hidden="true"
              />
              <span className="whitespace-nowrap">WhatsApp</span>
            </a>

            <a
              href={DIRECTIONS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex min-h-[68px] w-full items-center justify-center gap-3 border border-[#CDA67A]/45 bg-[#2A1920]/75 px-6 py-4 font-marcellus text-[16px] tracking-[0.04em] text-[#F4E9DF] transition-[background-color,border-color,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-px hover:border-[#CDA67A] hover:bg-[#321E26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CDA67A] motion-reduce:transform-none motion-reduce:transition-none sm:min-h-[76px] sm:text-[17px]"
            >
              <MapPin className="h-5 w-5 shrink-0 text-[#CDA67A]" strokeWidth={1.5} aria-hidden="true" />
              <span className="whitespace-nowrap">Get Directions</span>
            </a>
          </div>
        </div>
      </section>

      {/* Main Two-Column Section */}
      <section className="w-full border-t border-[#CDA67A]/20">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-12 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[0.88fr_1.12fr] lg:gap-16 lg:px-12 lg:py-24 xl:gap-24">
          {/* Left Column: Contact Details */}
          <div className="flex flex-col">
            <h2 className="font-marcellus text-[28px] leading-[1.2] font-normal tracking-[0.01em] text-[#F4E9DF] sm:text-[34px]">
              Visit VUÉ
            </h2>
            <div aria-hidden="true" className="mt-4 mb-8 h-[1px] w-10 bg-[#CDA67A]/75" />

            <dl className="divide-y divide-[#CDA67A]/20 border-y border-[#CDA67A]/20">
              <div className="flex items-start gap-4 py-5">
                <MapPin
                  className="mt-1 h-5 w-5 shrink-0 text-[#CDA67A]"
                  strokeWidth={1.4}
                  aria-hidden="true"
                />
                <div>
                  <dt className="font-roboto text-[12px] tracking-[0.08em] text-[#CDA67A]">
                    Address
                  </dt>
                  <dd className="mt-1 font-roboto text-[15px] leading-[1.65] text-[#F4E9DF]/90">
                    {ADDRESS}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-4 py-5">
                <Phone
                  className="mt-1 h-5 w-5 shrink-0 text-[#CDA67A]"
                  strokeWidth={1.4}
                  aria-hidden="true"
                />
                <div>
                  <dt className="font-roboto text-[12px] tracking-[0.08em] text-[#CDA67A]">
                    Phone
                  </dt>
                  <dd className="mt-1">
                    <a
                      href={PHONE_TEL}
                      className="font-roboto text-[16px] text-[#F4E9DF] tabular-nums transition-colors duration-200 hover:text-[#CDA67A] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#CDA67A]"
                    >
                      {PHONE_DISPLAY}
                    </a>
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-4 py-5">
                <Mail
                  className="mt-1 h-5 w-5 shrink-0 text-[#CDA67A]"
                  strokeWidth={1.4}
                  aria-hidden="true"
                />
                <div>
                  <dt className="font-roboto text-[12px] tracking-[0.08em] text-[#CDA67A]">
                    Email
                  </dt>
                  <dd className="mt-1">
                    <a
                      href={`mailto:${EMAIL}`}
                      className="font-roboto text-[15px] text-[#F4E9DF] transition-colors duration-200 hover:text-[#CDA67A] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#CDA67A]"
                    >
                      {EMAIL}
                    </a>
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-4 py-5">
                <Clock
                  className="mt-1 h-5 w-5 shrink-0 text-[#CDA67A]"
                  strokeWidth={1.4}
                  aria-hidden="true"
                />
                <div>
                  <dt className="font-roboto text-[12px] tracking-[0.08em] text-[#CDA67A]">
                    Opening Hours
                  </dt>
                  <dd className="mt-1 font-roboto text-[15px] text-[#F4E9DF]/90 tabular-nums">
                    {businessInfo.hours}
                  </dd>
                </div>
              </div>
            </dl>

            {/* Social Links */}
            <div className="mt-8">
              <p className="font-roboto text-[12px] tracking-[0.08em] text-[#CDA67A]">
                Follow Us
              </p>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:gap-4">
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2.5 border border-[#CDA67A]/40 px-5 py-2.5 font-roboto text-[14px] text-[#F4E9DF] transition-colors duration-200 hover:border-[#CDA67A] hover:bg-[#CDA67A]/12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CDA67A]"
                >
                  <Instagram className="h-4 w-4 text-[#CDA67A]" strokeWidth={1.5} aria-hidden="true" />
                  <span>Instagram</span>
                  <ExternalLink className="h-3.5 w-3.5 text-[#F4E9DF]/50" aria-hidden="true" />
                </a>

                <a
                  href={FACEBOOK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2.5 border border-[#CDA67A]/40 px-5 py-2.5 font-roboto text-[14px] text-[#F4E9DF] transition-colors duration-200 hover:border-[#CDA67A] hover:bg-[#CDA67A]/12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CDA67A]"
                >
                  <span>Facebook</span>
                  <ExternalLink className="h-3.5 w-3.5 text-[#F4E9DF]/50" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          {/* Right Column: Reservation Enquiry Form */}
          <div className="border border-[#CDA67A]/25 bg-[#2A1920]/70 p-6 sm:p-8 lg:p-10">
            <h2 className="font-marcellus text-[28px] leading-[1.2] font-normal tracking-[0.01em] text-[#F4E9DF] sm:text-[34px]">
              Reservation Enquiry
            </h2>
            <p className="mt-2 font-roboto text-[14px] leading-[1.6] text-[#F4E9DF]/72">
              Fill in your details and we will open WhatsApp with your message ready to send.
            </p>

            <form className="mt-7 space-y-5" noValidate>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {/* Name */}
                <div>
                  <label
                    htmlFor="enquiry-name"
                    className="mb-2 block font-roboto text-[13px] tracking-[0.02em] text-[#F4E9DF]/88"
                  >
                    Name <span className="text-[#CDA67A]">*</span>
                  </label>
                  <input
                    id="enquiry-name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                    }}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'enquiry-name-error' : undefined}
                    placeholder="Your full name"
                    className="min-h-[48px] w-full border border-[#CDA67A]/35 bg-[#1B0F14]/80 px-4 font-roboto text-[15px] text-[#F4E9DF] placeholder:text-[#F4E9DF]/40 transition-colors focus:border-[#CDA67A] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-[#CDA67A]"
                  />
                  {errors.name && (
                    <p
                      id="enquiry-name-error"
                      role="alert"
                      className="mt-1.5 font-roboto text-[12px] text-[#E6A48C]"
                    >
                      {errors.name}
                    </p>
                  )}
                </div>

                {/* Phone */}
                <div>
                  <label
                    htmlFor="enquiry-phone"
                    className="mb-2 block font-roboto text-[13px] tracking-[0.02em] text-[#F4E9DF]/88"
                  >
                    Phone <span className="text-[#CDA67A]">*</span>
                  </label>
                  <input
                    id="enquiry-phone"
                    name="phone"
                    type="tel"
                    required
                    autoComplete="tel"
                    inputMode="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                    }}
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={errors.phone ? 'enquiry-phone-error' : undefined}
                    placeholder="+91 98765 43210"
                    className="min-h-[48px] w-full border border-[#CDA67A]/35 bg-[#1B0F14]/80 px-4 font-roboto text-[15px] text-[#F4E9DF] tabular-nums placeholder:text-[#F4E9DF]/40 transition-colors focus:border-[#CDA67A] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-[#CDA67A]"
                  />
                  {errors.phone && (
                    <p
                      id="enquiry-phone-error"
                      role="alert"
                      className="mt-1.5 font-roboto text-[12px] text-[#E6A48C]"
                    >
                      {errors.phone}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {/* Date */}
                <div>
                  <label
                    htmlFor="enquiry-date"
                    className="mb-2 block font-roboto text-[13px] tracking-[0.02em] text-[#F4E9DF]/88"
                  >
                    Date <span className="text-[#CDA67A]">*</span>
                  </label>
                  <input
                    id="enquiry-date"
                    name="date"
                    type="date"
                    required
                    min={today}
                    value={date}
                    onChange={(e) => {
                      setDate(e.target.value);
                      if (errors.date) setErrors((prev) => ({ ...prev, date: undefined }));
                    }}
                    aria-invalid={Boolean(errors.date)}
                    aria-describedby={errors.date ? 'enquiry-date-error' : undefined}
                    className="min-h-[48px] w-full border border-[#CDA67A]/35 bg-[#1B0F14]/80 px-4 font-roboto text-[15px] text-[#F4E9DF] tabular-nums [color-scheme:dark] transition-colors focus:border-[#CDA67A] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-[#CDA67A]"
                  />
                  {errors.date && (
                    <p
                      id="enquiry-date-error"
                      role="alert"
                      className="mt-1.5 font-roboto text-[12px] text-[#E6A48C]"
                    >
                      {errors.date}
                    </p>
                  )}
                </div>

                {/* Time */}
                <div>
                  <label
                    htmlFor="enquiry-time"
                    className="mb-2 block font-roboto text-[13px] tracking-[0.02em] text-[#F4E9DF]/88"
                  >
                    Time (1 PM – 10:30 PM)
                  </label>
                  <select
                    id="enquiry-time"
                    name="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="min-h-[48px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-4 font-roboto text-[15px] text-[#F4E9DF] tabular-nums transition-colors focus:border-[#CDA67A] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-[#CDA67A]"
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {/* Guests */}
                <div>
                  <label
                    htmlFor="enquiry-guests"
                    className="mb-2 block font-roboto text-[13px] tracking-[0.02em] text-[#F4E9DF]/88"
                  >
                    Guests
                  </label>
                  <select
                    id="enquiry-guests"
                    name="guests"
                    value={guests}
                    onChange={(e) => setGuests(e.target.value)}
                    className="min-h-[48px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-4 font-roboto text-[15px] text-[#F4E9DF] tabular-nums transition-colors focus:border-[#CDA67A] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-[#CDA67A]"
                  >
                    {GUEST_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Occasion */}
                <div>
                  <label
                    htmlFor="enquiry-occasion"
                    className="mb-2 block font-roboto text-[13px] tracking-[0.02em] text-[#F4E9DF]/88"
                  >
                    Occasion
                  </label>
                  <select
                    id="enquiry-occasion"
                    name="occasion"
                    value={occasion}
                    onChange={(e) => setOccasion(e.target.value)}
                    className="min-h-[48px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-4 font-roboto text-[15px] text-[#F4E9DF] transition-colors focus:border-[#CDA67A] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-[#CDA67A]"
                  >
                    {OCCASION_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Message */}
              <div>
                <label
                  htmlFor="enquiry-message"
                  className="mb-2 block font-roboto text-[13px] tracking-[0.02em] text-[#F4E9DF]/88"
                >
                  Message
                </label>
                <textarea
                  id="enquiry-message"
                  name="message"
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Seating preference, celebration note, or any question..."
                  className="w-full resize-y border border-[#CDA67A]/35 bg-[#1B0F14]/80 px-4 py-3 font-roboto text-[15px] leading-[1.6] text-[#F4E9DF] placeholder:text-[#F4E9DF]/40 transition-colors focus:border-[#CDA67A] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-[#CDA67A]"
                />
              </div>

              {/* Submit via native WhatsApp link (no window.open) */}
              <div className="pt-2">
                <a
                  href={isCurrentlyValid ? whatsappHref : WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleSendClick}
                  className="inline-flex min-h-[54px] w-full cursor-pointer items-center justify-center gap-2.5 bg-[#CDA67A] px-8 py-3.5 font-marcellus text-[15px] tracking-[0.05em] text-[#22141A] transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-px hover:bg-[#D8B58D] active:translate-y-0 active:bg-[#BE9567] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#F4E9DF] motion-reduce:transform-none motion-reduce:transition-none"
                >
                  <MessageCircle className="h-4.5 w-4.5" strokeWidth={1.6} aria-hidden="true" />
                  <span>Send on WhatsApp</span>
                </a>

                <p className="mt-3 text-center font-roboto text-[13px] text-[#F4E9DF]/68 sm:text-left">
                  Your table is confirmed only when VUÉ replies.
                </p>

                {submittedNotice && (
                  <p
                    role="status"
                    className="mt-3 border border-[#CDA67A]/35 bg-[#1B0F14]/70 px-4 py-2.5 font-roboto text-[13px] text-[#CDA67A]"
                  >
                    WhatsApp opened with your reservation details prefilled.
                  </p>
                )}
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Bottom: Full-Width Embedded Google Map */}
      <section aria-label="Location map" className="w-full border-t border-[#CDA67A]/20">
        <MapEmbed />
      </section>

      {/* Bottom: Short FAQ */}
      <section
        aria-labelledby="contact-faq-heading"
        className="w-full border-t border-[#CDA67A]/20 bg-[#F4E9DF] text-[#22141A]"
      >
        <div className="mx-auto max-w-[920px] px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
          <div className="text-center">
            <div aria-hidden="true" className="mx-auto mb-5 h-[1px] w-10 bg-[#CDA67A]" />
            <h2
              id="contact-faq-heading"
              className="font-marcellus text-[30px] leading-[1.15] font-normal tracking-[0.01em] text-[#22141A] sm:text-[38px]"
            >
              Frequently Asked Questions
            </h2>
          </div>

          <div className="mt-10 divide-y divide-[#CDA67A]/40 border-y border-[#CDA67A]/40 sm:mt-12">
            {faqItems.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${item.id}`}
                    onClick={() => setOpenFaqId(isOpen ? '' : item.id)}
                    className="flex min-h-[60px] w-full cursor-pointer items-center justify-between gap-4 py-5 text-left font-marcellus text-[19px] leading-[1.3] text-[#22141A] transition-colors hover:text-[#6B4A2B] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#CDA67A] sm:text-[21px]"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[#CDA67A] transition-transform duration-200 motion-reduce:transition-none ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div
                      id={`faq-panel-${item.id}`}
                      className="vue-menu-fade pb-6 font-roboto text-[15px] leading-[1.72] text-[#22141A]/82 sm:text-[16px]"
                    >
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
