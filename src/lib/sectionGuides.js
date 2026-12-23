/**
 * Simple Hinglish/English step-by-step guides shown when clicking the (i) button
 * on every Merchant & Admin section.
 */
export const SECTION_GUIDES = {
  'My Website & UPI Setup': {
    what: 'Yeh aapka all-in-one setup page hai. Yahan ek hi jagah aap apni website register karte ho, apna UPI ID jodte ho, aur ready-made website code copy karte ho.',
    steps: [
      'Step 1 mein apni Website Name, URL aur Webhook URL save karo.',
      'Step 2 mein apna UPI ID (jaise name@paytm) add karke ₹1 test payment UTR se verify karo.',
      'Step 3 mein Test Key ya Live Key generate karo aur neeche diya gaya code apni website par paste kar do!',
    ],
    tip: 'Live Key admin KYC approval ke baad unlock hoti hai. Tab tak Test Key se free testing karo.',
  },
  'Merchant Overview': {
    what: 'Yeh aapka main dashboard hai jahan aapki total UPI kamai, success rate, active UPI accounts, aur webhook delivery ek jagah dikhti hai.',
    steps: [
      'Pehle "KYC Verification" mein jaakar apni business details submit karo.',
      'Phir "UPI Accounts" mein apni khud ki UPI ID add aur ₹1 test payment se verify karo.',
      'Admin approval ke baad "API Keys & Settings" se Live API Key copy karke apni website mein lagao.',
      'Jaise hi customers pay karenge, saare live stats aur 7-day chart yahan update honge.',
    ],
    tip: 'Paisa direct aapke apne UPI bank account mein aata hai — SetuPay 0% commission leta hai aur koi paisa hold nahi karta.',
  },
  'KYC & Verification Hub': {
    what: 'Live API keys unlock karne ke liye ye 4-step verification system hai. Isse fraud aur fake merchants rukte hain.',
    steps: [
      'Legal / Business Name aur active Website URL bharo.',
      'PAN (aur agar GST ho to GSTIN) enter karo — ye APP_KEY se encrypted store hota hai.',
      'Step 3 ke button se "UPI Accounts" mein apni UPI ID add karo.',
      '₹1 test payment karke uska 12-digit UTR daalo aur "Submit for Admin KYC Review" click karo.',
    ],
    tip: 'Jab tak KYC pending hai, aap Sandbox mode mein free testing kar sakte ho.',
  },
  'Orders & Sandbox': {
    what: 'Yahan aapke saare customer payment orders dikhte hain — paid, pending, manual review, expired aur test (Sandbox) orders.',
    steps: [
      'Upar "+ Create Order" button se manual UPI payment link/QR bhi bana sakte ho.',
      'Har order ke saamne "Pay Link" button hai — ise customer ko bhej do.',
      'Agar koi Manual UTR order "review" mein ho, to apna bank app check karke "Approve" dabao.',
      'Testing ke liye order banate waqt "Sandbox Mode" tick karo — bina asli paise ke test ho jayega.',
    ],
    tip: 'Apni website se automatic orders banane ke liye POST /api/v1/orders API use karo.',
  },
  'Merchant UPI Accounts': {
    what: 'Yahan aap apni khud ki business UPI IDs (Paytm Business, PhonePe PG, ya Manual UTR) add aur manage karte ho.',
    steps: [
      '"+ Add UPI Account" par click karo.',
      'Apna UPI ID (jaise brand@paytm) aur Payee Name (jo Legal Name se match kare) daalo.',
      'Account type "Business / Current" choose karo (personal account par lower daily limit lagti hai).',
      'Apne UPI par ₹1 bhejkar 12-digit UTR daalo aur "Verify" dabao.',
    ],
    tip: 'Ek UPI ID sirf ek hi merchant use kar sakta hai. Dusron ke account use karna allowed nahi hai.',
  },
  'Webhooks & Outbox': {
    what: 'Webhook ek automatic message hota hai jo SetuPay payment confirm hone par turant aapki website ko bhejta hai.',
    steps: [
      'Pehle "API Keys & Settings" mein apni website ka HTTPS Webhook URL save karo.',
      'Jaise hi buyer pay karega, SetuPay "payment.paid" event yahan Outbox mein daal kar bhejega.',
      'Agar aapki website down thi aur delivery fail ho gayi, to "Replay" button se dobara bhej sakte ho.',
    ],
    tip: 'Har webhook HMAC-SHA256 signature ke saath aata hai taaki koi fake payment request na bhej sake.',
  },
  'SaaS Subscription & Billing': {
    what: 'SetuPay transactions par 0% cut leta hai — iski jagah aap sirf flat monthly/yearly software plan fee dete ho.',
    steps: [
      'Yahan apna active plan aur renewal date dekho.',
      'Open invoice ka payment karke uska 12-digit UTR daalo aur "Submit" karo.',
      'GST-compliant invoice aur credit notes yahin mil jayenge.',
    ],
    tip: 'Subscription fee alag se bill hoti hai; customer ke paise se kabhi deduct nahi hoti.',
  },
  'API Keys & Settings': {
    what: 'Yahan se aap apni website ko SetuPay se connect karne ki secret keys aur Webhook URL set karte ho.',
    steps: [
      'Testing ke liye "Rotate Sandbox" se sp_test_... key lo.',
      'KYC approve hone ke baad "Rotate Live" se sp_live_... key generate karo (ye sirf ek baar dikhti hai).',
      'Apni website ke backend mein X-API-Key header mein is key ko rakho (frontend/browser mein kabhi mat daalo!).',
      'Apna Webhook URL aur allowed redirect domains save karo.',
    ],
    tip: 'API keys server par SHA-256 hash bankar store hoti hain — kisi ko share mat karna.',
  },
  'Admin Operations Overview': {
    what: 'Yeh sirf Platform Owner (Aap) ka control center hai. Yahan poore platform ke merchants, KYC queue aur abuse alerts dikhte hain.',
    steps: [
      'Pending KYC Queue mein naye merchants ko review karo.',
      'Open Abuse Flags check karke suspicious activity turant roko.',
      'Recent Audit Log mein har admin action ka immutable record dekho.',
    ],
    tip: 'Admin role sirf OWNER_ADMIN_EMAIL (arpitsinghyadav56@gmail.com) ke liye locked hai.',
  },
  'Merchants & KYC Review': {
    what: 'Saare registered merchants ki list, unke PAN/GST masked details, aur Approve/Reject/Suspend controls.',
    steps: [
      'Pending merchant ki website aur business details verify karo.',
      'Sahi lagne par "Approve" dabao — uski Live API key unlock ho jayegi.',
      'Violation milne par "Suspend" dabao — uski API keys aur live orders turant block ho jayenge.',
      'Bank ya police request ke liye "Evidence" button se poora JSON pack download karo.',
    ],
    tip: 'Har action admin audit log mein permanent record hota hai.',
  },
  'Global Orders Debugger': {
    what: 'Saare merchants ke orders ka read-only live view (debugging aur support ke liye).',
    steps: [
      'Order No, Merchant ID, UPI ID, UTR aur status yahin check karo.',
      'Agar kisi order mein payment dispute ho, to merchant ke saath UTR match karke verify karo.',
    ],
    tip: 'Ye view sirf Admin ko dikhta hai; normal merchants sirf apne orders dekh sakte hain.',
  },
  'Abuse Monitoring & Flags': {
    what: 'Automatic safety alerts — jaise duplicate UTR reuse, personal UPI account warning, ya daily limit cross hona.',
    steps: [
      'High Risk flags sabse pehle check karo.',
      'Merchant suspicious ho to "Merchants & KYC" mein jaakar suspend karo.',
      'Review complete hone ke baad "Resolve Flag" par click karo.',
    ],
    tip: 'Platform ko RBI/bank issues se bachane ke liye ye monitoring bahut zaroori hai.',
  },
  'Immutable Admin Audit Logs': {
    what: 'Har important admin aur KYC action ka permanent security history record.',
    steps: [
      'Check karo kis admin ne, kab, kis merchant par kya action liya aur kyun.',
    ],
    tip: 'In records ko edit ya delete nahi kiya ja sakta.',
  },
  'System Health & Firestore Map': {
    what: 'Live backend + Cloud Firestore (upi-gateway-saas) connection status aur collection mapping.',
    steps: [
      'Check karo persistence mode (HYBRID), UTR index count aur outbox backlog.',
      'Collection mapping table mein dekho kaunsa SQL table kis Firestore collection se linked hai.',
    ],
    tip: 'Migration command button se aap kabhi bhi dry-run checksum verify kar sakte ho.',
  },
  'Grievance & Contact Inbox': {
    what: 'Public /contact form se aaye saare merchant queries, abuse reports aur bank/takedown requests.',
    steps: [
      'Har message padhkar 24 ghante ke andar reply/action lo.',
    ],
    tip: 'Compliance ke liye named Grievance Officer contact zaroori hota hai.',
  },
  'Design System & Style Guide': {
    what: 'SetuPay ke official colors, buttons, badges aur typography tokens ka reference page.',
    steps: [
      'Naye UI components banate waqt yahi tokens aur classes reuse karo.',
    ],
    tip: 'Light aur Dark dono modes automatic support hote hain.',
  },
};

export function findSectionGuide(title = '') {
  if (SECTION_GUIDES[title]) return SECTION_GUIDES[title];
  if (title.startsWith('Welcome,')) return SECTION_GUIDES['Merchant Overview'];
  return {
    what: 'Is section mein aap apna SetuPay account aur settings manage kar sakte ho.',
    steps: [
      'Pehle KYC Verification complete karo.',
      'UPI Account add karke ₹1 test UTR verify karo.',
      'API Keys copy karke apni website mein integrate karo (/docs dekho).',
    ],
    tip: 'Har payment direct merchant ke UPI account mein jata hai (0% fee).',
  };
}
