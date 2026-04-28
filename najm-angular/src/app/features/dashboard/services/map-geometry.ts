export function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const earthRadiusMeters = 6371000;
    const dLat = toRadians(lat2 - lat1);
    const dLng = toRadians(lng2 - lng1);
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRadians(lat1)) *
        Math.cos(toRadians(lat2)) *
        Math.sin(dLng / 2) ** 2;

    return earthRadiusMeters * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function bearingFromLatLng(from: google.maps.LatLng, to: google.maps.LatLng): number {
    const lat1 = toRadians(from.lat());
    const lat2 = toRadians(to.lat());
    const dLng = toRadians(to.lng() - from.lng());
    const y = Math.sin(dLng) * Math.cos(lat2);
    const x =
        Math.cos(lat1) * Math.sin(lat2) -
        Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);

    return normalizeDegrees((Math.atan2(y, x) * 180) / Math.PI);
}

export function interpolateAngle(from: number, to: number, progress: number): number {
    const delta = ((to - from + 540) % 360) - 180;
    return normalizeDegrees(from + delta * progress);
}

export function findNearestPathIndex(path: google.maps.LatLng[], position: google.maps.LatLng): number {
    let nearest = 0;
    let minDistSq = Infinity;
    const lat = position.lat();
    const lng = position.lng();

    for (let i = 0; i < path.length; i++) {
        const dLat = path[i].lat() - lat;
        const dLng = path[i].lng() - lng;
        const dSq = dLat * dLat + dLng * dLng;
        if (dSq < minDistSq) {
            minDistSq = dSq;
            nearest = i;
        }
    }

    return nearest;
}

export function averageLatLng(positions: google.maps.LatLng[]): google.maps.LatLng {
    const totals = positions.reduce(
        (acc, position) => ({
            lat: acc.lat + position.lat(),
            lng: acc.lng + position.lng(),
        }),
        { lat: 0, lng: 0 },
    );

    return new google.maps.LatLng(
        totals.lat / positions.length,
        totals.lng / positions.length,
    );
}

function normalizeDegrees(value: number): number {
    return (value + 360) % 360;
}

function toRadians(value: number): number {
    return (value * Math.PI) / 180;
}
