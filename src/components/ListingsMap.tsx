"use client";

import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export interface ListingItem {
  id: string;
  title: string;
  description: string | null;
  price: number | null;
  priceType: string;
  currency: string;
  category: string;
  condition: string | null;
  sellerType: string;
  city: string | null;
  country: string;
  latitude: number | null;
  longitude: number | null;
  imageUrl: string | null;
  url: string;
  postedAt: string;
  source: {
    name: string;
    slug: string;
    logoColor: string;
  };
}

function createColoredIcon(color: string) {
  return L.divIcon({
    className: "custom-map-pin",
    html: `<div style="background-color:${color};width:18px;height:18px;border-radius:50%;border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

function formatPrice(price: number | null, priceType: string) {
  if (priceType === "free" || price === null) {
    return priceType === "free" ? "Gratis" : "Bieden";
  }
  return `€ ${price.toLocaleString("nl-BE", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export default function ListingsMap({ listings }: { listings: ListingItem[] }) {
  const mappable = listings.filter(
    (l) => typeof l.latitude === "number" && typeof l.longitude === "number"
  );

  useEffect(() => {
    // Ensure Leaflet renders tiles properly when toggled into view
    window.dispatchEvent(new Event("resize"));
  }, []);

  return (
    <div className="h-[600px] w-full overflow-hidden rounded-2xl border border-zinc-200 shadow-sm">
      <MapContainer
        center={[51.45, 4.45]}
        zoom={7}
        scrollWheelZoom={true}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {mappable.map((item) => (
          <Marker
            key={item.id}
            position={[item.latitude!, item.longitude!]}
            icon={createColoredIcon(item.source.logoColor)}
          >
            <Popup>
              <div className="w-52 space-y-1.5">
                {item.imageUrl && (
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="h-24 w-full rounded-md object-cover"
                  />
                )}
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="rounded px-1.5 py-0.5 text-[10px] font-semibold text-white"
                    style={{ backgroundColor: item.source.logoColor }}
                  >
                    {item.source.name}
                  </span>
                  <span className="text-xs font-bold text-zinc-900">
                    {formatPrice(item.price, item.priceType)}
                  </span>
                </div>
                <p className="line-clamp-2 text-xs font-semibold text-zinc-900">
                  {item.title}
                </p>
                <p className="text-[11px] text-zinc-500">
                  {item.city ? `${item.city} (${item.country})` : item.country}
                </p>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-xs font-medium text-emerald-600 hover:underline"
                >
                  Bekijk zoekertje →
                </a>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
