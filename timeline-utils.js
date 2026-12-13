(function (exports) {

    // structured Logger utility
    class Logger {
        static formatMessage(level, message) {
            const timestamp = new Date().toLocaleTimeString();
            return `[${timestamp}] [${level}] ${message}`;
        }

        static info(message, data) {
            const msg = this.formatMessage('INFO', message);
            if (data) {
                console.log(msg, data);
            } else {
                console.log(msg);
            }
        }

        static warn(message, data) {
            const msg = this.formatMessage('WARN', message);
            if (data) {
                console.warn(msg, data);
            } else {
                console.warn(msg);
            }
        }

        static error(message, error) {
            const msg = this.formatMessage('ERROR', message);
            if (error) {
                console.error(msg, error);
            } else {
                console.error(msg);
            }
        }

        static time(label) {
            console.time(label);
        }

        static timeEnd(label) {
            console.timeEnd(label);
        }
    }

    // ===== OFFLINE COUNTRY LOOKUP (GEOJSON + POINT-IN-POLYGON) =====

    // Simple ray‑casting point-in-polygon implementation
    // NOTE: GeoJSON coordinates are [lng, lat]. This function expects:
    //  - lat, lng as numbers
    //  - polygon as an array of [lng, lat] coordinate pairs
    function pointInPolygon(lat, lng, polygon) {
        let inside = false;
        for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
            const xi = polygon[i][0]; // lng
            const yi = polygon[i][1]; // lat
            const xj = polygon[j][0]; // lng
            const yj = polygon[j][1]; // lat

            const intersect =
                ((yi > lat) !== (yj > lat)) &&
                (lng < (xj - xi) * (lat - yi) / ((yj - yi) || 1e-12) + xi);
            if (intersect) inside = !inside;
        }
        return inside;
    }

    // Compute bounding box [minLng, minLat, maxLng, maxLat] for GeoJSON geometry
    function bboxFromGeometry(geom) {
        if (!geom || !geom.coordinates) return null;
        let minLng = Infinity, minLat = Infinity, maxLng = -Infinity, maxLat = -Infinity;
        function expand(coords) {
            if (Array.isArray(coords[0]) && typeof coords[0][0] === 'number') {
                coords.forEach(expand);
            } else if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
                const lng = coords[0], lat = coords[1];
                if (lng < minLng) minLng = lng;
                if (lat < minLat) minLat = lat;
                if (lng > maxLng) maxLng = lng;
                if (lat > maxLat) maxLat = lat;
            }
        }
        expand(geom.coordinates);
        if (minLng === Infinity) return null;
        return { minX: minLng, minY: minLat, maxX: maxLng, maxY: maxLat };
    }

    const rbushGlobal = typeof rbush !== 'undefined' ? rbush : (typeof self !== 'undefined' && self.rbush) ? self.rbush : null;

    class CountryLookup {
        constructor(geojson) {
            this.features = Array.isArray(geojson?.features) ? geojson.features : [];
            this.index = null;
            if (rbushGlobal && this.features.length > 0) {
                const items = [];
                for (const f of this.features) {
                    const bbox = bboxFromGeometry(f.geometry);
                    if (bbox) {
                        items.push({ minX: bbox.minX, minY: bbox.minY, maxX: bbox.maxX, maxY: bbox.maxY, feature: f });
                    }
                }
                this.index = rbushGlobal();
                this.index.load(items);
            }
        }

        getCountry(lat, lng) {
            if (this.index) {
                const candidates = this.index.search({ minX: lng, minY: lat, maxX: lng, maxY: lat });
                for (const item of candidates) {
                    const f = item.feature;
                    const props = f.properties || {};
                    const name = props.ADMIN || props.name || props.NAME || null;
                    const geom = f.geometry;
                    if (!geom || !geom.type || !geom.coordinates) continue;
                    if (geom.type === 'Polygon') {
                        if (geom.coordinates.some(ring => pointInPolygon(lat, lng, ring))) return name;
                    } else if (geom.type === 'MultiPolygon') {
                        if (geom.coordinates.some(poly => poly.some(ring => pointInPolygon(lat, lng, ring)))) return name;
                    }
                }
                return null;
            }
            for (const f of this.features) {
                const props = f.properties || {};
                const name = props.ADMIN || props.name || props.NAME || null;
                const geom = f.geometry;
                if (!geom || !geom.type || !geom.coordinates) continue;
                if (geom.type === 'Polygon') {
                    if (geom.coordinates.some(ring => pointInPolygon(lat, lng, ring))) return name;
                } else if (geom.type === 'MultiPolygon') {
                    if (geom.coordinates.some(poly => poly.some(ring => pointInPolygon(lat, lng, ring)))) return name;
                }
            }
            return null;
        }
    }

    let countryLookupInstance = null;

    /**
     * Configure the offline country lookup with a GeoJSON of country borders.
     * Call this from the browser (e.g. after fetching data/countries.geojson).
     */
    function setCountryGeoJSON(geojson) {
        try {
            countryLookupInstance = new CountryLookup(geojson);
            Logger.info('Country boundaries loaded for offline geocoding', {
                featureCount: countryLookupInstance.features.length
            });
        } catch (e) {
            Logger.warn('Failed to initialize CountryLookup', e);
            countryLookupInstance = null;
        }
    }

    function getCountryFromLatLng(lat, lng) {
        if (!countryLookupInstance) return null;
        return countryLookupInstance.getCountry(lat, lng);
    }

    /**
     * Parse lat/lng from string. Supports:
     * - Android/Web: "12.9716°, 77.5946°" or "12.9716, 77.5946"
     * - iOS: "geo:12.952684,77.693002"
     */
    function parseLatLngString(latLngStr) {
        if (!latLngStr || typeof latLngStr !== 'string') return null;
        const normalized = latLngStr.replace(/^geo:/i, '').replace(/°/g, '').trim();
        const parts = normalized.split(',');
        if (parts.length !== 2) return null;
        const lat = parseFloat(parts[0].trim());
        const lng = parseFloat(parts[1].trim());
        if (isNaN(lat) || isNaN(lng)) return null;
        return { lat, lng };
    }

    /**
     * Normalize classic Google Takeout Semantic Location History (`timelineObjects`) into semanticSegments shape.
     */
    function normalizeTakeoutTimelineObjects(timelineObjects) {
        const out = [];
        for (let i = 0; i < timelineObjects.length; i++) {
            const obj = timelineObjects[i];
            if (!obj || typeof obj !== 'object') continue;
            if (obj.placeVisit) {
                const pv = obj.placeVisit;
                const loc = pv.location || {};
                const lat = loc.latitudeE7 != null ? loc.latitudeE7 / 1e7 : null;
                const lng = loc.longitudeE7 != null ? loc.longitudeE7 / 1e7 : null;
                const dur = pv.duration || {};
                out.push({
                    startTime: dur.startTimestamp || dur.startTimestampMs || null,
                    endTime: dur.endTimestamp || dur.endTimestampMs || null,
                    visit: {
                        probability: pv.visitConfidence != null ? pv.visitConfidence / 100 : null,
                        topCandidate: {
                            placeId: loc.placeId || null,
                            semanticType: loc.semanticType || null,
                            placeLocation: {
                                latLng: (lat != null && lng != null) ? `${lat}°, ${lng}°` : null,
                                name: loc.name || null,
                                address: loc.address || null
                            }
                        }
                    }
                });
            } else if (obj.activitySegment) {
                const as = obj.activitySegment;
                const dur = as.duration || {};
                const sLoc = as.startLocation || {};
                const eLoc = as.endLocation || {};
                const sLat = sLoc.latitudeE7 != null ? sLoc.latitudeE7 / 1e7 : null;
                const sLng = sLoc.longitudeE7 != null ? sLoc.longitudeE7 / 1e7 : null;
                const eLat = eLoc.latitudeE7 != null ? eLoc.latitudeE7 / 1e7 : null;
                const eLng = eLoc.longitudeE7 != null ? eLoc.longitudeE7 / 1e7 : null;
                const seg = {
                    startTime: dur.startTimestamp || dur.startTimestampMs || null,
                    endTime: dur.endTimestamp || dur.endTimestampMs || null,
                    activity: {
                        start: (sLat != null && sLng != null) ? { latLng: `${sLat}°, ${sLng}°` } : null,
                        end: (eLat != null && eLng != null) ? { latLng: `${eLat}°, ${eLng}°` } : null,
                        distanceMeters: as.distance != null ? Number(as.distance) : 0,
                        topCandidate: {
                            type: as.activityType || (as.activities && as.activities[0] && as.activities[0].activityType) || 'UNKNOWN'
                        }
                    }
                };
                const rawPath = (as.simplifiedRawPath && Array.isArray(as.simplifiedRawPath.points))
                    ? as.simplifiedRawPath.points
                    : (as.waypointPath && Array.isArray(as.waypointPath.waypoints))
                        ? as.waypointPath.waypoints
                        : null;
                if (rawPath && rawPath.length > 0) {
                    const startMs = seg.startTime ? new Date(seg.startTime).getTime() : 0;
                    seg.timelinePath = rawPath
                        .map((pt, idx) => {
                            const pLat = pt.latE7 != null ? pt.latE7 / 1e7 : (pt.latitudeE7 != null ? pt.latitudeE7 / 1e7 : null);
                            const pLng = pt.lngE7 != null ? pt.lngE7 / 1e7 : (pt.longitudeE7 != null ? pt.longitudeE7 / 1e7 : null);
                            if (pLat == null || pLng == null) return null;
                            const ptTimeMs = pt.timestamp ? new Date(pt.timestamp).getTime() : (startMs + idx * 60000);
                            return {
                                point: `${pLat}°, ${pLng}°`,
                                durationMinutesOffsetFromStartTime: String(Math.max(0, Math.round((ptTimeMs - startMs) / 60000)))
                            };
                        })
                        .filter(Boolean);
                }
                out.push(seg);
            }
        }
        return out;
    }

    /**
     * Get segments array from Android/Web ({ semanticSegments }), iOS (root array), or classic Takeout ({ timelineObjects }).
     */
    function getSegmentsFromData(data) {
        if (!data) return [];
        if (Array.isArray(data)) return data;
        if (Array.isArray(data.semanticSegments)) return data.semanticSegments;
        if (Array.isArray(data.timelineObjects)) return normalizeTakeoutTimelineObjects(data.timelineObjects);
        return [];
    }

    /**
     * Normalize activity type for stats/eco: iOS uses "in bus", "walking" etc.; Android uses "IN_BUS", "WALKING".
     */
    function normalizeActivityType(type) {
        if (!type || typeof type !== 'string') return 'UNKNOWN';
        const upper = type.toUpperCase().replace(/\s+/g, '_');
        return upper || 'UNKNOWN';
    }

    /**
     * Get lat/lng string from placeLocation: Android has placeLocation.latLng, iOS has placeLocation as "geo:lat,lng".
     */
    function getPlaceLatLngStr(placeLocation) {
        if (!placeLocation) return null;
        if (typeof placeLocation === 'string') return placeLocation;
        return placeLocation.latLng || null;
    }

    /**
     * Check if a visit segment passes the probability threshold.
     * visit.probability can be number or string (e.g. "0.936220"); missing = included.
     */
    function visitPassesProbabilityThreshold(visit, threshold) {
        if (threshold == null || threshold <= 0) return true;
        const p = visit && visit.probability;
        if (p == null) return true;
        const num = typeof p === 'string' ? parseFloat(p) : Number(p);
        return isNaN(num) || num >= threshold;
    }

    // Process Google Timeline JSON (Android/Web semanticSegments or iOS root array)
    // options: { probabilityThreshold: number } — min visit probability (0–1) to include; default 0 = include all
    function processTimelineData(data, options) {
        const rawSegments = getSegmentsFromData(data);
        const probabilityThreshold = options && options.probabilityThreshold != null
            ? Number(options.probabilityThreshold) : 0;
        const allSegments = probabilityThreshold > 0
            ? rawSegments.filter(seg => {
                if (!seg.visit) return true;
                return visitPassesProbabilityThreshold(seg.visit, probabilityThreshold);
            })
            : rawSegments;
        const allLocations = [];
        const years = new Set();

        // 1. Extract Locations and Years
        allSegments.forEach(segment => {
            // Collect Years
            if (segment.startTime) {
                const year = new Date(segment.startTime).getFullYear();
                years.add(year);
            }

            // Collect Locations for Map: visits (Android + iOS)
            if (segment.visit) {
                const visit = segment.visit;
                const topCandidate = visit.topCandidate;
                const placeLocation = topCandidate && topCandidate.placeLocation;
                const latLngStr = getPlaceLatLngStr(placeLocation);
                const parsed = parseLatLngString(latLngStr);

                if (parsed) {
                    const { lat, lng } = parsed;

                    // Offline country lookup (if GeoJSON configured)
                    const country = getCountryFromLatLng(lat, lng);
                    if (country) {
                        segment.country = country;
                    }

                    const placeId = topCandidate && (topCandidate.placeId || topCandidate.placeID);
                    const name = (placeLocation && typeof placeLocation === 'object' && placeLocation.name) || null;

                    allLocations.push({
                        lat,
                        lng,
                        startTime: segment.startTime,
                        endTime: segment.endTime,
                        name,
                        probability: visit.probability,
                        placeId: placeId || null,
                        country: country || null
                    });
                }
            }

            // iOS: timelinePath points (raw location trail) – sampled to cap work and country lookups
            const MAX_PATH_POINTS_PER_SEGMENT = 200;
            const MIN_MINUTES_BETWEEN_SAMPLED_POINTS = 5;
            if (segment.timelinePath && Array.isArray(segment.timelinePath)) {
                const segmentStart = segment.startTime ? new Date(segment.startTime).getTime() : 0;
                let pointsToProcess = segment.timelinePath;
                if (segment.timelinePath.length > MAX_PATH_POINTS_PER_SEGMENT) {
                    // Time-based sampling: prefer one point per MIN_MINUTES_BETWEEN_SAMPLED_POINTS, then cap at MAX_PATH_POINTS_PER_SEGMENT
                    const withOffset = segment.timelinePath
                        .map((p, i) => ({ point: p, offsetMin: parseInt(p.durationMinutesOffsetFromStartTime, 10) || 0, index: i }))
                        .filter(p => !isNaN(p.offsetMin))
                        .sort((a, b) => a.offsetMin - b.offsetMin);
                    const sampled = [];
                    let lastKeptOffset = -MIN_MINUTES_BETWEEN_SAMPLED_POINTS - 1;
                    for (const { point, offsetMin } of withOffset) {
                        if (offsetMin >= lastKeptOffset + MIN_MINUTES_BETWEEN_SAMPLED_POINTS && sampled.length < MAX_PATH_POINTS_PER_SEGMENT) {
                            sampled.push(point);
                            lastKeptOffset = offsetMin;
                        }
                    }
                    // If still over cap (e.g. many points in same 5-min bucket), take every nth
                    if (sampled.length > MAX_PATH_POINTS_PER_SEGMENT) {
                        const step = Math.ceil(sampled.length / MAX_PATH_POINTS_PER_SEGMENT);
                        pointsToProcess = sampled.filter((_, i) => i % step === 0).slice(0, MAX_PATH_POINTS_PER_SEGMENT);
                    } else {
                        pointsToProcess = sampled;
                    }
                }
                pointsToProcess.forEach(point => {
                    const pointStr = point.point || point;
                    const parsed = parseLatLngString(typeof pointStr === 'string' ? pointStr : null);
                    if (parsed) {
                        const offsetMin = parseInt(point.durationMinutesOffsetFromStartTime, 10) || 0;
                        const pointTime = new Date(segmentStart + offsetMin * 60 * 1000).toISOString();
                        allLocations.push({
                            lat: parsed.lat,
                            lng: parsed.lng,
                            startTime: pointTime,
                            endTime: pointTime,
                            name: null,
                            probability: null,
                            placeId: null,
                            country: getCountryFromLatLng(parsed.lat, parsed.lng) || null
                        });
                    }
                });
            }
        });

        return {
            allSegments,
            allLocations,
            years: Array.from(years)
        };
    }

    // Calculate comprehensive statistics from segments
    function calculateStats(segments) {
        const stats = {
            totalDistanceMeters: 0,
            totalVisits: 0,
            countries: new Set(),
            transport: {}, // { type: { count, distanceMeters, durationMs } }
            visits: {},    // { placeId: { name, count, location, country } }
            visitTypes: {} // { type: count } e.g. "Restaurant": 10
        };

        segments.forEach(segment => {
            // Activity Stats (iOS may send distanceMeters as string)
            if (segment.activity) {
                const activity = segment.activity;
                const distanceMeters = Number(activity.distanceMeters) || 0;
                if (distanceMeters) {
                    stats.totalDistanceMeters += distanceMeters;
                }

                if (activity.topCandidate && activity.topCandidate.type) {
                    const rawType = activity.topCandidate.type;
                    const type = normalizeActivityType(rawType);
                    if (!stats.transport[type]) {
                        stats.transport[type] = { count: 0, distanceMeters: 0, durationMs: 0 };
                    }
                    stats.transport[type].count++;
                    if (distanceMeters) stats.transport[type].distanceMeters += distanceMeters;

                    const duration = new Date(segment.endTime) - new Date(segment.startTime);
                    stats.transport[type].durationMs += duration;
                }
            }

            // Visit Stats (Android: placeLocation object with latLng/name; iOS: placeLocation string "geo:lat,lng", placeID)
            if (segment.visit) {
                stats.totalVisits++;
                const visit = segment.visit;

                if (visit.topCandidate) {
                    const placeLocation = visit.topCandidate.placeLocation || {};
                    const placeId = visit.topCandidate.placeId || visit.topCandidate.placeID;
                    const latLngStr = getPlaceLatLngStr(placeLocation);
                    const name = (typeof placeLocation === 'object' && placeLocation.name) ? placeLocation.name : "Unknown Place";
                    let country = segment.country || null;

                    if (!country && latLngStr) {
                        const parsed = parseLatLngString(latLngStr);
                        if (parsed) {
                            country = getCountryFromLatLng(parsed.lat, parsed.lng);
                        }
                    }

                    if (country) {
                        stats.countries.add(country);
                    }

                    if (!stats.visits[placeId]) {
                        stats.visits[placeId] = {
                            name: name,
                            count: 0,
                            latLng: latLngStr,
                            country: country || null
                        };
                    }
                    stats.visits[placeId].count++;
                }
            }
        });

        return stats;
    }

    function calculateAdvancedStats(segments) {
        const stats = {
            eco: { totalCo2: 0, breakdown: {}, distanceByType: {} },
            time: { moving: 0, stationary: 0, total: 0 },
            records: { longestDrive: 0, longestWalk: 0, maxVelocity: 0 }
        };

        // CO2 Emission Factors (approx g/km)
        const emissionFactors = {
            'IN_PASSENGER_VEHICLE': 150,
            'IN_VEHICLE': 150,
            'IN_TAXI': 150,
            'FLYING': 115,
            'IN_BUS': 80,
            'IN_TRAIN': 40,
            'IN_SUBWAY': 40,
            'WALKING': 0,
            'RUNNING': 0,
            'CYCLING': 0,
            'MOTORCYCLING': 100
        };

        segments.forEach(segment => {
            const duration = new Date(segment.endTime) - new Date(segment.startTime);
            stats.time.total += duration;

            if (segment.activity) {
                stats.time.moving += duration;

                const rawType = segment.activity.topCandidate?.type || 'UNKNOWN';
                const type = normalizeActivityType(rawType);
                const distanceMeters = Number(segment.activity.distanceMeters) || 0;
                const distanceKm = distanceMeters / 1000;
                stats.eco.distanceByType[type] = (stats.eco.distanceByType[type] || 0) + distanceKm;

                const factor = emissionFactors[type] || 0;
                const co2 = distanceKm * factor;
                stats.eco.totalCo2 += co2;
                stats.eco.breakdown[type] = (stats.eco.breakdown[type] || 0) + co2;

                if (distanceMeters) {
                    if ((type === 'IN_PASSENGER_VEHICLE' || type === 'IN_VEHICLE') && distanceMeters > stats.records.longestDrive) {
                        stats.records.longestDrive = distanceMeters;
                    }
                    if ((type === 'WALKING' || type === 'RUNNING') && distanceMeters > stats.records.longestWalk) {
                        stats.records.longestWalk = distanceMeters;
                    }
                }
            }
            else if (segment.visit) {
                stats.time.stationary += duration;
            }
        });

        return stats;
    }

    // ===== TRIP & ROUTE EXTRACTION (HANDLES 50MB+ ANDROID, iOS & TAKEOUT JSONS) =====

    function haversineKm(lat1, lng1, lat2, lng2) {
        const R = 6371;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLng = (lng2 - lng1) * Math.PI / 180;
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
            + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180)
            * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    function getActivityEndpointCoord(endpoint) {
        if (!endpoint) return null;
        if (typeof endpoint === 'string') return parseLatLngString(endpoint);
        if (typeof endpoint.latLng === 'string') return parseLatLngString(endpoint.latLng);
        if (typeof endpoint.lat === 'number' && typeof endpoint.lng === 'number') {
            return { lat: endpoint.lat, lng: endpoint.lng };
        }
        return null;
    }

    function perpendicularDistSq(pt, lineStart, lineEnd) {
        const x = pt[1], y = pt[0];
        const x1 = lineStart[1], y1 = lineStart[0];
        const x2 = lineEnd[1], y2 = lineEnd[0];
        const dx = x2 - x1;
        const dy = y2 - y1;
        if (dx === 0 && dy === 0) {
            return (x - x1) * (x - x1) + (y - y1) * (y - y1);
        }
        const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
        const projX = x1 + t * dx;
        const projY = y1 + t * dy;
        return (x - projX) * (x - projX) + (y - projY) * (y - projY);
    }

    function rdpSimplify(points, epsSq) {
        if (points.length <= 2) return points;
        const stack = [[0, points.length - 1]];
        const keep = new Uint8Array(points.length);
        keep[0] = 1;
        keep[points.length - 1] = 1;

        while (stack.length > 0) {
            const pair = stack.pop();
            const startIdx = pair[0];
            const endIdx = pair[1];
            let maxDist = 0;
            let index = -1;
            const startPt = points[startIdx];
            const endPt = points[endIdx];
            for (let i = startIdx + 1; i < endIdx; i++) {
                const d = perpendicularDistSq(points[i], startPt, endPt);
                if (d > maxDist) {
                    maxDist = d;
                    index = i;
                }
            }
            if (maxDist > epsSq && index !== -1) {
                keep[index] = 1;
                stack.push([startIdx, index]);
                stack.push([index, endIdx]);
            }
        }

        const result = [];
        for (let i = 0; i < points.length; i++) {
            if (keep[i]) result.push(points[i]);
        }
        return result;
    }

    function simplifyPath(points, toleranceDeg, maxPoints) {
        if (!Array.isArray(points) || points.length <= 2) return points || [];
        const deduped = [points[0]];
        for (let i = 1; i < points.length; i++) {
            const prev = deduped[deduped.length - 1];
            const cur = points[i];
            if (Math.abs(cur[0] - prev[0]) > 0.00025 || Math.abs(cur[1] - prev[1]) > 0.00025) {
                deduped.push(cur);
            }
        }
        if (deduped.length <= 2) return deduped;

        let tol = toleranceDeg || 0.002;
        let simplified = rdpSimplify(deduped, tol * tol);
        const cap = maxPoints || 100;
        let guard = 0;
        while (simplified.length > cap && guard < 6) {
            tol *= 2.1;
            simplified = rdpSimplify(simplified, tol * tol);
            guard++;
        }
        if (simplified.length > cap) {
            const step = (simplified.length - 1) / (cap - 1);
            const sampled = [];
            for (let i = 0; i < cap; i++) {
                sampled.push(simplified[Math.round(i * step)]);
            }
            return sampled;
        }
        return simplified;
    }

    function inferHomeBases(segments) {
        const explicitByYear = {};
        let globalExplicit = null;
        const binsByYear = {};
        const globalBins = {};

        for (let i = 0; i < segments.length; i++) {
            const seg = segments[i];
            if (!seg || !seg.visit || !seg.visit.topCandidate) continue;
            const tc = seg.visit.topCandidate;
            const parsed = parseLatLngString(getPlaceLatLngStr(tc.placeLocation));
            if (!parsed) continue;
            const startMs = seg.startTime ? new Date(seg.startTime).getTime() : NaN;
            const endMs = seg.endTime ? new Date(seg.endTime).getTime() : startMs;
            const year = !isNaN(startMs) ? new Date(startMs).getFullYear() : 0;
            const hours = (!isNaN(startMs) && !isNaN(endMs) && endMs > startMs)
                ? Math.min(48, (endMs - startMs) / 3600000)
                : 2;

            const sem = String(tc.semanticType || '').toUpperCase();
            if (sem === 'INFERRED_HOME' || sem === 'HOME' || sem === 'TYPE_HOME') {
                if (year && !explicitByYear[year]) explicitByYear[year] = { lat: parsed.lat, lng: parsed.lng };
                if (!globalExplicit) globalExplicit = { lat: parsed.lat, lng: parsed.lng };
            }

            const key = `${Math.round(parsed.lat * 4)}_${Math.round(parsed.lng * 4)}`;
            if (!globalBins[key]) globalBins[key] = { latSum: 0, lngSum: 0, count: 0, score: 0 };
            globalBins[key].latSum += parsed.lat;
            globalBins[key].lngSum += parsed.lng;
            globalBins[key].count += 1;
            globalBins[key].score += 2 + hours / 6;

            if (year) {
                if (!binsByYear[year]) binsByYear[year] = {};
                if (!binsByYear[year][key]) binsByYear[year][key] = { latSum: 0, lngSum: 0, count: 0, score: 0 };
                binsByYear[year][key].latSum += parsed.lat;
                binsByYear[year][key].lngSum += parsed.lng;
                binsByYear[year][key].count += 1;
                binsByYear[year][key].score += 2 + hours / 6;
            }
        }

        function pickBestBin(bins) {
            const entries = Object.values(bins);
            if (!entries.length) return null;
            let totalVisits = 0;
            let best = null;
            for (const b of entries) {
                totalVisits += b.count;
                if (!best || b.score > best.score) best = b;
            }
            if (!best || best.count < 4 || (best.count / Math.max(1, totalVisits)) < 0.22) {
                return null;
            }
            return { lat: best.latSum / best.count, lng: best.lngSum / best.count };
        }

        const globalHome = globalExplicit || pickBestBin(globalBins);
        const byYear = {};
        const allYears = new Set([...Object.keys(binsByYear), ...Object.keys(explicitByYear)]);
        allYears.forEach((y) => {
            byYear[y] = explicitByYear[y] || pickBestBin(binsByYear[y] || {}) || globalHome;
        });

        return { globalHome, byYear };
    }

    function isHomeSemanticType(semanticType) {
        if (!semanticType) return false;
        const s = String(semanticType).toUpperCase();
        return s === 'INFERRED_HOME' || s === 'HOME' || s === 'TYPE_HOME'
            || s === 'INFERRED_WORK' || s === 'WORK' || s === 'TYPE_WORK';
    }

    function formatCoordLabel(lat, lng) {
        const ns = lat >= 0 ? 'N' : 'S';
        const ew = lng >= 0 ? 'E' : 'W';
        return `${Math.abs(lat).toFixed(2)}°${ns}, ${Math.abs(lng).toFixed(2)}°${ew}`;
    }

    const TRANSPORT_EMOJI_MAP = {
        FLYING: '✈️',
        IN_TRAIN: '🚆',
        IN_SUBWAY: '🚇',
        IN_TRAM: '🚊',
        IN_PASSENGER_VEHICLE: '🚗',
        IN_VEHICLE: '🚗',
        IN_TAXI: '🚕',
        IN_BUS: '🚌',
        IN_FERRY: '⛴️',
        MOTORCYCLING: '🏍️',
        CYCLING: '🚴',
        WALKING: '🚶',
        RUNNING: '🏃',
        ROUTE: '🚗',
        TRANSFER: '🧭',
        UNKNOWN: '🧭'
    };

    function getTransportEmoji(mode) {
        if (!mode) return '🧭';
        const key = String(mode).toUpperCase();
        return TRANSPORT_EMOJI_MAP[key] || '🧭';
    }

    // Compact offline City/State gazetteer for crisp Origin -> Destination domestic trip naming
    // Tuple: [lat, lng, city, stateOrRegion, country]
    const MAJOR_CITY_REGIONS = [
        // India
        [12.9716, 77.5946, 'Bengaluru', 'Karnataka', 'India'],
        [12.2958, 76.6394, 'Mysuru', 'Karnataka', 'India'],
        [12.4244, 75.7382, 'Madikeri', 'Karnataka', 'India'],
        [12.9141, 74.8560, 'Mangaluru', 'Karnataka', 'India'],
        [15.3647, 75.1240, 'Hubballi', 'Karnataka', 'India'],
        [13.3161, 75.7720, 'Chikkamagaluru', 'Karnataka', 'India'],
        [15.3350, 76.4600, 'Hampi', 'Karnataka', 'India'],
        [15.4909, 73.8278, 'Panaji', 'Goa', 'India'],
        [15.2993, 74.1240, 'Goa', 'Goa', 'India'],
        [19.0760, 72.8777, 'Mumbai', 'Maharashtra', 'India'],
        [18.5204, 73.8567, 'Pune', 'Maharashtra', 'India'],
        [21.1458, 79.0882, 'Nagpur', 'Maharashtra', 'India'],
        [19.9975, 73.7898, 'Nashik', 'Maharashtra', 'India'],
        [19.8762, 75.3433, 'Aurangabad', 'Maharashtra', 'India'],
        [28.6139, 77.2090, 'New Delhi', 'Delhi', 'India'],
        [28.4595, 77.0266, 'Gurugram', 'Haryana', 'India'],
        [28.5355, 77.3910, 'Noida', 'Uttar Pradesh', 'India'],
        [27.1767, 78.0081, 'Agra', 'Uttar Pradesh', 'India'],
        [26.8467, 80.9462, 'Lucknow', 'Uttar Pradesh', 'India'],
        [25.3176, 82.9739, 'Varanasi', 'Uttar Pradesh', 'India'],
        [26.9124, 75.7873, 'Jaipur', 'Rajasthan', 'India'],
        [24.5854, 73.7125, 'Udaipur', 'Rajasthan', 'India'],
        [26.2389, 73.0243, 'Jodhpur', 'Rajasthan', 'India'],
        [26.9157, 70.9083, 'Jaisalmer', 'Rajasthan', 'India'],
        [17.3850, 78.4867, 'Hyderabad', 'Telangana', 'India'],
        [13.0827, 80.2707, 'Chennai', 'Tamil Nadu', 'India'],
        [11.0168, 76.9558, 'Coimbatore', 'Tamil Nadu', 'India'],
        [11.4102, 76.6950, 'Ooty', 'Tamil Nadu', 'India'],
        [9.9252, 78.1198, 'Madurai', 'Tamil Nadu', 'India'],
        [11.9416, 79.8083, 'Puducherry', 'Puducherry', 'India'],
        [9.9312, 76.2673, 'Kochi', 'Kerala', 'India'],
        [8.5241, 76.9366, 'Thiruvananthapuram', 'Kerala', 'India'],
        [10.0889, 77.0595, 'Munnar', 'Kerala', 'India'],
        [11.2588, 75.7804, 'Kozhikode', 'Kerala', 'India'],
        [22.5726, 88.3639, 'Kolkata', 'West Bengal', 'India'],
        [27.0410, 88.2663, 'Darjeeling', 'West Bengal', 'India'],
        [23.0225, 72.5714, 'Ahmedabad', 'Gujarat', 'India'],
        [21.1702, 72.8311, 'Surat', 'Gujarat', 'India'],
        [22.3072, 73.1812, 'Vadodara', 'Gujarat', 'India'],
        [30.7333, 76.7794, 'Chandigarh', 'Chandigarh', 'India'],
        [31.6340, 74.8723, 'Amritsar', 'Punjab', 'India'],
        [31.1048, 77.1734, 'Shimla', 'Himachal Pradesh', 'India'],
        [32.2432, 77.1892, 'Manali', 'Himachal Pradesh', 'India'],
        [32.2190, 76.3234, 'Dharamshala', 'Himachal Pradesh', 'India'],
        [30.3165, 78.0322, 'Dehradun', 'Uttarakhand', 'India'],
        [30.0869, 78.2676, 'Rishikesh', 'Uttarakhand', 'India'],
        [29.3919, 79.4542, 'Nainital', 'Uttarakhand', 'India'],
        [34.0837, 74.7973, 'Srinagar', 'Jammu & Kashmir', 'India'],
        [34.1526, 77.5771, 'Leh', 'Ladakh', 'India'],
        [23.2599, 77.4126, 'Bhopal', 'Madhya Pradesh', 'India'],
        [22.7196, 75.8577, 'Indore', 'Madhya Pradesh', 'India'],
        [20.2961, 85.8245, 'Bhubaneswar', 'Odisha', 'India'],
        [26.1445, 91.7362, 'Guwahati', 'Assam', 'India'],
        [25.5788, 91.8933, 'Shillong', 'Meghalaya', 'India'],
        [27.3314, 88.6138, 'Gangtok', 'Sikkim', 'India'],
        [17.6868, 83.2185, 'Visakhapatnam', 'Andhra Pradesh', 'India'],
        [16.5062, 80.6480, 'Vijayawada', 'Andhra Pradesh', 'India'],
        [25.5941, 85.1376, 'Patna', 'Bihar', 'India'],
        // United States
        [40.7128, -74.0060, 'New York', 'NY', 'United States'],
        [42.3601, -71.0589, 'Boston', 'MA', 'United States'],
        [39.9526, -75.1652, 'Philadelphia', 'PA', 'United States'],
        [38.9072, -77.0369, 'Washington', 'DC', 'United States'],
        [39.2904, -76.6122, 'Baltimore', 'MD', 'United States'],
        [40.4406, -79.9959, 'Pittsburgh', 'PA', 'United States'],
        [42.8864, -78.8784, 'Buffalo', 'NY', 'United States'],
        [41.8781, -87.6298, 'Chicago', 'IL', 'United States'],
        [42.3314, -83.0458, 'Detroit', 'MI', 'United States'],
        [44.9778, -93.2650, 'Minneapolis', 'MN', 'United States'],
        [38.6270, -90.1994, 'St. Louis', 'MO', 'United States'],
        [39.0997, -94.5786, 'Kansas City', 'MO', 'United States'],
        [39.9612, -82.9988, 'Columbus', 'OH', 'United States'],
        [41.4993, -81.6944, 'Cleveland', 'OH', 'United States'],
        [39.7684, -86.1581, 'Indianapolis', 'IN', 'United States'],
        [36.1627, -86.7816, 'Nashville', 'TN', 'United States'],
        [33.7490, -84.3880, 'Atlanta', 'GA', 'United States'],
        [35.2271, -80.8431, 'Charlotte', 'NC', 'United States'],
        [35.7796, -78.6382, 'Raleigh', 'NC', 'United States'],
        [25.7617, -80.1918, 'Miami', 'FL', 'United States'],
        [28.5383, -81.3792, 'Orlando', 'FL', 'United States'],
        [27.9506, -82.4572, 'Tampa', 'FL', 'United States'],
        [29.9511, -90.0715, 'New Orleans', 'LA', 'United States'],
        [32.7767, -96.7970, 'Dallas', 'TX', 'United States'],
        [29.7604, -95.3698, 'Houston', 'TX', 'United States'],
        [30.2672, -97.7431, 'Austin', 'TX', 'United States'],
        [29.4241, -98.4936, 'San Antonio', 'TX', 'United States'],
        [39.7392, -104.9903, 'Denver', 'CO', 'United States'],
        [40.7608, -111.8910, 'Salt Lake City', 'UT', 'United States'],
        [33.4484, -112.0740, 'Phoenix', 'AZ', 'United States'],
        [36.1699, -115.1398, 'Las Vegas', 'NV', 'United States'],
        [34.0522, -118.2437, 'Los Angeles', 'CA', 'United States'],
        [32.7157, -117.1611, 'San Diego', 'CA', 'United States'],
        [37.7749, -122.4194, 'San Francisco', 'CA', 'United States'],
        [37.3382, -121.8863, 'San Jose', 'CA', 'United States'],
        [38.5816, -121.4944, 'Sacramento', 'CA', 'United States'],
        [45.5152, -122.6784, 'Portland', 'OR', 'United States'],
        [47.6062, -122.3321, 'Seattle', 'WA', 'United States'],
        [21.3069, -157.8583, 'Honolulu', 'HI', 'United States'],
        [61.2181, -149.9003, 'Anchorage', 'AK', 'United States'],
        // Canada
        [43.6532, -79.3832, 'Toronto', 'ON', 'Canada'],
        [45.4215, -75.6972, 'Ottawa', 'ON', 'Canada'],
        [45.5017, -73.5673, 'Montreal', 'QC', 'Canada'],
        [46.8139, -71.2080, 'Quebec City', 'QC', 'Canada'],
        [49.2827, -123.1207, 'Vancouver', 'BC', 'Canada'],
        [51.0447, -114.0719, 'Calgary', 'AB', 'Canada'],
        [51.1784, -115.5708, 'Banff', 'AB', 'Canada'],
        [53.5461, -113.4938, 'Edmonton', 'AB', 'Canada'],
        [44.6488, -63.5752, 'Halifax', 'NS', 'Canada'],
        // UK & Europe
        [51.5074, -0.1278, 'London', 'England', 'United Kingdom'],
        [53.4808, -2.2426, 'Manchester', 'England', 'United Kingdom'],
        [52.4862, -1.8904, 'Birmingham', 'England', 'United Kingdom'],
        [55.9533, -3.1883, 'Edinburgh', 'Scotland', 'United Kingdom'],
        [55.8642, -4.2518, 'Glasgow', 'Scotland', 'United Kingdom'],
        [53.3498, -6.2603, 'Dublin', 'Leinster', 'Ireland'],
        [48.8566, 2.3522, 'Paris', 'Île-de-France', 'France'],
        [45.7640, 4.8357, 'Lyon', 'Auvergne-Rhône-Alpes', 'France'],
        [43.2965, 5.3698, 'Marseille', 'Provence', 'France'],
        [43.7102, 7.2620, 'Nice', 'Côte d\'Azur', 'France'],
        [44.8378, -0.5792, 'Bordeaux', 'Nouvelle-Aquitaine', 'France'],
        [52.5200, 13.4050, 'Berlin', 'Berlin', 'Germany'],
        [48.1351, 11.5820, 'Munich', 'Bavaria', 'Germany'],
        [50.1109, 8.6821, 'Frankfurt', 'Hesse', 'Germany'],
        [53.5511, 9.9937, 'Hamburg', 'Hamburg', 'Germany'],
        [50.9375, 6.9603, 'Cologne', 'NRW', 'Germany'],
        [52.3676, 4.9041, 'Amsterdam', 'North Holland', 'Netherlands'],
        [50.8503, 4.3517, 'Brussels', 'Brussels', 'Belgium'],
        [47.3769, 8.5417, 'Zurich', 'Zurich', 'Switzerland'],
        [46.2044, 6.1432, 'Geneva', 'Geneva', 'Switzerland'],
        [46.6863, 7.8632, 'Interlaken', 'Bern', 'Switzerland'],
        [48.2082, 16.3738, 'Vienna', 'Vienna', 'Austria'],
        [47.8095, 13.0550, 'Salzburg', 'Salzburg', 'Austria'],
        [41.9028, 12.4964, 'Rome', 'Lazio', 'Italy'],
        [45.4642, 9.1900, 'Milan', 'Lombardy', 'Italy'],
        [45.4408, 12.3155, 'Venice', 'Veneto', 'Italy'],
        [43.7696, 11.2558, 'Florence', 'Tuscany', 'Italy'],
        [40.8518, 14.2681, 'Naples', 'Campania', 'Italy'],
        [40.4168, -3.7038, 'Madrid', 'Madrid', 'Spain'],
        [41.3874, 2.1686, 'Barcelona', 'Catalonia', 'Spain'],
        [37.3891, -5.9845, 'Seville', 'Andalusia', 'Spain'],
        [39.4699, -0.3763, 'Valencia', 'Valencia', 'Spain'],
        [38.7223, -9.1393, 'Lisbon', 'Lisbon', 'Portugal'],
        [41.1579, -8.6291, 'Porto', 'Porto', 'Portugal'],
        [50.0755, 14.4378, 'Prague', 'Bohemia', 'Czech Republic'],
        [47.4979, 19.0402, 'Budapest', 'Central Hungary', 'Hungary'],
        [52.2297, 21.0122, 'Warsaw', 'Masovia', 'Poland'],
        [50.0647, 19.9450, 'Krakow', 'Lesser Poland', 'Poland'],
        [37.9838, 23.7275, 'Athens', 'Attica', 'Greece'],
        [36.3932, 25.4615, 'Santorini', 'Cyclades', 'Greece'],
        [55.6761, 12.5683, 'Copenhagen', 'Capital Region', 'Denmark'],
        [59.3293, 18.0686, 'Stockholm', 'Stockholm', 'Sweden'],
        [59.9139, 10.7522, 'Oslo', 'Oslo', 'Norway'],
        [60.1699, 24.9384, 'Helsinki', 'Uusimaa', 'Finland'],
        [64.1466, -21.9426, 'Reykjavik', 'Capital Region', 'Iceland'],
        [41.0082, 28.9784, 'Istanbul', 'Istanbul', 'Turkey'],
        // Asia, Middle East, Oceania, Africa & Latin America
        [35.6762, 139.6503, 'Tokyo', 'Tokyo', 'Japan'],
        [35.0116, 135.7681, 'Kyoto', 'Kyoto', 'Japan'],
        [34.6937, 135.5023, 'Osaka', 'Osaka', 'Japan'],
        [43.0618, 141.3545, 'Sapporo', 'Hokkaido', 'Japan'],
        [33.5902, 130.4017, 'Fukuoka', 'Fukuoka', 'Japan'],
        [37.5665, 126.9780, 'Seoul', 'Seoul', 'South Korea'],
        [35.1796, 129.0756, 'Busan', 'Busan', 'South Korea'],
        [1.3521, 103.8198, 'Singapore', 'Singapore', 'Singapore'],
        [3.1390, 101.6869, 'Kuala Lumpur', 'Kuala Lumpur', 'Malaysia'],
        [13.7563, 100.5018, 'Bangkok', 'Bangkok', 'Thailand'],
        [18.7883, 98.9853, 'Chiang Mai', 'Chiang Mai', 'Thailand'],
        [7.8804, 98.3923, 'Phuket', 'Phuket', 'Thailand'],
        [21.0278, 105.8342, 'Hanoi', 'Hanoi', 'Vietnam'],
        [10.8231, 106.6297, 'Ho Chi Minh City', 'Ho Chi Minh', 'Vietnam'],
        [-8.4095, 115.1889, 'Bali', 'Bali', 'Indonesia'],
        [-6.2088, 106.8456, 'Jakarta', 'Jakarta', 'Indonesia'],
        [22.3193, 114.1694, 'Hong Kong', 'Hong Kong', 'China'],
        [31.2304, 121.4737, 'Shanghai', 'Shanghai', 'China'],
        [39.9042, 116.4074, 'Beijing', 'Beijing', 'China'],
        [25.0330, 121.5654, 'Taipei', 'Taipei', 'Taiwan'],
        [14.5995, 120.9842, 'Manila', 'Metro Manila', 'Philippines'],
        [25.2048, 55.2708, 'Dubai', 'Dubai', 'United Arab Emirates'],
        [24.4539, 54.3773, 'Abu Dhabi', 'Abu Dhabi', 'United Arab Emirates'],
        [25.2854, 51.5310, 'Doha', 'Doha', 'Qatar'],
        [-33.8688, 151.2093, 'Sydney', 'NSW', 'Australia'],
        [-37.8136, 144.9631, 'Melbourne', 'VIC', 'Australia'],
        [-27.4705, 153.0260, 'Brisbane', 'QLD', 'Australia'],
        [-31.9505, 115.8605, 'Perth', 'WA', 'Australia'],
        [-36.8485, 174.7633, 'Auckland', 'Auckland', 'New Zealand'],
        [-45.0312, 168.6626, 'Queenstown', 'Otago', 'New Zealand'],
        [-33.9249, 18.4241, 'Cape Town', 'Western Cape', 'South Africa'],
        [-26.2041, 28.0473, 'Johannesburg', 'Gauteng', 'South Africa'],
        [30.0444, 31.2357, 'Cairo', 'Cairo', 'Egypt'],
        [31.6295, -7.9811, 'Marrakech', 'Marrakesh-Safi', 'Morocco'],
        [19.4326, -99.1332, 'Mexico City', 'CDMX', 'Mexico'],
        [21.1619, -86.8515, 'Cancun', 'Quintana Roo', 'Mexico'],
        [-23.5505, -46.6333, 'São Paulo', 'SP', 'Brazil'],
        [-22.9068, -43.1729, 'Rio de Janeiro', 'RJ', 'Brazil'],
        [-34.6037, -58.3816, 'Buenos Aires', 'Buenos Aires', 'Argentina'],
        [-12.0464, -77.0428, 'Lima', 'Lima', 'Peru'],
        [-13.5319, -71.9675, 'Cusco', 'Cusco', 'Peru'],
        [4.7110, -74.0721, 'Bogotá', 'Bogotá', 'Colombia'],
        [-33.4489, -70.6693, 'Santiago', 'Santiago', 'Chile']
    ];

    function findNearestCityRegion(lat, lng, maxKm = 135) {
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
        let best = null;
        let bestD = maxKm;
        for (let i = 0; i < MAJOR_CITY_REGIONS.length; i++) {
            const c = MAJOR_CITY_REGIONS[i];
            if (Math.abs(c[0] - lat) > 2.2 || Math.abs(c[1] - lng) > 2.8) continue;
            const d = haversineKm(lat, lng, c[0], c[1]);
            if (d < bestD) {
                bestD = d;
                best = c;
            }
        }
        if (!best) return null;
        const label = (best[3] && best[3].toLowerCase() !== best[2].toLowerCase())
            ? `${best[2]}, ${best[3]}`
            : best[2];
        return { city: best[2], state: best[3], country: best[4], label, distanceKm: bestD };
    }

    function parseCityStateFromAddress(address, countryName) {
        if (!address || typeof address !== 'string') return null;
        const parts = address.split(',').map((s) => s.trim()).filter(Boolean);
        if (parts.length < 2) return null;
        const countryLower = countryName ? String(countryName).toLowerCase() : '';
        const cleaned = [...parts];
        if (countryLower && cleaned.length > 1) {
            const lastLower = cleaned[cleaned.length - 1].toLowerCase();
            if (lastLower === countryLower || lastLower === 'usa' || lastLower === 'uk' || lastLower === 'us') {
                cleaned.pop();
            }
        }
        if (cleaned.length < 2) return null;
        // Strip postal codes from state segment (e.g. "CA 94103" -> "CA", "Karnataka 560001" -> "Karnataka")
        const rawState = cleaned[cleaned.length - 1].replace(/\b\d{4,6}(-\d{4})?\b/g, '').trim();
        const rawCity = cleaned[cleaned.length - 2].replace(/\b\d{4,6}\b/g, '').trim();
        if (!rawCity || !rawState || /^\d+$/.test(rawCity)) return null;
        if (rawCity.toLowerCase() === rawState.toLowerCase()) return rawCity;
        return `${rawCity}, ${rawState}`;
    }

    function resolveCityStateLabel(lat, lng, rawName, address, countryName) {
        const fromAddr = parseCityStateFromAddress(address, countryName);
        if (fromAddr) return fromAddr;
        const nearest = findNearestCityRegion(lat, lng, 125);
        if (nearest) return nearest.label;
        if (rawName && rawName !== 'Unknown Place' && (!countryName || rawName.toLowerCase() !== String(countryName).toLowerCase())) {
            return rawName;
        }
        return null;
    }

    function buildTripTitle(places, countries, bounds, options = {}) {
        const isSameCountry = Boolean(options.isSameCountry);
        const originLabel = options.originCityState || options.originName || null;

        if (isSameCountry) {
            // For domestic (same-country) trips: always show Origin City/State -> Destination City/State instead of country name
            const orderedLabels = [];
            const seen = new Set();
            const pushLabel = (lbl) => {
                const clean = lbl ? String(lbl).trim() : '';
                if (!clean) return;
                const key = clean.toLowerCase();
                if (!seen.has(key)) {
                    seen.add(key);
                    orderedLabels.push(clean);
                }
            };

            if (originLabel) pushLabel(originLabel);
            for (const p of places) {
                const lbl = p.cityState || (p.hasRealName ? p.name : null);
                if (lbl && (!countries[0] || lbl.toLowerCase() !== String(countries[0]).toLowerCase())) {
                    pushLabel(lbl);
                }
            }

            if (orderedLabels.length >= 2) {
                return `${orderedLabels[0]} → ${orderedLabels[orderedLabels.length - 1]}`;
            }
            if (orderedLabels.length === 1) {
                return orderedLabels[0];
            }
        }

        const uniqueNames = [];
        const seen = new Set();
        const pushUnique = (val) => {
            const clean = val ? String(val).trim() : '';
            if (!clean || clean === 'Unknown Place') return;
            const key = clean.toLowerCase();
            if (!seen.has(key)) {
                seen.add(key);
                uniqueNames.push(clean);
            }
        };

        // Include distinct origin city when available for international routes too
        if (options.originCityOnly) {
            pushUnique(options.originCityOnly);
        }
        for (const p of places) {
            const label = p.hasRealName
                ? p.name
                : (p.cityState ? p.cityState.split(',')[0].trim() : (p.name !== 'Unknown Place' ? p.name : ''));
            pushUnique(label);
        }

        if (uniqueNames.length === 1) return uniqueNames[0];
        if (uniqueNames.length === 2) return `${uniqueNames[0]} → ${uniqueNames[1]}`;
        if (uniqueNames.length === 3) return `${uniqueNames[0]} → ${uniqueNames[1]} → ${uniqueNames[2]}`;
        if (uniqueNames.length > 3) {
            return `${uniqueNames[0]} → ${uniqueNames[uniqueNames.length - 1]}`;
        }
        if (countries.length === 1) return `${countries[0]} Trip`;
        if (countries.length === 2) return `${countries[0]} → ${countries[1]}`;
        if (countries.length > 2) return `${countries[0]} → ${countries[countries.length - 1]}`;
        if (bounds) {
            const midLat = (bounds.minLat + bounds.maxLat) / 2;
            const midLng = (bounds.minLng + bounds.maxLng) / 2;
            return `Journey · ${formatCoordLabel(midLat, midLng)}`;
        }
        return 'Travel Journey';
    }

    function buildTripObject(tripIndex, tripSegments, pathPoints, source, homeRef, explicitMeta) {
        const places = [];
        const countriesSet = new Set();
        const modeMap = {};
        const routeLegs = [];
        let totalDistanceKm = 0;

        let minStartMs = Infinity;
        let maxEndMs = -Infinity;

        function expandTime(sMs, eMs) {
            if (!isNaN(sMs) && sMs < minStartMs) minStartMs = sMs;
            if (!isNaN(eMs) && eMs > maxEndMs) maxEndMs = eMs;
            else if (!isNaN(sMs) && sMs > maxEndMs) maxEndMs = sMs;
        }

        // Collect places and activity legs in chronological order
        const usedPathFlags = pathPoints.length ? new Uint8Array(pathPoints.length) : null;

        for (let i = 0; i < tripSegments.length; i++) {
            const seg = tripSegments[i];
            const sMs = seg.startTime ? new Date(seg.startTime).getTime() : NaN;
            const eMs = seg.endTime ? new Date(seg.endTime).getTime() : sMs;
            expandTime(sMs, eMs);

            if (seg.visit && seg.visit.topCandidate) {
                const tc = seg.visit.topCandidate;
                const parsed = parseLatLngString(getPlaceLatLngStr(tc.placeLocation));
                if (!parsed) continue;
                const nearestCity = findNearestCityRegion(parsed.lat, parsed.lng, 125);
                const country = seg.country || getCountryFromLatLng(parsed.lat, parsed.lng) || (nearestCity && nearestCity.country) || null;
                if (country) countriesSet.add(country);

                const rawName = (tc.placeLocation && typeof tc.placeLocation === 'object' && tc.placeLocation.name)
                    ? String(tc.placeLocation.name).trim()
                    : '';
                const address = (tc.placeLocation && typeof tc.placeLocation === 'object' && tc.placeLocation.address)
                    ? String(tc.placeLocation.address).trim()
                    : null;
                const cityState = resolveCityStateLabel(parsed.lat, parsed.lng, rawName, address, country);
                const name = rawName || cityState || country || formatCoordLabel(parsed.lat, parsed.lng);
                const placeId = tc.placeId || tc.placeID || null;
                const durationMs = (!isNaN(sMs) && !isNaN(eMs) && eMs > sMs) ? (eMs - sMs) : 0;

                // Merge consecutive identical visits (same placeId or < 200m & same name)
                const prev = places[places.length - 1];
                const isSameAsPrev = prev && (
                    (placeId && prev.placeId && placeId === prev.placeId)
                    || (prev.name === name && haversineKm(prev.lat, prev.lng, parsed.lat, parsed.lng) < 0.2)
                );
                if (isSameAsPrev) {
                    prev.visitCount += 1;
                    prev.durationMs += durationMs;
                    if (seg.endTime) prev.endTime = seg.endTime;
                } else {
                    places.push({
                        name,
                        hasRealName: Boolean(rawName),
                        cityState,
                        address,
                        country,
                        lat: Number(parsed.lat.toFixed(5)),
                        lng: Number(parsed.lng.toFixed(5)),
                        startTime: seg.startTime || null,
                        endTime: seg.endTime || seg.startTime || null,
                        durationMs,
                        placeId,
                        visitCount: 1
                    });
                }
            } else if (seg.activity) {
                const act = seg.activity;
                const mode = normalizeActivityType(act.topCandidate && act.topCandidate.type);
                const emoji = getTransportEmoji(mode);
                const startCoord = getActivityEndpointCoord(act.start || act.startLocation);
                const endCoord = getActivityEndpointCoord(act.end || act.endLocation);

                const legPts = [];
                if (startCoord) legPts.push([Number(startCoord.lat.toFixed(5)), Number(startCoord.lng.toFixed(5))]);

                // Attach matching timelinePath GPS trail inside this activity window
                if (pathPoints.length > 0 && !isNaN(sMs) && !isNaN(eMs)) {
                    const winStart = sMs - 120000;
                    const winEnd = eMs + 120000;
                    for (let p = 0; p < pathPoints.length; p++) {
                        const pp = pathPoints[p];
                        if (pp.timeMs < winStart) continue;
                        if (pp.timeMs > winEnd) break;
                        usedPathFlags[p] = 1;
                        legPts.push([pp.lat, pp.lng]);
                    }
                }

                if (endCoord) legPts.push([Number(endCoord.lat.toFixed(5)), Number(endCoord.lng.toFixed(5))]);

                let distKm = (Number(act.distanceMeters) || 0) / 1000;
                if (distKm <= 0 && legPts.length >= 2) {
                    for (let k = 1; k < legPts.length; k++) {
                        distKm += haversineKm(legPts[k - 1][0], legPts[k - 1][1], legPts[k][0], legPts[k][1]);
                    }
                }

                if (distKm > 0) {
                    totalDistanceKm += distKm;
                    if (!modeMap[mode]) modeMap[mode] = { type: mode, emoji, distanceKm: 0, count: 0 };
                    modeMap[mode].distanceKm += distKm;
                    modeMap[mode].count += 1;
                }

                if (legPts.length >= 2) {
                    const simplified = simplifyPath(legPts, mode === 'FLYING' ? 0.05 : 0.002, 70);
                    if (simplified.length >= 2) {
                        routeLegs.push({
                            mode,
                            emoji,
                            isFlight: mode === 'FLYING',
                            distanceKm: Math.round(distKm * 10) / 10,
                            startTime: seg.startTime || null,
                            endTime: seg.endTime || null,
                            points: simplified
                        });
                    }
                }
            }
        }

        // Attach any remaining unused timelinePath breadcrumbs as continuous trail legs (common on iOS exports!)
        if (pathPoints.length > 1 && usedPathFlags) {
            let chunk = [];
            let chunkStartMs = null;
            let chunkEndMs = null;
            const flushChunk = () => {
                if (chunk.length >= 2) {
                    const simplified = simplifyPath(chunk, 0.0025, 110);
                    if (simplified.length >= 2) {
                        let cDist = 0;
                        for (let k = 1; k < simplified.length; k++) {
                            cDist += haversineKm(simplified[k - 1][0], simplified[k - 1][1], simplified[k][0], simplified[k][1]);
                        }
                        if (cDist > 0.25) {
                            routeLegs.push({
                                mode: 'ROUTE',
                                emoji: getTransportEmoji('ROUTE'),
                                isFlight: false,
                                distanceKm: Math.round(cDist * 10) / 10,
                                startTime: chunkStartMs ? new Date(chunkStartMs).toISOString() : null,
                                endTime: chunkEndMs ? new Date(chunkEndMs).toISOString() : null,
                                points: simplified
                            });
                            if (totalDistanceKm <= 0) totalDistanceKm += cDist;
                        }
                    }
                }
                chunk = [];
                chunkStartMs = null;
                chunkEndMs = null;
            };

            for (let p = 0; p < pathPoints.length; p++) {
                if (usedPathFlags[p]) {
                    flushChunk();
                    continue;
                }
                const pp = pathPoints[p];
                if (chunk.length > 0 && chunkEndMs && (pp.timeMs - chunkEndMs) > 6 * 3600000) {
                    flushChunk();
                }
                if (chunk.length === 0) chunkStartMs = pp.timeMs;
                chunkEndMs = pp.timeMs;
                chunk.push([pp.lat, pp.lng]);
            }
            flushChunk();
        }

        // Sort legs chronologically
        routeLegs.sort((a, b) => {
            const ta = a.startTime ? new Date(a.startTime).getTime() : 0;
            const tb = b.startTime ? new Date(b.startTime).getTime() : 0;
            return ta - tb;
        });

        // If no activity/path legs exist between consecutive stops, connect consecutive places with a route line
        if (routeLegs.length === 0 && places.length >= 2) {
            for (let i = 1; i < places.length; i++) {
                const a = places[i - 1];
                const b = places[i];
                const dKm = haversineKm(a.lat, a.lng, b.lat, b.lng);
                if (dKm >= 0.4) {
                    const inferredFlight = dKm > 650;
                    const legMode = inferredFlight ? 'FLYING' : 'TRANSFER';
                    routeLegs.push({
                        mode: legMode,
                        emoji: getTransportEmoji(legMode),
                        isFlight: inferredFlight,
                        distanceKm: Math.round(dKm * 10) / 10,
                        startTime: a.endTime || a.startTime,
                        endTime: b.startTime,
                        points: [[a.lat, a.lng], [b.lat, b.lng]]
                    });
                    if (totalDistanceKm <= 0) totalDistanceKm += dKm;
                }
            }
        }

        // Enforce a total route-point cap across all legs of this trip so 50MB+ files stay super lightweight
        const MAX_TOTAL_TRIP_POINTS = 320;
        let totalPts = routeLegs.reduce((sum, leg) => sum + leg.points.length, 0);
        if (totalPts > MAX_TOTAL_TRIP_POINTS) {
            const ratio = MAX_TOTAL_TRIP_POINTS / totalPts;
            routeLegs.forEach((leg) => {
                const target = Math.max(2, Math.floor(leg.points.length * ratio));
                if (leg.points.length > target) {
                    leg.points = simplifyPath(leg.points, 0.005, target);
                }
            });
        }

        // Compute geographic bounding box
        let minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
        const expandBounds = (lat, lng) => {
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
            if (lat < minLat) minLat = lat;
            if (lat > maxLat) maxLat = lat;
            if (lng < minLng) minLng = lng;
            if (lng > maxLng) maxLng = lng;
        };
        places.forEach((p) => expandBounds(p.lat, p.lng));
        routeLegs.forEach((leg) => leg.points.forEach((pt) => expandBounds(pt[0], pt[1])));

        if (minLat === Infinity) return null;

        // Filter out non-trips (tiny single local blip with no distance)
        const countries = Array.from(countriesSet);
        const startIso = (explicitMeta && explicitMeta.startTime) || (minStartMs !== Infinity ? new Date(minStartMs).toISOString() : null);
        const endIso = (explicitMeta && explicitMeta.endTime) || (maxEndMs !== -Infinity ? new Date(maxEndMs).toISOString() : startIso);
        const startDate = startIso ? new Date(startIso) : null;
        const endDate = endIso ? new Date(endIso) : startDate;
        const durationDays = (startDate && endDate)
            ? Math.max(1, Math.round((endDate.getTime() - startDate.getTime()) / 86400000) + 1)
            : 1;

        let maxDistFromHomeKm = 0;
        if (homeRef) {
            places.forEach((p) => {
                const d = haversineKm(homeRef.lat, homeRef.lng, p.lat, p.lng);
                if (d > maxDistFromHomeKm) maxDistFromHomeKm = d;
            });
            routeLegs.forEach((leg) => {
                const last = leg.points[leg.points.length - 1];
                if (last) {
                    const d = haversineKm(homeRef.lat, homeRef.lng, last[0], last[1]);
                    if (d > maxDistFromHomeKm) maxDistFromHomeKm = d;
                }
            });
        }
        if (explicitMeta && explicitMeta.distanceFromOriginKms) {
            maxDistFromHomeKm = Math.max(maxDistFromHomeKm, Number(explicitMeta.distanceFromOriginKms) || 0);
        }

        if (source !== 'memory' && places.length === 0 && totalDistanceKm < 60) {
            return null;
        }
        if (source !== 'memory' && totalDistanceKm < 25 && maxDistFromHomeKm < 55 && durationDays <= 1 && places.length < 2) {
            return null;
        }

        const bounds = {
            minLat: Number(minLat.toFixed(4)),
            maxLat: Number(maxLat.toFixed(4)),
            minLng: Number(minLng.toFixed(4)),
            maxLng: Number(maxLng.toFixed(4))
        };

        // Cap places list cleanly for massive multi-week trips while preserving key stops
        let finalPlaces = places;
        if (finalPlaces.length > 80) {
            const scored = finalPlaces.map((p, idx) => ({
                idx,
                score: (idx === 0 || idx === finalPlaces.length - 1) ? Infinity : (p.durationMs + p.visitCount * 3600000 + (p.hasRealName ? 1800000 : 0))
            }));
            scored.sort((a, b) => b.score - a.score);
            const keepSet = new Set(scored.slice(0, 80).map((s) => s.idx));
            finalPlaces = finalPlaces.filter((_, idx) => keepSet.has(idx));
        }

        // Resolve origin (start of first route leg, or homeRef) to determine if trip stayed within the same country
        const firstLegPt = routeLegs.length > 0 && routeLegs[0].points && routeLegs[0].points.length > 0
            ? { lat: routeLegs[0].points[0][0], lng: routeLegs[0].points[0][1] }
            : null;
        const originPt = firstLegPt || homeRef || (finalPlaces[0] ? { lat: finalPlaces[0].lat, lng: finalPlaces[0].lng } : null);
        const originNearest = originPt ? findNearestCityRegion(originPt.lat, originPt.lng, 125) : null;
        const originCountry = originPt
            ? (getCountryFromLatLng(originPt.lat, originPt.lng) || (originNearest && originNearest.country) || null)
            : null;
        const originCityState = originNearest ? originNearest.label : null;
        const originCityOnly = originNearest ? originNearest.city : null;

        const countriesWithOrigin = new Set(countries);
        if (originCountry) countriesWithOrigin.add(originCountry);
        const isSameCountry = countriesWithOrigin.size === 1;

        // Determine destination label for metadata
        const lastPlace = finalPlaces.length > 0 ? finalPlaces[finalPlaces.length - 1] : null;
        const destinationName = lastPlace
            ? (isSameCountry ? (lastPlace.cityState || lastPlace.name) : lastPlace.name)
            : null;

        const year = startDate && !isNaN(startDate.getFullYear()) ? startDate.getFullYear() : 0;
        const transportModes = Object.values(modeMap)
            .map((m) => ({
                type: m.type,
                emoji: m.emoji || getTransportEmoji(m.type),
                distanceKm: Math.round(m.distanceKm * 10) / 10,
                count: m.count
            }))
            .sort((a, b) => b.distanceKm - a.distanceKm);

        return {
            id: `trip-${year || 'x'}-${tripIndex}`,
            year,
            title: buildTripTitle(finalPlaces, countries, bounds, {
                isSameCountry,
                originCityState,
                originCityOnly
            }),
            originName: isSameCountry ? originCityState : originCityOnly,
            destinationName,
            isSameCountry,
            startTime: startIso,
            endTime: endIso,
            durationDays,
            totalDistanceKm: Math.round(totalDistanceKm),
            maxDistFromHomeKm: Math.round(maxDistFromHomeKm),
            countries,
            placesCount: places.length,
            places: finalPlaces,
            transportModes,
            routeLegs,
            bounds,
            source
        };
    }

    /**
     * Extract multi-stop trips across all years from Google Timeline segments (Android semanticSegments,
     * timelineMemory.trip, iOS root array, and Takeout timelineObjects).
     */
    function extractTrips(segments) {
        if (!Array.isArray(segments) || segments.length === 0) return [];

        const homeInfo = inferHomeBases(segments);
        const HOME_RADIUS_KM = 55;
        const MAX_GAP_MS = 10 * 24 * 3600 * 1000; // 10 days separates distinct trips if home return wasn't logged

        // Sort segments chronologically (without mutating caller's array)
        const indexed = [];
        const explicitTrips = [];
        const allPathPoints = [];

        for (let i = 0; i < segments.length; i++) {
            const seg = segments[i];
            if (!seg || typeof seg !== 'object') continue;
            const sMs = seg.startTime ? new Date(seg.startTime).getTime() : NaN;
            const eMs = seg.endTime ? new Date(seg.endTime).getTime() : sMs;

            if (seg.timelineMemory && seg.timelineMemory.trip && !isNaN(sMs)) {
                explicitTrips.push({
                    startMs: sMs,
                    endMs: !isNaN(eMs) ? eMs : sMs,
                    startTime: seg.startTime,
                    endTime: seg.endTime || seg.startTime,
                    distanceFromOriginKms: seg.timelineMemory.trip.distanceFromOriginKms || 0
                });
            }

            if (seg.visit || seg.activity) {
                indexed.push({ seg, sMs: isNaN(sMs) ? 0 : sMs, eMs: isNaN(eMs) ? (isNaN(sMs) ? 0 : sMs) : eMs });
            }

            // Collect compact timelinePath GPS breadcrumbs (pre-sampled to at most 1 per 3 min per segment)
            if (Array.isArray(seg.timelinePath) && seg.timelinePath.length > 0 && !isNaN(sMs)) {
                let lastOffset = -999;
                for (let p = 0; p < seg.timelinePath.length; p++) {
                    const pt = seg.timelinePath[p];
                    const offsetMin = pt && pt.durationMinutesOffsetFromStartTime != null
                        ? parseInt(pt.durationMinutesOffsetFromStartTime, 10)
                        : p;
                    if (!isNaN(offsetMin) && offsetMin < lastOffset + 3 && p !== seg.timelinePath.length - 1 && p !== 0) {
                        continue;
                    }
                    const ptStr = (pt && typeof pt === 'object') ? (pt.point || pt.latLng) : pt;
                    const parsed = parseLatLngString(typeof ptStr === 'string' ? ptStr : null);
                    if (!parsed) continue;
                    const tMs = (pt && pt.time)
                        ? new Date(pt.time).getTime()
                        : (sMs + (isNaN(offsetMin) ? 0 : offsetMin) * 60000);
                    if (!isNaN(tMs)) {
                        lastOffset = isNaN(offsetMin) ? lastOffset : offsetMin;
                        allPathPoints.push({
                            lat: Number(parsed.lat.toFixed(5)),
                            lng: Number(parsed.lng.toFixed(5)),
                            timeMs: tMs
                        });
                    }
                }
            }
        }

        indexed.sort((a, b) => a.sMs - b.sMs);
        allPathPoints.sort((a, b) => a.timeMs - b.timeMs);

        // Helper: slice sorted path points in [winStart, winEnd] via binary search
        function slicePathPoints(winStart, winEnd) {
            if (!allPathPoints.length) return [];
            let lo = 0, hi = allPathPoints.length;
            while (lo < hi) {
                const mid = (lo + hi) >>> 1;
                if (allPathPoints[mid].timeMs < winStart) lo = mid + 1;
                else hi = mid;
            }
            const res = [];
            for (let i = lo; i < allPathPoints.length; i++) {
                if (allPathPoints[i].timeMs > winEnd) break;
                res.push(allPathPoints[i]);
            }
            return res;
        }

        const trips = [];
        const coveredSegIndices = new Uint8Array(indexed.length);

        // 1. Extract explicit timelineMemory.trip journeys first
        explicitTrips.sort((a, b) => a.startMs - b.startMs);
        for (let t = 0; t < explicitTrips.length; t++) {
            const exp = explicitTrips[t];
            const winStart = exp.startMs - 4 * 3600000;
            const winEnd = exp.endMs + 4 * 3600000;
            const matchedSegs = [];
            for (let i = 0; i < indexed.length; i++) {
                const item = indexed[i];
                if (item.eMs < winStart) continue;
                if (item.sMs > winEnd) break;
                matchedSegs.push(item.seg);
                coveredSegIndices[i] = 1;
            }
            const year = new Date(exp.startMs).getFullYear();
            const homeRef = homeInfo.byYear[year] || homeInfo.globalHome;
            const pts = slicePathPoints(winStart, winEnd);
            const built = buildTripObject(trips.length, matchedSegs, pts, 'memory', homeRef, exp);
            if (built) trips.push(built);
        }

        // 2. Automatically detect away-from-home trips from remaining segments
        let currentSegs = [];
        let currentStartMs = null;
        let currentLastMs = null;
        let currentHomeRef = null;

        function flushCurrentTrip() {
            if (currentSegs.length === 0) return;
            const winStart = (currentStartMs || 0) - 2 * 3600000;
            const winEnd = (currentLastMs || currentStartMs || 0) + 2 * 3600000;
            const pts = slicePathPoints(winStart, winEnd);
            const built = buildTripObject(trips.length, currentSegs, pts, 'inferred', currentHomeRef, null);
            if (built) trips.push(built);
            currentSegs = [];
            currentStartMs = null;
            currentLastMs = null;
            currentHomeRef = null;
        }

        for (let i = 0; i < indexed.length; i++) {
            if (coveredSegIndices[i]) {
                flushCurrentTrip();
                continue;
            }
            const { seg, sMs, eMs } = indexed[i];
            const year = sMs ? new Date(sMs).getFullYear() : 0;
            const homeRef = homeInfo.byYear[year] || homeInfo.globalHome;

            // Break trip if there is a multi-day gap without bridging visits
            if (currentSegs.length > 0 && currentLastMs && sMs && (sMs - currentLastMs) > MAX_GAP_MS) {
                flushCurrentTrip();
            }

            if (seg.visit && seg.visit.topCandidate) {
                const tc = seg.visit.topCandidate;
                const parsed = parseLatLngString(getPlaceLatLngStr(tc.placeLocation));
                if (!parsed) continue;
                const distFromHome = homeRef ? haversineKm(homeRef.lat, homeRef.lng, parsed.lat, parsed.lng) : Infinity;
                const atHome = isHomeSemanticType(tc.semanticType) || (homeRef && distFromHome <= HOME_RADIUS_KM);

                if (atHome) {
                    flushCurrentTrip();
                } else {
                    if (currentSegs.length === 0) {
                        currentStartMs = sMs;
                        currentHomeRef = homeRef;
                    }
                    currentSegs.push(seg);
                    currentLastMs = Math.max(currentLastMs || 0, eMs || sMs);
                }
            } else if (seg.activity) {
                const act = seg.activity;
                const startCoord = getActivityEndpointCoord(act.start || act.startLocation);
                const endCoord = getActivityEndpointCoord(act.end || act.endLocation);
                const mode = normalizeActivityType(act.topCandidate && act.topCandidate.type);
                const distKm = (Number(act.distanceMeters) || 0) / 1000;

                const startDistHome = (homeRef && startCoord) ? haversineKm(homeRef.lat, homeRef.lng, startCoord.lat, startCoord.lng) : Infinity;
                const endDistHome = (homeRef && endCoord) ? haversineKm(homeRef.lat, homeRef.lng, endCoord.lat, endCoord.lng) : Infinity;

                const isDeparture = (endDistHome > HOME_RADIUS_KM) || (mode === 'FLYING') || (distKm >= 80 && endDistHome > 35);
                const isReturnHome = homeRef && currentSegs.length > 0 && startDistHome > HOME_RADIUS_KM && endDistHome <= HOME_RADIUS_KM;

                if (isReturnHome) {
                    currentSegs.push(seg);
                    currentLastMs = Math.max(currentLastMs || 0, eMs || sMs);
                    flushCurrentTrip();
                } else if (currentSegs.length > 0) {
                    currentSegs.push(seg);
                    currentLastMs = Math.max(currentLastMs || 0, eMs || sMs);
                } else if (isDeparture) {
                    currentStartMs = sMs;
                    currentHomeRef = homeRef;
                    currentSegs.push(seg);
                    currentLastMs = eMs || sMs;
                }
            }
        }
        flushCurrentTrip();

        // Sort trips chronologically (newest first or oldest first? Sort newest first for browsing, with stable IDs)
        trips.sort((a, b) => {
            const ta = a.startTime ? new Date(a.startTime).getTime() : 0;
            const tb = b.startTime ? new Date(b.startTime).getTime() : 0;
            return tb - ta;
        });

        return trips;
    }

    /**
     * Strip bulky raw `timelinePath` arrays from segments after locations & trips have been extracted
     * so Worker -> Main Thread postMessage stays lightweight for 50MB–150MB+ files.
     */
    function stripHeavyPathsFromSegments(segments) {
        if (!Array.isArray(segments)) return [];
        const light = [];
        for (let i = 0; i < segments.length; i++) {
            const seg = segments[i];
            if (!seg) continue;
            if (!seg.visit && !seg.activity) continue;
            const copy = {
                startTime: seg.startTime,
                endTime: seg.endTime
            };
            if (seg.country) copy.country = seg.country;
            if (seg.visit) copy.visit = seg.visit;
            if (seg.activity) copy.activity = seg.activity;
            light.push(copy);
        }
        return light;
    }

    const STATE_ABBR_MAP = {
        // US States & DC
        AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
        CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia',
        HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
        KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
        MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri',
        MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
        NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio',
        OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina',
        SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont',
        VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
        DC: 'District of Columbia',
        // Canada
        ON: 'Ontario', QC: 'Quebec', BC: 'British Columbia', AB: 'Alberta',
        MB: 'Manitoba', SK: 'Saskatchewan', NS: 'Nova Scotia', NB: 'New Brunswick',
        NL: 'Newfoundland & Labrador', PE: 'Prince Edward Island',
        // Australia
        NSW: 'New South Wales', VIC: 'Victoria', QLD: 'Queensland',
        SA: 'South Australia', TAS: 'Tasmania', ACT: 'Australian Capital Territory', NT: 'Northern Territory',
        // India common codes
        KA: 'Karnataka', MH: 'Maharashtra', DL: 'Delhi', TN: 'Tamil Nadu',
        KL: 'Kerala', WB: 'West Bengal', GJ: 'Gujarat', RJ: 'Rajasthan',
        UP: 'Uttar Pradesh', TS: 'Telangana', AP: 'Andhra Pradesh', HP: 'Himachal Pradesh',
        UK: 'Uttarakhand', PB: 'Punjab', HR: 'Haryana', MP: 'Madhya Pradesh',
        // Brazil / Mexico / UK
        SP: 'São Paulo', RJ: 'Rio de Janeiro', CDMX: 'Mexico City',
        ENG: 'England', SCT: 'Scotland', WLS: 'Wales', NIR: 'Northern Ireland'
    };

    const COUNTRY_ALIAS_CANONICAL = {
        'usa': 'United States',
        'us': 'United States',
        'u.s.': 'United States',
        'u.s.a.': 'United States',
        'united states of america': 'United States',
        'uk': 'United Kingdom',
        'great britain': 'United Kingdom',
        'england': 'United Kingdom',
        'scotland': 'United Kingdom',
        'wales': 'United Kingdom',
        'uae': 'United Arab Emirates',
        'korea': 'South Korea',
        'republic of korea': 'South Korea',
        'czechia': 'Czech Republic',
        'türkiye': 'Turkey',
        'turkiye': 'Turkey',
        'holland': 'Netherlands',
        'the netherlands': 'Netherlands',
        'viet nam': 'Vietnam'
    };

    function canonicalizeCountryName(raw) {
        if (!raw) return null;
        const trimmed = String(raw).trim();
        if (!trimmed || trimmed.toLowerCase() === 'unknown') return null;
        const lower = trimmed.toLowerCase();
        return COUNTRY_ALIAS_CANONICAL[lower] || trimmed;
    }

    function expandStateName(rawState, countryName) {
        if (!rawState) return null;
        const clean = String(rawState)
            .replace(/\b\d{4,6}(-\d{4})?\b/g, '')
            .replace(/^\s*[-–,.\s]+|[-–,.\s]+\s*$/g, '')
            .trim();
        if (!clean || clean.length < 2 || /^\d+$/.test(clean)) return null;
        const upper = clean.toUpperCase();
        const countryLower = String(countryName || '').toLowerCase();
        // Avoid expanding ambiguous 2-letter codes into wrong country's state
        if (upper === 'WA' && countryLower.includes('australia')) return 'Western Australia';
        if (upper === 'IN' && !countryLower.includes('united states')) return null;
        if (upper === 'UK' && countryLower.includes('united kingdom')) return null;
        if (upper === 'RJ' && countryLower.includes('india')) return 'Rajasthan';
        if (upper === 'TN' && countryLower.includes('india')) return 'Tamil Nadu';
        if (upper === 'AP' && countryLower.includes('india')) return 'Andhra Pradesh';
        if (upper === 'LA' && countryLower.includes('united states')) return 'Louisiana';
        if (STATE_ABBR_MAP[upper]) return STATE_ABBR_MAP[upper];
        if (countryLower && clean.toLowerCase() === countryLower) return null;
        return clean;
    }

    function extractStateAndCityForVisit(lat, lng, rawName, address, countryName) {
        let state = null;
        let city = null;

        if (address && typeof address === 'string') {
            const parts = address.split(',').map((s) => s.trim()).filter(Boolean);
            const cleaned = [...parts];
            const countryLower = countryName ? String(countryName).toLowerCase() : '';
            if (cleaned.length > 1) {
                const lastLower = cleaned[cleaned.length - 1].toLowerCase();
                if (
                    (countryLower && lastLower === countryLower) ||
                    lastLower === 'usa' ||
                    lastLower === 'us' ||
                    lastLower === 'uk' ||
                    lastLower === 'united states' ||
                    lastLower === 'united states of america'
                ) {
                    cleaned.pop();
                }
            }
            if (cleaned.length >= 2) {
                state = expandStateName(cleaned[cleaned.length - 1], countryName);
                const rawCity = cleaned[cleaned.length - 2].replace(/\b\d{4,6}\b/g, '').trim();
                if (rawCity && rawCity.length >= 2 && !/^\d+$/.test(rawCity)) {
                    city = rawCity;
                }
            } else if (cleaned.length === 1) {
                state = expandStateName(cleaned[0], countryName);
            }
        }

        if (!state || !city) {
            const nearest = findNearestCityRegion(lat, lng, 160);
            if (nearest) {
                if (!state && nearest.state) {
                    state = expandStateName(nearest.state, countryName || nearest.country) || nearest.state;
                }
                if (!city && nearest.city) {
                    city = nearest.city;
                }
            }
        }

        if (!city && rawName && rawName !== 'Unknown Place' && (!countryName || rawName.toLowerCase() !== String(countryName).toLowerCase())) {
            city = rawName;
        }
        if (!state && city) {
            state = city;
        }

        return { state, city };
    }

    /**
     * Extract structured visited countries and states/regions per country from timeline segments.
     */
    function extractCountriesAndStates(segments) {
        if (!Array.isArray(segments) || !segments.length) {
            return {
                countries: [],
                totalCountries: 0,
                totalStates: 0
            };
        }

        const countryMap = new Map();

        const getOrInitCountry = (rawCountryName) => {
            const name = canonicalizeCountryName(rawCountryName);
            if (!name) return null;
            const key = name.toLowerCase();
            if (!countryMap.has(key)) {
                countryMap.set(key, {
                    name,
                    visits: 0,
                    yearsSet: new Set(),
                    daysSet: new Set(),
                    citiesSet: new Set(),
                    statesMap: new Map(),
                    latSum: 0,
                    lngSum: 0,
                    coordCount: 0,
                    points: []
                });
            }
            return countryMap.get(key);
        };

        const pushSamplePoint = (list, lat, lng, maxPts) => {
            if (!Number.isFinite(lat) || !Number.isFinite(lng) || list.length >= maxPts) return;
            for (let k = 0; k < list.length; k++) {
                if (Math.abs(list[k][0] - lat) < 0.08 && Math.abs(list[k][1] - lng) < 0.08) {
                    return;
                }
            }
            list.push([Math.round(lat * 10000) / 10000, Math.round(lng * 10000) / 10000]);
        };

        for (let i = 0; i < segments.length; i++) {
            const seg = segments[i];
            if (!seg) continue;

            const ts = seg.startTime ? new Date(seg.startTime) : null;
            const year = ts && !Number.isNaN(ts.getTime()) ? ts.getFullYear() : null;
            const dayKey = ts && !Number.isNaN(ts.getTime()) ? ts.toISOString().slice(0, 10) : null;

            let lat = null;
            let lng = null;
            let rawName = null;
            let address = null;

            if (seg.visit && seg.visit.topCandidate) {
                const cand = seg.visit.topCandidate;
                const loc = cand.placeLocation;
                if (loc && typeof loc.lat === 'number' && typeof loc.lng === 'number') {
                    lat = loc.lat;
                    lng = loc.lng;
                } else if (loc && typeof loc.latLng === 'string') {
                    const parsed = parseLatLngString(loc.latLng);
                    if (parsed) {
                        lat = parsed.lat;
                        lng = parsed.lng;
                    }
                }
                rawName = cand.name || (loc && loc.name) || null;
                address = cand.address || (loc && loc.address) || null;
            } else if (seg.activity && seg.activity.end) {
                if (typeof seg.activity.end.lat === 'number' && typeof seg.activity.end.lng === 'number') {
                    lat = seg.activity.end.lat;
                    lng = seg.activity.end.lng;
                } else if (typeof seg.activity.end.latLng === 'string') {
                    const parsed = parseLatLngString(seg.activity.end.latLng);
                    if (parsed) {
                        lat = parsed.lat;
                        lng = parsed.lng;
                    }
                }
            }

            let countryName = canonicalizeCountryName(seg.country);
            if (!countryName && lat !== null && lng !== null) {
                const nearest = findNearestCityRegion(lat, lng, 160);
                if (nearest && nearest.country) {
                    countryName = canonicalizeCountryName(nearest.country);
                }
            }
            if (!countryName) continue;

            const bucket = getOrInitCountry(countryName);
            if (!bucket) continue;

            if (seg.visit) bucket.visits += 1;
            if (year) bucket.yearsSet.add(year);
            if (dayKey) bucket.daysSet.add(dayKey);

            if (lat !== null && lng !== null && Number.isFinite(lat) && Number.isFinite(lng)) {
                bucket.latSum += lat;
                bucket.lngSum += lng;
                bucket.coordCount += 1;
                pushSamplePoint(bucket.points, lat, lng, 36);

                const { state, city } = extractStateAndCityForVisit(lat, lng, rawName, address, bucket.name);
                if (city) bucket.citiesSet.add(city);
                if (state) {
                    const sKey = state.toLowerCase();
                    if (!bucket.statesMap.has(sKey)) {
                        bucket.statesMap.set(sKey, {
                            name: state,
                            visits: 0,
                            citiesSet: new Set(),
                            yearsSet: new Set(),
                            latSum: 0,
                            lngSum: 0,
                            coordCount: 0,
                            points: []
                        });
                    }
                    const st = bucket.statesMap.get(sKey);
                    st.visits += seg.visit ? 1 : 0;
                    st.latSum += lat;
                    st.lngSum += lng;
                    st.coordCount += 1;
                    pushSamplePoint(st.points, lat, lng, 12);
                    if (city) st.citiesSet.add(city);
                    if (year) st.yearsSet.add(year);
                }
            }
        }

        const countries = Array.from(countryMap.values()).map((c) => {
            const years = Array.from(c.yearsSet).sort((a, b) => a - b);
            const states = Array.from(c.statesMap.values())
                .map((s) => ({
                    name: s.name,
                    visits: Math.max(1, s.visits),
                    cities: Array.from(s.citiesSet).slice(0, 6),
                    years: Array.from(s.yearsSet).sort((a, b) => a - b),
                    lat: s.coordCount > 0 ? Math.round((s.latSum / s.coordCount) * 10000) / 10000 : null,
                    lng: s.coordCount > 0 ? Math.round((s.lngSum / s.coordCount) * 10000) / 10000 : null,
                    points: s.points
                }))
                .sort((a, b) => b.visits - a.visits || a.name.localeCompare(b.name));

            return {
                name: c.name,
                visits: Math.max(1, c.visits),
                days: Math.max(1, c.daysSet.size),
                years,
                firstYear: years[0] || null,
                lastYear: years[years.length - 1] || null,
                cities: Array.from(c.citiesSet).slice(0, 12),
                states,
                stateCount: states.length,
                lat: c.coordCount > 0 ? Math.round((c.latSum / c.coordCount) * 10000) / 10000 : null,
                lng: c.coordCount > 0 ? Math.round((c.lngSum / c.coordCount) * 10000) / 10000 : null,
                points: c.points
            };
        }).sort((a, b) => b.visits - a.visits || b.stateCount - a.stateCount || a.name.localeCompare(b.name));

        const totalStates = countries.reduce((sum, c) => sum + c.stateCount, 0);

        return {
            countries,
            totalCountries: countries.length,
            totalStates
        };
    }

    exports.processTimelineData = processTimelineData;
    exports.visitPassesProbabilityThreshold = visitPassesProbabilityThreshold;
    exports.calculateStats = calculateStats;
    exports.calculateAdvancedStats = calculateAdvancedStats;
    exports.extractTrips = extractTrips;
    exports.extractCountriesAndStates = extractCountriesAndStates;
    exports.getTransportEmoji = getTransportEmoji;
    exports.stripHeavyPathsFromSegments = stripHeavyPathsFromSegments;
    exports.haversineKm = haversineKm;
    exports.simplifyPath = simplifyPath;
    exports.setCountryGeoJSON = setCountryGeoJSON;
    exports.getSegmentsFromData = getSegmentsFromData;
    exports.Logger = Logger;

})(typeof exports === 'undefined' ? ((typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this)).timelineUtils = {}) : exports);
