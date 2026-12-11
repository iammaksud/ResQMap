import { Circle, Marker, Popup } from "react-leaflet";
import { userLocationIcon } from "../../utils/mapIcons.js";

// "You are here" dot with a soft circle showing how accurate the position is.
// Props:
//   position - { latitude, longitude, accuracy } from useGeolocation
function UserLocationMarker({ position }) {
  if (!position) return null;
  const center = [position.latitude, position.longitude];
  const accuracy = Number(position.accuracy);

  return (
    <>
      {/* Very large circles (poor accuracy) would cover the whole map, so they are skipped. */}
      {Number.isFinite(accuracy) && accuracy > 0 && accuracy <= 1500 && (
        <Circle
          center={center}
          radius={accuracy}
          interactive={false}
          pathOptions={{ className: "mx-accuracy", weight: 1 }}
        />
      )}
      <Marker position={center} icon={userLocationIcon} title="Your location" alt="Your location" zIndexOffset={1000}>
        <Popup className="mx-popup">
          <p className="mx-popup-title">You are here</p>
          {Number.isFinite(accuracy) && (
            <p className="mx-popup-meta">Accurate to about {Math.round(accuracy)} m</p>
          )}
        </Popup>
      </Marker>
    </>
  );
}

export default UserLocationMarker;