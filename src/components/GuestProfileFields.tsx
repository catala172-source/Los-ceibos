"use client";

const INTERESTS = ["Wine", "Archaeology", "Orlando Leisure", "Business"];

export function GuestProfileFields({ defaultOrigin = "bolivia" }: { defaultOrigin?: string }) {
  return (
    <>
      <label className="field">Full name<input name="guestName" required maxLength={80} /></label>
      <label className="field">Email<input name="guestEmail" type="email" required maxLength={120} /></label>
      <label className="field">Phone / WhatsApp<input name="guestPhone" maxLength={40} /></label>
      <label className="field">WhatsApp if different<input name="whatsapp" maxLength={40} /></label>
      <label className="field">Nationality<input name="nationality" maxLength={80} /></label>
      <label className="field">City<input name="city" maxLength={80} /></label>
      <label className="field">Traveling from
        <select name="guestOrigin" defaultValue={defaultOrigin}>
          <option value="bolivia">Bolivia</option>
          <option value="us">United States</option>
          <option value="international">International</option>
        </select>
      </label>
      <label className="field">Preferred language
        <select name="preferredLanguage" defaultValue="en">
          <option value="en">English</option>
          <option value="es">Español</option>
        </select>
      </label>
      <fieldset className="field md:col-span-2">
        Travel interests
        <div className="flex flex-wrap gap-3 pt-1 text-ink">
          {INTERESTS.map((interest) => (
            <label key={interest} className="flex items-center gap-2 text-sm whitespace-nowrap">
              <input type="checkbox" name="interests" value={interest} />
              {interest}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field">Dietary preferences<input name="dietary" maxLength={200} /></label>
      <label className="field">Room preferences<input name="roomPreferences" maxLength={200} /></label>
      <label className="flex items-center gap-2 text-sm md:col-span-2">
        <input type="checkbox" name="marketingOptIn" />
        Send me Los Ceibos notes about Orlando stays and Bolivia journeys
      </label>
    </>
  );
}

export function profilePayload(form: FormData) {
  return {
    guestName: form.get("guestName"),
    guestEmail: form.get("guestEmail"),
    guestPhone: form.get("guestPhone"),
    whatsapp: form.get("whatsapp"),
    nationality: form.get("nationality"),
    city: form.get("city"),
    guestOrigin: form.get("guestOrigin"),
    preferredLanguage: form.get("preferredLanguage"),
    interests: form.getAll("interests"),
    dietary: form.get("dietary"),
    roomPreferences: form.get("roomPreferences"),
    marketingOptIn: form.get("marketingOptIn") === "on",
  };
}
