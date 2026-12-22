"use client";

import { useParams } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/client";
import type { Property } from "@/lib/types";

export default function EditPropertyPage() {
  const { id } = useParams<{ id: string }>();
  const [property, setProperty] = useState<Property | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    api<{ property: Property }>(`/api/host/properties/${id}`)
      .then((data) => setProperty(data.property))
      .catch((err: Error) => setMessage(err.message));
  }, [id]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!property) return;
    const form = new FormData(event.currentTarget);
    const photos = String(form.get("photos") || "")
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean);
    const amenities = String(form.get("amenities") || "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    const house_rules = String(form.get("house_rules") || "")
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean);
    const data = await api<{ property: Property }>(`/api/host/properties/${id}`, {
      method: "PATCH",
      body: JSON.stringify({
        name: form.get("name"),
        property_type: form.get("property_type"),
        tagline: form.get("tagline"),
        description: form.get("description"),
        address: form.get("address"),
        city: form.get("city"),
        region: form.get("region"),
        photos,
        amenities,
        house_rules,
      }),
    });
    setProperty(data.property);
    setMessage("Property saved.");
  }

  if (!property) return <main className="shell py-16">{message || "Loading property…"}</main>;

  return (
    <main className="shell py-10 max-w-3xl">
      <h1 className="serif text-4xl">Edit {property.name}</h1>
      <form onSubmit={onSubmit} className="card mt-6 p-6 grid gap-3">
        <label className="field">Name<input name="name" defaultValue={property.name} /></label>
        <label className="field">Type<input name="property_type" defaultValue={property.property_type} /></label>
        <label className="field">Tagline<input name="tagline" defaultValue={property.tagline} /></label>
        <label className="field">Description<textarea name="description" rows={5} defaultValue={property.description} /></label>
        <label className="field">Address<input name="address" defaultValue={property.address} /></label>
        <label className="field">City<input name="city" defaultValue={property.city} /></label>
        <label className="field">Region<input name="region" defaultValue={property.region} /></label>
        <label className="field">Photo paths, one per line<textarea name="photos" rows={4} defaultValue={property.photos.join("\n")} /></label>
        <label className="field">Amenities, comma separated<input name="amenities" defaultValue={property.amenities.join(", ")} /></label>
        <label className="field">House rules, one per line<textarea name="house_rules" rows={4} defaultValue={property.house_rules.join("\n")} /></label>
        <button className="btn btn-primary" type="submit">Save property</button>
        {message ? <p className="text-sm muted">{message}</p> : null}
      </form>
    </main>
  );
}
