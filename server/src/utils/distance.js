
export function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) *
    Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return parseFloat((R * c).toFixed(2));
}

/**
 * Sort helpers by distance from user coordinates
 */
export function sortByDistance(userCoords, helpers) {
  const { lat, lng } = userCoords;

  return helpers
    .map((helper) => {
      let distance = 999;
      if (
        helper.userId &&
        helper.userId.location &&
        helper.userId.location.coordinates
      ) {
        const [workerLng, workerLat] = helper.userId.location.coordinates;
        distance = haversine(lat, lng, workerLat, workerLng);
      }
      return {
        ...(helper.toObject ? helper.toObject() : helper),
        distance,
      };
    })
    .sort((a, b) => a.distance - b.distance);
}

export default { haversine, sortByDistance };

