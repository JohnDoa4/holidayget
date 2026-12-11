// how much a picture grows when data-zoom is not given: 0.2 is 20%
const DEFAULT_ZOOM = 0.2;

// the value of a data-zoom attribute
export default (value) => {
  const zoom = value?.trim() ? Number(value) : DEFAULT_ZOOM;

  return Number.isFinite(zoom) && zoom >= 0 ? zoom : DEFAULT_ZOOM;
};
