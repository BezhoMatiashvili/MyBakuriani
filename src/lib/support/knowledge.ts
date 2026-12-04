import "server-only";
import { isPhoneAuthEnabled } from "@/lib/auth/phone";
import { CONTACT_EMAIL, CONTACT_PHONE_DISPLAY } from "@/lib/site-contact";
import type { SupportCabinet } from "./plan";

// Phone sign-in (C48) exists only where the build enables it.
const PHONE_AUTH = isPhoneAuthEnabled();

// What the support assistant may tell users (C43). Every line restates the
// site's own behaviour; labels are quoted as the Georgian UI shows them.
// Prices are deliberately absent: they live in the database (pricing
// packages), and the assistant points to where the dashboard shows them.
// Re-check this file when a flow, a limit or a label it names changes.

const CABINET_LABELS: Record<SupportCabinet, string> = {
  guest: "the Guest cabinet (/dashboard/guest)",
  renter: 'the rentals cabinet "ბინები (გაქირავება)" (/dashboard/renter)',
  seller: 'the sales cabinet "ბინები (გაყიდვა)" (/dashboard/seller)',
  cleaner: "the Cleaner cabinet (/dashboard/cleaner)",
  food: "the Food / restaurant cabinet (/dashboard/food)",
  entertainment: "the Entertainment cabinet (/dashboard/entertainment)",
  transport: "the Transport cabinet (/dashboard/transport)",
  employment: "the Employment cabinet (/dashboard/employment)",
  services: "the Services / handyman cabinet (/dashboard/services)",
  admin: "the Admin panel (/dashboard/admin)",
  account: "the account pages (/dashboard/account)",
  create: "the listing forms (/create)",
  auth: "sign-in and registration (/auth)",
  public: "the public site (home page, listings, guides)",
};

export function cabinetLabel(cabinet: SupportCabinet): string {
  return CABINET_LABELS[cabinet];
}

const SHARED_MAP = `- /create "განცხადების დამატება" (orange button in the header, the cabinet switcher and dashboards): pick a category, then fill in its form.
- Cabinet switcher: the name chip at the top of the sidebar opens "სივრცის შეცვლა" with the user's cabinets, "შესვლის მეთოდები" (/dashboard/account), "მესაკუთრეობის დადასტურება" (/dashboard/account/ownership; only for users with a rental, hotel or sale listing) and "სტუმრის რეჟიმი" (/dashboard/guest).
- Header bell: notifications from every cabinet; "ყველას ნახვა" opens /notifications.
- Deleting a listing: owners cannot delete a listing themselves, their cabinets have no delete button; only the site's administrators can (in the admin cabinet, /dashboard/admin/listings). An owner who wants one removed asks the site team (/contact). Removal is permanent, takes the listing's bookings, files and job applications with it, and there is no refund for an active VIP or discount.
- On phones the sidebar is replaced by a bottom bar with 3 tabs and "მეტი" (more); its first tab is always "მთავარი" (the cabinet's home).
- Public pages: /pricing (prices), /faq, /contact.`;

// Visitors outside the dashboards: the public site and sign-in.
const PUBLIC_SHARED_MAP = `- Header: "შესვლა" (sign in or register; /auth/login), "განცხადების დამატება" (add a listing; needs an account), the language switch, and once signed in "კაბინეტი" (the user's dashboard). On phones and tablets the header shows only the language switch, "+" (add a listing) and the menu (☰): "შესვლა" and the category links are inside that menu.
- On the public pages (not sign-in) the language switch also has "ვალუტა": "განცხადების ვალუტა" (the default) shows each price as listed (rentals, hotels and services in ₾, sales in the seller's ₾ or $); "USD - $" or "GEL - ₾" shows every listing, service, menu and salary price in that currency at the National Bank of Georgia's official rate for the day, which the menu shows (without a rate, prices stay as listed; a sale shows the second price saved with it). Payments, the balance, packages and a restaurant's PDF menu stay in ₾; search price filters stay in each listing's currency, except sale filters and budgets, which are always in $.
- Public pages: /pricing (prices), /faq, /contact, /blog, /bakuriani (resort guide).`;

const SERVICE_MAP = (base: string, orders?: string) =>
  `- ${base} "ჩემი კაბინეტი": the user's listings, "დაამატე სერვისი" (add a listing).
${orders ? `- ${base}/orders ${orders}\n` : ""}- ${base}/balance "ბალანსი და VIP": balance top-up, VIP / SUPER VIP, discount badge.
- ${base}/notifications "შეტყობინებები"; ${base}/parameters "პარამეტრები".`;

const CABINET_MAPS: Record<SupportCabinet, string> = {
  guest: `- /dashboard/guest "მთავარი გვერდი": Smart Match requests ("ახალი მოთხოვნა"), offers received, recently viewed listings.
- /dashboard/guest/favorites "რჩეულები": saved listings.
- The top bar's language switch has "ვალუტა" as on the public site: prices of saved and recently viewed listings follow it; Smart Match budgets and offers stay in ₾.
- /dashboard/guest/reviews "ისტორია": past services.
- /dashboard/guest/profile "პარამეტრები": name, phone, profile photo.`,
  renter: `- /dashboard/renter "ჩემი ბინები": membership status and "წევრობის გააქტიურება", stats, own rentals, "ახალი ბინა" (-> /create/rental).
- /dashboard/renter/listings "ჩემი ობიექტები" (phone tab): own rentals.
- /dashboard/renter/calendar "კალენდარი": manual bookings (double-click a free day), "ხელმისაწვდომობა", prices per day.
- /dashboard/renter/guests "სტუმრები": guest list and blacklist.
- /dashboard/renter/cleaners "დამლაგებლები": call a cleaner ("გამოძახება").
- /dashboard/renter/smart-match (page heading "Smart Match"; the sidebar's Smart Match card button "შეთავაზების გაგზავნა" opens it): answer guests' Smart Match requests.
- /dashboard/renter/balance "ბალანსი და VIP": "ბალანსის შევსება", VIP / SUPER VIP, discount badge, SMS packages.
- /dashboard/sms "SMS ცენტრი": SMS automations to guests.
- /dashboard/renter/notifications "შეტყობინებები"; /dashboard/renter/profile "პარამეტრები".`,
  seller: `- /dashboard/seller "მთავარი პანელი": stats, "დამატება" (-> /create/sale).
- /dashboard/seller/leads "კლიენტები / ბაზა": sales board, drag leads between stages.
- /dashboard/seller/listings "ობიექტები და პროექტები": own sale listings, "ობიექტის დამატება".
- /dashboard/seller/organizations "ჩემი ორგანიზაციები": register a company or join an agency.
- "ჩემი კომპანია" (only for members of a company): that company's own cabinet.
- /dashboard/seller/analytics "ანალიტიკა და უკუგება": views, phone reveals, favorites.
- /dashboard/seller/balance "ბალანსი და VIP".
- /dashboard/seller/notifications; /dashboard/seller/settings "პარამეტრები".`,
  cleaner: `- /dashboard/cleaner "მთავარი გვერდი": incoming call-outs, "დადასტურება" (accept) or "უარყოფა" (decline).
- /dashboard/cleaner/schedule "გრაფიკი": platform jobs and jobs the cleaner added.
- /dashboard/cleaner/parameters "პარამეტრები": profile, photo, "დასუფთავების სერვისის შექმნა" (-> /create/service).`,
  food: `- /dashboard/food "ჩემი კაბინეტი": restaurant stats.
- /dashboard/food/orders "ჩემი მენიუ (PDF)": the PDF menu, the menu link, single dishes with prices; the menu file itself is changed in the restaurant's edit form.
- /dashboard/food/balance "ბალანსი და VIP"; /dashboard/food/notifications; /dashboard/food/parameters.`,
  entertainment: SERVICE_MAP("/dashboard/entertainment"),
  transport: SERVICE_MAP("/dashboard/transport"),
  employment: SERVICE_MAP(
    "/dashboard/employment",
    '"CV-ები": job applications with CVs.',
  ),
  services: SERVICE_MAP(
    "/dashboard/services",
    '"შეკვეთები": messages from customers.',
  ),
  admin: `- /dashboard/admin "მთავარი გვერდი": the site "ანალიტიკა": a period (today, yesterday, 7 or 30 days, this month or "სხვა თარიღი") with "შედარება წინა პერიოდთან", "დამატებითი ფილტრები" (device, country and city, traffic source, page type), and blocks for users and sessions, the chart (day / week / month), "ტრაფიკის წყაროები", "განცხადებების ანალიტიკა", Smart Match, "რეკლამის ანალიტიკა" and "ახლა საიტზე" (visitors right now and their pages). Every block has "ექსპორტი" (Excel, CSV or PDF, filtered by the current filters or full); "სტატისტიკის გადმოწერა" exports the whole page. Visitor numbers count only visitors who accepted analytics cookies.
- /dashboard/admin/verifications "ვერიფიკაციები": tabs "ახალი განცხადებები" (new listings), "ცვლილების მოთხოვნები" (content changes) and "მესაკუთრეობა" (ownership requests).
- /dashboard/admin/memberships "საწევროს დადასტურება": approve renter memberships.
- /dashboard/admin/statuses "საწევრო და VIP": change existing statuses in tabs "საწევრო", "VIP და ფასდაკლება" and "კომპანიის პაკეტები" (add or remove days, set the end date, grant, revoke with an optional refund to the balance, VIP ↔ SUPER VIP). Filter, tick rows (or every row of the filter, up to 200), pick an action, then "წინასწარ ნახვა" shows exactly what will change and "შესრულება" applies it.
- /dashboard/admin/signup-links "სარეგისტრაციო ბმულები": links that send people who register through them to a chosen page.
- /dashboard/admin/clients "მომხმარებლები": users (with search and "ფილტრები": role, membership, VIP status, company plan, verification, last sign-in, sign-in method, balance and registration dates; the filters stay in the page address, so a filtered list can be shared). Also "კომპანიები", "განცხადებები", "ლოგები". The "ბონუსი" button on a user (list or user page) gives a free balance bonus or free SMS credits and links to "საწევრო და VIP" filtered to that user for granting a membership, VIP / discount or company plan.
- /dashboard/admin/settings "ტარიფები და პაკეტები": prices.
- /dashboard/admin/finances/sms "SMS კონტროლი" (also a "ფინანსები" tab): the platform's own SMS costs. "SMS პაკეტის დამატება" records a uBill package bought by hand (date, SMS bought, amount paid, invoice number, comment; the cost of 1 SMS is computed) and books it as a Finances expense; a wrong one is voided, never deleted. Below: KPIs (bought, used, remaining, purchase cost, cost of used SMS, revenue from owners' SMS credits, profit), the balance with its forecast and low-balance warning threshold, a table by SMS type (OTP, Smart Match, listing notification, promotional, Admin SMS, other) and every SMS sent with its billed units, cost and status; each block exports to Excel, CSV or PDF.
- "ლოკაციის ზონები", "სტატუს-ბარათები" (weather, lifts, road, cameras), "გზამკვლევი" (the /bakuriani resort guide's texts in ka/en/ru: a tab per guide page, a language switch, "შენახვა"), "საინვესტიციო ბლოკი" (the home page's research block shown in "ყიდვა" mode: its texts in ka/en/ru, the two figures and the chart's share, "შენახვა"), "ფინანსები", /dashboard/admin/payments "ბარათით გადახდები", /dashboard/admin/purchases "შესყიდვები" (which customer bought which paid service from the balance — SMS packages, VIP, SUPER VIP, discount badge, seasonal membership, company plan — when and for how much; period, service and name/phone filters; top customers; memberships with status and refund), /dashboard/admin/moderation "რეკლამები" (each ad books a share of voice of its slot — 25, 50 or 100 % "SOV", 100 % excludes every other ad there, the form refuses more than the slot has free — plus a priority 1–10 and a daily limit per device, counted across all placements together (the browser where the admin panel was opened is never limited and its views are not counted); an ad card's "საიტზე ნახვა" opens the page of its placement with that ad shown on every load; "რეკლამის დამკვეთი" names the client, which the analytics counts as active advertisers; catalog-card ads rotate instead; the collapsed "ფასები და პაკეტები" panel is the rate card and its packages), /dashboard/admin/ad-analytics "რეკლამის ანალიტიკა" (impressions, unique devices, clicks, CTR and planned vs actual SOV of ads and banners by day, placement and banner; a "ანგარიში" per banner), "მასობრივი დაგზავნა", "ბანერები", /dashboard/admin/seo "სიახლეები" (blog).`,
  account: `- /dashboard/account "შესვლის მეთოდები": link Google ("Google-ის დაკავშირება"), the ownership card, "შეტყობინებების პარამეტრები" (marketing SMS / e-mail choices).
- The "პაროლი" card (on /dashboard/account and at the bottom of each cabinet's profile or settings page): "პაროლის შეცვლა", then "მიმდინარე პაროლი", a new password of at least 12 characters, "პაროლის დადასტურება" and "შენახვა". Without the current password: "დაგავიწყდათ მიმდინარე პაროლი?" (the e-mailed reset). An account with no password yet (registered with Google) gets "ბმულის მოთხოვნა" instead: the password is set through the e-mailed link.
${PHONE_AUTH ? `- The "ტელეფონის ნომერი" card there: "ნომრის დამატება" (or "ნომრის შეცვლა") attaches a Georgian mobile number with an SMS code; after that the user can sign in with that number into the same account.\n` : ""}- /dashboard/account/ownership "მესაკუთრეობის დადასტურება": pick property listings (rentals, hotels, sales), upload an ID and a registry extract, "გაგზავნა დასადასტურებლად".`,
  public: `- / (home page): the search box with "გაქირავება" / "ყიდვა" (rent or buy), "ლოკაცია (ზონა)", dates, guests and "ძებნა"; live cards for weather, lifts, the road and cameras; "ცხელი შეთავაზებები" (discounts); sections for hotels, apartments and cottages, transport, services, entertainment, food, jobs and the blog.
- Listings by category: /apartments "ბინები" (apartments, cottages and hotels together: the header has one "ბინები" entry for both), /hotels "სასტუმროები" (hotels only, linked from the home page), /sales (property for sale), /food "კვება", /services "სერვისები", /entertainment "გართობა", /transport "ტრანსპორტი", /employment "დასაქმება"; /search searches everything with filters ("ფილტრები").
- A listing page: photos, price, facts, the map, "დარეკვა" (shows the owner's number; there is no online booking), WhatsApp, the heart "რჩეულებში დამატება" (needs an account), share. A job page has an apply button (CV optional). A job page also has "დარეკვა დამსაქმებელთან" (shows the employer's number) and WhatsApp.
- A blog post (/blog) has the same share button next to its date and again at the end of the article.
- Guests looking for a place can also send a Smart Match request after signing in (/dashboard/guest, "ახალი მოთხოვნა"): owners answer with offers.`,
  auth: `- /auth/login "შესვლა / რეგისტრაცია": e-mail ("ელ. ფოსტა") and password ("პაროლი"), then "შესვლა"; "გაგრძელება Google-ით" signs in or registers with Google; "დაგავიწყდათ პაროლი?" -> /auth/forgot-password: e-mail, "ბმულის გაგზავნა"; the link opens "ახალი პაროლის დაყენება". "ბმულის ხელახლა გაგზავნა" resends it after 60 s; check the spam folder.
${PHONE_AUTH ? `- By phone (the "ტელეფონი" tab, which the form opens on; e-mail is the "ელ. ფოსტა" tab): a Georgian mobile number (+995 5XX XX XX XX), "SMS კოდის მიღება", then the 6-digit "ერთჯერადი კოდი" from the SMS and "დადასტურება"; no password. The same steps sign in or register: a new number gets a new account and continues to /auth/register. "კოდის ხელახლა გაგზავნა" works after 60 s; only Georgian mobile numbers work.\n` : ""}- To register with e-mail: the "რეგისტრაცია" tab at the top of the form (or /auth/login?mode=register), then e-mail, a password of at least 12 characters, "პაროლის დადასტურება" and "რეგისტრაცია". A confirmation link is e-mailed ("ბმულის ხელახლა გაგზავნა" resends it after 60 s; check the spam folder); the link opens a page with the button "ელ. ფოსტის დადასტურება".
- /auth/register, right after the first sign-in: "პროფილის შექმნა" (name* "სახელი", optional photo "ფოტოს ატვირთვა"), "შემდეგი", then "აირჩიეთ როლი": სტუმარი (guest), გამქირავებელი (renter), გამყიდველი (seller), დამლაგებელი (cleaner), კვება, გართობა, ტრანსპორტი, დასაქმება, ხელოსანი (handyman); "დასრულება". A seller then picks "ინდივიდუალურად", "კომპანიის რეგისტრაცია" or "აგენტად მიბმა".`,
  create: `- /create "განცხადების დამატება": tiles "გაქირავება" (rental; a hotel is added here too, by choosing type "სასტუმრო" on step 1), "ყიდვა / გაყიდვა" (sale), "დასაქმება" (job), "სერვისები" (services), "ტრანსპორტი", "კვება" (food), "გართობა" (entertainment).
- /create/rental: a 5-step wizard, "გაგრძელება" moves on, the last step has "გამოქვეყნება": 1 "ძირითადი ინფორმაცია" (type*, zone*, cadastral code, description), 2 "ბინის დეტალები და მდებარეობა" (title*, map pin), 3 "კეთილმოწყობა და დეტალები" (area*, smoking*, pets*, meals* for hotels, rooms, guests, amenities; for type "სასტუმრო" area, rooms and guests are replaced by "ვარსკვლავები" and "ნომრები": one card per room type with "ნომრის დასახელება"*, "ნომრის ფასი ღამეში"*, "მაქს. სტუმარი ნომერში"*, "ასეთი ნომრების რაოდენობა"*, "საწოლები ნომერში", "ნომრის ფართობი (მ²)" and up to 5 photos; price, guests, beds and area are for one room, and "ასეთი ნომრების რაოდენობა" is how many identical rooms of that type the hotel has; at least one room type, "ნომრის ტიპის დამატება" adds one), 4 "ფასი და ხელმისაწვდომობა" (price per night*, minimum days, availability; a hotel's price is its cheapest room's and is not typed; on a new listing that is not a hotel a "სწრაფი შევსება" dialog first asks the price per night and puts it on every calendar day, and the step's "სწრაფი შევსება" button reopens it, replacing day-specific prices), 5 "ფოტოები და კონტაქტი" (1-10 photos*, phone*, WhatsApp). A yellow notice "გაქირავების განცხადებისთვის საჭიროა სეზონური წევრობა" on step 1 means the user has no active membership (or it awaits approval): the rental cannot be published until a membership is active; its button "წევრობის შეძენა" (or "წევრობის სტატუსი") leads to /dashboard/renter.
- /create/sale, /create/food, /create/service, /create/transport, /create/entertainment, /create/employment: one page each, sections with a progress bar; required fields carry *.
- /create/sale, section "ფინანსები და ფართობი": "ჯამური ფასი"* (the total price) comes first; "ფასი მ²-ზე" (price per m²) can be filled instead. The price can be typed in $ or ₾: the $ button inside "ჯამური ფასი" ("ლარზე გადართვა") switches it to ₾ ("დოლარზე გადართვა" switches back), and the line under the prices shows the price in the other currency at the National Bank of Georgia's rate for the day; both prices are saved. In an edit the button shows the saved price in the other currency, and saving then makes that the listing's currency (both saved prices stay the same; an older sale saved only in $ gets its ₾ price converted at the day's rate). A new or changed ₾ price is not saved while the National Bank rate is unavailable (an unchanged one is kept); a $ price is.`,
};

/**
 * Every area's map except the admin panel's, for the answer prompt's shared
 * (cacheable) part; the admin map is added only for admins (adminSiteMap).
 */
export function publicSiteMaps(): string {
  return (Object.keys(CABINET_MAPS) as SupportCabinet[])
    .filter((cabinet) => cabinet !== "admin")
    .map((cabinet) => `${CABINET_LABELS[cabinet]}:\n${CABINET_MAPS[cabinet]}`)
    .concat(
      `Everywhere in the dashboards:\n${SHARED_MAP}`,
      `Everywhere on the public site and sign-in:\n${PUBLIC_SHARED_MAP}`,
    )
    .join("\n\n");
}

export function adminSiteMap(): string {
  return `${CABINET_LABELS.admin}:\n${CABINET_MAPS.admin}`;
}

export function siteMapFor(cabinet: SupportCabinet): string {
  const shared =
    cabinet === "public" || cabinet === "auth" ? PUBLIC_SHARED_MAP : SHARED_MAP;
  return `${CABINET_MAPS[cabinet]}\nEverywhere:\n${shared}`;
}

export const SITE_FACTS = `Publishing
- Every new listing is saved as pending ("მოლოდინში") and appears on the site only after an admin approves it. After publishing a rental, hotel or sale listing, the user is offered ownership verification right away ("მოგვიანებით" skips it); service listings (food, transport, entertainment, employment, cleaning, handyman) have no ownership verification.
- Editing a published listing's public fields sends the change to admin review; only one pending change per listing. Calendar availability, day prices and profile name/phone/photo change at once.
- Required fields are marked *. Titles: max 35 characters (rental, sale). Phone: 9 digits after +995. The phone of a listing (rental, hotel, sale, food, service, entertainment, transport, employment) or of a company may be a mobile starting with 5 or a Georgian landline, e.g. 32 2XX XX XX in Tbilisi (032 2XX XX XX with the leading 0); a cleaning service's phone must be a Georgian mobile. WhatsApp, profile, guest and booking numbers must be mobiles. Georgian VoIP (70X), 800 and 9XX numbers are refused. A foreign number is accepted in all of these fields except the cleaning service's phone: choose the country in the code box in front of the number (Georgia, +995, is preselected) and type the local number, or type + and the country code (e.g. +44…); it can be called and messaged on WhatsApp, but the site sends no SMS to it and it cannot be used to sign in.
- Photos per form: rental 1-10 (a hotel too: 1-10 for the listing on step 5, plus up to 5 per room type; say both), sale 3-15, food 2-10, transport 1-10, entertainment 1-5, employment none. The first photo is the cover; photos can be dragged to reorder.

Uploads
- Listing photos: JPG, PNG or WEBP; HEIC/HEIF from iPhones is converted automatically. Each photo is resized to at most 2560 px and watermarked; the limit is 5 MB after that, so large originals usually pass. Errors say which files were skipped and why (wrong format, too many, too large, HEIC not converted: then use JPG/PNG).
- Profile photo (avatar): JPG or PNG, max 2 MB.
- Service listing profile photo: JPG, PNG or WEBP.
- Restaurant menu: a PDF up to 10 MB, or a link. The file is checked by its content: an empty or cut-off PDF is refused, so re-save or re-download it.
- CV for a job: optional, PDF or DOCX, max 10 MB, sent from the job's public page.
- Ownership documents: PDF, JPG, PNG, WebP or HEIC, max 10 MB each.
- Users cannot upload videos.

Rentals and membership
- Posting a rental needs an active seasonal membership (summer April-October, winter November-March). Buy it on "ჩემი ბინები" (/dashboard/renter) with "წევრობის გააქტიურება" (or "შემდეგი სეზონის წევრობა"), pay from the balance or by card, then "გადახდა და დასადასტურებლად გაგზავნა". It starts after admin approval; a rejected request is refunded to the balance.
- The membership is needed only to post. A published rental (hotels included) stays visible on the site after the membership ends.

Promotion
- On "ბალანსი და VIP": SUPER VIP = top of search and first in the home page's VIP section; VIP = a badge and a place in that section after the SUPER VIP listings; the discount badge (package card "ფასდაკლების ბეიჯი") = a 1-90% discount the owner chooses, for a limited time, shown in hot offers. Standard VIP is not available while SUPER VIP is active; buying SUPER VIP ends a standard VIP. Every package card there, SMS included, stays greyed out until the owner has at least one listing that page can promote, in any status (the renter and seller pages count every property, the transport, entertainment, employment and services pages every listing of those four, the food page restaurants); a short balance does not grey it out: the payment window asks for the missing amount by card.
- Restaurants cannot make discounts: their "ბალანსი და VIP" has no discount badge, and dishes on "ჩემი მენიუ (PDF)" have no discount.
- Prices: the package cards on "ბალანსი და VIP", the membership payment window and the public /pricing page.

Money and SMS
- "ბალანსის შევსება" (top up) is on every "ბალანსი და VIP" page. The balance is topped up by bank card only (no bank transfer, cash or other method); card details are entered on Keepz's payment page, never on MyBakuriani. Max 2000 ₾ per card payment. The balance updates after Keepz confirms the payment, usually within about 10 minutes.
- SMS packages add credits; one message costs 1 credit even when it is split into several SMS. "SMS ცენტრი" sends automatic texts to guests: a check-in reminder the day before (a booking made after 10:00 the day before, or for the same day, is texted about an hour after it is made), a win-back invitation 90 days after check-out.
- A text paid with an SMS credit takes the credit when it is sent and gives it back if it is not delivered: the transaction list on "ბალანსი და VIP" ("ტრანზაქციები"; "ტრანზაქციების ისტორია" in the service cabinets) shows -1 SMS for a sent text and +1 SMS for a returned credit. Texts the platform sends on its own (a cleaner's answer to a call-out, listing moderation, payments, verification, job applications) are free; they go to the account's phone number or, when the account has none, to the phone number on the user's own listing (the one the notice is about, else their newest in that cabinet). A landline is never texted: a listing whose number is a landline is skipped, and with no mobile found the user gets the website notice and its e-mail, but no SMS. On a service cabinet's "პარამეტრები", "ახალი მოთხოვნა" is texted only in the employment cabinet (job applications); entertainment, transport and services get a website notice only.
- Restaurants and the transport cabinet have no SMS in their dashboard: their "ბალანსი და VIP" page has no SMS balance and no SMS packages, and their dashboard top bar has no SMS counter. If a restaurant or transport owner asks about SMS credits or packages, say they are not available in that cabinet (the renter, seller, entertainment, employment and services cabinets keep theirs).

Guests and bookings
- Smart Match: a guest creates a request ("ახალი მოთხოვნა": zone, dates, optionally guests and budget); owners with an active rental answer with offers on "შეთავაზების გაგზავნა". Max 5 open requests and 10 new ones per 24 hours.
- There is no online booking or online payment between guests and owners: guests call the owner and agree directly.
- Owners keep their own bookings on "კალენდარი": double-click a free day to add one; "ხელმისაწვდომობა" closes or opens dates; cancelled bookings go to history and can be restored.
- Cleaners: the owner presses "გამოძახება" on "დამლაგებლები", fills type, start time, address and note, then "გამოძახების გაგზავნა". The cleaner accepts or declines on their dashboard. A pending call-out can be cancelled directly; an accepted one needs "გაუქმების მოთხოვნა" and the cleaner's consent. Every call-out ever sent stays on the same page under "ჩემი გამოძახებები" with its status (pending, accepted, declined, in progress, completed, cancelled): status buttons with counts at the top of the page filter that list, each call-out shows its progress (sent, accepted or declined, started, completed), and a saved cleaner's card shows how many call-outs they got and the latest one's status. Call-outs to a cleaner the owner added by hand are phone calls and are not listed. The cleaner always sees a new call-out on the site; when the owner has a free SMS credit and the cleaner has a mobile number, the cleaner also gets an SMS that costs the owner 1 credit (at most 3 a day from one owner to one cleaner; no credit, no SMS; the call-out still goes through).

Trust and account
- Ownership verification ("მესაკუთრეობის დადასტურება", /dashboard/account/ownership): only for property listings (rentals, hotels, sales; never services): choose listings, upload an ID card or passport plus a Public Registry extract (napr.gov.ge) per listing, then "გაგზავნა დასადასტურებლად". Only admins see the files; they are kept while the request is pending or approved and deleted 90 days after a rejection or revocation. Approved listings show "დადასტურებული მესაკუთრე". Changing the owner, cadastral code, address or map pin removes the badge; photo, description and price edits keep it.
${PHONE_AUTH ? `- Phone sign-in: someone who registered with e-mail or Google should first add their number on "ტელეფონის ნომერი" (/dashboard/account); signing in by phone with a number no account has creates a separate, new account.\n` : ""}- Sign-in is by e-mail and password or Google${PHONE_AUTH ? ", or by phone with an SMS code" : ""}. Google can be linked on "შესვლის მეთოდები" (/dashboard/account) with "Google-ის დაკავშირება"; the last sign-in method cannot be removed.
- Notification settings: marketing SMS and e-mail can be switched off there; service messages cannot.
- A user can hold several cabinets (guest, rentals, sales, services...) and switches between them with the cabinet switcher.

Contact
- The site team: phone ${CONTACT_PHONE_DISPLAY}, e-mail ${CONTACT_EMAIL}, the /contact page; questions and answers on /faq.`;
