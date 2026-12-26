// src/utils/mapLink.ts
function buildAcademyMapUrl(academy) {
	const direct = String(academy.googleMapsUrl || "").trim();
	if (direct && (direct.startsWith("https://") || direct.startsWith("http://"))) return direct;
	const query = [
		academy.name,
		academy.fullAddress,
		academy.city,
		academy.state,
		academy.country
	].filter((part) => typeof part === "string" && part.trim().length > 0).map((part) => part.trim()).join(", ");
	return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query || "India")}`;
}
export { buildAcademyMapUrl as t };
