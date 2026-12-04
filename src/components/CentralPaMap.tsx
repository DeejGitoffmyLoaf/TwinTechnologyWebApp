import React, { useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { MapPin, Navigation, Route as RouteIcon } from 'lucide-react';
import { CENTRAL_PA_HUBS } from '../data/seedData';
import type { JobOrder } from '../types/domain';
import { OrderStatusBadge } from './StatusBadge';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';
const DISPATCH_HQ = { lat: 40.2143, lng: -77.0086, label: 'Twin Technologies Mechanicsburg HQ' };

export interface MapPinItem {
  id: string;
  title: string;
  subtitle: string;
  lat: number;
  lng: number;
  badgeText?: string;
  order?: JobOrder;
  isUrgent?: boolean;
}

interface PinMarkerProps {
  item: MapPinItem;
  isSelected: boolean;
  onSelect: (item: MapPinItem) => void;
  onClose: () => void;
}

const PinWithInfoWindow: React.FC<PinMarkerProps> = ({
  item,
  isSelected,
  onSelect,
  onClose,
}) => {
  const [markerRef, marker] = useAdvancedMarkerRef();

  const bg = item.isUrgent ? '#F43F5E' : isSelected ? '#00A3FF' : '#0070F3';
  const border = item.isUrgent ? '#FB7185' : '#7DD3FC';

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: item.lat, lng: item.lng }}
        title={item.title}
        onClick={() => onSelect(item)}
      >
        <Pin background={bg} borderColor={border} glyphColor="#FFFFFF" scale={isSelected ? 1.25 : 1.05} />
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow anchor={marker} onCloseClick={onClose} maxWidth={260}>
          <div className="text-[#0F172A] p-1 space-y-1.5">
            <div className="font-semibold text-sm leading-tight">{item.title}</div>
            <div className="text-xs text-slate-600">{item.subtitle}</div>
            {item.badgeText && (
              <div className="text-[11px] font-mono font-medium text-[#0070F3]">
                {item.badgeText}
              </div>
            )}
            {item.order && (
              <div className="pt-1 border-t border-slate-200 flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-slate-700">
                  {item.order.referenceCode}
                </span>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                    `${item.order.address}, ${item.order.city}, PA`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] font-medium text-[#0070F3] hover:underline"
                >
                  Directions
                </a>
              </div>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
};

interface RouteOverlayProps {
  destination: { lat: number; lng: number } | null;
  onRouteComputed: (summary: { miles: string; minutes: number } | null) => void;
}

const DispatchRouteOverlay: React.FC<RouteOverlayProps> = ({
  destination,
  onRouteComputed,
}) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<any[]>([]);

  useEffect(() => {
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    if (!routesLib || !map || !destination) {
      onRouteComputed(null);
      return;
    }

    let cancelled = false;
    const request = {
      origin: { lat: DISPATCH_HQ.lat, lng: DISPATCH_HQ.lng },
      destination: { lat: destination.lat, lng: destination.lng },
      travelMode: 'DRIVING',
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
    };

    const RouteClass = (routesLib as any).Route;
    if (!RouteClass?.computeRoutes) return;

    RouteClass.computeRoutes(request)
      .then(({ routes }: { routes: any[] }) => {
        if (cancelled || !routes || routes.length === 0) return;
        const primaryRoute = routes[0];
        const newPolylines = primaryRoute.createPolylines?.() ?? [];
        newPolylines.forEach((polyline: any) => {
          polyline.setOptions({
            strokeColor: '#00A3FF',
            strokeWeight: 5,
            strokeOpacity: 0.9,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, 48);
        }

        const miles = ((primaryRoute.distanceMeters ?? 0) / 1609.344).toFixed(1);
        const minutes = Math.max(1, Math.round((primaryRoute.durationMillis ?? 0) / 60000));
        onRouteComputed({ miles, minutes });
      })
      .catch(() => {
        if (!cancelled) onRouteComputed(null);
      });

    return () => {
      cancelled = true;
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, [routesLib, map, destination, onRouteComputed]);

  return null;
};

interface CentralPaMapProps {
  mode: 'hubs' | 'orders';
  orders?: JobOrder[];
  heightClass?: string;
  onSelectOrder?: (order: JobOrder) => void;
}

export const CentralPaMap: React.FC<CentralPaMapProps> = ({
  mode,
  orders = [],
  heightClass = 'h-[420px]',
  onSelectOrder,
}) => {
  const [selectedPin, setSelectedPin] = useState<MapPinItem | null>(null);
  const [showRoute, setShowRoute] = useState(false);
  const [routeStats, setRouteStats] = useState<{ miles: string; minutes: number } | null>(null);

  const pins: MapPinItem[] =
    mode === 'hubs'
      ? CENTRAL_PA_HUBS.map((h) => ({
          id: `hub-${h.name}`,
          title: `${h.name}, PA`,
          subtitle: `${h.county} County Service Corridor`,
          lat: h.lat,
          lng: h.lng,
          badgeText: `Avg On-Site Dispatch: ${h.responseTime}`,
        }))
      : orders
          .filter((o) => typeof o.lat === 'number' && typeof o.lng === 'number' && o.status !== 'DECLINED')
          .map((o) => ({
            id: o.id,
            title: o.companyName || o.contactName,
            subtitle: `${o.address}, ${o.city}, PA`,
            lat: o.lat as number,
            lng: o.lng as number,
            badgeText: `${o.services.join(' · ')}`,
            order: o,
            isUrgent: o.priority === 'EMERGENCY' || o.priority === 'URGENT',
          }));

  if (!MAPS_API_KEY) {
    return (
      <div
        className={`w-full ${heightClass} rounded-xl border border-white/[0.08] bg-[#0F131A] p-6 flex flex-col justify-between`}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#0070F3]/15 border border-[#0070F3]/30 flex items-center justify-center text-[#00A3FF]">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-display text-sm font-semibold text-white">
              Central PA Dispatch Footprint
            </h4>
            <p className="text-xs text-[#94A3B8]">
              Interactive Google Map initializes once VITE_GOOGLE_MAPS_API_KEY is available.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 my-4">
          {pins.slice(0, 8).map((p) => (
            <div
              key={p.id}
              className="rounded-lg bg-[#07090D] border border-white/[0.06] p-3 text-xs"
            >
              <div className="font-medium text-white truncate">{p.title}</div>
              <div className="text-[#94A3B8] truncate mt-0.5">{p.subtitle}</div>
              {p.order && <OrderStatusBadge status={p.order.status} className="mt-2" />}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className={`relative w-full ${heightClass} rounded-xl overflow-hidden border border-white/[0.1] bg-[#07090D]`}>
        <APIProvider apiKey={MAPS_API_KEY} libraries={['marker', 'routes', 'places']}>
          <GoogleMap
            mapId="DEMO_MAP_ID"
            defaultCenter={{ lat: 40.23, lng: -76.85 }}
            defaultZoom={mode === 'hubs' ? 9 : 10}
            gestureHandling="greedy"
            colorScheme="DARK"
            streetViewControl={false}
            mapTypeControl={false}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            className="w-full h-full"
          >
            {pins.map((item) => (
              <PinWithInfoWindow
                key={item.id}
                item={item}
                isSelected={selectedPin?.id === item.id}
                onSelect={(pin) => {
                  setSelectedPin(pin);
                  if (pin.order && onSelectOrder) {
                    onSelectOrder(pin.order);
                  }
                }}
                onClose={() => {
                  setSelectedPin(null);
                  setShowRoute(false);
                  setRouteStats(null);
                }}
              />
            ))}

            {showRoute && selectedPin && (
              <DispatchRouteOverlay
                destination={{ lat: selectedPin.lat, lng: selectedPin.lng }}
                onRouteComputed={setRouteStats}
              />
            )}
          </GoogleMap>
        </APIProvider>

        {/* Map Overlay Controls */}
        <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#07090D]/90 backdrop-blur-md border border-white/[0.1] text-xs text-[#CBD5E1]">
            <Navigation className="w-3.5 h-3.5 text-[#00A3FF]" />
            <span>
              {selectedPin
                ? `${selectedPin.title} (${selectedPin.badgeText || ''})`
                : mode === 'hubs'
                ? 'Select any Central PA hub pin to calculate dispatch travel time'
                : `${pins.length} active job sites mapped across Central PA`}
            </span>
          </div>

          {selectedPin && (
            <div className="pointer-events-auto flex items-center gap-2">
              {routeStats && (
                <span className="px-2.5 py-1.5 rounded-lg bg-[#0070F3]/90 text-white text-xs font-mono">
                  {routeStats.miles} mi · ~{routeStats.minutes} min from HQ
                </span>
              )}
              <button
                type="button"
                onClick={() => setShowRoute((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F131A]/95 border border-[#00A3FF]/40 text-xs font-medium text-[#7DD3FC] hover:bg-[#161C26] transition-colors"
              >
                <RouteIcon className="w-3.5 h-3.5" />
                {showRoute ? 'Hide Dispatch Route' : 'Compute Route from HQ'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Quick Hub/Site Selector Strip */}
      <div className="flex flex-wrap gap-2">
        {pins.slice(0, 8).map((p) => {
          const active = selectedPin?.id === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedPin(p)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'border-[#00A3FF]/60 bg-[#0070F3]/15 text-white'
                  : 'border-white/[0.08] bg-[#0F131A] text-[#94A3B8] hover:text-white hover:bg-[#161C26]'
              }`}
            >
              {p.title}
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface AddressAutocompleteInnerProps {
  value: string;
  onChange: (val: string) => void;
  onPlaceResolved?: (details: { address: string; city: string; county: string; lat?: number; lng?: number }) => void;
  placeholder?: string;
}

const AddressAutocompleteInner: React.FC<AddressAutocompleteInnerProps> = ({
  value,
  onChange,
  onPlaceResolved,
  placeholder,
}) => {
  const placesLib = useMapsLibrary('places');
  const sessionTokenRef = useRef<any>(null);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!placesLib || !value.trim() || value.trim().length < 4) {
      setSuggestions([]);
      return;
    }

    const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib as any;
    if (!AutocompleteSessionToken || !AutocompleteSuggestion?.fetchAutocompleteSuggestions) return;

    if (!sessionTokenRef.current) {
      sessionTokenRef.current = new AutocompleteSessionToken();
    }

    let cancelled = false;
    const timer = setTimeout(() => {
      AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: value,
        sessionToken: sessionTokenRef.current,
        includedRegionCodes: ['us'],
      })
        .then((res: any) => {
          if (!cancelled) {
            setSuggestions(res?.suggestions ?? []);
            setOpen((res?.suggestions ?? []).length > 0);
          }
        })
        .catch(() => {
          if (!cancelled) setSuggestions([]);
        });
    }, 240);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [placesLib, value]);

  const handleSelectSuggestion = async (suggestion: any) => {
    const pred = suggestion.placePrediction;
    if (!pred) return;
    try {
      const place = pred.toPlace();
      await place.fetchFields({
        fields: ['formattedAddress', 'addressComponents', 'location'],
      });
      const formatted = place.formattedAddress || pred.text.text;
      let street = formatted.split(',')[0] || formatted;
      let city = '';
      let county = '';

      for (const comp of place.addressComponents || []) {
        if (comp.types.includes('locality')) city = comp.longText || '';
        if (comp.types.includes('administrative_area_level_2')) {
          county = (comp.longText || '').replace(/\s+County$/i, '');
        }
      }

      onChange(street);
      onPlaceResolved?.({
        address: street,
        city,
        county,
        lat: place.location?.lat(),
        lng: place.location?.lng(),
      });
    } catch {
      onChange(pred.text.text);
    } finally {
      sessionTokenRef.current = null;
      setSuggestions([]);
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => suggestions.length > 0 && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 180)}
        placeholder={placeholder}
        className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#00A3FF]"
      />
      {open && suggestions.length > 0 && (
        <ul className="absolute z-30 mt-1 w-full rounded-lg bg-[#0F131A] border border-white/[0.12] shadow-2xl overflow-hidden">
          {suggestions.slice(0, 5).map((s, idx) => (
            <li key={idx}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  void handleSelectSuggestion(s);
                }}
                className="w-full text-left px-3.5 py-2.5 text-xs text-[#CBD5E1] hover:bg-[#161C26] hover:text-white border-b border-white/[0.05] last:border-b-0 transition-colors"
              >
                {s.placePrediction?.text.text}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export const AddressAutocompleteInput: React.FC<AddressAutocompleteInnerProps> = (props) => {
  if (!MAPS_API_KEY) {
    return (
      <input
        type="text"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        placeholder={props.placeholder}
        className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#00A3FF]"
      />
    );
  }

  return (
    <APIProvider apiKey={MAPS_API_KEY} libraries={['places']}>
      <AddressAutocompleteInner {...props} />
    </APIProvider>
  );
};
