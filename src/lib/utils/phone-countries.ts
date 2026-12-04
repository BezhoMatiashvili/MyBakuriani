/**
 * Country calling codes for the phone fields' country picker (C56). A field
 * still holds what it always did: a Georgian number's 9 local digits, or a
 * foreign number as "+" and its digits. Import-free: scripts/unit loads it bare.
 */

/**
 * Every country libphonenumber-js 1.13.18 knows, as [ISO 3166 code, calling
 * code, Georgian name], generated from its metadata (getCountries /
 * getCountryCallingCode; not a dependency) and CLDR 48 (Node ICU 78.3) for the
 * names. Chrome ships no Georgian locale data, so its Intl.DisplayNames gives
 * English names on a Georgian page: the Georgian ones live here, English and
 * Russian come from the browser. Ordered by calling code, with a shared
 * code's main country first (US for +1, RU for +7, GB for +44). Calling codes
 * are prefix-free, so a "+…" number starts with at most one of them.
 */
export const PHONE_COUNTRIES: readonly (readonly [
  iso: string,
  code: string,
  ka: string,
])[] = [
  ["US", "1", "ამერიკის შეერთებული შტატები"],
  ["AG", "1", "ანტიგუა და ბარბუდა"],
  ["AI", "1", "ანგილია"],
  ["AS", "1", "ამერიკის სამოა"],
  ["BB", "1", "ბარბადოსი"],
  ["BM", "1", "ბერმუდა"],
  ["BS", "1", "ბაჰამის კუნძულები"],
  ["CA", "1", "კანადა"],
  ["DM", "1", "დომინიკა"],
  ["DO", "1", "დომინიკელთა რესპუბლიკა"],
  ["GD", "1", "გრენადა"],
  ["GU", "1", "გუამი"],
  ["JM", "1", "იამაიკა"],
  ["KN", "1", "სენტ-კიტსი და ნევისი"],
  ["KY", "1", "კაიმანის კუნძულები"],
  ["LC", "1", "სენტ-ლუსია"],
  ["MP", "1", "ჩრდილოეთ მარიანას კუნძულები"],
  ["MS", "1", "მონსერატი"],
  ["PR", "1", "პუერტო-რიკო"],
  ["SX", "1", "სინტ-მარტენი"],
  ["TC", "1", "თერქს-ქაიქოსის კუნძულები"],
  ["TT", "1", "ტრინიდადი და ტობაგო"],
  ["VC", "1", "სენტ-ვინსენტი და გრენადინები"],
  ["VG", "1", "ბრიტანეთის ვირჯინის კუნძულები"],
  ["VI", "1", "აშშ-ის ვირჯინის კუნძულები"],
  ["RU", "7", "რუსეთი"],
  ["KZ", "7", "ყაზახეთი"],
  ["EG", "20", "ეგვიპტე"],
  ["ZA", "27", "სამხრეთ აფრიკის რესპუბლიკა"],
  ["GR", "30", "საბერძნეთი"],
  ["NL", "31", "ნიდერლანდები"],
  ["BE", "32", "ბელგია"],
  ["FR", "33", "საფრანგეთი"],
  ["ES", "34", "ესპანეთი"],
  ["HU", "36", "უნგრეთი"],
  ["IT", "39", "იტალია"],
  ["VA", "39", "ქალაქი ვატიკანი"],
  ["RO", "40", "რუმინეთი"],
  ["CH", "41", "შვეიცარია"],
  ["AT", "43", "ავსტრია"],
  ["GB", "44", "გაერთიანებული სამეფო"],
  ["GG", "44", "გერნსი"],
  ["IM", "44", "მენის კუნძული"],
  ["JE", "44", "ჯერსი"],
  ["DK", "45", "დანია"],
  ["SE", "46", "შვედეთი"],
  ["NO", "47", "ნორვეგია"],
  ["SJ", "47", "შპიცბერგენი და იან-მაიენი"],
  ["PL", "48", "პოლონეთი"],
  ["DE", "49", "გერმანია"],
  ["PE", "51", "პერუ"],
  ["MX", "52", "მექსიკა"],
  ["CU", "53", "კუბა"],
  ["AR", "54", "არგენტინა"],
  ["BR", "55", "ბრაზილია"],
  ["CL", "56", "ჩილე"],
  ["CO", "57", "კოლუმბია"],
  ["VE", "58", "ვენესუელა"],
  ["MY", "60", "მალაიზია"],
  ["AU", "61", "ავსტრალია"],
  ["CC", "61", "ქოქოსის (კილინგის) კუნძულები"],
  ["CX", "61", "შობის კუნძული"],
  ["ID", "62", "ინდონეზია"],
  ["PH", "63", "ფილიპინები"],
  ["NZ", "64", "ახალი ზელანდია"],
  ["SG", "65", "სინგაპური"],
  ["TH", "66", "ტაილანდი"],
  ["JP", "81", "იაპონია"],
  ["KR", "82", "სამხრეთ კორეა"],
  ["VN", "84", "ვიეტნამი"],
  ["CN", "86", "ჩინეთი"],
  ["TR", "90", "თურქეთი"],
  ["IN", "91", "ინდოეთი"],
  ["PK", "92", "პაკისტანი"],
  ["AF", "93", "ავღანეთი"],
  ["LK", "94", "შრი-ლანკა"],
  ["MM", "95", "მიანმარი (ბირმა)"],
  ["IR", "98", "ირანი"],
  ["SS", "211", "სამხრეთ სუდანი"],
  ["MA", "212", "მაროკო"],
  ["EH", "212", "დასავლეთ საჰარა"],
  ["DZ", "213", "ალჟირი"],
  ["TN", "216", "ტუნისი"],
  ["LY", "218", "ლიბია"],
  ["GM", "220", "გამბია"],
  ["SN", "221", "სენეგალი"],
  ["MR", "222", "მავრიტანია"],
  ["ML", "223", "მალი"],
  ["GN", "224", "გვინეა"],
  ["CI", "225", "კოტ-დივუარი"],
  ["BF", "226", "ბურკინა-ფასო"],
  ["NE", "227", "ნიგერი"],
  ["TG", "228", "ტოგო"],
  ["BJ", "229", "ბენინი"],
  ["MU", "230", "მავრიკი"],
  ["LR", "231", "ლიბერია"],
  ["SL", "232", "სიერა-ლეონე"],
  ["GH", "233", "განა"],
  ["NG", "234", "ნიგერია"],
  ["TD", "235", "ჩადი"],
  ["CF", "236", "ცენტრალური აფრიკის რესპუბლიკა"],
  ["CM", "237", "კამერუნი"],
  ["CV", "238", "კაბო-ვერდე"],
  ["ST", "239", "სან-ტომე და პრინსიპი"],
  ["GQ", "240", "ეკვატორული გვინეა"],
  ["GA", "241", "გაბონი"],
  ["CG", "242", "კონგო - ბრაზავილი"],
  ["CD", "243", "კონგო - კინშასა"],
  ["AO", "244", "ანგოლა"],
  ["GW", "245", "გვინეა-ბისაუ"],
  ["IO", "246", "ბრიტანეთის ტერიტორია ინდოეთის ოკეანეში"],
  ["AC", "247", "ამაღლების კუნძული"],
  ["SC", "248", "სეიშელის კუნძულები"],
  ["SD", "249", "სუდანი"],
  ["RW", "250", "რუანდა"],
  ["ET", "251", "ეთიოპია"],
  ["SO", "252", "სომალი"],
  ["DJ", "253", "ჯიბუტი"],
  ["KE", "254", "კენია"],
  ["TZ", "255", "ტანზანია"],
  ["UG", "256", "უგანდა"],
  ["BI", "257", "ბურუნდი"],
  ["MZ", "258", "მოზამბიკი"],
  ["ZM", "260", "ზამბია"],
  ["MG", "261", "მადაგასკარი"],
  ["RE", "262", "რეუნიონი"],
  ["YT", "262", "მაიოტა"],
  ["ZW", "263", "ზიმბაბვე"],
  ["NA", "264", "ნამიბია"],
  ["MW", "265", "მალავი"],
  ["LS", "266", "ლესოთო"],
  ["BW", "267", "ბოტსვანა"],
  ["SZ", "268", "სვაზილენდი"],
  ["KM", "269", "კომორის კუნძულები"],
  ["SH", "290", "წმინდა ელენეს კუნძული"],
  ["TA", "290", "ტრისტან-და-კუნია"],
  ["ER", "291", "ერიტრეა"],
  ["AW", "297", "არუბა"],
  ["FO", "298", "ფარერის კუნძულები"],
  ["GL", "299", "გრენლანდია"],
  ["GI", "350", "გიბრალტარი"],
  ["PT", "351", "პორტუგალია"],
  ["LU", "352", "ლუქსემბურგი"],
  ["IE", "353", "ირლანდია"],
  ["IS", "354", "ისლანდია"],
  ["AL", "355", "ალბანეთი"],
  ["MT", "356", "მალტა"],
  ["CY", "357", "კვიპროსი"],
  ["FI", "358", "ფინეთი"],
  ["AX", "358", "ალანდის კუნძულები"],
  ["BG", "359", "ბულგარეთი"],
  ["LT", "370", "ლიეტუვა"],
  ["LV", "371", "ლატვია"],
  ["EE", "372", "ესტონეთი"],
  ["MD", "373", "მოლდოვა"],
  ["AM", "374", "სომხეთი"],
  ["BY", "375", "ბელარუსი"],
  ["AD", "376", "ანდორა"],
  ["MC", "377", "მონაკო"],
  ["SM", "378", "სან-მარინო"],
  ["UA", "380", "უკრაინა"],
  ["RS", "381", "სერბეთი"],
  ["ME", "382", "მონტენეგრო"],
  ["XK", "383", "კოსოვო"],
  ["HR", "385", "ხორვატია"],
  ["SI", "386", "სლოვენია"],
  ["BA", "387", "ბოსნია და ჰერცეგოვინა"],
  ["MK", "389", "ჩრდილოეთ მაკედონია"],
  ["CZ", "420", "ჩეხეთი"],
  ["SK", "421", "სლოვაკეთი"],
  ["LI", "423", "ლიხტენშტაინი"],
  ["FK", "500", "ფოლკლენდის კუნძულები"],
  ["BZ", "501", "ბელიზი"],
  ["GT", "502", "გვატემალა"],
  ["SV", "503", "სალვადორი"],
  ["HN", "504", "ჰონდურასი"],
  ["NI", "505", "ნიკარაგუა"],
  ["CR", "506", "კოსტა-რიკა"],
  ["PA", "507", "პანამა"],
  ["PM", "508", "სენ-პიერი და მიკელონი"],
  ["HT", "509", "ჰაიტი"],
  ["GP", "590", "გვადელუპა"],
  ["BL", "590", "სენ-ბართელმი"],
  ["MF", "590", "სენ-მარტენი"],
  ["BO", "591", "ბოლივია"],
  ["GY", "592", "გაიანა"],
  ["EC", "593", "ეკვადორი"],
  ["GF", "594", "საფრანგეთის გვიანა"],
  ["PY", "595", "პარაგვაი"],
  ["MQ", "596", "მარტინიკა"],
  ["SR", "597", "სურინამი"],
  ["UY", "598", "ურუგვაი"],
  ["CW", "599", "კიურასაო"],
  ["BQ", "599", "კარიბის ნიდერლანდები"],
  ["TL", "670", "ტიმორ-ლესტე"],
  ["NF", "672", "ნორფოლკის კუნძული"],
  ["BN", "673", "ბრუნეი"],
  ["NR", "674", "ნაურუ"],
  ["PG", "675", "პაპუა-ახალი გვინეა"],
  ["TO", "676", "ტონგა"],
  ["SB", "677", "სოლომონის კუნძულები"],
  ["VU", "678", "ვანუატუ"],
  ["FJ", "679", "ფიჯი"],
  ["PW", "680", "პალაუ"],
  ["WF", "681", "უოლისი და ფუტუნა"],
  ["CK", "682", "კუკის კუნძულები"],
  ["NU", "683", "ნიუე"],
  ["WS", "685", "სამოა"],
  ["KI", "686", "კირიბატი"],
  ["NC", "687", "ახალი კალედონია"],
  ["TV", "688", "ტუვალუ"],
  ["PF", "689", "საფრანგეთის პოლინეზია"],
  ["TK", "690", "ტოკელაუ"],
  ["FM", "691", "მიკრონეზია"],
  ["MH", "692", "მარშალის კუნძულები"],
  ["KP", "850", "ჩრდილოეთ კორეა"],
  ["HK", "852", "ჰონკონგის სპეციალური ადმინისტრაციული რეგიონი, ჩინეთი"],
  ["MO", "853", "მაკაოს სპეციალური ადმინისტრაციული რეგიონი, ჩინეთი"],
  ["KH", "855", "კამბოჯა"],
  ["LA", "856", "ლაოსი"],
  ["BD", "880", "ბანგლადეში"],
  ["TW", "886", "ტაივანი"],
  ["MV", "960", "მალდივები"],
  ["LB", "961", "ლიბანი"],
  ["JO", "962", "იორდანია"],
  ["SY", "963", "სირია"],
  ["IQ", "964", "ერაყი"],
  ["KW", "965", "ქუვეითი"],
  ["SA", "966", "საუდის არაბეთი"],
  ["YE", "967", "იემენი"],
  ["OM", "968", "ომანი"],
  ["PS", "970", "პალესტინის ტერიტორიები"],
  ["AE", "971", "არაბთა გაერთიანებული საამიროები"],
  ["IL", "972", "ისრაელი"],
  ["BH", "973", "ბაჰრეინი"],
  ["QA", "974", "კატარი"],
  ["BT", "975", "ბუტანი"],
  ["MN", "976", "მონღოლეთი"],
  ["NP", "977", "ნეპალი"],
  ["TJ", "992", "ტაჯიკეთი"],
  ["TM", "993", "თურქმენეთი"],
  ["AZ", "994", "აზერბაიჯანი"],
  ["GE", "995", "საქართველო"],
  ["KG", "996", "ყირგიზეთი"],
  ["UZ", "998", "უზბეკეთი"],
];

const CODE_OF = new Map<string, string>(
  PHONE_COUNTRIES.map(([iso, code]) => [iso, code]),
);

/** The calling code of a country ("GE" → "995"), else undefined. */
export function dialCode(iso: string): string | undefined {
  return CODE_OF.get(iso);
}

/**
 * The country of a "+…" field value: `preferred` when it shares the number's
 * calling code (Canada for a +1 number picked as Canada), else that code's main
 * country; null when no calling code matches yet ("+4" while typing).
 */
export function phoneCountry(value: string, preferred: string): string | null {
  if (!value.startsWith("+")) return null;
  const digits = value.replace(/\D/g, "");
  let main: string | null = null;
  for (const [iso, code] of PHONE_COUNTRIES) {
    if (!digits.startsWith(code)) continue;
    if (iso === preferred) return iso;
    main ??= iso;
  }
  return main;
}

/** The digits of a "+…" value after the country's calling code. */
export function nationalDigits(value: string, iso: string): string {
  return value.replace(/\D/g, "").slice(dialCode(iso)?.length ?? 0);
}

/**
 * The countries whose trunk prefix is 0 (libphonenumber-js metadata
 * nationalPrefix "0"): there a 0 typed before the local number is dropped.
 * Elsewhere a leading 0 is part of the number (Italy, Côte d'Ivoire, Benin,
 * Gabon, Congo) or the trunk prefix is another one (Russia's 8), and the digits
 * are kept as typed.
 */
const TRUNK_ZERO = new Set([
  "AE", "AF", "AL", "AM", "AR", "AT", "AU", "AX", "AZ", "BA", "BD", "BE",
  "BG", "BL", "BO", "BR", "CC", "CD", "CH", "CN", "CO", "CU", "CX", "DE",
  "DZ", "EC", "EG", "EH", "ER", "ET", "FI", "FR", "GB", "GE", "GF", "GG",
  "GH", "GP", "HR", "ID", "IE", "IL", "IM", "IN", "IQ", "IR", "JE", "JO",
  "JP", "KE", "KG", "KH", "KI", "KP", "KR", "LA", "LB", "LI", "LK", "LR",
  "LT", "LY", "MA", "MC", "MD", "ME", "MF", "MG", "MK", "MM", "MN", "MQ",
  "MW", "MY", "NA", "NG", "NL", "NP", "NZ", "PE", "PH", "PK", "PM", "PS",
  "PY", "RE", "RO", "RS", "RW", "SA", "SD", "SE", "SI", "SK", "SL", "SO",
  "SS", "SY", "TH", "TR", "TW", "TZ", "UA", "UG", "UY", "VE", "VN", "XK",
  "YE", "YT", "ZA", "ZM", "ZW",
]);

/**
 * The field value of a number typed after a picked foreign country's code:
 * "+", the code and the typed digits, without the trunk 0 people type in front
 * of a local number where 0 is the trunk prefix ("093 …" in Armenia), at most
 * 15 digits in all. "" when no
 * digit is left, never a bare code: every form checks a non-empty phone, so a
 * bare "+374" would read as an invalid number before anything was typed.
 * Georgia's local digits go through sanitizeGePhone instead.
 */
export function withCountry(iso: string, typed: string): string {
  const code = dialCode(iso);
  if (!code) return "";
  let digits = typed.replace(/\D/g, "");
  if (TRUNK_ZERO.has(iso)) digits = digits.replace(/^0/, "");
  digits = digits.slice(0, 15 - code.length);
  return digits ? `+${code}${digits}` : "";
}
