import React from "react";

// Dukaan ka form (apply + profile dono mein)
export const emptyStore = (v = {}) => ({
  storeName: v.storeName || "",
  description: v.description || "",
  email: v.email || "",
  phone: v.phone || "",
  logo: v.logo || "",
  banner: v.banner || "",
  pickupAddress: { line1: "", line2: "", city: "", state: "", pincode: "", ...(v.pickupAddress || {}) },
  business: { legalName: "", gstin: "", pan: "", ...(v.business || {}) },
  bank: { holder: "", account: "", ifsc: "", upi: "", ...(v.bank || {}) },
  dispatchDays: v.dispatchDays ?? 2,
  returnPolicy: v.returnPolicy || "",
  tagline: v.tagline || "",
  warrantyPolicy: v.warrantyPolicy || "",
  supportHours: v.supportHours || "",
  showContact: !!v.showContact,
  social: { website: "", instagram: "", facebook: "", youtube: "", ...(v.social || {}) },
});

export const validateStore = (f) => {
  if (!f.storeName.trim()) return "Store name is required";
  if (!/^[0-9+\-\s]{10,15}$/.test(f.phone.trim())) return "Enter a valid phone number";
  if (!f.pickupAddress.city.trim()) return "Pickup city is required";
  if (!/^\d{6}$/.test(f.pickupAddress.pincode.trim())) return "Enter a 6-digit pickup pincode";
  if (f.business.gstin && !/^[0-9A-Z]{15}$/i.test(f.business.gstin.trim())) return "GSTIN should be 15 characters";
  if (f.business.pan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/i.test(f.business.pan.trim())) return "PAN looks wrong (like ABCDE1234F)";
  if (f.bank.ifsc && !/^[A-Z]{4}0[A-Z0-9]{6}$/i.test(f.bank.ifsc.trim())) return "IFSC looks wrong (like HDFC0001234)";
  return "";
};

const Field = ({ label, hint, req, className = "", children }) => (
  <label className={className}>
    <span className="pdLabel">{label}{req && <em> *</em>}</span>
    {children}
    {hint && <span className="pdHint block">{hint}</span>}
  </label>
);

export const Card = ({ title, sub, children }) => (
  <section className="pdCard">
    <div className="pdCard__head"><div className="pdCard__title">{title}</div>{sub && <div className="pdCard__sub">{sub}</div>}</div>
    {children}
  </section>
);

const StoreFields = ({ f, setF }) => {
  const set = (k, v) => setF({ ...f, [k]: v });
  const setIn = (g, k, v) => setF({ ...f, [g]: { ...f[g], [k]: v } });
  return (
    <div className="flex flex-col gap-5">
      <Card title="Store details" sub="Shown to customers on your store page and products.">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Store name" req className="sm:col-span-2"><input className="pdInput" maxLength={80} value={f.storeName} onChange={(e) => set("storeName", e.target.value)} placeholder="e.g. Sharma Handlooms" /></Field>
          <Field label="About the store" className="sm:col-span-2" hint={`${f.description.length}/2000`}><textarea className="pdInput !min-h-[90px]" maxLength={2000} value={f.description} onChange={(e) => set("description", e.target.value)} placeholder="What do you sell? What makes it special?" /></Field>
          <Field label="Phone" req><input className="pdInput" value={f.phone} onChange={(e) => set("phone", e.target.value)} placeholder="10-digit mobile" inputMode="tel" /></Field>
          <Field label="Support email" hint="Leave empty to use your login email"><input className="pdInput" type="email" value={f.email} onChange={(e) => set("email", e.target.value)} /></Field>
        </div>
      </Card>

      <Card title="Store page" sub="Extra details shown to customers on your public store page.">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Tagline" className="sm:col-span-2" hint="One short line under your store name"><input className="pdInput" maxLength={120} value={f.tagline} onChange={(e) => set("tagline", e.target.value)} placeholder="e.g. Handmade bags from Jaipur since 2015" /></Field>
          <Field label="Customer support hours"><input className="pdInput" maxLength={80} value={f.supportHours} onChange={(e) => set("supportHours", e.target.value)} placeholder="e.g. Mon–Sat, 10 AM – 7 PM" /></Field>
          <label className="flex items-start gap-2 sm:pt-6 cursor-pointer">
            <input type="checkbox" className="mt-1" checked={f.showContact} onChange={(e) => set("showContact", e.target.checked)} />
            <span><span className="pdLabel !mb-0">Show phone & email on store page</span><span className="pdHint block">Customers can contact you directly</span></span>
          </label>
          <Field label="Warranty / quality promise" className="sm:col-span-2"><textarea className="pdInput !min-h-[70px]" maxLength={1000} value={f.warrantyPolicy} onChange={(e) => set("warrantyPolicy", e.target.value)} placeholder="e.g. 6-month seller warranty on watches. Every item is quality-checked before dispatch." /></Field>
          <Field label="Website"><input className="pdInput" value={f.social.website} onChange={(e) => setIn("social", "website", e.target.value)} placeholder="https://" /></Field>
          <Field label="Instagram"><input className="pdInput" value={f.social.instagram} onChange={(e) => setIn("social", "instagram", e.target.value)} placeholder="https://instagram.com/yourstore" /></Field>
          <Field label="Facebook"><input className="pdInput" value={f.social.facebook} onChange={(e) => setIn("social", "facebook", e.target.value)} placeholder="https://facebook.com/yourstore" /></Field>
          <Field label="YouTube"><input className="pdInput" value={f.social.youtube} onChange={(e) => setIn("social", "youtube", e.target.value)} placeholder="https://youtube.com/@yourstore" /></Field>
        </div>
      </Card>

      <Card title="Pickup address" sub="Where the courier collects your orders.">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Address line 1" className="sm:col-span-2"><input className="pdInput" value={f.pickupAddress.line1} onChange={(e) => setIn("pickupAddress", "line1", e.target.value)} placeholder="Shop / building, street" /></Field>
          <Field label="Address line 2" className="sm:col-span-2"><input className="pdInput" value={f.pickupAddress.line2} onChange={(e) => setIn("pickupAddress", "line2", e.target.value)} placeholder="Area, landmark" /></Field>
          <Field label="City" req><input className="pdInput" value={f.pickupAddress.city} onChange={(e) => setIn("pickupAddress", "city", e.target.value)} /></Field>
          <Field label="State"><input className="pdInput" value={f.pickupAddress.state} onChange={(e) => setIn("pickupAddress", "state", e.target.value)} /></Field>
          <Field label="Pincode" req><input className="pdInput" maxLength={6} inputMode="numeric" value={f.pickupAddress.pincode} onChange={(e) => setIn("pickupAddress", "pincode", e.target.value.replace(/\D/g, ""))} /></Field>
          <Field label="Dispatch time" hint="Days to pack and hand over an order"><input className="pdInput" type="number" min="0" max="30" value={f.dispatchDays} onChange={(e) => set("dispatchDays", e.target.value)} /></Field>
        </div>
      </Card>

      <Card title="Business & tax" sub="Needed for invoices. Only you and the platform admin can see this.">
        <div className="grid sm:grid-cols-3 gap-4">
          <Field label="Legal / business name"><input className="pdInput" value={f.business.legalName} onChange={(e) => setIn("business", "legalName", e.target.value)} /></Field>
          <Field label="GSTIN"><input className="pdInput uppercase" maxLength={15} value={f.business.gstin} onChange={(e) => setIn("business", "gstin", e.target.value)} /></Field>
          <Field label="PAN"><input className="pdInput uppercase" maxLength={10} value={f.business.pan} onChange={(e) => setIn("business", "pan", e.target.value)} /></Field>
        </div>
      </Card>

      <Card title="Payout account" sub="Where your earnings are sent. Only you and the platform admin can see this.">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Account holder name"><input className="pdInput" value={f.bank.holder} onChange={(e) => setIn("bank", "holder", e.target.value)} /></Field>
          <Field label="Account number"><input className="pdInput" inputMode="numeric" value={f.bank.account} onChange={(e) => setIn("bank", "account", e.target.value.replace(/\D/g, ""))} /></Field>
          <Field label="IFSC"><input className="pdInput uppercase" maxLength={11} value={f.bank.ifsc} onChange={(e) => setIn("bank", "ifsc", e.target.value)} /></Field>
          <Field label="UPI ID" hint="Optional"><input className="pdInput" value={f.bank.upi} onChange={(e) => setIn("bank", "upi", e.target.value)} placeholder="name@bank" /></Field>
        </div>
      </Card>

      <Card title="Return policy" sub="Optional. Shown on your store page.">
        <textarea className="pdInput !min-h-[90px]" maxLength={2000} value={f.returnPolicy} onChange={(e) => set("returnPolicy", e.target.value)} placeholder="e.g. 7-day returns on unused items with tags." />
      </Card>
    </div>
  );
};

export default StoreFields;
